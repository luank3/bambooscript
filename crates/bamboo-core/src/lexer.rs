//! Bộ tách từ (Lexer) hỗ trợ Unicode tiếng Việt, thụt lề INDENT/DEDENT và nội suy chuỗi.

use crate::error::{BambooError, Span};

/// Thành phần của chuỗi nội suy ở tầng Lexer.
#[derive(Debug, Clone, PartialEq)]
pub enum StringFragment {
    Literal(String),
    Expr {
        source: String,
        line: usize,
        col: usize,
    },
}

/// Các loại Token của Bamboo Script.
#[derive(Debug, Clone, PartialEq)]
pub enum TokenKind {
    // Giá trị
    Int(i64),
    Float(f64),
    String(String),
    InterpolatedString(Vec<StringFragment>),

    // Định danh & Từ khóa
    Ident(String),
    Dung,     // đúng
    Sai,      // sai
    Rong,     // rỗng
    Va,       // và
    Hoac,     // hoặc
    Khong,    // không
    Trong,    // trong
    Neu,      // nếu
    HoacNeu,  // hoặc_nếu
    KhongThi, // không_thì
    Lap,      // lặp
    Lan,      // lần
    Khi,      // khi
    Moi,      // mỗi
    DungLai,  // dừng
    BoQua,    // bỏ_qua
    TraVe,    // trả_về
    Ham,      // hàm
    Lop,      // lớp
    SuDung,   // sử_dụng
    Tu,       // từ
    Thu,      // thử
    NeuLoi,   // nếu_lỗi

    // Toán tử
    Plus,          // +
    Minus,         // -
    Star,          // *
    Slash,         // /
    DoubleSlash,   // //
    Percent,       // %
    DoubleStar,    // **
    Eq,            // =
    PlusEq,        // +=
    MinusEq,       // -=
    StarEq,        // *=
    SlashEq,       // /=
    DoubleSlashEq, // //=
    EqEq,          // ==
    NotEq,         // !=
    Lt,            // <
    LtEq,          // <=
    Gt,            // >
    GtEq,          // >=

    // Dấu phân cách
    LParen,   // (
    RParen,   // )
    LBracket, // [
    RBracket, // ]
    LBrace,   // {
    RBrace,   // }
    Comma,    // ,
    Colon,    // :
    Dot,      // .

    // Cấu trúc khối & dòng
    Newline,
    Indent,
    Dedent,
    Eof,
}

