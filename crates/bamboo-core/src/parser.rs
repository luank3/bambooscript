//! Bộ phân tích cú pháp (Recursive Descent + Pratt Parser) cho Bamboo Script.

use crate::ast::{
    AssignOp, AssignTarget, BinaryOp, CallArg, ElifBranch, Expr, ExprKind, InterpolatedPart,
    Param, Program, Stmt, StmtKind, UnaryOp,
};
use crate::error::{BambooError, Span};
use crate::lexer::{tokenize, tokenize_expr_fragment, StringFragment, Token, TokenKind};

struct Parser {
    tokens: Vec<Token>,
    pos: usize,
}

impl Parser {
    fn new(tokens: Vec<Token>) -> Self {
        Self { tokens, pos: 0 }
    }

    fn peek(&self) -> &Token {
        self.tokens
            .get(self.pos)
            .unwrap_or_else(|| self.tokens.last().expect("tokens always ends with Eof"))
    }

    fn peek_next(&self) -> Option<&Token> {
        self.tokens.get(self.pos + 1)
    }

    fn current_span(&self) -> Span {
        self.peek().span
    }

    fn advance(&mut self) -> Token {
        let tok = self.peek().clone();
        if self.pos + 1 < self.tokens.len() {
            self.pos += 1;
        }
        tok
    }

    fn check(&self, kind: &TokenKind) -> bool {
        std::mem::discriminant(&self.peek().kind) == std::mem::discriminant(kind)
    }

    fn skip_newlines(&mut self) {
        while matches!(self.peek().kind, TokenKind::Newline) {
            self.advance();
        }
    }

    fn consume_newline_or_eof(&mut self) -> Result<(), BambooError> {
        match &self.peek().kind {
            TokenKind::Newline => {
                self.advance();
                Ok(())
            }
            TokenKind::Eof | TokenKind::Dedent => Ok(()),
            other => {
                let span = self.current_span();
                Err(BambooError::syntax(
                    span.line,
                    span.col,
                    format!(
                        "Không mong đợi {} ở cuối câu lệnh.",
                        other.display_name()
                    ),
                    "Mỗi câu lệnh nên nằm trên một dòng riêng biệt nhé!",
                ))
            }
        }
    }

    fn expect_colon(&mut self) -> Result<(), BambooError> {
        if matches!(self.peek().kind, TokenKind::Colon) {
            self.advance();
            Ok(())
        } else {
            let span = self.current_span();
            Err(BambooError::missing_colon(span.line, span.col))
        }
    }

    fn expect_ident(&mut self, context: &str) -> Result<(String, Span), BambooError> {
        let tok = self.peek().clone();
        if let TokenKind::Ident(name) = tok.kind {
            self.advance();
            Ok((name, tok.span))
        } else {
            Err(BambooError::syntax(
                tok.span.line,
                tok.span.col,
                format!(
                    "Mong đợi tên định danh {} nhưng gặp {}.",
                    context,
                    tok.kind.display_name()
                ),
                "Hãy đặt tên hợp lệ (bắt đầu bằng chữ cái tiếng Việt hoặc `_`) nhé!",
            ))
        }
    }

    fn parse_program(&mut self) -> Result<Program, BambooError> {
        self.skip_newlines();
        if matches!(self.peek().kind, TokenKind::Indent) {
            let span = self.current_span();
            return Err(BambooError::indentation(
                span.line,
                span.col,
                "Không nên thụt đầu dòng ở cấp ngoài cùng của chương trình.",
                "Hãy xóa khoảng trắng thừa ở đầu dòng này nhé!",
            ));
        }

        let mut statements = Vec::new();
        while !matches!(self.peek().kind, TokenKind::Eof) {
            statements.push(self.parse_stmt()?);
            self.skip_newlines();
        }
        Ok(Program { statements })
    }

