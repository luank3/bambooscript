//! Trình thông dịch cây AST (Tree-walking Interpreter) cho Bamboo Script.

use std::cell::RefCell;
use std::cmp::Ordering;
use std::collections::{BTreeMap, HashMap, HashSet, VecDeque};
use std::rc::Rc;

use crate::ast::{
    AssignOp, AssignTarget, BinaryOp, CallArg, Expr, ExprKind, InterpolatedPart, Param, Program,
    Stmt, StmtKind, UnaryOp,
};
use crate::builtins::{call_builtin, call_value_method, create_stdlib_module, GLOBAL_BUILTINS};
use crate::error::{BambooError, ErrorKind, Span};
use crate::parser::parse;
use crate::stdlib::{
    resolve_color, ChartSpec, DrawCommand, GameState, SoundCommand, SoundState, SpriteData,
    TurtleState,
};

/// Giới hạn số bước thực thi mặc định (chống vòng lặp vô hạn).
pub const DEFAULT_MAX_STEPS: usize = 100_000;

/// Giới hạn số khung hình trace cho chế độ chạy từng bước.
pub const MAX_TRACE_FRAMES: usize = 2_000;

/// Thông tin một biến tại thời điểm chụp trace.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TraceVar {
    pub name: String,
    pub value: String,
    pub type_name: String,
}

/// Khung hình thực thi tại một câu lệnh trong chế độ chạy từng bước.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TraceFrame {
    pub step: usize,
    pub line: usize,
    pub finished: bool,
    pub call_stack: Vec<String>,
    pub variables: Vec<TraceVar>,
    pub stdout_count: usize,
    pub draw_count: usize,
}

/// Trạng thái kết thúc của một phiên chạy tương tác.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum RunStatus {
    Completed,
    WaitingInput { prompt: String, line: usize },
    Error(BambooError),
}

/// Kết quả đầy đủ của một phiên chạy tương tác / từng bước.
#[derive(Debug, Clone)]
pub struct RunSessionResult {
    pub status: RunStatus,
    pub stdout: Vec<String>,
    pub draw_commands: Vec<DrawCommand>,
    pub charts: Vec<ChartSpec>,
    pub sounds: Vec<SoundCommand>,
    pub trace: Vec<TraceFrame>,
    pub steps: usize,
}

/// Tín hiệu ngắt nội bộ: lỗi hoặc tạm dừng chờ `nhập()`.
pub(crate) enum ExecInterrupt {
    Error(BambooError),
    WaitInput { prompt: String, line: usize },
}

impl From<BambooError> for ExecInterrupt {
    fn from(err: BambooError) -> Self {
        ExecInterrupt::Error(err)
    }
}

/// Giá trị động của Bamboo Script.
#[derive(Debug, Clone)]
pub enum Value {
    Int(i64),
    Float(f64),
    Bool(bool),
    String(String),
    Null,
    List(Rc<RefCell<Vec<Value>>>),
    Dict(Rc<RefCell<Vec<(Value, Value)>>>),
    Function(Rc<FuncValue>),
    BuiltinFunction {
        name: String,
    },
    BoundMethod {
        receiver: Box<Value>,
        method: String,
    },
    Class(Rc<ClassDef>),
    Instance(Rc<RefCell<InstanceData>>),
    Module {
        name: String,
        exports: HashMap<String, Value>,
    },
    SuperProxy {
        instance: Rc<RefCell<InstanceData>>,
        parent_class: Rc<ClassDef>,
    },
    Sprite(Rc<RefCell<SpriteData>>),
}

#[derive(Debug, Clone)]
pub struct FuncValue {
    pub name: String,
    pub params: Vec<Param>,
    pub body: Vec<Stmt>,
    pub closure: Rc<RefCell<Env>>,
    /// Lớp định nghĩa phương thức này (nếu có), dùng cho `kế_thừa()`.
    pub owner_class: Option<Rc<ClassDef>>,
}

#[derive(Debug, Clone)]
pub struct ClassDef {
    pub name: String,
    pub parent: Option<Rc<ClassDef>>,
    pub methods: HashMap<String, Rc<FuncValue>>,
}

#[derive(Debug, Clone)]
pub struct InstanceData {
    pub class: Rc<ClassDef>,
    pub fields: HashMap<String, Value>,
}

impl Value {
    pub fn new_list(items: Vec<Value>) -> Self {
        Value::List(Rc::new(RefCell::new(items)))
    }

    pub fn new_dict(entries: Vec<(Value, Value)>) -> Self {
        Value::Dict(Rc::new(RefCell::new(entries)))
    }

    pub fn type_name(&self) -> &'static str {
        match self {
            Value::Int(_) => "SốNguyên",
            Value::Float(_) => "SốThực",
            Value::Bool(_) => "Logic",
            Value::String(_) => "Chuỗi",
            Value::Null => "Rỗng",
            Value::List(_) => "DanhSách",
            Value::Dict(_) => "TừĐiển",
            Value::Function(_) | Value::BuiltinFunction { .. } | Value::BoundMethod { .. } => "Hàm",
            Value::Class(_) => "Lớp",
            Value::Instance(_) | Value::SuperProxy { .. } => "ThểHiện",
            Value::Module { .. } => "ThưViện",
            Value::Sprite(_) => "NhânVật",
        }
    }

    pub fn is_truthy(&self) -> bool {
        match self {
            Value::Bool(b) => *b,
            Value::Int(n) => *n != 0,
            Value::Float(f) => *f != 0.0,
            Value::String(s) => !s.is_empty(),
            Value::Null => false,
            Value::List(l) => !l.borrow().is_empty(),
            Value::Dict(d) => !d.borrow().is_empty(),
            _ => true,
        }
    }

    pub fn eq_value(&self, other: &Value) -> bool {
        match (self, other) {
            (Value::Int(a), Value::Int(b)) => a == b,
            (Value::Float(a), Value::Float(b)) => a == b,
            (Value::Int(a), Value::Float(b)) => (*a as f64) == *b,
            (Value::Float(a), Value::Int(b)) => *a == (*b as f64),
            (Value::Bool(a), Value::Bool(b)) => a == b,
            (Value::Bool(a), Value::Int(b)) => (if *a { 1 } else { 0 }) == *b,
            (Value::Int(a), Value::Bool(b)) => *a == (if *b { 1 } else { 0 }),
            (Value::String(a), Value::String(b)) => a == b,
            (Value::Null, Value::Null) => true,
            (Value::List(a), Value::List(b)) => {
                let ab = a.borrow();
                let bb = b.borrow();
                ab.len() == bb.len() && ab.iter().zip(bb.iter()).all(|(x, y)| x.eq_value(y))
            }
            (Value::Dict(a), Value::Dict(b)) => {
                let ab = a.borrow();
                let bb = b.borrow();
                if ab.len() != bb.len() {
                    return false;
                }
                ab.iter().all(|(k, v)| {
                    bb.iter()
                        .find(|(bk, _)| k.eq_value(bk))
                        .is_some_and(|(_, bv)| v.eq_value(bv))
                })
            }
            (Value::Sprite(a), Value::Sprite(b)) => a.borrow().id == b.borrow().id,
            _ => false,
        }
    }

    pub fn to_display_string(&self) -> String {
        match self {
            Value::Int(n) => n.to_string(),
            Value::Float(f) => {
                if f.is_finite() && f.fract() == 0.0 {
                    format!("{:.1}", f)
                } else {
                    f.to_string()
                }
            }
            Value::Bool(true) => "đúng".to_string(),
            Value::Bool(false) => "sai".to_string(),
            Value::String(s) => s.clone(),
            Value::Null => "rỗng".to_string(),
            Value::List(l) => {
                let parts: Vec<String> = l.borrow().iter().map(|v| v.to_repr_string()).collect();
                format!("[{}]", parts.join(", "))
            }
            Value::Dict(d) => {
                let parts: Vec<String> = d
                    .borrow()
                    .iter()
                    .map(|(k, v)| format!("{}: {}", k.to_repr_string(), v.to_repr_string()))
                    .collect();
                format!("{{{}}}", parts.join(", "))
            }
            Value::Function(f) => format!("<hàm {}>", f.name),
            Value::BuiltinFunction { name } => format!("<hàm {}>", name),
            Value::BoundMethod { method, .. } => format!("<phương_thức {}>", method),
            Value::Class(c) => format!("<lớp {}>", c.name),
            Value::Instance(i) => format!("<thể_hiện {}>", i.borrow().class.name),
            Value::Module { name, .. } => format!("<thư_viện {}>", name),
            Value::SuperProxy { parent_class, .. } => format!("<kế_thừa {}>", parent_class.name),
            Value::Sprite(s) => format!("<nhân_vật {}>", s.borrow().name),
        }
    }

    fn to_repr_string(&self) -> String {
        match self {
            Value::String(s) => format!("'{}'", s),
            _ => self.to_display_string(),
        }
    }
}

/// Môi trường lưu trữ biến theo phạm vi lồng nhau.
#[derive(Debug, Clone)]
pub struct Env {
    vars: HashMap<String, Value>,
    parent: Option<Rc<RefCell<Env>>>,
}

impl Env {
    pub fn new(parent: Option<Rc<RefCell<Env>>>) -> Self {
        Self {
            vars: HashMap::new(),
            parent,
        }
    }

    pub fn get(&self, name: &str) -> Option<Value> {
        if let Some(v) = self.vars.get(name) {
            return Some(v.clone());
        }
        if let Some(ref p) = self.parent {
            return p.borrow().get(name);
        }
        None
    }