impl TokenKind {
    /// Mô tả ngắn bằng tiếng Việt phục vụ thông báo lỗi.
    pub fn display_name(&self) -> &'static str {
        match self {
            TokenKind::Int(_) => "số nguyên",
            TokenKind::Float(_) => "số thực",
            TokenKind::String(_) | TokenKind::InterpolatedString(_) => "chuỗi",
            TokenKind::Ident(_) => "tên định danh",
            TokenKind::Dung => "`đúng`",
            TokenKind::Sai => "`sai`",
            TokenKind::Rong => "`rỗng`",
            TokenKind::Va => "`và`",
            TokenKind::Hoac => "`hoặc`",
            TokenKind::Khong => "`không`",
            TokenKind::Trong => "`trong`",
            TokenKind::Neu => "`nếu`",
            TokenKind::HoacNeu => "`hoặc_nếu`",
            TokenKind::KhongThi => "`không_thì`",
            TokenKind::Lap => "`lặp`",
            TokenKind::Lan => "`lần`",
            TokenKind::Khi => "`khi`",
            TokenKind::Moi => "`mỗi`",
            TokenKind::DungLai => "`dừng`",
            TokenKind::BoQua => "`bỏ_qua`",
            TokenKind::TraVe => "`trả_về`",
            TokenKind::Ham => "`hàm`",
            TokenKind::Lop => "`lớp`",
            TokenKind::SuDung => "`sử_dụng`",
            TokenKind::Tu => "`từ`",
            TokenKind::Thu => "`thử`",
            TokenKind::NeuLoi => "`nếu_lỗi`",
            TokenKind::Plus => "`+`",
            TokenKind::Minus => "`-`",
            TokenKind::Star => "`*`",
            TokenKind::Slash => "`/`",
            TokenKind::DoubleSlash => "`//`",
            TokenKind::Percent => "`%`",
            TokenKind::DoubleStar => "`**`",
            TokenKind::Eq => "`=`",
            TokenKind::PlusEq => "`+=`",
            TokenKind::MinusEq => "`-=`",
            TokenKind::StarEq => "`*=`",
            TokenKind::SlashEq => "`/=`",
            TokenKind::DoubleSlashEq => "`//=`",
            TokenKind::EqEq => "`==`",
            TokenKind::NotEq => "`!=`",
            TokenKind::Lt => "`<`",
            TokenKind::LtEq => "`<=`",
            TokenKind::Gt => "`>`",
            TokenKind::GtEq => "`>=`",
            TokenKind::LParen => "`(`",
            TokenKind::RParen => "`)`",
            TokenKind::LBracket => "`[`",
            TokenKind::RBracket => "`]`",
            TokenKind::LBrace => "`{`",
            TokenKind::RBrace => "`}`",
            TokenKind::Comma => "`,`",
            TokenKind::Colon => "`:`",
            TokenKind::Dot => "`.`",
            TokenKind::Newline => "xuống dòng",
            TokenKind::Indent => "thụt đầu dòng",
            TokenKind::Dedent => "giảm thụt đầu dòng",
            TokenKind::Eof => "kết thúc tệp",
        }
    }
}

/// Một token kèm vị trí dòng và cột.
#[derive(Debug, Clone, PartialEq)]
pub struct Token {
    pub kind: TokenKind,
    pub span: Span,
}

impl Token {
    pub fn new(kind: TokenKind, line: usize, col: usize) -> Self {
        Self {
            kind,
            span: Span::new(line, col),
        }
    }
}

/// Kiểm tra ký tự có thể bắt đầu một định danh (chữ cái Unicode hoặc `_`).
fn is_ident_start(c: char) -> bool {
    c == '_' || c.is_alphabetic()
}

/// Kiểm tra ký tự có thể tiếp tục một định danh (chữ cái/số Unicode, `_`, dấu kết hợp).
fn is_ident_continue(c: char) -> bool {
    c == '_' || c.is_alphanumeric() || ('\u{0300}'..='\u{036F}').contains(&c)
}

fn keyword_or_ident(word: &str) -> TokenKind {
    match word {
        "đúng" => TokenKind::Dung,
        "sai" => TokenKind::Sai,
        "rỗng" => TokenKind::Rong,
        "và" => TokenKind::Va,
        "hoặc" => TokenKind::Hoac,
        "không" => TokenKind::Khong,
        "trong" => TokenKind::Trong,
        "nếu" => TokenKind::Neu,
        "hoặc_nếu" => TokenKind::HoacNeu,
        "không_thì" => TokenKind::KhongThi,
        "lặp" => TokenKind::Lap,
        "lần" => TokenKind::Lan,
        "khi" => TokenKind::Khi,
        "mỗi" => TokenKind::Moi,
        "dừng" => TokenKind::DungLai,
        "bỏ_qua" => TokenKind::BoQua,
        "trả_về" => TokenKind::TraVe,
        "hàm" => TokenKind::Ham,
        "lớp" => TokenKind::Lop,
        "sử_dụng" => TokenKind::SuDung,
        "từ" => TokenKind::Tu,
        "thử" => TokenKind::Thu,
        "nếu_lỗi" => TokenKind::NeuLoi,
        _ => TokenKind::Ident(word.to_string()),
    }
}

struct Lexer {
    chars: Vec<char>,
    pos: usize,
    line: usize,
    col: usize,
    indent_stack: Vec<usize>,
    paren_depth: usize,
    at_line_start: bool,
    tokens: Vec<Token>,
}

