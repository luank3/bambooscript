//! Bộ chuyển đổi AST Bamboo Script sang mã Python 3 chuẩn xác 1-1.

use std::collections::{BTreeSet, HashMap};

use crate::ast::{
    AssignOp, AssignTarget, BinaryOp, CallArg, Expr, ExprKind, InterpolatedPart, Param, Program,
    Stmt, StmtKind, UnaryOp,
};
use crate::error::BambooError;
use crate::parser::parse;

struct Transpiler {
    imports: BTreeSet<String>,
    from_aliases: HashMap<String, String>,
    lines: Vec<String>,
    indent: usize,
}

impl Transpiler {
    fn new() -> Self {
        Self {
            imports: BTreeSet::new(),
            from_aliases: HashMap::new(),
            lines: Vec::new(),
            indent: 0,
        }
    }

    fn push_line(&mut self, line: impl AsRef<str>) {
        let pad = "    ".repeat(self.indent);
        self.lines.push(format!("{}{}", pad, line.as_ref()));
    }

    fn transpile_program(&mut self, program: &Program) -> String {
        for stmt in &program.statements {
            self.emit_stmt(stmt);
        }
        let mut out = String::new();
        if !self.imports.is_empty() {
            for imp in &self.imports {
                out.push_str(imp);
                out.push('\n');
            }
            out.push('\n');
        }
        out.push_str(&self.lines.join("\n"));
        if !out.is_empty() && !out.ends_with('\n') {
            out.push('\n');
        }
        out
    }

    fn emit_block(&mut self, stmts: &[Stmt]) {
        self.indent += 1;
        if stmts.is_empty() {
            self.push_line("pass");
        } else {
            for s in stmts {
                self.emit_stmt(s);
            }
        }
        self.indent -= 1;
    }