    fn parse_block(&mut self) -> Result<Vec<Stmt>, BambooError> {
        if !matches!(self.peek().kind, TokenKind::Newline) {
            let span = self.current_span();
            return Err(BambooError::syntax(
                span.line,
                span.col,
                "Cần xuống dòng sau dấu `:` trước khi viết khối lệnh bên trong.",
                "Hãy nhấn Enter và thụt vào 4 dấu cách ở dòng tiếp theo nhé!",
            ));
        }
        self.skip_newlines();

        if !matches!(self.peek().kind, TokenKind::Indent) {
            let span = self.current_span();
            return Err(BambooError::indentation(
                span.line,
                span.col,
                "Khối lệnh bên trong phải được thụt đầu dòng.",
                "Hãy thụt vào 4 dấu cách ở dòng này sau dấu `:` nhé!",
            ));
        }
        self.advance(); // Bỏ Indent

        let mut stmts = Vec::new();
        while !matches!(self.peek().kind, TokenKind::Dedent | TokenKind::Eof) {
            stmts.push(self.parse_stmt()?);
            self.skip_newlines();
        }

        if stmts.is_empty() {
            let span = self.current_span();
            return Err(BambooError::syntax(
                span.line,
                span.col,
                "Khối lệnh không được để trống.",
                "Hãy thêm ít nhất một câu lệnh bên trong khối này nhé!",
            ));
        }

        if matches!(self.peek().kind, TokenKind::Dedent) {
            self.advance();
        }

        Ok(stmts)
    }

    fn parse_stmt(&mut self) -> Result<Stmt, BambooError> {
        let span = self.current_span();
        match &self.peek().kind {
            TokenKind::Neu => self.parse_if(),
            TokenKind::HoacNeu => Err(BambooError::syntax(
                span.line,
                span.col,
                "`hoặc_nếu` phải đi sau một câu lệnh `nếu`.",
                "Hãy bắt đầu bằng `nếu <điều_kiện>:` trước khi dùng `hoặc_nếu` nhé!",
            )),
            TokenKind::KhongThi => Err(BambooError::syntax(
                span.line,
                span.col,
                "`không_thì` phải đi sau một câu lệnh `nếu` hoặc `hoặc_nếu`.",
                "Hãy bắt đầu bằng `nếu <điều_kiện>:` trước khi dùng `không_thì` nhé!",
            )),
            TokenKind::Lap => self.parse_repeat(),
            TokenKind::Khi => self.parse_while(),
            TokenKind::Moi => self.parse_for_each(),
            TokenKind::DungLai => {
                self.advance();
                self.consume_newline_or_eof()?;
                Ok(Stmt::new(StmtKind::Break, span))
            }
            TokenKind::BoQua => {
                self.advance();
                self.consume_newline_or_eof()?;
                Ok(Stmt::new(StmtKind::Continue, span))
            }
            TokenKind::TraVe => self.parse_return(),
            TokenKind::Ham => self.parse_func_def(),
            TokenKind::Lop => self.parse_class_def(),
            TokenKind::SuDung => self.parse_import(),
            TokenKind::Tu => self.parse_from_import(),
            TokenKind::Thu => self.parse_try_catch(),
            TokenKind::NeuLoi => Err(BambooError::syntax(
                span.line,
                span.col,
                "`nếu_lỗi` phải đi sau một khối `thử:`.",
                "Hãy viết `thử:` trước khối `nếu_lỗi:` nhé!",
            )),
            _ => self.parse_assign_or_expr_stmt(),
        }
    }

    fn parse_if(&mut self) -> Result<Stmt, BambooError> {
        let span = self.current_span();
        self.advance(); // nếu
        let condition = self.parse_expr()?;
        self.expect_colon()?;
        let then_body = self.parse_block()?;

        let mut elif_branches = Vec::new();
        while matches!(self.peek().kind, TokenKind::HoacNeu) {
            let elif_span = self.current_span();
            self.advance();
            let elif_cond = self.parse_expr()?;
            self.expect_colon()?;
            let elif_body = self.parse_block()?;
            elif_branches.push(ElifBranch {
                condition: elif_cond,
                body: elif_body,
                span: elif_span,
            });
        }

        let else_body = if matches!(self.peek().kind, TokenKind::KhongThi) {
            self.advance();
            self.expect_colon()?;
            Some(self.parse_block()?)
        } else {
            None
        };

        Ok(Stmt::new(
            StmtKind::If {
                condition,
                then_body,
                elif_branches,
                else_body,
            },
            span,
        ))
    }