impl Lexer {
    fn new(source: &str, start_line: usize, start_col: usize) -> Self {
        let mut chars: Vec<char> = source.chars().collect();
        // Bỏ UTF-8 BOM nếu có
        if chars.first() == Some(&'\u{FEFF}') {
            chars.remove(0);
        }
        Self {
            chars,
            pos: 0,
            line: start_line,
            col: start_col,
            indent_stack: vec![0],
            paren_depth: 0,
            at_line_start: true,
            tokens: Vec::new(),
        }
    }

    fn peek(&self) -> Option<char> {
        self.chars.get(self.pos).copied()
    }

    fn peek_next(&self) -> Option<char> {
        self.chars.get(self.pos + 1).copied()
    }

    fn advance(&mut self) -> Option<char> {
        let c = self.chars.get(self.pos).copied()?;
        self.pos += 1;
        if c == '\n' {
            self.line += 1;
            self.col = 1;
        } else {
            self.col += 1;
        }
        Some(c)
    }

    fn skip_comment(&mut self) {
        while let Some(c) = self.peek() {
            if c == '\n' {
                break;
            }
            self.advance();
        }
    }

    /// Xử lý thụt đầu dòng khi bắt đầu dòng mới (ngoài dấu ngoặc).
    fn handle_indentation(&mut self) -> Result<(), BambooError> {
        loop {
            let line_start = self.line;
            let mut indent = 0usize;

            while let Some(c) = self.peek() {
                match c {
                    ' ' => {
                        indent += 1;
                        self.advance();
                    }
                    '\t' => {
                        return Err(BambooError::indentation(
                            self.line,
                            self.col,
                            "Phát hiện ký tự Tab trong phần thụt đầu dòng.",
                            "Hãy dùng dấu cách (4 dấu cách cho mỗi cấp) thay cho phím Tab nhé!",
                        ));
                    }
                    '\r' => {
                        self.advance();
                    }
                    _ => break,
                }
            }

            // Dòng trống hoặc chỉ có ghi chú -> bỏ qua hoàn toàn
            match self.peek() {
                None => {
                    self.at_line_start = false;
                    return Ok(());
                }
                Some('\n') => {
                    self.advance();
                    continue;
                }
                Some('#') => {
                    self.skip_comment();
                    if self.peek() == Some('\n') {
                        self.advance();
                    }
                    continue;
                }
                _ => {}
            }

            self.at_line_start = false;
            let current_indent = *self.indent_stack.last().unwrap_or(&0);

            if indent > current_indent {
                self.indent_stack.push(indent);
                self.tokens.push(Token::new(TokenKind::Indent, line_start, 1));
            } else if indent < current_indent {
                while let Some(&top) = self.indent_stack.last() {
                    if top > indent {
                        self.indent_stack.pop();
                        self.tokens
                            .push(Token::new(TokenKind::Dedent, line_start, 1));
                    } else {
                        break;
                    }
                }
                if *self.indent_stack.last().unwrap_or(&0) != indent {
                    return Err(BambooError::indentation(
                        line_start,
                        indent + 1,
                        format!(
                            "Thụt đầu dòng ({} dấu cách) ở dòng {} không khớp với các cấp trước đó.",
                            indent, line_start
                        ),
                        "Hãy căn lề thẳng hàng với khối lệnh bên trên (mỗi cấp 4 dấu cách) nhé!",
                    ));
                }
            }

            return Ok(());
        }
    }