    pub fn set_local(&mut self, name: String, value: Value) {
        self.vars.insert(name, value);
    }

    pub fn update_existing_or_local(&mut self, name: &str, value: Value) {
        if self.vars.contains_key(name) {
            self.vars.insert(name.to_string(), value);
            return;
        }
        if let Some(ref p) = self.parent {
            if p.borrow().get(name).is_some() {
                p.borrow_mut().update_existing_or_local(name, value);
                return;
            }
        }
        self.vars.insert(name.to_string(), value);
    }

    pub fn collect_names(&self, out: &mut Vec<String>) {
        out.extend(self.vars.keys().cloned());
        if let Some(ref p) = self.parent {
            p.borrow().collect_names(out);
        }
    }

    pub fn collect_user_vars(&self, out: &mut BTreeMap<String, (String, String)>) {
        if let Some(ref p) = self.parent {
            p.borrow().collect_user_vars(out);
        }
        for (k, v) in &self.vars {
            if matches!(v, Value::BuiltinFunction { .. }) && GLOBAL_BUILTINS.contains(&k.as_str())
            {
                continue;
            }
            out.insert(
                k.clone(),
                (v.to_display_string(), v.type_name().to_string()),
            );
        }
    }
}

/// Tín hiệu điều khiển luồng khi thực thi câu lệnh.
enum FlowSignal {
    None,
    Break,
    Continue,
    Return(Value),
}

/// Ngữ cảnh phương thức đang chạy để `kế_thừa()` hoạt động chính xác.
#[derive(Clone)]
struct SuperContext {
    instance: Rc<RefCell<InstanceData>>,
    defining_class: Rc<ClassDef>,
}

/// Kết quả trả về sau khi chạy chương trình Bamboo Script.
#[derive(Debug, Clone)]
pub struct RunResult {
    pub stdout: Vec<String>,
    pub draw_commands: Vec<DrawCommand>,
    pub charts: Vec<ChartSpec>,
    pub sounds: Vec<SoundCommand>,
    pub steps: usize,
}

/// Khoảng cách Levenshtein theo ký tự Unicode (phục vụ gợi ý `LỗiTênBiến`).
pub fn levenshtein(a: &str, b: &str) -> usize {
    let a_chars: Vec<char> = a.chars().collect();
    let b_chars: Vec<char> = b.chars().collect();
    let n = a_chars.len();
    let m = b_chars.len();

    if n == 0 {
        return m;
    }
    if m == 0 {
        return n;
    }

    let mut prev: Vec<usize> = (0..=m).collect();
    let mut curr = vec![0usize; m + 1];

    for i in 1..=n {
        curr[0] = i;
        for j in 1..=m {
            let cost = if a_chars[i - 1] == b_chars[j - 1] {
                0
            } else {
                1
            };
            curr[j] = (prev[j] + 1).min(curr[j - 1] + 1).min(prev[j - 1] + cost);
        }
        std::mem::swap(&mut prev, &mut curr);
    }
    prev[m]
}

/// Trình thông dịch Bamboo Script.
pub struct Interpreter {
    pub global_env: Rc<RefCell<Env>>,
    pub stdout: Vec<String>,
    pub inputs: VecDeque<String>,
    pub turtle: TurtleState,
    pub charts: Vec<ChartSpec>,
    pub sound: SoundState,
    pub game: GameState,
    pub game_loop_fn: Option<Value>,
    pub steps: usize,
    pub max_steps: usize,
    pub interactive_input: bool,
    pub record_trace: bool,
    pub trace: Vec<TraceFrame>,
    call_stack: Vec<String>,
    rng_state: u64,
    super_stack: Vec<SuperContext>,
    input_reader: Option<Box<dyn FnMut(&str) -> String>>,
}

impl Interpreter {
    pub fn new(inputs: Vec<String>, max_steps: usize) -> Self {
        let global_env = Rc::new(RefCell::new(Env::new(None)));
        for &builtin in GLOBAL_BUILTINS {
            global_env.borrow_mut().set_local(
                builtin.to_string(),
                Value::BuiltinFunction {
                    name: builtin.to_string(),
                },
            );
        }

        #[cfg(not(target_arch = "wasm32"))]
        let seed = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos() as u64)
            .unwrap_or(0x9E37_79B9_7F4A_7C15)
            | 1;

        #[cfg(target_arch = "wasm32")]
        let seed = 0x9E37_79B9_7F4A_7C15u64;