    fn parse_repeat(&mut self) -> Result<Stmt, BambooError> {
        let span = self.current_span();
        self.advance(); // lặp
        let count = self.parse_expr()?;
        if !matches!(self.peek().kind, TokenKind::Lan) {
            let err_span = self.current_span();
            return Err(BambooError::syntax(
                err_span.line,
                err_span.col,
                "Thiếu từ khóa `lần` trong vòng lặp `lặp ... lần:`.",
                "Hãy viết theo mẫu `lặp 5 lần:` nhé!",
            ));
        }
        self.advance(); // lần
        self.expect_colon()?;
        let body = self.parse_block()?;
        Ok(Stmt::new(StmtKind::Repeat { count, body }, span))
    }

    fn parse_while(&mut self) -> Result<Stmt, BambooError> {
        let span = self.current_span();
        self.advance(); // khi
        let condition = self.parse_expr()?;
        self.expect_colon()?;
        let body = self.parse_block()?;
        Ok(Stmt::new(StmtKind::While { condition, body }, span))
    }

    fn parse_for_each(&mut self) -> Result<Stmt, BambooError> {
        let span = self.current_span();
        self.advance(); // mỗi
        let (var, _) = self.expect_ident("cho biến lặp sau `mỗi`")?;
        if !matches!(self.peek().kind, TokenKind::Trong) {
            let err_span = self.current_span();
            return Err(BambooError::syntax(
                err_span.line,
                err_span.col,
                "Thiếu từ khóa `trong` trong vòng lặp `mỗi ... trong ...:`.",
                "Hãy viết theo mẫu `mỗi phần_tử trong danh_sách:` nhé!",
            ));
        }
        self.advance(); // trong
        let iterable = self.parse_expr()?;
        self.expect_colon()?;
        let body = self.parse_block()?;
        Ok(Stmt::new(
            StmtKind::ForEach {
                var,
                iterable,
                body,
            },
            span,
        ))
    }

    fn parse_return(&mut self) -> Result<Stmt, BambooError> {
        let span = self.current_span();
        self.advance(); // trả_về
        let value = if matches!(
            self.peek().kind,
            TokenKind::Newline | TokenKind::Eof | TokenKind::Dedent
        ) {
            None
        } else {
            Some(self.parse_expr()?)
        };
        self.consume_newline_or_eof()?;
        Ok(Stmt::new(StmtKind::Return(value), span))
    }

    fn parse_func_def(&mut self) -> Result<Stmt, BambooError> {
        let span = self.current_span();
        self.advance(); // hàm
        let (name, _) = self.expect_ident("cho tên hàm")?;

        if !matches!(self.peek().kind, TokenKind::LParen) {
            let err_span = self.current_span();
            return Err(BambooError::syntax(
                err_span.line,
                err_span.col,
                format!("Thiếu dấu ngoặc mở `(` sau tên hàm `{}`.", name),
                format!("Hãy viết `hàm {}():` nếu hàm không có tham số nhé!", name),
            ));
        }
        self.advance(); // (

        let mut params = Vec::new();
        let mut seen_default = false;
        while !matches!(self.peek().kind, TokenKind::RParen) {
            if matches!(self.peek().kind, TokenKind::Eof | TokenKind::Newline) {
                let err_span = self.current_span();
                return Err(BambooError::syntax(
                    err_span.line,
                    err_span.col,
                    "Thiếu dấu ngoặc đóng `)` trong danh sách tham số hàm.",
                    "Hãy thêm dấu `)` trước dấu `:` nhé!",
                ));
            }

            let param_span = self.current_span();
            let is_vararg = if matches!(self.peek().kind, TokenKind::Star) {
                self.advance();
                true
            } else {
                false
            };

            let (param_name, _) = self.expect_ident("cho tham số")?;

            let default = if !is_vararg && matches!(self.peek().kind, TokenKind::Eq) {
                self.advance();
                seen_default = true;
                Some(self.parse_expr()?)
            } else {
                if seen_default && !is_vararg {
                    return Err(BambooError::syntax(
                        param_span.line,
                        param_span.col,
                        format!(
                            "Tham số `{}` không có giá trị mặc định không thể đứng sau tham số có giá trị mặc định.",
                            param_name
                        ),
                        "Hãy đưa các tham số có giá trị mặc định ra cuối danh sách tham số nhé!",
                    ));
                }
                None
            };

            params.push(Param {
                name: param_name,
                default,
                is_vararg,
                span: param_span,
            });

            if matches!(self.peek().kind, TokenKind::Comma) {
                self.advance();
            } else if !matches!(self.peek().kind, TokenKind::RParen) {
                let err_span = self.current_span();
                return Err(BambooError::syntax(
                    err_span.line,
                    err_span.col,
                    format!(
                        "Mong đợi dấu `,` hoặc `)` trong danh sách tham số, nhưng gặp {}.",
                        self.peek().kind.display_name()
                    ),
                    "Hãy ngăn cách các tham số bằng dấu `,` nhé!",
                ));
            }
        }
        self.advance(); // )
        self.expect_colon()?;
        let body = self.parse_block()?;

        Ok(Stmt::new(StmtKind::FuncDef { name, params, body }, span))
    }