    fn emit_stmt(&mut self, stmt: &Stmt) {
        match &stmt.kind {
            StmtKind::Expr(expr) => {
                let s = self.emit_expr(expr);
                self.push_line(s);
            }
            StmtKind::Assign { target, op, value } => {
                let t = match target {
                    AssignTarget::Ident(n) => self.map_ident(n),
                    AssignTarget::Index { object, index } => {
                        format!("{}[{}]", self.emit_expr(object), self.emit_expr(index))
                    }
                    AssignTarget::Attr { object, attr } => {
                        format!("{}.{}", self.emit_expr(object), attr)
                    }
                };
                let op_str = match op {
                    AssignOp::Assign => "=",
                    AssignOp::AddAssign => "+=",
                    AssignOp::SubAssign => "-=",
                    AssignOp::MulAssign => "*=",
                    AssignOp::DivAssign => "/=",
                    AssignOp::FloorDivAssign => "//=",
                };
                let v = self.emit_expr(value);
                self.push_line(format!("{} {} {}", t, op_str, v));
            }
            StmtKind::If {
                condition,
                then_body,
                elif_branches,
                else_body,
            } => {
                let c = self.emit_expr(condition);
                self.push_line(format!("if {}:", c));
                self.emit_block(then_body);
                for branch in elif_branches {
                    let ec = self.emit_expr(&branch.condition);
                    self.push_line(format!("elif {}:", ec));
                    self.emit_block(&branch.body);
                }
                if let Some(eb) = else_body {
                    self.push_line("else:");
                    self.emit_block(eb);
                }
            }
            StmtKind::Repeat { count, body } => {
                let c = self.emit_expr(count);
                self.push_line(format!("for _ in range({}):", c));
                self.emit_block(body);
            }
            StmtKind::While { condition, body } => {
                let c = self.emit_expr(condition);
                self.push_line(format!("while {}:", c));
                self.emit_block(body);
            }
            StmtKind::ForEach {
                var,
                iterable,
                body,
            } => {
                let v = self.map_ident(var);
                let it = self.emit_expr(iterable);
                self.push_line(format!("for {} in {}:", v, it));
                self.emit_block(body);
            }
            StmtKind::Break => self.push_line("break"),
            StmtKind::Continue => self.push_line("continue"),
            StmtKind::Return(val) => match val {
                Some(e) => {
                    let s = self.emit_expr(e);
                    self.push_line(format!("return {}", s));
                }
                None => self.push_line("return"),
            },
            StmtKind::FuncDef { name, params, body } => {
                let py_name = if name == "khởi_tạo" {
                    "__init__".to_string()
                } else {
                    name.clone()
                };
                let params_str = self.emit_params(params);
                self.push_line(format!("def {}({}):", py_name, params_str));
                self.emit_block(body);
            }
            StmtKind::ClassDef { name, parent, body } => {
                if let Some(p) = parent {
                    self.push_line(format!("class {}({}):", name, p));
                } else {
                    self.push_line(format!("class {}:", name));
                }
                self.emit_block(body);
            }
            StmtKind::Import { module } => match module.as_str() {
                "bút_vẽ" | "BútVẽ" => {
                    self.imports.insert("import turtle".into());
                }
                "toán" | "Toán" => {
                    self.imports.insert("import math".into());
                    self.imports.insert("import statistics".into());
                }
                "biểu_đồ" | "BiểuĐồ" => {
                    self.imports.insert("import matplotlib.pyplot as plt".into());
                }
                "âm_thanh" | "ÂmThanh" => {
                    self.imports.insert("# Thư viện âm thanh Bamboo".into());
                }
                "trò_chơi" | "TròChơi" => {
                    self.imports.insert("# Thư viện trò chơi 2D Bamboo".into());
                }
                other => {
                    self.imports.insert(format!("import {}", other));
                }
            },
            StmtKind::FromImport { module, names } => match module.as_str() {
                "toán" | "Toán" => {
                    self.imports.insert("import math".into());
                    self.imports.insert("import statistics".into());
                    if names.len() == 1 && names[0] == "*" {
                        for n in [
                            "căn",
                            "lũy_thừa",
                            "trị_tuyệt_đối",
                            "làm_tròn",
                            "sin",
                            "cos",
                            "PI",
                            "trung_bình",
                            "trung_vị",
                        ] {
                            self.from_aliases
                                .insert(n.to_string(), Self::map_toan_member(n));
                        }
                    } else {
                        for n in names {
                            self.from_aliases
                                .insert(n.clone(), Self::map_toan_member(n));
                        }
                    }
                }
                "bút_vẽ" | "BútVẽ" => {
                    self.imports.insert("import turtle".into());
                    for n in names {
                        self.from_aliases
                            .insert(n.clone(), Self::map_but_ve_member(n));
                    }
                }
                "biểu_đồ" | "BiểuĐồ" => {
                    self.imports.insert("import matplotlib.pyplot as plt".into());
                    for n in names {
                        self.from_aliases
                            .insert(n.clone(), Self::map_bieu_do_member(n));
                    }
                }
                other => {
                    self.imports
                        .insert(format!("from {} import {}", other, names.join(", ")));
                }
            },
            StmtKind::TryCatch {
                try_body,
                error_var,
                catch_body,
            } => {
                self.push_line("try:");
                self.emit_block(try_body);
                if let Some(ev) = error_var {
                    self.push_line(format!("except Exception as {}:", ev));
                } else {
                    self.push_line("except Exception:");
                }
                self.emit_block(catch_body);
            }
        }
    }

    fn emit_params(&mut self, params: &[Param]) -> String {
        params
            .iter()
            .map(|p| {
                let mut s = String::new();
                if p.is_vararg {
                    s.push('*');
                }
                s.push_str(&self.map_ident(&p.name));
                if let Some(ref def) = p.default {
                    s.push('=');
                    s.push_str(&self.emit_expr(def));
                }
                s
            })
            .collect::<Vec<_>>()
            .join(", ")
    }

    fn map_ident(&self, name: &str) -> String {
        if let Some(alias) = self.from_aliases.get(name) {
            return alias.clone();
        }
        match name {
            "đối_tượng" => "self".to_string(),
            "khởi_tạo" => "__init__".to_string(),
            "kế_thừa" => "super".to_string(),
            "hiện" => "print".to_string(),
            "nhập" => "input".to_string(),
            "số_nguyên" => "int".to_string(),
            "số_thực" => "float".to_string(),
            "chuỗi" => "str".to_string(),
            "logic" => "bool".to_string(),
            "độ_dài" => "len".to_string(),
            "tổng" => "sum".to_string(),
            "lớn_nhất" => "max".to_string(),
            "nhỏ_nhất" => "min".to_string(),
            "kiểu" => "type".to_string(),
            _ => name.to_string(),
        }
    }

    fn map_toan_member(attr: &str) -> String {
        match attr {
            "căn" => "math.sqrt".to_string(),
            "lũy_thừa" => "math.pow".to_string(),
            "trị_tuyệt_đối" => "abs".to_string(),
            "làm_tròn" => "round".to_string(),
            "sin" => "math.sin".to_string(),
            "cos" => "math.cos".to_string(),
            "PI" => "math.pi".to_string(),
            "trung_bình" => "statistics.mean".to_string(),
            "trung_vị" => "statistics.median".to_string(),
            other => format!("math.{}", other),
        }
    }

