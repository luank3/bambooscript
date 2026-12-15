//! Định nghĩa cây cú pháp trừu tượng (AST) cho Bamboo Script.

use crate::error::Span;

/// Chương trình Bamboo Script gồm danh sách các câu lệnh ở cấp cao nhất.
#[derive(Debug, Clone, PartialEq)]
pub struct Program {
    pub statements: Vec<Stmt>,
}

/// Câu lệnh kèm vị trí mã nguồn.
#[derive(Debug, Clone, PartialEq)]
pub struct Stmt {
    pub kind: StmtKind,
    pub span: Span,
}

impl Stmt {
    pub fn new(kind: StmtKind, span: Span) -> Self {
        Self { kind, span }
    }
}

/// Tham số hàm (hỗ trợ giá trị mặc định và `*args`).
#[derive(Debug, Clone, PartialEq)]
pub struct Param {
    pub name: String,
    pub default: Option<Expr>,
    pub is_vararg: bool,
    pub span: Span,
}

/// Mục tiêu gán giá trị.
#[derive(Debug, Clone, PartialEq)]
pub enum AssignTarget {
    /// Gán cho biến: `x = 1`
    Ident(String),
    /// Gán cho phần tử danh sách/từ điển: `ds[0] = 1`
    Index { object: Expr, index: Expr },
    /// Gán cho thuộc tính đối tượng: `đối_tượng.tên = "An"`
    Attr { object: Expr, attr: String },
}

/// Toán tử gán kết hợp.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AssignOp {
    Assign,
    AddAssign,
    SubAssign,
    MulAssign,
    DivAssign,
    FloorDivAssign,
}

/// Nhánh `hoặc_nếu` trong câu lệnh điều kiện.
#[derive(Debug, Clone, PartialEq)]
pub struct ElifBranch {
    pub condition: Expr,
    pub body: Vec<Stmt>,
    pub span: Span,
}

/// Các loại câu lệnh trong Bamboo Script.
#[derive(Debug, Clone, PartialEq)]
pub enum StmtKind {
    /// Biểu thức đứng độc lập (ví dụ gọi hàm `hiện("Xin chào")`)
    Expr(Expr),
    /// Gán giá trị (`x = 5`, `x += 1`, `ds[0] = 2`, `a.b = 3`)
    Assign {
        target: AssignTarget,
        op: AssignOp,
        value: Expr,
    },
    /// `nếu ...:` / `hoặc_nếu ...:` / `không_thì:`
    If {
        condition: Expr,
        then_body: Vec<Stmt>,
        elif_branches: Vec<ElifBranch>,
        else_body: Option<Vec<Stmt>>,
    },
    /// `lặp N lần:`
    Repeat {
        count: Expr,
        body: Vec<Stmt>,
    },
    /// `khi <điều_kiện>:`
    While {
        condition: Expr,
        body: Vec<Stmt>,
    },
    /// `mỗi <biến> trong <tập_hợp>:`
    ForEach {
        var: String,
        iterable: Expr,
        body: Vec<Stmt>,
    },
    /// `dừng`
    Break,
    /// `bỏ_qua`
    Continue,
    /// `trả_về [biểu_thức]`
    Return(Option<Expr>),
    /// `hàm <tên>(<tham_số>):`
    FuncDef {
        name: String,
        params: Vec<Param>,
        body: Vec<Stmt>,
    },
    /// `lớp <tên>[(<lớp_cha>)]:`
    ClassDef {
        name: String,
        parent: Option<String>,
        body: Vec<Stmt>,
    },
    /// `sử_dụng <thư_viện>`
    Import {
        module: String,
    },
    /// `từ <thư_viện> sử_dụng <tên1>, <tên2>`
    FromImport {
        module: String,
        names: Vec<String>,
    },
    /// `thử:` ... `nếu_lỗi [biến]:` ...
    TryCatch {
        try_body: Vec<Stmt>,
        error_var: Option<String>,
        catch_body: Vec<Stmt>,
    },
}

/// Biểu thức kèm vị trí mã nguồn.
#[derive(Debug, Clone, PartialEq)]
pub struct Expr {
    pub kind: ExprKind,
    pub span: Span,
}

impl Expr {
    pub fn new(kind: ExprKind, span: Span) -> Self {
        Self { kind, span }
    }
}

/// Thành phần của chuỗi nội suy.
#[derive(Debug, Clone, PartialEq)]
pub enum InterpolatedPart {
    Literal(String),
    Expr(Expr),
}

/// Đối số khi gọi hàm (vị trí hoặc theo tên `tên=giá_trị`).
#[derive(Debug, Clone, PartialEq)]
pub struct CallArg {
    pub name: Option<String>,
    pub value: Expr,
    pub span: Span,
}

/// Toán tử một ngôi.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum UnaryOp {
    Neg,
    Pos,
    Not,
}

/// Toán tử hai ngôi.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BinaryOp {
    Add,
    Sub,
    Mul,
    Div,
    FloorDiv,
    Mod,
    Pow,
    Eq,
    NotEq,
    Lt,
    LtEq,
    Gt,
    GtEq,
    In,
    NotIn,
    And,
    Or,
}

/// Các loại biểu thức trong Bamboo Script.
#[derive(Debug, Clone, PartialEq)]
pub enum ExprKind {
    Int(i64),
    Float(f64),
    Bool(bool),
    Null,
    String(String),
    InterpolatedString(Vec<InterpolatedPart>),
    Ident(String),
    List(Vec<Expr>),
    Dict(Vec<(Expr, Expr)>),
    Unary {
        op: UnaryOp,
        expr: Box<Expr>,
    },
    Binary {
        left: Box<Expr>,
        op: BinaryOp,
        right: Box<Expr>,
    },
    Call {
        callee: Box<Expr>,
        args: Vec<CallArg>,
    },
    Index {
        object: Box<Expr>,
        index: Box<Expr>,
    },
    Slice {
        object: Box<Expr>,
        start: Option<Box<Expr>>,
        end: Option<Box<Expr>>,
        step: Option<Box<Expr>>,
    },
    Attr {
        object: Box<Expr>,
        attr: String,
    },
}