    fn parse_class_def(&mut self) -> Result<Stmt, BambooError> {
        let span = self.current_span();
        self.advance(); // lớp
        let (name, _) = self.expect_ident("cho tên lớp")?;

        let parent = if matches!(self.peek().kind, TokenKind::LParen) {
            self.advance();
            let (parent_name, _) = self.expect_ident("cho tên lớp cha")?;
            if !matches!(self.peek().kind, TokenKind::RParen) {
                let err_span = self.current_span();
                return Err(BambooError::syntax(
                    err_span.line,
                    err_span.col,
                    "Thiếu dấu ngoặc đóng `)` sau tên lớp cha.",
                    "Hãy thêm dấu `)` trước dấu `:` nhé!",
                ));
            }
            self.advance();
            Some(parent_name)
        } else {
            None
        };

        self.expect_colon()?;
        let body = self.parse_block()?;
        Ok(Stmt::new(StmtKind::ClassDef { name, parent, body }, span))
    }

    fn parse_import(&mut self) -> Result<Stmt, BambooError> {
        let span = self.current_span();
        self.advance(); // sử_dụng
        let (module, _) = self.expect_ident("cho tên thư viện sau `sử_dụng`")?;
        self.consume_newline_or_eof()?;
        Ok(Stmt::new(StmtKind::Import { module }, span))
    }

    fn parse_from_import(&mut self) -> Result<Stmt, BambooError> {
        let span = self.current_span();
        self.advance(); // từ
        let (module, _) = self.expect_ident("cho tên thư viện sau `từ`")?;
        if !matches!(self.peek().kind, TokenKind::SuDung) {
            let err_span = self.current_span();
            return Err(BambooError::syntax(
                err_span.line,
                err_span.col,
                "Thiếu từ khóa `sử_dụng` sau tên thư viện.",
                format!("Hãy viết theo mẫu `từ {} sử_dụng ...` nhé!", module),
            ));
        }
        self.advance(); // sử_dụng

        let mut names = Vec::new();
        if matches!(self.peek().kind, TokenKind::Star) {
            self.advance();
            names.push("*".to_string());
        } else {
            loop {
                let (name, _) = self.expect_ident("cho tên thành phần cần nhập")?;
                names.push(name);
                if matches!(self.peek().kind, TokenKind::Comma) {
                    self.advance();
                } else {
                    break;
                }
            }
        }
        self.consume_newline_or_eof()?;
        Ok(Stmt::new(StmtKind::FromImport { module, names }, span))
    }

    fn parse_try_catch(&mut self) -> Result<Stmt, BambooError> {
        let span = self.current_span();
        self.advance(); // thử
        self.expect_colon()?;
        let try_body = self.parse_block()?;

        if !matches!(self.peek().kind, TokenKind::NeuLoi) {
            let err_span = self.current_span();
            return Err(BambooError::syntax(
                err_span.line,
                err_span.col,
                "Khối `thử:` cần đi kèm với khối `nếu_lỗi:` ngay sau đó.",
                "Hãy thêm `nếu_lỗi:` cùng cấp với `thử:` để xử lý khi có lỗi xảy ra nhé!",
            ));
        }
        self.advance(); // nếu_lỗi

        let error_var = if matches!(self.peek().kind, TokenKind::Ident(_)) {
            let (name, _) = self.expect_ident("cho biến lỗi")?;
            Some(name)
        } else {
            None
        };

        self.expect_colon()?;
        let catch_body = self.parse_block()?;
        Ok(Stmt::new(
            StmtKind::TryCatch {
                try_body,
                error_var,
                catch_body,
            },
            span,
        ))
    }