    fn lex_number(&mut self, start_line: usize, start_col: usize) -> Result<Token, BambooError> {
        let mut raw = String::new();
        let mut is_float = false;

        while let Some(c) = self.peek() {
            if c.is_ascii_digit() {
                raw.push(c);
                self.advance();
            } else if c == '_' {
                self.advance();
            } else {
                break;
            }
        }

        // Phần thập phân `.` chỉ tính nếu sau dấu chấm là chữ số
        if self.peek() == Some('.') && self.peek_next().is_some_and(|c| c.is_ascii_digit()) {
            is_float = true;
            raw.push('.');
            self.advance();
            while let Some(c) = self.peek() {
                if c.is_ascii_digit() {
                    raw.push(c);
                    self.advance();
                } else if c == '_' {
                    self.advance();
                } else {
                    break;
                }
            }
        }

        // Số mũ khoa học e/E
        if matches!(self.peek(), Some('e' | 'E')) {
            is_float = true;
            raw.push(self.advance().unwrap());
            if matches!(self.peek(), Some('+' | '-')) {
                raw.push(self.advance().unwrap());
            }
            let mut has_exp_digit = false;
            while let Some(c) = self.peek() {
                if c.is_ascii_digit() {
                    has_exp_digit = true;
                    raw.push(c);
                    self.advance();
                } else if c == '_' {
                    self.advance();
                } else {
                    break;
                }
            }
            if !has_exp_digit {
                return Err(BambooError::syntax(
                    start_line,
                    start_col,
                    format!("Số `{}` có phần số mũ không hợp lệ.", raw),
                    "Hãy viết chữ số sau ký tự `e`, ví dụ `1e5`.",
                ));
            }
        }

        // Không cho phép chữ cái dính liền sau số (ví dụ `123abc`)
        if let Some(c) = self.peek() {
            if is_ident_start(c) {
                return Err(BambooError::syntax(
                    start_line,
                    start_col,
                    format!("Định danh không thể bắt đầu bằng chữ số gần `{}`.", raw),
                    "Hãy thêm dấu cách giữa số và tên biến, hoặc đổi tên biến bắt đầu bằng chữ cái nhé!",
                ));
            }
        }

        if is_float {
            let val: f64 = raw.parse().map_err(|_| {
                BambooError::syntax(
                    start_line,
                    start_col,
                    format!("Không thể đọc số thực `{}`.", raw),
                    "Hãy kiểm tra lại định dạng số thập phân.",
                )
            })?;
            Ok(Token::new(TokenKind::Float(val), start_line, start_col))
        } else {
            let val: i64 = raw.parse().map_err(|_| {
                BambooError::syntax(
                    start_line,
                    start_col,
                    format!("Số nguyên `{}` quá lớn hoặc không hợp lệ.", raw),
                    "Hãy dùng số nguyên trong phạm vi 64-bit hoặc dùng số thực.",
                )
            })?;
            Ok(Token::new(TokenKind::Int(val), start_line, start_col))
        }
    }

    fn lex_ident(&mut self, start_line: usize, start_col: usize) -> Token {
        let mut word = String::new();
        while let Some(c) = self.peek() {
            if is_ident_continue(c) {
                word.push(c);
                self.advance();
            } else {
                break;
            }
        }
        Token::new(keyword_or_ident(&word), start_line, start_col)
    }