        Self {
            global_env,
            stdout: Vec::new(),
            inputs: VecDeque::from(inputs),
            turtle: TurtleState::default(),
            charts: Vec::new(),
            sound: SoundState::default(),
            game: GameState::default(),
            game_loop_fn: None,
            steps: 0,
            max_steps,
            interactive_input: false,
            record_trace: false,
            trace: Vec::new(),
            call_stack: Vec::new(),
            rng_state: seed,
            super_stack: Vec::new(),
            input_reader: None,
        }
    }

    pub fn with_input_reader(mut self, reader: Box<dyn FnMut(&str) -> String>) -> Self {
        self.input_reader = Some(reader);
        self
    }

    pub fn set_seed(&mut self, seed: u64) {
        self.rng_state = seed | 1;
    }

    pub fn read_input(&mut self, prompt: &str) -> String {
        if let Some(line) = self.inputs.pop_front() {
            line
        } else if let Some(ref mut reader) = self.input_reader {
            reader(prompt)
        } else {
            String::new()
        }
    }

    pub(crate) fn read_input_interactive(
        &mut self,
        prompt: &str,
        span: Span,
    ) -> Result<String, ExecInterrupt> {
        if let Some(line) = self.inputs.pop_front() {
            Ok(line)
        } else if let Some(ref mut reader) = self.input_reader {
            Ok(reader(prompt))
        } else if self.interactive_input {
            Err(ExecInterrupt::WaitInput {
                prompt: prompt.to_string(),
                line: span.line,
            })
        } else {
            Ok(String::new())
        }
    }

    pub fn next_random_range(&mut self, a: i64, b: i64) -> i64 {
        // XorShift64*
        let mut x = self.rng_state;
        x ^= x >> 12;
        x ^= x << 25;
        x ^= x >> 27;
        self.rng_state = x;
        let r = x.wrapping_mul(0x2545_F491_4F6C_DD1D);
        let span = (b as i128 - a as i128 + 1) as u128;
        let offset = (r as u128) % span;
        (a as i128 + offset as i128) as i64
    }

    fn tick_step(&mut self, span: Span) -> Result<(), BambooError> {
        self.steps += 1;
        if self.steps > self.max_steps {
            return Err(BambooError::new(
                ErrorKind::LoiVuotGioiHanBuoc,
                span.line,
                span.col,
                format!("Chương trình đã vượt quá giới hạn {} bước thực thi.", self.max_steps),
                Some("Hãy kiểm tra lại điều kiện dừng của vòng lặp `khi` hoặc hàm đệ quy xem có bị lặp vô hạn không nhé!".into()),
            ));
        }
        Ok(())
    }

    pub fn execute_program(&mut self, program: &Program) -> Result<RunResult, BambooError> {
        match self.execute_program_internal(program) {
            Ok(()) => Ok(RunResult {
                stdout: self.stdout.clone(),
                draw_commands: self.turtle.commands.clone(),
                charts: self.charts.clone(),
                sounds: self.sound.commands.clone(),
                steps: self.steps,
            }),
            Err(ExecInterrupt::Error(err)) => Err(err),
            Err(ExecInterrupt::WaitInput { line, .. }) => Err(BambooError::new(
                ErrorKind::LoiThucThi,
                line,
                1,
                "Chương trình đang chờ nhập dữ liệu.",
                None,
            )),
        }
    }

    pub fn execute_session(&mut self, program: &Program) -> RunSessionResult {
        let status = match self.execute_program_internal(program) {
            Ok(()) => {
                if self.record_trace {
                    let env = Rc::clone(&self.global_env);
                    self.push_trace_frame(0, true, &env);
                }
                RunStatus::Completed
            }
            Err(ExecInterrupt::WaitInput { prompt, line }) => {
                RunStatus::WaitingInput { prompt, line }
            }
            Err(ExecInterrupt::Error(err)) => RunStatus::Error(err),
        };
        RunSessionResult {
            status,
            stdout: self.stdout.clone(),
            draw_commands: self.turtle.commands.clone(),
            charts: self.charts.clone(),
            sounds: self.sound.commands.clone(),
            trace: self.trace.clone(),
            steps: self.steps,
        }
    }

    /// Thực thi 1 khung hình của vòng lặp `TròChơi.vòng_lặp(...)` với trạng thái phím bấm mới.
    pub fn tick_game_frame(
        &mut self,
        pressed_keys: HashSet<String>,
        max_steps_per_frame: usize,
    ) -> Result<(), BambooError> {
        self.game.pressed_keys = pressed_keys;
        self.game.texts.clear();
        self.sound.commands.clear();
        self.stdout.clear();
        self.steps = 0;
        self.max_steps = max_steps_per_frame;

        if self.game.game_over {
            return Ok(());
        }

        if let Some(loop_fn) = self.game_loop_fn.clone() {
            self.call_value(loop_fn, Vec::new(), HashMap::new(), Span::new(1, 1))?;
        }
        Ok(())
    }

    fn execute_program_internal(&mut self, program: &Program) -> Result<(), ExecInterrupt> {
        let env = Rc::clone(&self.global_env);
        for stmt in &program.statements {
            match self.exec_stmt(stmt, &env)? {
                FlowSignal::None => {}
                FlowSignal::Break => {
                    return Err(BambooError::syntax(
                        stmt.span.line,
                        stmt.span.col,
                        "Lệnh `dừng` chỉ được dùng bên trong vòng lặp.",
                        "Hãy đặt `dừng` bên trong `lặp`, `khi` hoặc `mỗi` nhé!",
                    )
                    .into());
                }
                FlowSignal::Continue => {
                    return Err(BambooError::syntax(
                        stmt.span.line,
                        stmt.span.col,
                        "Lệnh `bỏ_qua` chỉ được dùng bên trong vòng lặp.",
                        "Hãy đặt `bỏ_qua` bên trong `lặp`, `khi` hoặc `mỗi` nhé!",
                    )
                    .into());
                }
                FlowSignal::Return(_) => {
                    return Err(BambooError::syntax(
                        stmt.span.line,
                        stmt.span.col,
                        "Lệnh `trả_về` chỉ được dùng bên trong `hàm`.",
                        "Hãy đặt `trả_về` bên trong thân hàm nhé!",
                    )
                    .into());
                }
            }
        }
        Ok(())
    }

    fn exec_block(
        &mut self,
        stmts: &[Stmt],
        env: &Rc<RefCell<Env>>,
    ) -> Result<FlowSignal, ExecInterrupt> {
        for stmt in stmts {
            let sig = self.exec_stmt(stmt, env)?;
            if !matches!(sig, FlowSignal::None) {
                return Ok(sig);
            }
        }
        Ok(FlowSignal::None)
    }

    fn push_trace_frame(&mut self, line: usize, finished: bool, env: &Rc<RefCell<Env>>) {
        let mut vars_map = BTreeMap::new();
        env.borrow().collect_user_vars(&mut vars_map);
        let variables = vars_map
            .into_iter()
            .map(|(name, (value, type_name))| TraceVar {
                name,
                value,
                type_name,
            })
            .collect();
        self.trace.push(TraceFrame {
            step: self.steps,
            line,
            finished,
            call_stack: self.call_stack.clone(),
            variables,
            stdout_count: self.stdout.len(),
            draw_count: self.turtle.commands.len(),
        });
    }

    fn record_trace_frame(&mut self, line: usize, env: &Rc<RefCell<Env>>) {
        if !self.record_trace || self.trace.len() >= MAX_TRACE_FRAMES {
            return;
        }
        self.push_trace_frame(line, false, env);
    }

    fn exec_stmt(&mut self, stmt: &Stmt, env: &Rc<RefCell<Env>>) -> Result<FlowSignal, ExecInterrupt> {
        self.tick_step(stmt.span)?;
        self.record_trace_frame(stmt.span.line, env);
        match &stmt.kind {
            StmtKind::Expr(expr) => {
                self.eval_expr(expr, env)?;
                Ok(FlowSignal::None)
            }
            StmtKind::Assign { target, op, value } => {
                let rhs = self.eval_expr(value, env)?;
                self.exec_assign(target, *op, rhs, env, stmt.span)?;
                Ok(FlowSignal::None)
            }
            StmtKind::If {
                condition,
                then_body,
                elif_branches,
                else_body,
            } => {
                if self.eval_expr(condition, env)?.is_truthy() {
                    return self.exec_block(then_body, env);
                }
                for branch in elif_branches {
                    if self.eval_expr(&branch.condition, env)?.is_truthy() {
                        return self.exec_block(&branch.body, env);
                    }
                }
                if let Some(eb) = else_body {
                    return self.exec_block(eb, env);
                }
                Ok(FlowSignal::None)
            }
            StmtKind::Repeat { count, body } => {
                let count_val = self.eval_expr(count, env)?;
                let Value::Int(n) = count_val else {
                    return Err(BambooError::new(
                        ErrorKind::LoiKieuDuLieu,
                        stmt.span.line,
                        stmt.span.col,
                        format!(
                            "Số lần lặp trong `lặp ... lần:` phải là số nguyên, không phải `{}`.",
                            count_val.type_name()
                        ),
                        Some("Hãy dùng một số nguyên, ví dụ `lặp 4 lần:` nhé!".into()),
                    )
                    .into());
                };
                for _ in 0..n.max(0) {
                    self.tick_step(stmt.span)?;
                    match self.exec_block(body, env)? {
                        FlowSignal::None | FlowSignal::Continue => {}
                        FlowSignal::Break => break,
                        FlowSignal::Return(v) => return Ok(FlowSignal::Return(v)),
                    }
                }
                Ok(FlowSignal::None)
            }
            StmtKind::While { condition, body } => {
                while self.eval_expr(condition, env)?.is_truthy() {
                    self.tick_step(stmt.span)?;
                    match self.exec_block(body, env)? {
                        FlowSignal::None | FlowSignal::Continue => {}
                        FlowSignal::Break => break,
                        FlowSignal::Return(v) => return Ok(FlowSignal::Return(v)),
                    }
                }
                Ok(FlowSignal::None)
            }
            StmtKind::ForEach {
                var,
                iterable,
                body,
            } => {
                let iter_val = self.eval_expr(iterable, env)?;
                let items: Vec<Value> = match iter_val {
                    Value::List(l) => l.borrow().clone(),
                    Value::String(s) => s.chars().map(|c| Value::String(c.to_string())).collect(),
                    Value::Dict(d) => d.borrow().iter().map(|(k, _)| k.clone()).collect(),
                    other => {
                        return Err(BambooError::new(
                            ErrorKind::LoiKieuDuLieu,
                            stmt.span.line,
                            stmt.span.col,
                            format!("Không thể lặp qua kiểu `{}`.", other.type_name()),
                            Some("Vòng lặp `mỗi ... trong ...:` chỉ lặp qua DanhSách, Chuỗi hoặc TừĐiển.".into()),
                        )
                        .into());
                    }
                };

                for item in items {
                    self.tick_step(stmt.span)?;
                    env.borrow_mut().set_local(var.clone(), item);
                    match self.exec_block(body, env)? {
                        FlowSignal::None | FlowSignal::Continue => {}
                        FlowSignal::Break => break,
                        FlowSignal::Return(v) => return Ok(FlowSignal::Return(v)),
                    }
                }
                Ok(FlowSignal::None)
            }
            StmtKind::Break => Ok(FlowSignal::Break),
            StmtKind::Continue => Ok(FlowSignal::Continue),
            StmtKind::Return(expr_opt) => {
                let val = match expr_opt {
                    Some(e) => self.eval_expr(e, env)?,
                    None => Value::Null,
                };
                Ok(FlowSignal::Return(val))
            }
            StmtKind::FuncDef { name, params, body } => {
                let func = Rc::new(FuncValue {
                    name: name.clone(),
                    params: params.clone(),
                    body: body.clone(),
                    closure: Rc::clone(env),
                    owner_class: None,
                });
                env.borrow_mut()
                    .set_local(name.clone(), Value::Function(func));
                Ok(FlowSignal::None)
            }
            StmtKind::ClassDef { name, parent, body } => {
                let parent_class = if let Some(parent_name) = parent {
                    let p_val = self.lookup_var(parent_name, env, stmt.span)?;
                    match p_val {
                        Value::Class(c) => Some(c),
                        other => {
                            return Err(BambooError::new(
                                ErrorKind::LoiKieuDuLieu,
                                stmt.span.line,
                                stmt.span.col,
                                format!("`{}` không phải là một Lớp để kế thừa (kiểu `{}`).", parent_name, other.type_name()),
                                None,
                            )
                            .into());
                        }
                    }
                } else {
                    None
                };

                // Tạo ClassDef tạm trước để gán owner_class cho các phương thức
                let mut methods = HashMap::new();
                for s in body {
                    if let StmtKind::FuncDef {
                        name: m_name,
                        params,
                        body: m_body,
                    } = &s.kind
                    {
                        methods.insert(
                            m_name.clone(),
                            (params.clone(), m_body.clone()),
                        );
                    } else {
                        return Err(BambooError::syntax(
                            s.span.line,
                            s.span.col,
                            "Bên trong `lớp` chỉ hỗ trợ định nghĩa phương thức bằng `hàm`.",
                            "Hãy khai báo thuộc tính trong `hàm khởi_tạo(đối_tượng, ...):` nhé!",
                        )
                        .into());
                    }
                }

                // Bước 1: tạo Rc<ClassDef> với methods rỗng không? Không thể mutate Rc sau khi tạo.
                // Thay vào đó, tạo ClassDef hoàn chỉnh trước, hoặc dùng Rc::new_cyclic để gắn owner_class!
                let class_rc = Rc::new_cyclic(|weak_cls| {
                    // Không dùng Weak trong FuncValue, nên tạo 2 bước hoặc dùng class_rc sau?
                    // Thực tế: nếu owner_class là Option<Rc<ClassDef>>, ta có thể tạo class_rc không có owner_class?
                    // Không, ta cần owner_class để `kế_thừa()` biết lớp cha!
                    // Giải pháp đơn giản: dùng `Rc::new_cyclic` hoặc lưu `parent_class` trực tiếp trong `FuncValue`!
                    // `parent_class_for_super: Option<Rc<ClassDef>>`! Vì `parent_class` đã có sẵn trước khi tạo `class_rc`!
                    let _ = weak_cls;
                    let mut built_methods = HashMap::new();
                    for (m_name, (params, m_body)) in methods {
                        built_methods.insert(
                            m_name.clone(),
                            Rc::new(FuncValue {
                                name: m_name,
                                params,
                                body: m_body,
                                closure: Rc::clone(env),
                                owner_class: parent_class.clone(),
                            }),
                        );
                    }
                    ClassDef {
                        name: name.clone(),
                        parent: parent_class,
                        methods: built_methods,
                    }
                });

                env.borrow_mut()
                    .set_local(name.clone(), Value::Class(class_rc));
                Ok(FlowSignal::None)
            }
            StmtKind::Import { module } => {
                let mod_val = create_stdlib_module(module, stmt.span)?;
                env.borrow_mut().set_local(module.clone(), mod_val);
                Ok(FlowSignal::None)
            }
            StmtKind::FromImport { module, names } => {
                let Value::Module { exports, .. } = create_stdlib_module(module, stmt.span)? else {
                    unreachable!();
                };
                if names.len() == 1 && names[0] == "*" {
                    for (k, v) in exports {
                        env.borrow_mut().set_local(k, v);
                    }
                } else {
                    for name in names {
                        if let Some(val) = exports.get(name) {
                            env.borrow_mut().set_local(name.clone(), val.clone());
                        } else {
                            return Err(BambooError::new(
                                ErrorKind::LoiTenBien,
                                stmt.span.line,
                                stmt.span.col,
                                format!("Thư viện `{}` không có thành phần `{}`.", module, name),
                                None,
                            )
                            .into());
                        }
                    }
                }
                Ok(FlowSignal::None)
            }
            StmtKind::TryCatch {
                try_body,
                error_var,
                catch_body,
            } => match self.exec_block(try_body, env) {
                Ok(sig) => Ok(sig),
                Err(ExecInterrupt::WaitInput { prompt, line }) => {
                    Err(ExecInterrupt::WaitInput { prompt, line })
                }
                Err(ExecInterrupt::Error(err)) => {
                    // Không cho phép `thử/nếu_lỗi` nuốt lỗi vượt giới hạn bước
                    if err.loai_loi == ErrorKind::LoiVuotGioiHanBuoc {
                        return Err(ExecInterrupt::Error(err));
                    }
                    if let Some(var_name) = error_var {
                        env.borrow_mut()
                            .set_local(var_name.clone(), Value::String(err.to_string()));
                    }
                    self.exec_block(catch_body, env)
                }
            },
        }
    }

    fn exec_assign(
        &mut self,
        target: &AssignTarget,
        op: AssignOp,
        rhs: Value,
        env: &Rc<RefCell<Env>>,
        span: Span,
    ) -> Result<(), ExecInterrupt> {
        match target {
            AssignTarget::Ident(name) => {
                if op == AssignOp::Assign {
                    env.borrow_mut().set_local(name.clone(), rhs);
                } else {
                    let cur = self.lookup_var(name, env, span)?;
                    let final_val = self.apply_compound_op(cur, op, rhs, span)?;
                    env.borrow_mut().update_existing_or_local(name, final_val);
                }
                Ok(())
            }
            AssignTarget::Index { object, index } => {
                let obj_val = self.eval_expr(object, env)?;
                let idx_val = self.eval_expr(index, env)?;
                match obj_val {
                    Value::List(list_rc) => {
                        let Value::Int(idx) = idx_val else {
                            return Err(BambooError::new(
                                ErrorKind::LoiKieuDuLieu,
                                span.line,
                                span.col,
                                format!("Chỉ số danh sách phải là số nguyên, không phải `{}`.", idx_val.type_name()),
                                None,
                            )
                            .into());
                        };
                        let mut list = list_rc.borrow_mut();
                        let len = list.len() as i64;
                        let norm = if idx < 0 { len + idx } else { idx };
                        if norm < 0 || norm >= len {
                            return Err(BambooError::new(
                                ErrorKind::LoiChiSo,
                                span.line,
                                span.col,
                                format!("Chỉ số `{}` vượt quá phạm vi danh sách (độ dài {}).", idx, len),
                                Some("Lưu ý: chỉ số bắt đầu từ `0` đến `độ_dài(ds) - 1`.".into()),
                            )
                            .into());
                        }
                        let new_val = if op == AssignOp::Assign {
                            rhs
                        } else {
                            self.apply_compound_op(list[norm as usize].clone(), op, rhs, span)?
                        };
                        list[norm as usize] = new_val;
                        Ok(())
                    }
                    Value::Dict(dict_rc) => {
                        let mut dict = dict_rc.borrow_mut();
                        if let Some((_, existing)) = dict.iter_mut().find(|(k, _)| k.eq_value(&idx_val)) {
                            let new_val = if op == AssignOp::Assign {
                                rhs
                            } else {
                                self.apply_compound_op(existing.clone(), op, rhs, span)?
                            };
                            *existing = new_val;
                        } else if op == AssignOp::Assign {
                            dict.push((idx_val, rhs));
                        } else {
                            return Err(BambooError::new(
                                ErrorKind::LoiThucThi,
                                span.line,
                                span.col,
                                format!("Không tìm thấy khóa `{}` trong từ điển.", idx_val.to_display_string()),
                                None,
                            )
                            .into());
                        }
                        Ok(())
                    }
                    other => Err(BambooError::new(
                        ErrorKind::LoiKieuDuLieu,
                        span.line,
                        span.col,
                        format!("Không thể gán theo chỉ số cho kiểu `{}`.", other.type_name()),
                        None,
                    )
                    .into()),
                }
            }
            AssignTarget::Attr { object, attr } => {
                let obj_val = self.eval_expr(object, env)?;
                match obj_val {
                    Value::Instance(inst_rc) => {
                        let new_val = if op == AssignOp::Assign {
                            rhs
                        } else {
                            let cur = inst_rc
                                .borrow()
                                .fields
                                .get(attr)
                                .cloned()
                                .ok_or_else(|| {
                                    BambooError::new(
                                        ErrorKind::LoiTenBien,
                                        span.line,
                                        span.col,
                                        format!("Đối tượng chưa có thuộc tính `{}`.", attr),
                                        None,
                                    )
                                })?;
                            self.apply_compound_op(cur, op, rhs, span)?
                        };
                        inst_rc.borrow_mut().fields.insert(attr.clone(), new_val);
                        Ok(())
                    }
                    Value::Sprite(sprite_rc) => {
                        let to_num = |v: Value| -> Result<f64, BambooError> {
                            match v {
                                Value::Int(n) => Ok(n as f64),
                                Value::Float(f) => Ok(f),
                                other => Err(BambooError::new(
                                    ErrorKind::LoiKieuDuLieu,
                                    span.line,
                                    span.col,
                                    format!(
                                        "Thuộc tính `{}` của NhânVật phải là số, không phải `{}`.",
                                        attr,
                                        other.type_name()
                                    ),
                                    None,
                                )),
                            }
                        };
                        let mut sp = sprite_rc.borrow_mut();
                        match attr.as_str() {
                            "x" => {
                                let new_v = if op == AssignOp::Assign {
                                    to_num(rhs)?
                                } else {
                                    let res = self.apply_compound_op(
                                        Value::Float(sp.x),
                                        op,
                                        rhs,
                                        span,
                                    )?;
                                    to_num(res)?
                                };
                                sp.x = new_v;
                            }
                            "y" => {
                                let new_v = if op == AssignOp::Assign {
                                    to_num(rhs)?
                                } else {
                                    let res = self.apply_compound_op(
                                        Value::Float(sp.y),
                                        op,
                                        rhs,
                                        span,
                                    )?;
                                    to_num(res)?
                                };
                                sp.y = new_v;
                            }
                            "rộng" => {
                                let new_v = if op == AssignOp::Assign {
                                    to_num(rhs)?
                                } else {
                                    let res = self.apply_compound_op(
                                        Value::Float(sp.width),
                                        op,
                                        rhs,
                                        span,
                                    )?;
                                    to_num(res)?
                                };
                                sp.width = new_v.max(1.0);
                            }
                            "cao" => {
                                let new_v = if op == AssignOp::Assign {
                                    to_num(rhs)?
                                } else {
                                    let res = self.apply_compound_op(
                                        Value::Float(sp.height),
                                        op,
                                        rhs,
                                        span,
                                    )?;
                                    to_num(res)?
                                };
                                sp.height = new_v.max(1.0);
                            }
                            "màu" => {
                                sp.color = resolve_color(&rhs.to_display_string());
                            }
                            "biểu_tượng" => {
                                sp.icon = rhs.to_display_string();
                            }
                            "ẩn" => {
                                sp.hidden = rhs.is_truthy();
                            }
                            _ => {
                                return Err(BambooError::new(
                                    ErrorKind::LoiTenBien,
                                    span.line,
                                    span.col,
                                    format!("NhânVật không có thuộc tính `{}`.", attr),
                                    Some("Các thuộc tính hợp lệ: `x`, `y`, `rộng`, `cao`, `màu`, `biểu_tượng`, `ẩn`.".into()),
                                )
                                .into());
                            }
                        }
                        Ok(())
                    }
                    other => Err(BambooError::new(
                        ErrorKind::LoiKieuDuLieu,
                        span.line,
                        span.col,
                        format!(
                            "Không thể gán thuộc tính `{}` cho kiểu `{}`.",
                            attr,
                            other.type_name()
                        ),
                        None,
                    )
                    .into()),
                }
            }
        }
    }

    fn apply_compound_op(
        &self,
        lhs: Value,
        op: AssignOp,
        rhs: Value,
        span: Span,
    ) -> Result<Value, BambooError> {
        let bin_op = match op {
            AssignOp::Assign => unreachable!(),
            AssignOp::AddAssign => BinaryOp::Add,
            AssignOp::SubAssign => BinaryOp::Sub,
            AssignOp::MulAssign => BinaryOp::Mul,
            AssignOp::DivAssign => BinaryOp::Div,
            AssignOp::FloorDivAssign => BinaryOp::FloorDiv,
        };
        self.eval_binary(lhs, bin_op, rhs, span)
    }

    fn lookup_var(
        &self,
        name: &str,
        env: &Rc<RefCell<Env>>,
        span: Span,
    ) -> Result<Value, BambooError> {
        if let Some(val) = env.borrow().get(name) {
            return Ok(val);
        }

        // Gợi ý tên biến gần đúng nhất bằng Levenshtein
        let mut all_names = Vec::new();
        env.borrow().collect_names(&mut all_names);

        let mut best_match: Option<(usize, String)> = None;
        for candidate in all_names {
            let d = levenshtein(name, &candidate);
            let max_dist = (name.chars().count() / 3).max(2);
            if d <= max_dist && best_match.as_ref().is_none_or(|(bd, _)| d < *bd) {
                best_match = Some((d, candidate));
            }
        }

        let hint = match best_match {
            Some((_, suggestion)) => Some(format!("Có phải bạn muốn viết `{}` không?", suggestion)),
            None => Some("Hãy kiểm tra lại chính tả hoặc khai báo biến trước khi dùng nhé!".into()),
        };

        Err(BambooError::new(
            ErrorKind::LoiTenBien,
            span.line,
            span.col,
            format!("Biến hoặc hàm `{}` chưa được khai báo.", name),
            hint,
        ))
    }

    fn eval_expr(&mut self, expr: &Expr, env: &Rc<RefCell<Env>>) -> Result<Value, ExecInterrupt> {
        match &expr.kind {
            ExprKind::Int(n) => Ok(Value::Int(*n)),
            ExprKind::Float(f) => Ok(Value::Float(*f)),
            ExprKind::Bool(b) => Ok(Value::Bool(*b)),
            ExprKind::Null => Ok(Value::Null),
            ExprKind::String(s) => Ok(Value::String(s.clone())),
            ExprKind::InterpolatedString(parts) => {
                let mut out = String::new();
                for part in parts {
                    match part {
                        InterpolatedPart::Literal(lit) => out.push_str(lit),
                        InterpolatedPart::Expr(sub_expr) => {
                            let val = self.eval_expr(sub_expr, env)?;
                            out.push_str(&val.to_display_string());
                        }
                    }
                }
                Ok(Value::String(out))
            }
            ExprKind::Ident(name) => self.lookup_var(name, env, expr.span).map_err(Into::into),
            ExprKind::List(items) => {
                let mut vals = Vec::with_capacity(items.len());
                for item in items {
                    vals.push(self.eval_expr(item, env)?);
                }
                Ok(Value::new_list(vals))
            }
            ExprKind::Dict(entries) => {
                let mut pairs: Vec<(Value, Value)> = Vec::with_capacity(entries.len());
                for (k_expr, v_expr) in entries {
                    let k = self.eval_expr(k_expr, env)?;
                    let v = self.eval_expr(v_expr, env)?;
                    if let Some((_, existing)) = pairs.iter_mut().find(|(ek, _)| ek.eq_value(&k)) {
                        *existing = v;
                    } else {
                        pairs.push((k, v));
                    }
                }
                Ok(Value::new_dict(pairs))
            }
            ExprKind::Unary { op, expr: inner } => {
                let val = self.eval_expr(inner, env)?;
                match op {
                    UnaryOp::Neg => match val {
                        Value::Int(n) => Ok(Value::Int(-n)),
                        Value::Float(f) => Ok(Value::Float(-f)),
                        other => Err(BambooError::new(
                            ErrorKind::LoiKieuDuLieu,
                            expr.span.line,
                            expr.span.col,
                            format!("Không thể đổi dấu `-` cho kiểu `{}`.", other.type_name()),
                            None,
                        )
                        .into()),
                    },
                    UnaryOp::Pos => match val {
                        Value::Int(_) | Value::Float(_) => Ok(val),
                        other => Err(BambooError::new(
                            ErrorKind::LoiKieuDuLieu,
                            expr.span.line,
                            expr.span.col,
                            format!("Không thể dùng dấu `+` trước kiểu `{}`.", other.type_name()),
                            None,
                        )
                        .into()),
                    },
                    UnaryOp::Not => Ok(Value::Bool(!val.is_truthy())),
                }
            }
            ExprKind::Binary { left, op, right } => {
                // Đoản mạch cho `và` / `hoặc`
                if *op == BinaryOp::And {
                    let lv = self.eval_expr(left, env)?;
                    if !lv.is_truthy() {
                        return Ok(lv);
                    }
                    return self.eval_expr(right, env);
                }
                if *op == BinaryOp::Or {
                    let lv = self.eval_expr(left, env)?;
                    if lv.is_truthy() {
                        return Ok(lv);
                    }
                    return self.eval_expr(right, env);
                }

                let lv = self.eval_expr(left, env)?;
                let rv = self.eval_expr(right, env)?;
                self.eval_binary(lv, *op, rv, expr.span).map_err(Into::into)
            }
            ExprKind::Call { callee, args } => {
                let callee_val = self.eval_expr(callee, env)?;
                let (pos_args, kw_args) = self.eval_call_args(args, env)?;
                self.call_value_internal(callee_val, pos_args, kw_args, expr.span)
            }
            ExprKind::Index { object, index } => {
                let obj = self.eval_expr(object, env)?;
                let idx = self.eval_expr(index, env)?;
                self.eval_index(obj, idx, expr.span).map_err(Into::into)
            }
            ExprKind::Slice {
                object,
                start,
                end,
                step,
            } => {
                let obj = self.eval_expr(object, env)?;
                let start_v = start.as_ref().map(|e| self.eval_expr(e, env)).transpose()?;
                let end_v = end.as_ref().map(|e| self.eval_expr(e, env)).transpose()?;
                let step_v = step.as_ref().map(|e| self.eval_expr(e, env)).transpose()?;
                self.eval_slice(obj, start_v, end_v, step_v, expr.span)
                    .map_err(Into::into)
            }
            ExprKind::Attr { object, attr } => {
                let obj = self.eval_expr(object, env)?;
                self.eval_attr(obj, attr, expr.span).map_err(Into::into)
            }
        }
    }

    fn eval_call_args(
        &mut self,
        args: &[CallArg],
        env: &Rc<RefCell<Env>>,
    ) -> Result<(Vec<Value>, HashMap<String, Value>), ExecInterrupt> {
        let mut pos = Vec::new();
        let mut kw = HashMap::new();
        for arg in args {
            let val = self.eval_expr(&arg.value, env)?;
            if let Some(ref name) = arg.name {
                kw.insert(name.clone(), val);
            } else {
                pos.push(val);
            }
        }
        Ok((pos, kw))
    }

    pub fn call_value(
        &mut self,
        callee: Value,
        pos_args: Vec<Value>,
        kw_args: HashMap<String, Value>,
        span: Span,
    ) -> Result<Value, BambooError> {
        self.call_value_internal(callee, pos_args, kw_args, span)
            .map_err(|e| match e {
                ExecInterrupt::Error(err) => err,
                ExecInterrupt::WaitInput { line, .. } => BambooError::new(
                    ErrorKind::LoiThucThi,
                    line,
                    1,
                    "Chương trình đang chờ nhập dữ liệu.",
                    None,
                ),
            })
    }

    pub(crate) fn call_value_internal(
        &mut self,
        callee: Value,
        pos_args: Vec<Value>,
        kw_args: HashMap<String, Value>,
        span: Span,
    ) -> Result<Value, ExecInterrupt> {
        self.tick_step(span)?;
        match callee {
            Value::BuiltinFunction { name } => call_builtin(self, &name, pos_args, kw_args, span),
            Value::Function(func) => self.call_user_func(&func, pos_args, kw_args, None, span),
            Value::BoundMethod { receiver, method } => match *receiver {
                Value::Instance(inst_rc) => {
                    let class = Rc::clone(&inst_rc.borrow().class);
                    let func = Self::find_method(&class, &method).ok_or_else(|| {
                        BambooError::new(
                            ErrorKind::LoiTenBien,
                            span.line,
                            span.col,
                            format!("Lớp `{}` không có phương thức `{}`.", class.name, method),
                            None,
                        )
                    })?;
                    let mut all_pos = Vec::with_capacity(pos_args.len() + 1);
                    all_pos.push(Value::Instance(Rc::clone(&inst_rc)));
                    all_pos.extend(pos_args);
                    let super_ctx = func.owner_class.clone().map(|defining_parent| SuperContext {
                        instance: Rc::clone(&inst_rc),
                        defining_class: defining_parent,
                    });
                    self.call_user_func(&func, all_pos, kw_args, super_ctx, span)
                }
                Value::SuperProxy {
                    instance,
                    parent_class,
                } => {
                    let func = Self::find_method(&parent_class, &method).ok_or_else(|| {
                        BambooError::new(
                            ErrorKind::LoiTenBien,
                            span.line,
                            span.col,
                            format!("Lớp cha `{}` không có phương thức `{}`.", parent_class.name, method),
                            None,
                        )
                    })?;
                    let mut all_pos = Vec::with_capacity(pos_args.len() + 1);
                    all_pos.push(Value::Instance(Rc::clone(&instance)));
                    all_pos.extend(pos_args);
                    let super_ctx = func.owner_class.clone().map(|defining_parent| SuperContext {
                        instance: Rc::clone(&instance),
                        defining_class: defining_parent,
                    });
                    self.call_user_func(&func, all_pos, kw_args, super_ctx, span)
                }
                other => call_value_method(self, &other, &method, pos_args, kw_args, span)
                    .map_err(Into::into),
            },
            Value::Class(class) => {
                let inst = Rc::new(RefCell::new(InstanceData {
                    class: Rc::clone(&class),
                    fields: HashMap::new(),
                }));
                if let Some(init_fn) = Self::find_method(&class, "khởi_tạo") {
                    let mut all_pos = Vec::with_capacity(pos_args.len() + 1);
                    all_pos.push(Value::Instance(Rc::clone(&inst)));
                    all_pos.extend(pos_args);
                    let super_ctx = init_fn.owner_class.clone().map(|defining_parent| SuperContext {
                        instance: Rc::clone(&inst),
                        defining_class: defining_parent,
                    });
                    self.call_user_func(&init_fn, all_pos, kw_args, super_ctx, span)?;
                } else if !pos_args.is_empty() || !kw_args.is_empty() {
                    return Err(BambooError::new(
                        ErrorKind::LoiKieuDuLieu,
                        span.line,
                        span.col,
                        format!("Lớp `{}` chưa có hàm `khởi_tạo` nên không nhận đối số khi tạo mới.", class.name),
                        Some("Hãy định nghĩa `hàm khởi_tạo(đối_tượng, ...):` trong lớp nhé!".into()),
                    )
                    .into());
                }
                Ok(Value::Instance(inst))
            }
            other => Err(BambooError::new(
                ErrorKind::LoiKieuDuLieu,
                span.line,
                span.col,
                format!("Không thể gọi giá trị kiểu `{}` như một hàm.", other.type_name()),
                None,
            )
            .into()),
        }
    }

    fn call_user_func(
        &mut self,
        func: &FuncValue,
        pos_args: Vec<Value>,
        mut kw_args: HashMap<String, Value>,
        super_ctx: Option<SuperContext>,
        span: Span,
    ) -> Result<Value, ExecInterrupt> {
        let fn_env = Rc::new(RefCell::new(Env::new(Some(Rc::clone(&func.closure)))));

        let mut pos_idx = 0usize;
        for param in &func.params {
            if param.is_vararg {
                let rest: Vec<Value> = pos_args[pos_idx..].to_vec();
                pos_idx = pos_args.len();
                fn_env
                    .borrow_mut()
                    .set_local(param.name.clone(), Value::new_list(rest));
            } else if pos_idx < pos_args.len() {
                if kw_args.contains_key(&param.name) {
                    return Err(BambooError::new(
                        ErrorKind::LoiKieuDuLieu,
                        span.line,
                        span.col,
                        format!("Tham số `{}` của hàm `{}` bị truyền lặp lại.", param.name, func.name),
                        None,
                    )
                    .into());
                }
                fn_env
                    .borrow_mut()
                    .set_local(param.name.clone(), pos_args[pos_idx].clone());
                pos_idx += 1;
            } else if let Some(kw_val) = kw_args.remove(&param.name) {
                fn_env.borrow_mut().set_local(param.name.clone(), kw_val);
            } else if let Some(ref default_expr) = param.default {
                let default_val = self.eval_expr(default_expr, &func.closure)?;
                fn_env
                    .borrow_mut()
                    .set_local(param.name.clone(), default_val);
            } else {
                return Err(BambooError::new(
                    ErrorKind::LoiKieuDuLieu,
                    span.line,
                    span.col,
                    format!("Hàm `{}` thiếu đối số bắt buộc `{}`.", func.name, param.name),
                    Some("Hãy truyền đủ các tham số khi gọi hàm nhé!".into()),
                )
                .into());
            }
        }

        if pos_idx < pos_args.len() {
            return Err(BambooError::new(
                ErrorKind::LoiKieuDuLieu,
                span.line,
                span.col,
                format!("Hàm `{}` nhận quá nhiều đối số ({} thừa).", func.name, pos_args.len() - pos_idx),
                None,
            )
            .into());
        }

        if let Some((unknown_kw, _)) = kw_args.into_iter().next() {
            return Err(BambooError::new(
                ErrorKind::LoiKieuDuLieu,
                span.line,
                span.col,
                format!("Hàm `{}` không có tham số tên `{}`.", func.name, unknown_kw),
                None,
            )
            .into());
        }

        let pushed_super = if let Some(ctx) = super_ctx {
            self.super_stack.push(ctx);
            true
        } else {
            false
        };

        self.call_stack.push(func.name.clone());
        let res = self.exec_block(&func.body, &fn_env);
        self.call_stack.pop();

        if pushed_super {
            self.super_stack.pop();
        }

        match res? {
            FlowSignal::Return(v) => Ok(v),
            FlowSignal::None => Ok(Value::Null),
            FlowSignal::Break | FlowSignal::Continue => Err(BambooError::syntax(
                span.line,
                span.col,
                "Không thể dùng `dừng` hoặc `bỏ_qua` ngoài vòng lặp.",
                "Hãy kiểm tra lại các câu lệnh trong thân hàm nhé!",
            )
            .into()),
        }
    }

    pub fn create_super_proxy(&self, span: Span) -> Result<Value, BambooError> {
        let Some(ctx) = self.super_stack.last() else {
            return Err(BambooError::new(
                ErrorKind::LoiThucThi,
                span.line,
                span.col,
                "Hàm `kế_thừa()` chỉ được gọi bên trong phương thức của lớp con.",
                Some("Hãy dùng `kế_thừa().khởi_tạo(...)` bên trong lớp kế thừa nhé!".into()),
            ));
        };
        Ok(Value::SuperProxy {
            instance: Rc::clone(&ctx.instance),
            parent_class: Rc::clone(&ctx.defining_class),
        })
    }

    fn find_method(class: &Rc<ClassDef>, name: &str) -> Option<Rc<FuncValue>> {
        if let Some(m) = class.methods.get(name) {
            return Some(Rc::clone(m));
        }
        if let Some(ref parent) = class.parent {
            return Self::find_method(parent, name);
        }
        None
    }

    fn eval_attr(&self, obj: Value, attr: &str, span: Span) -> Result<Value, BambooError> {
        match obj {
            Value::Module { name, exports } => exports.get(attr).cloned().ok_or_else(|| {
                BambooError::new(
                    ErrorKind::LoiTenBien,
                    span.line,
                    span.col,
                    format!("Thư viện `{}` không có thành phần `{}`.", name, attr),
                    None,
                )
            }),
            Value::Instance(ref inst_rc) => {
                if let Some(val) = inst_rc.borrow().fields.get(attr).cloned() {
                    return Ok(val);
                }
                let class = Rc::clone(&inst_rc.borrow().class);
                if Self::find_method(&class, attr).is_some() {
                    return Ok(Value::BoundMethod {
                        receiver: Box::new(obj),
                        method: attr.to_string(),
                    });
                }
                Err(BambooError::new(
                    ErrorKind::LoiTenBien,
                    span.line,
                    span.col,
                    format!("Đối tượng lớp `{}` không có thuộc tính hay phương thức `{}`.", class.name, attr),
                    None,
                ))
            }
            Value::SuperProxy {
                ref parent_class, ..
            } => {
                if Self::find_method(parent_class, attr).is_some() {
                    Ok(Value::BoundMethod {
                        receiver: Box::new(obj),
                        method: attr.to_string(),
                    })
                } else {
                    Err(BambooError::new(
                        ErrorKind::LoiTenBien,
                        span.line,
                        span.col,
                        format!("Lớp cha `{}` không có phương thức `{}`.", parent_class.name, attr),
                        None,
                    ))
                }
            }
            Value::Sprite(ref sprite_rc) => {
                let sp = sprite_rc.borrow();
                match attr {
                    "x" => Ok(Value::Float(sp.x)),
                    "y" => Ok(Value::Float(sp.y)),
                    "rộng" => Ok(Value::Float(sp.width)),
                    "cao" => Ok(Value::Float(sp.height)),
                    "màu" => Ok(Value::String(sp.color.clone())),
                    "biểu_tượng" => Ok(Value::String(sp.icon.clone())),
                    "ẩn" => Ok(Value::Bool(sp.hidden)),
                    "tên" => Ok(Value::String(sp.name.clone())),
                    "di_chuyển" => Ok(Value::BoundMethod {
                        receiver: Box::new(Value::Sprite(Rc::clone(sprite_rc))),
                        method: "di_chuyển".to_string(),
                    }),
                    _ => Err(BambooError::new(
                        ErrorKind::LoiTenBien,
                        span.line,
                        span.col,
                        format!("NhânVật không có thuộc tính hay phương thức `{}`.", attr),
                        None,
                    )),
                }
            }
            Value::List(_) | Value::String(_) | Value::Dict(_) => Ok(Value::BoundMethod {
                receiver: Box::new(obj),
                method: attr.to_string(),
            }),
            other => Err(BambooError::new(
                ErrorKind::LoiKieuDuLieu,
                span.line,
                span.col,
                format!("Kiểu `{}` không hỗ trợ truy cập thuộc tính `{}`.", other.type_name(), attr),
                None,
            )),
        }
    }

    fn eval_index(&self, obj: Value, idx: Value, span: Span) -> Result<Value, BambooError> {
        match obj {
            Value::List(list_rc) => {
                let Value::Int(i) = idx else {
                    return Err(BambooError::new(
                        ErrorKind::LoiKieuDuLieu,
                        span.line,
                        span.col,
                        format!("Chỉ số danh sách phải là số nguyên, không phải `{}`.", idx.type_name()),
                        None,
                    ));
                };
                let list = list_rc.borrow();
                let len = list.len() as i64;
                let norm = if i < 0 { len + i } else { i };
                if norm < 0 || norm >= len {
                    return Err(BambooError::new(
                        ErrorKind::LoiChiSo,
                        span.line,
                        span.col,
                        format!("Chỉ số `{}` vượt quá phạm vi danh sách (độ dài {}).", i, len),
                        Some("Lưu ý: chỉ số bắt đầu từ `0` đến `độ_dài(ds) - 1`.".into()),
                    ));
                }
                Ok(list[norm as usize].clone())
            }
            Value::String(s) => {
                let Value::Int(i) = idx else {
                    return Err(BambooError::new(
                        ErrorKind::LoiKieuDuLieu,
                        span.line,
                        span.col,
                        format!("Chỉ số chuỗi phải là số nguyên, không phải `{}`.", idx.type_name()),
                        None,
                    ));
                };
                let chars: Vec<char> = s.chars().collect();
                let len = chars.len() as i64;
                let norm = if i < 0 { len + i } else { i };
                if norm < 0 || norm >= len {
                    return Err(BambooError::new(
                        ErrorKind::LoiChiSo,
                        span.line,
                        span.col,
                        format!("Chỉ số `{}` vượt quá độ dài chuỗi ({}).", i, len),
                        Some("Lưu ý: chỉ số ký tự bắt đầu từ `0`.".into()),
                    ));
                }
                Ok(Value::String(chars[norm as usize].to_string()))
            }
            Value::Dict(dict_rc) => dict_rc
                .borrow()
                .iter()
                .find(|(k, _)| k.eq_value(&idx))
                .map(|(_, v)| v.clone())
                .ok_or_else(|| {
                    BambooError::new(
                        ErrorKind::LoiChiSo,
                        span.line,
                        span.col,
                        format!("Không tìm thấy khóa `{}` trong từ điển.", idx.to_display_string()),
                        Some("Bạn có thể dùng `từ_điển.lấy(khóa, mặc_định)` để tránh lỗi khi thiếu khóa.".into()),
                    )
                }),
            other => Err(BambooError::new(
                ErrorKind::LoiKieuDuLieu,
                span.line,
                span.col,
                format!("Không thể truy cập chỉ số `[...]` trên kiểu `{}`.", other.type_name()),
                None,
            )),
        }
    }

    fn eval_slice(
        &self,
        obj: Value,
        start: Option<Value>,
        end: Option<Value>,
        step: Option<Value>,
        span: Span,
    ) -> Result<Value, BambooError> {
        let step_i = match step {
            None | Some(Value::Null) => 1i64,
            Some(Value::Int(s)) => {
                if s == 0 {
                    return Err(BambooError::new(
                        ErrorKind::LoiThucThi,
                        span.line,
                        span.col,
                        "Bước cắt đoạn không thể bằng 0.",
                        None,
                    ));
                }
                s
            }
            Some(other) => {
                return Err(BambooError::new(
                    ErrorKind::LoiKieuDuLieu,
                    span.line,
                    span.col,
                    format!("Bước cắt đoạn phải là số nguyên, không phải `{}`.", other.type_name()),
                    None,
                ))
            }
        };

        let parse_bound = |v: Option<Value>, name: &str| -> Result<Option<i64>, BambooError> {
            match v {
                None | Some(Value::Null) => Ok(None),
                Some(Value::Int(n)) => Ok(Some(n)),
                Some(other) => Err(BambooError::new(
                    ErrorKind::LoiKieuDuLieu,
                    span.line,
                    span.col,
                    format!("{} cắt đoạn phải là số nguyên, không phải `{}`.", name, other.type_name()),
                    None,
                )),
            }
        };

        let start_opt = parse_bound(start, "Điểm bắt đầu")?;
        let end_opt = parse_bound(end, "Điểm kết thúc")?;

        let collect_indices = |len: usize| -> Vec<usize> {
            let len_i = len as i64;
            let norm = |idx: i64| -> i64 {
                if idx < 0 {
                    (len_i + idx).max(if step_i > 0 { 0 } else { -1 })
                } else {
                    idx.min(if step_i > 0 { len_i } else { len_i - 1 })
                }
            };
            let s = match start_opt {
                Some(v) => norm(v),
                None => {
                    if step_i > 0 {
                        0
                    } else {
                        len_i - 1
                    }
                }
            };
            let e = match end_opt {
                Some(v) => norm(v),
                None => {
                    if step_i > 0 {
                        len_i
                    } else {
                        -1
                    }
                }
            };

            let mut idxs = Vec::new();
            let mut cur = s;
            if step_i > 0 {
                while cur < e {
                    if cur >= 0 && cur < len_i {
                        idxs.push(cur as usize);
                    }
                    cur += step_i;
                }
            } else {
                while cur > e {
                    if cur >= 0 && cur < len_i {
                        idxs.push(cur as usize);
                    }
                    cur += step_i;
                }
            }
            idxs
        };

        match obj {
            Value::List(list_rc) => {
                let list = list_rc.borrow();
                let idxs = collect_indices(list.len());
                let sliced = idxs.into_iter().map(|i| list[i].clone()).collect();
                Ok(Value::new_list(sliced))
            }
            Value::String(s) => {
                let chars: Vec<char> = s.chars().collect();
                let idxs = collect_indices(chars.len());
                let sliced: String = idxs.into_iter().map(|i| chars[i]).collect();
                Ok(Value::String(sliced))
            }
            other => Err(BambooError::new(
                ErrorKind::LoiKieuDuLieu,
                span.line,
                span.col,
                format!("Không thể cắt đoạn `[a:b]` trên kiểu `{}`.", other.type_name()),
                None,
            )),
        }
    }

    pub fn compare_values(
        &self,
        lhs: &Value,
        rhs: &Value,
        span: Span,
    ) -> Result<Ordering, BambooError> {
        match (lhs, rhs) {
            (Value::Int(a), Value::Int(b)) => Ok(a.cmp(b)),
            (Value::Float(a), Value::Float(b)) => Ok(a.total_cmp(b)),
            (Value::Int(a), Value::Float(b)) => Ok((*a as f64).total_cmp(b)),
            (Value::Float(a), Value::Int(b)) => Ok(a.total_cmp(&(*b as f64))),
            (Value::String(a), Value::String(b)) => Ok(a.cmp(b)),
            _ => Err(BambooError::new(
                ErrorKind::LoiKieuDuLieu,
                span.line,
                span.col,
                format!(
                    "Không thể so sánh thứ tự giữa `{}` và `{}`.",
                    lhs.type_name(),
                    rhs.type_name()
                ),
                Some("Chỉ có thể so sánh `<`, `>` giữa hai số hoặc hai chuỗi với nhau.".into()),
            )),
        }
    }

    fn eval_binary(
        &self,
        lhs: Value,
        op: BinaryOp,
        rhs: Value,
        span: Span,
    ) -> Result<Value, BambooError> {
        match op {
            BinaryOp::Add => match (lhs, rhs) {
                (Value::Int(a), Value::Int(b)) => Ok(Value::Int(a.wrapping_add(b))),
                (Value::Float(a), Value::Float(b)) => Ok(Value::Float(a + b)),
                (Value::Int(a), Value::Float(b)) => Ok(Value::Float((a as f64) + b)),
                (Value::Float(a), Value::Int(b)) => Ok(Value::Float(a + (b as f64))),
                (Value::String(a), Value::String(b)) => Ok(Value::String(format!("{}{}", a, b))),
                (Value::List(a), Value::List(b)) => {
                    let mut out = a.borrow().clone();
                    out.extend(b.borrow().iter().cloned());
                    Ok(Value::new_list(out))
                }
                (Value::String(_), Value::Int(_))
                | (Value::String(_), Value::Float(_))
                | (Value::Int(_), Value::String(_))
                | (Value::Float(_), Value::String(_)) => Err(BambooError::new(
                    ErrorKind::LoiKieuDuLieu,
                    span.line,
                    span.col,
                    "Không thể dùng dấu `+` để ghép chữ với số.",
                    Some("Hãy viết `\"... {biến}\"` hoặc dùng `chuỗi(số)` nhé!".into()),
                )),
                (l, r) => Err(BambooError::new(
                    ErrorKind::LoiKieuDuLieu,
                    span.line,
                    span.col,
                    format!("Không thể cộng kiểu `{}` với `{}`.", l.type_name(), r.type_name()),
                    None,
                )),
            },
            BinaryOp::Sub => match (lhs, rhs) {
                (Value::Int(a), Value::Int(b)) => Ok(Value::Int(a - b)),
                (Value::Float(a), Value::Float(b)) => Ok(Value::Float(a - b)),
                (Value::Int(a), Value::Float(b)) => Ok(Value::Float((a as f64) - b)),
                (Value::Float(a), Value::Int(b)) => Ok(Value::Float(a - (b as f64))),
                (l, r) => Err(BambooError::new(
                    ErrorKind::LoiKieuDuLieu,
                    span.line,
                    span.col,
                    format!("Không thể trừ kiểu `{}` cho `{}`.", l.type_name(), r.type_name()),
                    None,
                )),
            },
            BinaryOp::Mul => match (lhs, rhs) {
                (Value::Int(a), Value::Int(b)) => Ok(Value::Int(a * b)),
                (Value::Float(a), Value::Float(b)) => Ok(Value::Float(a * b)),
                (Value::Int(a), Value::Float(b)) => Ok(Value::Float((a as f64) * b)),
                (Value::Float(a), Value::Int(b)) => Ok(Value::Float(a * (b as f64))),
                (Value::String(s), Value::Int(n)) | (Value::Int(n), Value::String(s)) => {
                    Ok(Value::String(s.repeat(n.max(0) as usize)))
                }
                (Value::List(l), Value::Int(n)) | (Value::Int(n), Value::List(l)) => {
                    let src = l.borrow();
                    let mut out = Vec::new();
                    for _ in 0..n.max(0) {
                        out.extend(src.iter().cloned());
                    }
                    Ok(Value::new_list(out))
                }
                (l, r) => Err(BambooError::new(
                    ErrorKind::LoiKieuDuLieu,
                    span.line,
                    span.col,
                    format!("Không thể nhân kiểu `{}` với `{}`.", l.type_name(), r.type_name()),
                    None,
                )),
            },
            BinaryOp::Div => {
                let (a, b) = match (&lhs, &rhs) {
                    (Value::Int(a), Value::Int(b)) => (*a as f64, *b as f64),
                    (Value::Float(a), Value::Float(b)) => (*a, *b),
                    (Value::Int(a), Value::Float(b)) => (*a as f64, *b),
                    (Value::Float(a), Value::Int(b)) => (*a, *b as f64),
                    _ => {
                        return Err(BambooError::new(
                            ErrorKind::LoiKieuDuLieu,
                            span.line,
                            span.col,
                            format!("Không thể chia kiểu `{}` cho `{}`.", lhs.type_name(), rhs.type_name()),
                            None,
                        ))
                    }
                };
                if b == 0.0 {
                    return Err(BambooError::new(
                        ErrorKind::LoiChiaChoKhong,
                        span.line,
                        span.col,
                        "Không thể chia cho 0.",
                        Some("Hãy kiểm tra lại mẫu số để đảm bảo khác 0 nhé!".into()),
                    ));
                }
                Ok(Value::Float(a / b))
            }
            BinaryOp::FloorDiv => match (lhs, rhs) {
                (Value::Int(a), Value::Int(b)) => {
                    if b == 0 {
                        return Err(BambooError::new(
                            ErrorKind::LoiChiaChoKhong,
                            span.line,
                            span.col,
                            "Không thể chia lấy nguyên cho 0.",
                            Some("Hãy kiểm tra lại mẫu số để đảm bảo khác 0 nhé!".into()),
                        ));
                    }
                    Ok(Value::Int(a.div_euclid(b)))
                }
                (Value::Float(a), Value::Float(b)) => {
                    if b == 0.0 {
                        return Err(BambooError::new(
                            ErrorKind::LoiChiaChoKhong,
                            span.line,
                            span.col,
                            "Không thể chia lấy nguyên cho 0.",
                            None,
                        ));
                    }
                    Ok(Value::Float((a / b).floor()))
                }
                (Value::Int(a), Value::Float(b)) => {
                    if b == 0.0 {
                        return Err(BambooError::new(
                            ErrorKind::LoiChiaChoKhong,
                            span.line,
                            span.col,
                            "Không thể chia lấy nguyên cho 0.",
                            None,
                        ));
                    }
                    Ok(Value::Float(((a as f64) / b).floor()))
                }
                (Value::Float(a), Value::Int(b)) => {
                    if b == 0 {
                        return Err(BambooError::new(
                            ErrorKind::LoiChiaChoKhong,
                            span.line,
                            span.col,
                            "Không thể chia lấy nguyên cho 0.",
                            None,
                        ));
                    }
                    Ok(Value::Float((a / (b as f64)).floor()))
                }
                (l, r) => Err(BambooError::new(
                    ErrorKind::LoiKieuDuLieu,
                    span.line,
                    span.col,
                    format!("Không thể chia lấy nguyên kiểu `{}` cho `{}`.", l.type_name(), r.type_name()),
                    None,
                )),
            },
            BinaryOp::Mod => match (lhs, rhs) {
                (Value::Int(a), Value::Int(b)) => {
                    if b == 0 {
                        return Err(BambooError::new(
                            ErrorKind::LoiChiaChoKhong,
                            span.line,
                            span.col,
                            "Không thể chia lấy dư cho 0.",
                            Some("Hãy kiểm tra lại mẫu số để đảm bảo khác 0 nhé!".into()),
                        ));
                    }
                    Ok(Value::Int(a.rem_euclid(b)))
                }
                (Value::Float(a), Value::Float(b)) => {
                    if b == 0.0 {
                        return Err(BambooError::new(
                            ErrorKind::LoiChiaChoKhong,
                            span.line,
                            span.col,
                            "Không thể chia lấy dư cho 0.",
                            None,
                        ));
                    }
                    Ok(Value::Float(a.rem_euclid(b)))
                }
                (l, r) => Err(BambooError::new(
                    ErrorKind::LoiKieuDuLieu,
                    span.line,
                    span.col,
                    format!("Không thể chia lấy dư kiểu `{}` cho `{}`.", l.type_name(), r.type_name()),
                    None,
                )),
            },
            BinaryOp::Pow => match (lhs, rhs) {
                (Value::Int(a), Value::Int(b)) if b >= 0 => {
                    Ok(Value::Int(a.pow(b as u32)))
                }
                (Value::Int(a), Value::Int(b)) => Ok(Value::Float((a as f64).powf(b as f64))),
                (Value::Float(a), Value::Float(b)) => Ok(Value::Float(a.powf(b))),
                (Value::Int(a), Value::Float(b)) => Ok(Value::Float((a as f64).powf(b))),
                (Value::Float(a), Value::Int(b)) => Ok(Value::Float(a.powf(b as f64))),
                (l, r) => Err(BambooError::new(
                    ErrorKind::LoiKieuDuLieu,
                    span.line,
                    span.col,
                    format!("Không thể tính lũy thừa giữa `{}` và `{}`.", l.type_name(), r.type_name()),
                    None,
                )),
            },
            BinaryOp::Eq => Ok(Value::Bool(lhs.eq_value(&rhs))),
            BinaryOp::NotEq => Ok(Value::Bool(!lhs.eq_value(&rhs))),
            BinaryOp::Lt => Ok(Value::Bool(
                self.compare_values(&lhs, &rhs, span)? == Ordering::Less,
            )),
            BinaryOp::LtEq => Ok(Value::Bool(
                self.compare_values(&lhs, &rhs, span)? != Ordering::Greater,
            )),
            BinaryOp::Gt => Ok(Value::Bool(
                self.compare_values(&lhs, &rhs, span)? == Ordering::Greater,
            )),
            BinaryOp::GtEq => Ok(Value::Bool(
                self.compare_values(&lhs, &rhs, span)? != Ordering::Less,
            )),
            BinaryOp::In | BinaryOp::NotIn => {
                let negate = op == BinaryOp::NotIn;
                let found = match rhs {
                    Value::List(l) => l.borrow().iter().any(|x| x.eq_value(&lhs)),
                    Value::String(s) => {
                        let Value::String(sub) = lhs else {
                            return Err(BambooError::new(
                                ErrorKind::LoiKieuDuLieu,
                                span.line,
                                span.col,
                                format!("Toán tử `trong` với Chuỗi cần vế trái là Chuỗi, không phải `{}`.", lhs.type_name()),
                                None,
                            ));
                        };
                        s.contains(&sub)
                    }
                    Value::Dict(d) => d.borrow().iter().any(|(k, _)| k.eq_value(&lhs)),
                    other => {
                        return Err(BambooError::new(
                            ErrorKind::LoiKieuDuLieu,
                            span.line,
                            span.col,
                            format!("Không thể kiểm tra `trong` với kiểu `{}`.", other.type_name()),
                            None,
                        ))
                    }
                };
                Ok(Value::Bool(if negate { !found } else { found }))
            }
            BinaryOp::And | BinaryOp::Or => unreachable!("short-circuited in eval_expr"),
        }
    }
}

/// Hàm tiện ích chạy nhanh một đoạn mã nguồn Bamboo Script.
pub fn run(source: &str, inputs: Vec<String>, max_steps: usize) -> Result<RunResult, BambooError> {
    let program = parse(source)?;
    let mut interp = Interpreter::new(inputs, max_steps);
    interp.execute_program(&program)
}

/// Chạy một phiên tương tác hoặc ghi lại trace từng bước.
pub fn run_session(
    source: &str,
    inputs: Vec<String>,
    seed: Option<u64>,
    max_steps: usize,
    interactive_input: bool,
    record_trace: bool,
) -> RunSessionResult {
    let program = match parse(source) {
        Ok(p) => p,
        Err(err) => {
            return RunSessionResult {
                status: RunStatus::Error(err),
                stdout: Vec::new(),
                draw_commands: Vec::new(),
                charts: Vec::new(),
                sounds: Vec::new(),
                trace: Vec::new(),
                steps: 0,
            };
        }
    };
    let mut interp = Interpreter::new(inputs, max_steps);
    if let Some(s) = seed {
        interp.set_seed(s);
    }
    interp.interactive_input = interactive_input;
    interp.record_trace = record_trace;
    interp.execute_session(&program)
}