    fn parse_assign_or_expr_stmt(&mut self) -> Result<Stmt, BambooError> {
        let span = self.current_span();
        let lhs = self.parse_expr()?;

        let assign_op = match &self.peek().kind {
            TokenKind::Eq => Some(AssignOp::Assign),
            TokenKind::PlusEq => Some(AssignOp::AddAssign),
            TokenKind::MinusEq => Some(AssignOp::SubAssign),
            TokenKind::StarEq => Some(AssignOp::MulAssign),
            TokenKind::SlashEq => Some(AssignOp::DivAssign),
            TokenKind::DoubleSlashEq => Some(AssignOp::FloorDivAssign),
            _ => None,
        };

        if let Some(op) = assign_op {
            self.advance();
            let target = match lhs.kind {
                ExprKind::Ident(name) => AssignTarget::Ident(name),
                ExprKind::Index { object, index } => AssignTarget::Index {
                    object: *object,
                    index: *index,
                },
                ExprKind::Attr { object, attr } => AssignTarget::Attr {
                    object: *object,
                    attr,
                },
                _ => {
                    return Err(BambooError::syntax(
                        lhs.span.line,
                        lhs.span.col,
                        "Không thể gán giá trị cho biểu thức này.",
                        "Vế trái phép gán phải là tên biến, phần tử danh sách (vd `ds[0]`) hoặc thuộc tính (vd `đối_tượng.tên`).",
                    ));
                }
            };
            let value = self.parse_expr()?;
            self.consume_newline_or_eof()?;
            Ok(Stmt::new(
                StmtKind::Assign { target, op, value },
                span,
            ))
        } else {
            self.consume_newline_or_eof()?;
            Ok(Stmt::new(StmtKind::Expr(lhs), span))
        }
    }

    // ==================== PRATT EXPRESSION PARSER ====================

    fn parse_expr(&mut self) -> Result<Expr, BambooError> {
        self.parse_expr_bp(0)
    }

    fn parse_expr_bp(&mut self, min_bp: u8) -> Result<Expr, BambooError> {
        let mut lhs = self.parse_prefix()?;

        loop {
            // Hậu tố (ưu tiên cao nhất: 15): gọi hàm `(...)`, chỉ số/cắt đoạn `[...]`, thuộc tính `.attr`
            if 15 >= min_bp {
                match &self.peek().kind {
                    TokenKind::LParen => {
                        lhs = self.parse_call(lhs)?;
                        continue;
                    }
                    TokenKind::LBracket => {
                        lhs = self.parse_index_or_slice(lhs)?;
                        continue;
                    }
                    TokenKind::Dot => {
                        let span = lhs.span;
                        self.advance(); // .
                        let (attr, _) = self.expect_ident("cho tên thuộc tính hoặc phương thức")?;
                        lhs = Expr::new(
                            ExprKind::Attr {
                                object: Box::new(lhs),
                                attr,
                            },
                            span,
                        );
                        continue;
                    }
                    _ => {}
                }
            }

            // Toán tử hai ngôi
            let Some((op, l_bp, r_bp, is_not_in)) = self.infix_binding_power() else {
                break;
            };

            if l_bp < min_bp {
                break;
            }

            let span = lhs.span;
            self.advance();
            if is_not_in {
                // Đã tiêu thụ `không`, tiêu thụ tiếp `trong`
                self.advance();
            }

            let rhs = self.parse_expr_bp(r_bp)?;
            lhs = Expr::new(
                ExprKind::Binary {
                    left: Box::new(lhs),
                    op,
                    right: Box::new(rhs),
                },
                span,
            );
        }

        Ok(lhs)
    }