    fn lex_string(
        &mut self,
        quote: char,
        start_line: usize,
        start_col: usize,
    ) -> Result<Token, BambooError> {
        self.advance(); // Bỏ dấu nháy mở
        let mut fragments: Vec<StringFragment> = Vec::new();
        let mut current_literal = String::new();
        let mut has_expr = false;

        loop {
            let Some(c) = self.peek() else {
                return Err(BambooError::syntax(
                    start_line,
                    start_col,
                    "Chuỗi ký tự chưa được đóng.",
                    format!("Hãy thêm dấu `{}` ở cuối chuỗi nhé!", quote),
                ));
            };

            if c == '\n' {
                return Err(BambooError::syntax(
                    start_line,
                    start_col,
                    "Chuỗi ký tự chưa được đóng trước khi xuống dòng.",
                    format!("Hãy đóng chuỗi bằng dấu `{}` trên cùng dòng nhé!", quote),
                ));
            }

            if c == quote {
                self.advance();
                break;
            }

            if c == '\\' {
                self.advance();
                let Some(esc) = self.advance() else {
                    return Err(BambooError::syntax(
                        start_line,
                        start_col,
                        "Chuỗi ký tự kết thúc đột ngột sau dấu `\\`.",
                        format!("Hãy hoàn thành ký tự thoát và đóng dấu `{}`.", quote),
                    ));
                };
                match esc {
                    'n' => current_literal.push('\n'),
                    'r' => current_literal.push('\r'),
                    't' => current_literal.push('\t'),
                    '\\' => current_literal.push('\\'),
                    '"' => current_literal.push('"'),
                    '\'' => current_literal.push('\''),
                    '0' => current_literal.push('\0'),
                    other => {
                        current_literal.push('\\');
                        current_literal.push(other);
                    }
                }
                continue;
            }

            if c == '{' {
                if self.peek_next() == Some('{') {
                    self.advance();
                    self.advance();
                    current_literal.push('{');
                    continue;
                }

                // Bắt đầu phần nội suy `{expr}`
                if !current_literal.is_empty() {
                    fragments.push(StringFragment::Literal(std::mem::take(&mut current_literal)));
                }
                has_expr = true;
                self.advance(); // Bỏ '{'
                let expr_line = self.line;
                let expr_col = self.col;
                let expr_src = self.scan_interpolation_expr(expr_line, expr_col)?;
                if expr_src.trim().is_empty() {
                    return Err(BambooError::syntax(
                        expr_line,
                        expr_col,
                        "Biểu thức nội suy `{}` trong chuỗi không được để trống.",
                        "Hãy điền tên biến hoặc biểu thức vào giữa `{...}`, hoặc viết `{{}}` để in dấu ngoặc nhọn.",
                    ));
                }
                fragments.push(StringFragment::Expr {
                    source: expr_src,
                    line: expr_line,
                    col: expr_col,
                });
                continue;
            }

            if c == '}' {
                if self.peek_next() == Some('}') {
                    self.advance();
                    self.advance();
                    current_literal.push('}');
                    continue;
                }
                return Err(BambooError::syntax(
                    self.line,
                    self.col,
                    "Dấu `}` đơn lẻ không hợp lệ trong chuỗi.",
                    "Nếu muốn hiển thị dấu `}` thật, hãy viết `}}` nhé!",
                ));
            }

            current_literal.push(c);
            self.advance();
        }

        if !has_expr {
            Ok(Token::new(
                TokenKind::String(current_literal),
                start_line,
                start_col,
            ))
        } else {
            if !current_literal.is_empty() {
                fragments.push(StringFragment::Literal(current_literal));
            }
            Ok(Token::new(
                TokenKind::InterpolatedString(fragments),
                start_line,
                start_col,
            ))
        }
    }

    /// Quét biểu thức nằm trong `{ ... }` của chuỗi nội suy, giữ cân bằng ngoặc và chuỗi lồng.
    fn scan_interpolation_expr(
        &mut self,
        start_line: usize,
        start_col: usize,
    ) -> Result<String, BambooError> {
        let mut expr = String::new();
        let mut depth = 1usize;

        while let Some(c) = self.peek() {
            if c == '\n' {
                return Err(BambooError::syntax(
                    start_line,
                    start_col,
                    "Thiếu dấu `}` đóng phần nội suy trong chuỗi.",
                    "Hãy thêm dấu `}` để đóng biểu thức nội suy trước khi đóng chuỗi nhé!",
                ));
            }

            if c == '}' {
                depth -= 1;
                self.advance();
                if depth == 0 {
                    return Ok(expr);
                }
                expr.push('}');
                continue;
            }

            if c == '{' {
                depth += 1;
                expr.push(c);
                self.advance();
                continue;
            }

            // Chuỗi lồng bên trong biểu thức nội suy (ví dụ `"{người['tên']}"`)
            if c == '"' || c == '\'' {
                let inner_quote = c;
                expr.push(c);
                self.advance();
                while let Some(sc) = self.peek() {
                    if sc == '\n' {
                        return Err(BambooError::syntax(
                            self.line,
                            self.col,
                            "Chuỗi bên trong phần nội suy chưa được đóng.",
                            format!("Hãy đóng dấu `{}`.", inner_quote),
                        ));
                    }
                    expr.push(sc);
                    self.advance();
                    if sc == '\\' {
                        if let Some(esc) = self.advance() {
                            expr.push(esc);
                        }
                    } else if sc == inner_quote {
                        break;
                    }
                }
                continue;
            }

            expr.push(c);
            self.advance();
        }

        Err(BambooError::syntax(
            start_line,
            start_col,
            "Thiếu dấu `}` đóng phần nội suy trong chuỗi.",
            "Hãy thêm dấu `}` để đóng biểu thức nội suy nhé!",
        ))
    }