    fn map_but_ve_member(attr: &str) -> String {
        match attr {
            "đi" => "turtle.forward".to_string(),
            "lùi" => "turtle.backward".to_string(),
            "trái" => "turtle.left".to_string(),
            "phải" => "turtle.right".to_string(),
            "tròn" => "turtle.circle".to_string(),
            "đến" => "turtle.goto".to_string(),
            "màu" => "turtle.pencolor".to_string(),
            "nét" => "turtle.pensize".to_string(),
            "nhấc" => "turtle.penup".to_string(),
            "hạ" => "turtle.pendown".to_string(),
            "tô_màu" => "turtle.fillcolor".to_string(),
            "xóa_hết" => "turtle.clear".to_string(),
            other => format!("turtle.{}", other),
        }
    }

    fn map_bieu_do_member(attr: &str) -> String {
        match attr {
            "vẽ_cột" => "plt.bar".to_string(),
            "vẽ_đường" => "plt.plot".to_string(),
            "vẽ_tròn" => "plt.pie".to_string(),
            other => format!("plt.{}", other),
        }
    }

    fn map_method_name(method: &str) -> &str {
        match method {
            // Danh sách
            "thêm" => "append",
            "chèn" => "insert",
            "xóa" => "remove",
            "lấy_cuối" => "pop",
            "sắp_xếp" => "sort",
            "đảo_ngược" => "reverse",
            "đếm" => "count",
            "vị_trí" => "index",
            // Chuỗi
            "chữ_hoa" => "upper",
            "chữ_thường" => "lower",
            "cắt_trống" => "strip",
            "tách" => "split",
            "thay" => "replace",
            // Từ điển
            "khóa" => "keys",
            "giá_trị" => "values",
            "lấy" => "get",
            // Lớp / OOP
            "khởi_tạo" => "__init__",
            // TròChơi
            "di_chuyển" => "move",
            other => other,
        }
    }

    fn escape_py_string(s: &str, double_braces: bool) -> String {
        let mut out = String::with_capacity(s.len());
        for c in s.chars() {
            match c {
                '\\' => out.push_str("\\\\"),
                '"' => out.push_str("\\\""),
                '\n' => out.push_str("\\n"),
                '\r' => out.push_str("\\r"),
                '\t' => out.push_str("\\t"),
                '{' if double_braces => out.push_str("{{"),
                '}' if double_braces => out.push_str("}}"),
                other => out.push(other),
            }
        }
        out
    }

    fn emit_args(&mut self, args: &[CallArg]) -> String {
        args.iter()
            .map(|a| {
                let v = self.emit_expr(&a.value);
                if let Some(ref name) = a.name {
                    let py_kw = match name.as_str() {
                        "chữ_số" => "ndigits",
                        other => other,
                    };
                    format!("{}={}", py_kw, v)
                } else {
                    v
                }
            })
            .collect::<Vec<_>>()
            .join(", ")
    }