    fn infix_binding_power(&self) -> Option<(BinaryOp, u8, u8, bool)> {
        match &self.peek().kind {
            TokenKind::Hoac => Some((BinaryOp::Or, 1, 2, false)),
            TokenKind::Va => Some((BinaryOp::And, 3, 4, false)),
            TokenKind::EqEq => Some((BinaryOp::Eq, 6, 7, false)),
            TokenKind::NotEq => Some((BinaryOp::NotEq, 6, 7, false)),
            TokenKind::Lt => Some((BinaryOp::Lt, 6, 7, false)),
            TokenKind::LtEq => Some((BinaryOp::LtEq, 6, 7, false)),
            TokenKind::Gt => Some((BinaryOp::Gt, 6, 7, false)),
            TokenKind::GtEq => Some((BinaryOp::GtEq, 6, 7, false)),
            TokenKind::Trong => Some((BinaryOp::In, 6, 7, false)),
            TokenKind::Khong => {
                if matches!(self.peek_next().map(|t| &t.kind), Some(TokenKind::Trong)) {
                    Some((BinaryOp::NotIn, 6, 7, true))
                } else {
                    None
                }
            }
            TokenKind::Plus => Some((BinaryOp::Add, 8, 9, false)),
            TokenKind::Minus => Some((BinaryOp::Sub, 8, 9, false)),
            TokenKind::Star => Some((BinaryOp::Mul, 10, 11, false)),
            TokenKind::Slash => Some((BinaryOp::Div, 10, 11, false)),
            TokenKind::DoubleSlash => Some((BinaryOp::FloorDiv, 10, 11, false)),
            TokenKind::Percent => Some((BinaryOp::Mod, 10, 11, false)),
            TokenKind::DoubleStar => Some((BinaryOp::Pow, 14, 13, false)),
            _ => None,
        }
    }

    fn parse_prefix(&mut self) -> Result<Expr, BambooError> {
        let tok = self.peek().clone();
        match tok.kind {
            TokenKind::Minus => {
                self.advance();
                let expr = self.parse_expr_bp(12)?;
                Ok(Expr::new(
                    ExprKind::Unary {
                        op: UnaryOp::Neg,
                        expr: Box::new(expr),
                    },
                    tok.span,
                ))
            }
            TokenKind::Plus => {
                self.advance();
                let expr = self.parse_expr_bp(12)?;
                Ok(Expr::new(
                    ExprKind::Unary {
                        op: UnaryOp::Pos,
                        expr: Box::new(expr),
                    },
                    tok.span,
                ))
            }
            TokenKind::Khong => {
                self.advance();
                let expr = self.parse_expr_bp(5)?;
                Ok(Expr::new(
                    ExprKind::Unary {
                        op: UnaryOp::Not,
                        expr: Box::new(expr),
                    },
                    tok.span,
                ))
            }
            TokenKind::Int(v) => {
                self.advance();
                Ok(Expr::new(ExprKind::Int(v), tok.span))
            }
            TokenKind::Float(v) => {
                self.advance();
                Ok(Expr::new(ExprKind::Float(v), tok.span))
            }
            TokenKind::Dung => {
                self.advance();
                Ok(Expr::new(ExprKind::Bool(true), tok.span))
            }
            TokenKind::Sai => {
                self.advance();
                Ok(Expr::new(ExprKind::Bool(false), tok.span))
            }
            TokenKind::Rong => {
                self.advance();
                Ok(Expr::new(ExprKind::Null, tok.span))
            }
            TokenKind::String(s) => {
                self.advance();
                Ok(Expr::new(ExprKind::String(s), tok.span))
            }
            TokenKind::InterpolatedString(fragments) => {
                self.advance();
                let mut parts = Vec::with_capacity(fragments.len());
                for frag in fragments {
                    match frag {
                        StringFragment::Literal(lit) => {
                            parts.push(InterpolatedPart::Literal(lit));
                        }
                        StringFragment::Expr { source, line, col } => {
                            let sub_tokens = tokenize_expr_fragment(&source, line, col)?;
                            let mut sub_parser = Parser::new(sub_tokens);
                            let expr = sub_parser.parse_expr()?;
                            if !matches!(
                                sub_parser.peek().kind,
                                TokenKind::Newline | TokenKind::Eof
                            ) {
                                let err_span = sub_parser.current_span();
                                return Err(BambooError::syntax(
                                    err_span.line,
                                    err_span.col,
                                    format!(
                                        "Không mong đợi {} bên trong phần nội suy chuỗi.",
                                        sub_parser.peek().kind.display_name()
                                    ),
                                    "Mỗi cặp `{...}` chỉ nên chứa một biểu thức hợp lệ nhé!",
                                ));
                            }
                            parts.push(InterpolatedPart::Expr(expr));
                        }
                    }
                }
                Ok(Expr::new(ExprKind::InterpolatedString(parts), tok.span))
            }
            TokenKind::Ident(name) => {
                self.advance();
                Ok(Expr::new(ExprKind::Ident(name), tok.span))
            }
            TokenKind::LParen => {
                self.advance();
                let expr = self.parse_expr()?;
                if !matches!(self.peek().kind, TokenKind::RParen) {
                    let err_span = self.current_span();
                    return Err(BambooError::syntax(
                        err_span.line,
                        err_span.col,
                        "Thiếu dấu ngoặc đóng `)`.",
                        "Hãy kiểm tra lại các cặp dấu ngoặc tròn `(...)` nhé!",
                    ));
                }
                self.advance();
                Ok(expr)
            }
            TokenKind::LBracket => self.parse_list(),
            TokenKind::LBrace => self.parse_dict(),
            other => Err(BambooError::syntax(
                tok.span.line,
                tok.span.col,
                format!("Không mong đợi {} khi đang phân tích biểu thức.", other.display_name()),
                "Hãy kiểm tra lại cú pháp tại vị trí này nhé!",
            )),
        }
    }