    fn run(mut self) -> Result<Vec<Token>, BambooError> {
        while self.pos < self.chars.len() {
            if self.at_line_start && self.paren_depth == 0 {
                self.handle_indentation()?;
                if self.pos >= self.chars.len() {
                    break;
                }
            }

            let Some(c) = self.peek() else {
                break;
            };

            // Bỏ qua khoảng trắng ngang
            if c == ' ' || c == '\t' || c == '\r' {
                self.advance();
                continue;
            }

            // Ghi chú đến hết dòng
            if c == '#' {
                self.skip_comment();
                continue;
            }

            // Xuống dòng
            if c == '\n' {
                let line = self.line;
                let col = self.col;
                self.advance();
                if self.paren_depth == 0 {
                    if !matches!(
                        self.tokens.last().map(|t| &t.kind),
                        None | Some(TokenKind::Newline | TokenKind::Indent | TokenKind::Dedent)
                    ) {
                        self.tokens.push(Token::new(TokenKind::Newline, line, col));
                    }
                    self.at_line_start = true;
                }
                continue;
            }

            let line = self.line;
            let col = self.col;

            // Chuỗi
            if c == '"' || c == '\'' {
                let tok = self.lex_string(c, line, col)?;
                self.tokens.push(tok);
                continue;
            }

            // Số
            if c.is_ascii_digit() {
                let tok = self.lex_number(line, col)?;
                self.tokens.push(tok);
                continue;
            }

            // Định danh / từ khóa Unicode tiếng Việt
            if is_ident_start(c) {
                let tok = self.lex_ident(line, col);
                self.tokens.push(tok);
                continue;
            }

            // Toán tử và dấu phân cách
            self.advance();
            let tok = match c {
                '(' => {
                    self.paren_depth += 1;
                    Token::new(TokenKind::LParen, line, col)
                }
                ')' => {
                    self.paren_depth = self.paren_depth.saturating_sub(1);
                    Token::new(TokenKind::RParen, line, col)
                }
                '[' => {
                    self.paren_depth += 1;
                    Token::new(TokenKind::LBracket, line, col)
                }
                ']' => {
                    self.paren_depth = self.paren_depth.saturating_sub(1);
                    Token::new(TokenKind::RBracket, line, col)
                }
                '{' => {
                    self.paren_depth += 1;
                    Token::new(TokenKind::LBrace, line, col)
                }
                '}' => {
                    self.paren_depth = self.paren_depth.saturating_sub(1);
                    Token::new(TokenKind::RBrace, line, col)
                }
                ',' => Token::new(TokenKind::Comma, line, col),
                ':' => Token::new(TokenKind::Colon, line, col),
                '.' => Token::new(TokenKind::Dot, line, col),
                '%' => Token::new(TokenKind::Percent, line, col),
                '+' => {
                    if self.peek() == Some('=') {
                        self.advance();
                        Token::new(TokenKind::PlusEq, line, col)
                    } else {
                        Token::new(TokenKind::Plus, line, col)
                    }
                }
                '-' => {
                    if self.peek() == Some('=') {
                        self.advance();
                        Token::new(TokenKind::MinusEq, line, col)
                    } else {
                        Token::new(TokenKind::Minus, line, col)
                    }
                }
                '*' => {
                    if self.peek() == Some('*') {
                        self.advance();
                        Token::new(TokenKind::DoubleStar, line, col)
                    } else if self.peek() == Some('=') {
                        self.advance();
                        Token::new(TokenKind::StarEq, line, col)
                    } else {
                        Token::new(TokenKind::Star, line, col)
                    }
                }
                '/' => {
                    if self.peek() == Some('/') {
                        self.advance();
                        if self.peek() == Some('=') {
                            self.advance();
                            Token::new(TokenKind::DoubleSlashEq, line, col)
                        } else {
                            Token::new(TokenKind::DoubleSlash, line, col)
                        }
                    } else if self.peek() == Some('=') {
                        self.advance();
                        Token::new(TokenKind::SlashEq, line, col)
                    } else {
                        Token::new(TokenKind::Slash, line, col)
                    }
                }
                '=' => {
                    if self.peek() == Some('=') {
                        self.advance();
                        Token::new(TokenKind::EqEq, line, col)
                    } else {
                        Token::new(TokenKind::Eq, line, col)
                    }
                }
                '!' => {
                    if self.peek() == Some('=') {
                        self.advance();
                        Token::new(TokenKind::NotEq, line, col)
                    } else {
                        return Err(BambooError::syntax(
                            line,
                            col,
                            "Ký tự `!` đứng một mình không hợp lệ trong Bamboo Script.",
                            "Hãy dùng từ khóa `không` để phủ định (ví dụ `không đúng`), hoặc `!=` để so sánh khác nhé!",
                        ));
                    }
                }
                '<' => {
                    if self.peek() == Some('=') {
                        self.advance();
                        Token::new(TokenKind::LtEq, line, col)
                    } else {
                        Token::new(TokenKind::Lt, line, col)
                    }
                }
                '>' => {
                    if self.peek() == Some('=') {
                        self.advance();
                        Token::new(TokenKind::GtEq, line, col)
                    } else {
                        Token::new(TokenKind::Gt, line, col)
                    }
                }
                other => {
                    return Err(BambooError::syntax(
                        line,
                        col,
                        format!("Ký tự không hợp lệ `{}`.", other),
                        "Hãy kiểm tra lại xem có gõ nhầm ký tự đặc biệt nào không nhé!",
                    ));
                }
            };

            self.tokens.push(tok);
        }

        // Kết thúc tệp: đảm bảo có Newline cuối và đóng hết INDENT
        if !matches!(
            self.tokens.last().map(|t| &t.kind),
            None | Some(TokenKind::Newline | TokenKind::Indent | TokenKind::Dedent)
        ) {
            self.tokens
                .push(Token::new(TokenKind::Newline, self.line, self.col));
        }

        while self.indent_stack.len() > 1 {
            self.indent_stack.pop();
            self.tokens
                .push(Token::new(TokenKind::Dedent, self.line, self.col));
        }

        self.tokens
            .push(Token::new(TokenKind::Eof, self.line, self.col));

        Ok(self.tokens)
    }
}

/// Tách mã nguồn Bamboo Script thành danh sách Token.
pub fn tokenize(source: &str) -> Result<Vec<Token>, BambooError> {
    Lexer::new(source, 1, 1).run()
}

/// Tách một đoạn biểu thức (dùng cho nội suy chuỗi `{expr}`) với vị trí gốc.
pub(crate) fn tokenize_expr_fragment(
    source: &str,
    line: usize,
    col: usize,
) -> Result<Vec<Token>, BambooError> {
    Lexer::new(source, line, col).run()
}