    fn emit_expr(&mut self, expr: &Expr) -> String {
        match &expr.kind {
            ExprKind::Int(n) => n.to_string(),
            ExprKind::Float(f) => {
                if f.is_finite() && f.fract() == 0.0 {
                    format!("{:.1}", f)
                } else {
                    f.to_string()
                }
            }
            ExprKind::Bool(true) => "True".to_string(),
            ExprKind::Bool(false) => "False".to_string(),
            ExprKind::Null => "None".to_string(),
            ExprKind::String(s) => format!("\"{}\"", Self::escape_py_string(s, false)),
            ExprKind::InterpolatedString(parts) => {
                let mut out = String::from("f\"");
                for p in parts {
                    match p {
                        InterpolatedPart::Literal(lit) => {
                            out.push_str(&Self::escape_py_string(lit, true));
                        }
                        InterpolatedPart::Expr(sub) => {
                            out.push('{');
                            out.push_str(&self.emit_expr(sub));
                            out.push('}');
                        }
                    }
                }
                out.push('"');
                out
            }
            ExprKind::Ident(name) => self.map_ident(name),
            ExprKind::List(items) => {
                let inner = items
                    .iter()
                    .map(|e| self.emit_expr(e))
                    .collect::<Vec<_>>()
                    .join(", ");
                format!("[{}]", inner)
            }
            ExprKind::Dict(entries) => {
                let inner = entries
                    .iter()
                    .map(|(k, v)| format!("{}: {}", self.emit_expr(k), self.emit_expr(v)))
                    .collect::<Vec<_>>()
                    .join(", ");
                format!("{{{}}}", inner)
            }
            ExprKind::Unary { op, expr: inner } => {
                let s = self.emit_expr_paren_if_needed(inner, true);
                match op {
                    UnaryOp::Neg => format!("-{}", s),
                    UnaryOp::Pos => format!("+{}", s),
                    UnaryOp::Not => format!("not {}", s),
                }
            }
            ExprKind::Binary { left, op, right } => {
                let op_str = match op {
                    BinaryOp::Add => "+",
                    BinaryOp::Sub => "-",
                    BinaryOp::Mul => "*",
                    BinaryOp::Div => "/",
                    BinaryOp::FloorDiv => "//",
                    BinaryOp::Mod => "%",
                    BinaryOp::Pow => "**",
                    BinaryOp::Eq => "==",
                    BinaryOp::NotEq => "!=",
                    BinaryOp::Lt => "<",
                    BinaryOp::LtEq => "<=",
                    BinaryOp::Gt => ">",
                    BinaryOp::GtEq => ">=",
                    BinaryOp::In => "in",
                    BinaryOp::NotIn => "not in",
                    BinaryOp::And => "and",
                    BinaryOp::Or => "or",
                };
                let l = self.emit_expr_paren_if_needed(left, false);
                let r = self.emit_expr_paren_if_needed(right, false);
                format!("{} {} {}", l, op_str, r)
            }
            ExprKind::Call { callee, args } => {
                // Xử lý đặc biệt cho `dãy_số`, `ngẫu_nhiên`, `BútVẽ.*`, `Toán.*`, `BiểuĐồ.*`
                if let ExprKind::Ident(name) = &callee.kind {
                    if name == "dãy_số" {
                        let args_str = self.emit_args(args);
                        return format!("list(range({}))", args_str);
                    }
                    if name == "ngẫu_nhiên" {
                        self.imports.insert("import random".into());
                        let args_str = self.emit_args(args);
                        return format!("random.randint({})", args_str);
                    }
                }
                let callee_str = self.emit_expr(callee);
                let args_str = self.emit_args(args);
                format!("{}({})", callee_str, args_str)
            }
            ExprKind::Index { object, index } => {
                format!("{}[{}]", self.emit_expr(object), self.emit_expr(index))
            }
            ExprKind::Slice {
                object,
                start,
                end,
                step,
            } => {
                let obj = self.emit_expr(object);
                let s = start
                    .as_ref()
                    .map(|e| self.emit_expr(e))
                    .unwrap_or_default();
                let e = end.as_ref().map(|e| self.emit_expr(e)).unwrap_or_default();
                if let Some(st) = step {
                    format!("{}[{}:{}:{}]", obj, s, e, self.emit_expr(st))
                } else {
                    format!("{}[{}:{}]", obj, s, e)
                }
            }
            ExprKind::Attr { object, attr } => {
                if let ExprKind::Ident(mod_name) = &object.kind {
                    match mod_name.as_str() {
                        "toán" | "Toán" => {
                            self.imports.insert("import math".into());
                            self.imports.insert("import statistics".into());
                            return Self::map_toan_member(attr);
                        }
                        "bút_vẽ" | "BútVẽ" => {
                            self.imports.insert("import turtle".into());
                            return Self::map_but_ve_member(attr);
                        }
                        "biểu_đồ" | "BiểuĐồ" => {
                            self.imports.insert("import matplotlib.pyplot as plt".into());
                            return Self::map_bieu_do_member(attr);
                        }
                        _ => {}
                    }
                }
                format!("{}.{}", self.emit_expr(object), Self::map_method_name(attr))
            }
        }
    }

    fn emit_expr_paren_if_needed(&mut self, expr: &Expr, for_unary: bool) -> String {
        let s = self.emit_expr(expr);
        match &expr.kind {
            ExprKind::Binary { .. } => format!("({})", s),
            ExprKind::Unary { .. } if for_unary => format!("({})", s),
            _ => s,
        }
    }
}

/// Chuyển đổi mã nguồn Bamboo Script sang mã Python 3.
pub fn to_python(source: &str) -> Result<String, BambooError> {
    let program = parse(source)?;
    let mut transpiler = Transpiler::new();
    Ok(transpiler.transpile_program(&program))
}