    fn parse_list(&mut self) -> Result<Expr, BambooError> {
        let span = self.current_span();
        self.advance(); // [
        let mut items = Vec::new();
        while !matches!(self.peek().kind, TokenKind::RBracket) {
            if matches!(self.peek().kind, TokenKind::Eof) {
                let err_span = self.current_span();
                return Err(BambooError::syntax(
                    err_span.line,
                    err_span.col,
                    "Danh sách chưa được đóng bằng dấu `]`.",
                    "Hãy thêm dấu `]` ở cuối danh sách nhé!",
                ));
            }
            items.push(self.parse_expr()?);
            if matches!(self.peek().kind, TokenKind::Comma) {
                self.advance();
            } else if !matches!(self.peek().kind, TokenKind::RBracket) {
                let err_span = self.current_span();
                return Err(BambooError::syntax(
                    err_span.line,
                    err_span.col,
                    format!(
                        "Mong đợi `,` hoặc `]` trong danh sách, nhưng gặp {}.",
                        self.peek().kind.display_name()
                    ),
                    "Hãy ngăn cách các phần tử danh sách bằng dấu `,` nhé!",
                ));
            }
        }
        self.advance(); // ]
        Ok(Expr::new(ExprKind::List(items), span))
    }

    fn parse_dict(&mut self) -> Result<Expr, BambooError> {
        let span = self.current_span();
        self.advance(); // {
        let mut entries = Vec::new();
        while !matches!(self.peek().kind, TokenKind::RBrace) {
            if matches!(self.peek().kind, TokenKind::Eof) {
                let err_span = self.current_span();
                return Err(BambooError::syntax(
                    err_span.line,
                    err_span.col,
                    "Từ điển chưa được đóng bằng dấu `}`.",
                    "Hãy thêm dấu `}` ở cuối từ điển nhé!",
                ));
            }
            let key = self.parse_expr()?;
            self.expect_colon()?;
            let val = self.parse_expr()?;
            entries.push((key, val));
            if matches!(self.peek().kind, TokenKind::Comma) {
                self.advance();
            } else if !matches!(self.peek().kind, TokenKind::RBrace) {
                let err_span = self.current_span();
                return Err(BambooError::syntax(
                    err_span.line,
                    err_span.col,
                    format!(
                        "Mong đợi `,` hoặc `}}` trong từ điển, nhưng gặp {}.",
                        self.peek().kind.display_name()
                    ),
                    "Hãy ngăn cách các cặp khóa: giá_trị bằng dấu `,` nhé!",
                ));
            }
        }
        self.advance(); // }
        Ok(Expr::new(ExprKind::Dict(entries), span))
    }

    fn parse_call(&mut self, callee: Expr) -> Result<Expr, BambooError> {
        let span = callee.span;
        self.advance(); // (
        let mut args = Vec::new();
        let mut seen_kw = false;

        while !matches!(self.peek().kind, TokenKind::RParen) {
            if matches!(self.peek().kind, TokenKind::Eof) {
                let err_span = self.current_span();
                return Err(BambooError::syntax(
                    err_span.line,
                    err_span.col,
                    "Thiếu dấu ngoặc đóng `)` khi gọi hàm.",
                    "Hãy thêm dấu `)` ở cuối lời gọi hàm nhé!",
                ));
            }

            let arg_span = self.current_span();
            let is_kw = matches!(self.peek().kind, TokenKind::Ident(_))
                && matches!(self.peek_next().map(|t| &t.kind), Some(TokenKind::Eq));

            if is_kw {
                let (name, _) = self.expect_ident("cho tên đối số")?;
                self.advance(); // =
                let value = self.parse_expr()?;
                seen_kw = true;
                args.push(CallArg {
                    name: Some(name),
                    value,
                    span: arg_span,
                });
            } else {
                if seen_kw {
                    return Err(BambooError::syntax(
                        arg_span.line,
                        arg_span.col,
                        "Đối số vị trí không thể đứng sau đối số có tên (`tên=giá_trị`).",
                        "Hãy đặt các đối số vị trí lên trước các đối số có tên nhé!",
                    ));
                }
                let value = self.parse_expr()?;
                args.push(CallArg {
                    name: None,
                    value,
                    span: arg_span,
                });
            }

            if matches!(self.peek().kind, TokenKind::Comma) {
                self.advance();
            } else if !matches!(self.peek().kind, TokenKind::RParen) {
                let err_span = self.current_span();
                return Err(BambooError::syntax(
                    err_span.line,
                    err_span.col,
                    format!(
                        "Mong đợi `,` hoặc `)` trong lời gọi hàm, nhưng gặp {}.",
                        self.peek().kind.display_name()
                    ),
                    "Hãy ngăn cách các đối số bằng dấu `,` nhé!",
                ));
            }
        }
        self.advance(); // )
        Ok(Expr::new(
            ExprKind::Call {
                callee: Box::new(callee),
                args,
            },
            span,
        ))
    }

    fn parse_index_or_slice(&mut self, object: Expr) -> Result<Expr, BambooError> {
        let span = object.span;
        self.advance(); // [

        // Trường hợp `ds[:...]`
        if self.check(&TokenKind::Colon) {
            return self.parse_slice_rest(object, None, span);
        }

        let first = self.parse_expr()?;
        if self.check(&TokenKind::Colon) {
            return self.parse_slice_rest(object, Some(Box::new(first)), span);
        }

        if !matches!(self.peek().kind, TokenKind::RBracket) {
            let err_span = self.current_span();
            return Err(BambooError::syntax(
                err_span.line,
                err_span.col,
                "Thiếu dấu ngoặc vuông đóng `]` khi truy cập chỉ số.",
                "Hãy thêm dấu `]` nhé!",
            ));
        }
        self.advance(); // ]
        Ok(Expr::new(
            ExprKind::Index {
                object: Box::new(object),
                index: Box::new(first),
            },
            span,
        ))
    }

    fn parse_slice_rest(
        &mut self,
        object: Expr,
        start: Option<Box<Expr>>,
        span: Span,
    ) -> Result<Expr, BambooError> {
        self.advance(); // : đầu tiên

        let end = if !matches!(self.peek().kind, TokenKind::Colon | TokenKind::RBracket) {
            Some(Box::new(self.parse_expr()?))
        } else {
            None
        };

        let step = if matches!(self.peek().kind, TokenKind::Colon) {
            self.advance(); // : thứ hai
            if !matches!(self.peek().kind, TokenKind::RBracket) {
                Some(Box::new(self.parse_expr()?))
            } else {
                None
            }
        } else {
            None
        };

        if !matches!(self.peek().kind, TokenKind::RBracket) {
            let err_span = self.current_span();
            return Err(BambooError::syntax(
                err_span.line,
                err_span.col,
                "Thiếu dấu ngoặc vuông đóng `]` trong phép cắt đoạn.",
                "Hãy viết theo mẫu `ds[bắt_đầu:kết_thúc]` nhé!",
            ));
        }
        self.advance(); // ]

        Ok(Expr::new(
            ExprKind::Slice {
                object: Box::new(object),
                start,
                end,
                step,
            },
            span,
        ))
    }
}

/// Phân tích mã nguồn Bamboo Script thành cây AST (`Program`).
pub fn parse(source: &str) -> Result<Program, BambooError> {
    let tokens = tokenize(source)?;
    let mut parser = Parser::new(tokens);
    parser.parse_program()
}
