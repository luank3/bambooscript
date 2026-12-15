use bamboo_core::ast::{
    AssignOp, AssignTarget, BinaryOp, Expr, ExprKind, InterpolatedPart, StmtKind, UnaryOp,
};
use bamboo_core::error::ErrorKind;
use bamboo_core::lexer::{tokenize, StringFragment, TokenKind};
use bamboo_core::parser::parse;

// ==================== LEXER TESTS ====================

#[test]
fn test_lex_vietnamese_identifiers() {
    let tokens = tokenize("tên_học_sinh điểm_trung_bình ĐẠI_SỐ _giá_trị_1").unwrap();
    let idents: Vec<&str> = tokens
        .iter()
        .filter_map(|t| match &t.kind {
            TokenKind::Ident(s) => Some(s.as_str()),
            _ => None,
        })
        .collect();
    assert_eq!(
        idents,
        vec!["tên_học_sinh", "điểm_trung_bình", "ĐẠI_SỐ", "_giá_trị_1"]
    );
}

#[test]
fn test_lex_all_keywords() {
    let src = "đúng sai rỗng và hoặc không trong nếu hoặc_nếu không_thì lặp lần khi mỗi dừng bỏ_qua trả_về hàm lớp sử_dụng từ thử nếu_lỗi";
    let tokens = tokenize(src).unwrap();
    let kinds: Vec<TokenKind> = tokens
        .into_iter()
        .map(|t| t.kind)
        .filter(|k| !matches!(k, TokenKind::Newline | TokenKind::Eof))
        .collect();
    assert_eq!(
        kinds,
        vec![
            TokenKind::Dung,
            TokenKind::Sai,
            TokenKind::Rong,
            TokenKind::Va,
            TokenKind::Hoac,
            TokenKind::Khong,
            TokenKind::Trong,
            TokenKind::Neu,
            TokenKind::HoacNeu,
            TokenKind::KhongThi,
            TokenKind::Lap,
            TokenKind::Lan,
            TokenKind::Khi,
            TokenKind::Moi,
            TokenKind::DungLai,
            TokenKind::BoQua,
            TokenKind::TraVe,
            TokenKind::Ham,
            TokenKind::Lop,
            TokenKind::SuDung,
            TokenKind::Tu,
            TokenKind::Thu,
            TokenKind::NeuLoi,
        ]
    );
}

#[test]
fn test_lex_numbers_and_underscores() {
    let tokens = tokenize("42 100_000 3.14 0.5 1e5 2.5e-3").unwrap();
    let nums: Vec<TokenKind> = tokens
        .into_iter()
        .map(|t| t.kind)
        .filter(|k| matches!(k, TokenKind::Int(_) | TokenKind::Float(_)))
        .collect();
    assert_eq!(
        nums,
        vec![
            TokenKind::Int(42),
            TokenKind::Int(100_000),
            TokenKind::Float(3.14),
            TokenKind::Float(0.5),
            TokenKind::Float(100_000.0),
            TokenKind::Float(0.0025),
        ]
    );
}

#[test]
fn test_lex_operators_and_delimiters() {
    let src = "+ - * / // % ** = += -= *= /= //= == != < <= > >= ( ) [ ] { } , : .";
    let tokens = tokenize(src).unwrap();
    let kinds: Vec<TokenKind> = tokens
        .into_iter()
        .map(|t| t.kind)
        .filter(|k| !matches!(k, TokenKind::Newline | TokenKind::Eof))
        .collect();
    assert_eq!(
        kinds,
        vec![
            TokenKind::Plus,
            TokenKind::Minus,
            TokenKind::Star,
            TokenKind::Slash,
            TokenKind::DoubleSlash,
            TokenKind::Percent,
            TokenKind::DoubleStar,
            TokenKind::Eq,
            TokenKind::PlusEq,
            TokenKind::MinusEq,
            TokenKind::StarEq,
            TokenKind::SlashEq,
            TokenKind::DoubleSlashEq,
            TokenKind::EqEq,
            TokenKind::NotEq,
            TokenKind::Lt,
            TokenKind::LtEq,
            TokenKind::Gt,
            TokenKind::GtEq,
            TokenKind::LParen,
            TokenKind::RParen,
            TokenKind::LBracket,
            TokenKind::RBracket,
            TokenKind::LBrace,
            TokenKind::RBrace,
            TokenKind::Comma,
            TokenKind::Colon,
            TokenKind::Dot,
        ]
    );
}

#[test]
fn test_lex_bom_and_crlf_and_comments() {
    let src = "\u{FEFF}# Ghi chú đầu tệp\r\nx = 10 # gán x\r\n";
    let tokens = tokenize(src).unwrap();
    let kinds: Vec<TokenKind> = tokens.into_iter().map(|t| t.kind).collect();
    assert_eq!(
        kinds,
        vec![
            TokenKind::Ident("x".into()),
            TokenKind::Eq,
            TokenKind::Int(10),
            TokenKind::Newline,
            TokenKind::Eof,
        ]
    );
}

#[test]
fn test_lex_indent_dedent_nested() {
    let src = "\
nếu đúng:
    a = 1
    nếu sai:
        b = 2
c = 3
";
    let tokens = tokenize(src).unwrap();
    let kinds: Vec<TokenKind> = tokens.into_iter().map(|t| t.kind).collect();
    assert_eq!(
        kinds,
        vec![
            TokenKind::Neu,
            TokenKind::Dung,
            TokenKind::Colon,
            TokenKind::Newline,
            TokenKind::Indent,
            TokenKind::Ident("a".into()),
            TokenKind::Eq,
            TokenKind::Int(1),
            TokenKind::Newline,
            TokenKind::Neu,
            TokenKind::Sai,
            TokenKind::Colon,
            TokenKind::Newline,
            TokenKind::Indent,
            TokenKind::Ident("b".into()),
            TokenKind::Eq,
            TokenKind::Int(2),
            TokenKind::Newline,
            TokenKind::Dedent,
            TokenKind::Dedent,
            TokenKind::Ident("c".into()),
            TokenKind::Eq,
            TokenKind::Int(3),
            TokenKind::Newline,
            TokenKind::Eof,
        ]
    );
}

#[test]
fn test_lex_dedent_at_eof_without_trailing_newline() {
    let src = "nếu đúng:\n    x = 1";
    let tokens = tokenize(src).unwrap();
    let kinds: Vec<TokenKind> = tokens.into_iter().map(|t| t.kind).collect();
    assert_eq!(
        kinds,
        vec![
            TokenKind::Neu,
            TokenKind::Dung,
            TokenKind::Colon,
            TokenKind::Newline,
            TokenKind::Indent,
            TokenKind::Ident("x".into()),
            TokenKind::Eq,
            TokenKind::Int(1),
            TokenKind::Newline,
            TokenKind::Dedent,
            TokenKind::Eof,
        ]
    );
}

#[test]
fn test_lex_blank_and_comment_lines_inside_block() {
    let src = "\
nếu đúng:
    x = 1

  # ghi chú thụt lề khác
    y = 2
";
    let tokens = tokenize(src).unwrap();
    let dedent_count = tokens
        .iter()
        .filter(|t| matches!(t.kind, TokenKind::Dedent))
        .count();
    let indent_count = tokens
        .iter()
        .filter(|t| matches!(t.kind, TokenKind::Indent))
        .count();
    assert_eq!(indent_count, 1);
    assert_eq!(dedent_count, 1);
}

#[test]
fn test_lex_multiline_parens_ignore_indentation() {
    let src = "\
ds = [
    1,
      2,
  3
]
";
    let tokens = tokenize(src).unwrap();
    assert!(!tokens.iter().any(|t| matches!(t.kind, TokenKind::Indent | TokenKind::Dedent)));
}

#[test]
fn test_lex_tab_indentation_error() {
    let src = "nếu đúng:\n\tx = 1\n";
    let err = tokenize(src).unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiThutLe);
    assert_eq!(err.dong, 2);
}

#[test]
fn test_lex_mismatched_dedent_error() {
    let src = "nếu đúng:\n    x = 1\n  y = 2\n";
    let err = tokenize(src).unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiThutLe);
    assert_eq!(err.dong, 3);
}

#[test]
fn test_lex_plain_strings_and_escaped_braces() {
    let src = r#""Xin chào\n{{bạn}}" 'Ký tự \'đặc biệt\''"#;
    let tokens = tokenize(src).unwrap();
    assert_eq!(tokens[0].kind, TokenKind::String("Xin chào\n{bạn}".into()));
    assert_eq!(tokens[1].kind, TokenKind::String("Ký tự 'đặc biệt'".into()));
}

#[test]
fn test_lex_interpolated_string_simple_and_nested() {
    let src = r#""Xin chào {tên}, điểm: {học_sinh['toán'] + 1}!""#;
    let tokens = tokenize(src).unwrap();
    match &tokens[0].kind {
        TokenKind::InterpolatedString(parts) => {
            assert_eq!(parts.len(), 5);
            assert_eq!(parts[0], StringFragment::Literal("Xin chào ".into()));
            assert!(matches!(&parts[1], StringFragment::Expr { source, .. } if source == "tên"));
            assert_eq!(parts[2], StringFragment::Literal(", điểm: ".into()));
            assert!(
                matches!(&parts[3], StringFragment::Expr { source, .. } if source == "học_sinh['toán'] + 1")
            );
            assert_eq!(parts[4], StringFragment::Literal("!".into()));
        }
        other => panic!("Expected InterpolatedString, got {:?}", other),
    }
}

#[test]
fn test_lex_unclosed_string_error() {
    let err = tokenize("\"Xin chào").unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiCuPhap);
}

#[test]
fn test_lex_unclosed_interpolation_brace_error() {
    let err = tokenize("\"Xin chào {tên\"").unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiCuPhap);
}

#[test]
fn test_lex_empty_interpolation_error() {
    let err = tokenize("\"Xin chào {  }\"").unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiCuPhap);
}

#[test]
fn test_lex_stray_closing_brace_in_string_error() {
    let err = tokenize("\"Xin chào } bạn\"").unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiCuPhap);
}

#[test]
fn test_lex_invalid_number_ident_error() {
    let err = tokenize("123biến").unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiCuPhap);
}

#[test]
fn test_lex_standalone_bang_error() {
    let err = tokenize("!đúng").unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiCuPhap);
}

#[test]
fn test_lex_invalid_char_error() {
    let err = tokenize("x = 1 @ 2").unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiCuPhap);
}

// ==================== PARSER & AST TESTS ====================

#[test]
fn test_parse_assignments_and_compound_ops() {
    let src = "\
x = 10
x += 5
x -= 2
x *= 3
x /= 2
x //= 2
ds[0] = 99
đối_tượng.tên = \"An\"
";
    let prog = parse(src).unwrap();
    assert_eq!(prog.statements.len(), 8);

    assert!(matches!(
        &prog.statements[0].kind,
        StmtKind::Assign {
            target: AssignTarget::Ident(n),
            op: AssignOp::Assign,
            ..
        } if n == "x"
    ));
    assert!(matches!(
        &prog.statements[1].kind,
        StmtKind::Assign { op: AssignOp::AddAssign, .. }
    ));
    assert!(matches!(
        &prog.statements[2].kind,
        StmtKind::Assign { op: AssignOp::SubAssign, .. }
    ));
    assert!(matches!(
        &prog.statements[3].kind,
        StmtKind::Assign { op: AssignOp::MulAssign, .. }
    ));
    assert!(matches!(
        &prog.statements[4].kind,
        StmtKind::Assign { op: AssignOp::DivAssign, .. }
    ));
    assert!(matches!(
        &prog.statements[5].kind,
        StmtKind::Assign { op: AssignOp::FloorDivAssign, .. }
    ));
    assert!(matches!(
        &prog.statements[6].kind,
        StmtKind::Assign {
            target: AssignTarget::Index { .. },
            ..
        }
    ));
    assert!(matches!(
        &prog.statements[7].kind,
        StmtKind::Assign {
            target: AssignTarget::Attr { attr, .. },
            ..
        } if attr == "tên"
    ));
}

#[test]
fn test_parse_operator_precedence_mul_before_add() {
    let prog = parse("1 + 2 * 3").unwrap();
    let StmtKind::Expr(expr) = &prog.statements[0].kind else {
        panic!("expected expr");
    };
    let ExprKind::Binary { left, op, right } = &expr.kind else {
        panic!("expected binary");
    };
    assert_eq!(*op, BinaryOp::Add);
    assert_eq!(left.kind, ExprKind::Int(1));
    assert!(matches!(
        &right.kind,
        ExprKind::Binary {
            op: BinaryOp::Mul,
            ..
        }
    ));
}

#[test]
fn test_parse_power_right_associative_and_unary_precedence() {
    // 2 ** 3 ** 2 == 2 ** (3 ** 2)
    let prog = parse("2 ** 3 ** 2").unwrap();
    let StmtKind::Expr(expr) = &prog.statements[0].kind else {
        panic!("expected expr");
    };
    let ExprKind::Binary { left, op, right } = &expr.kind else {
        panic!("expected binary");
    };
    assert_eq!(*op, BinaryOp::Pow);
    assert_eq!(left.kind, ExprKind::Int(2));
    assert!(matches!(
        &right.kind,
        ExprKind::Binary {
            op: BinaryOp::Pow,
            ..
        }
    ));

    // -2 ** 2 == -(2 ** 2)
    let prog2 = parse("-2 ** 2").unwrap();
    let StmtKind::Expr(expr2) = &prog2.statements[0].kind else {
        panic!("expected expr");
    };
    assert!(matches!(
        &expr2.kind,
        ExprKind::Unary {
            op: UnaryOp::Neg,
            expr,
        } if matches!(&expr.kind, ExprKind::Binary { op: BinaryOp::Pow, .. })
    ));
}

#[test]
fn test_parse_logic_and_not_in_precedence() {
    let prog = parse("không a == b và c không trong ds hoặc d").unwrap();
    let StmtKind::Expr(expr) = &prog.statements[0].kind else {
        panic!("expected expr");
    };
    let ExprKind::Binary { left, op, .. } = &expr.kind else {
        panic!("expected Or");
    };
    assert_eq!(*op, BinaryOp::Or);
    let ExprKind::Binary {
        left: and_l,
        op: and_op,
        right: and_r,
    } = &left.kind
    else {
        panic!("expected And");
    };
    assert_eq!(*and_op, BinaryOp::And);
    assert!(matches!(
        &and_l.kind,
        ExprKind::Unary { op: UnaryOp::Not, expr } if matches!(&expr.kind, ExprKind::Binary { op: BinaryOp::Eq, .. })
    ));
    assert!(matches!(
        &and_r.kind,
        ExprKind::Binary {
            op: BinaryOp::NotIn,
            ..
        }
    ));
}

#[test]
fn test_parse_postfix_chaining_and_keyword_args() {
    let prog = parse("biểu_đồ.vẽ_cột(nhãn, giá_trị, tiêu_đề=\"Điểm\")[0].tên").unwrap();
    let StmtKind::Expr(expr) = &prog.statements[0].kind else {
        panic!("expected expr");
    };
    let ExprKind::Attr { object, attr } = &expr.kind else {
        panic!("expected Attr");
    };
    assert_eq!(attr, "tên");
    let ExprKind::Index { object: call_obj, .. } = &object.kind else {
        panic!("expected Index");
    };
    let ExprKind::Call { callee, args } = &call_obj.kind else {
        panic!("expected Call");
    };
    assert!(matches!(&callee.kind, ExprKind::Attr { attr, .. } if attr == "vẽ_cột"));
    assert_eq!(args.len(), 3);
    assert_eq!(args[0].name, None);
    assert_eq!(args[2].name.as_deref(), Some("tiêu_đề"));
}

#[test]
fn test_parse_slices() {
    let prog = parse("ds[1:3]\nds[:2]\nds[1:]\nds[:]\nds[::2]\n").unwrap();
    assert_eq!(prog.statements.len(), 5);
    for stmt in &prog.statements {
        assert!(matches!(
            &stmt.kind,
            StmtKind::Expr(Expr {
                kind: ExprKind::Slice { .. },
                ..
            })
        ));
    }
}

#[test]
fn test_parse_list_and_dict_literals() {
    let prog = parse("ds = [1, 2, 3,]\ntđ = {\"tên\": \"An\", \"tuổi\": 10,}").unwrap();
    assert_eq!(prog.statements.len(), 2);
    assert!(matches!(
        &prog.statements[0].kind,
        StmtKind::Assign {
            value: bamboo_core::ast::Expr { kind: ExprKind::List(items), .. },
            ..
        } if items.len() == 3
    ));
    assert!(matches!(
        &prog.statements[1].kind,
        StmtKind::Assign {
            value: bamboo_core::ast::Expr { kind: ExprKind::Dict(entries), .. },
            ..
        } if entries.len() == 2
    ));
}

#[test]
fn test_parse_interpolated_string_ast() {
    let prog = parse("câu = \"Tổng là {a + b * 2}\"").unwrap();
    let StmtKind::Assign { value, .. } = &prog.statements[0].kind else {
        panic!("expected assign");
    };
    let ExprKind::InterpolatedString(parts) = &value.kind else {
        panic!("expected interpolated string");
    };
    assert_eq!(parts.len(), 2);
    assert_eq!(parts[0], InterpolatedPart::Literal("Tổng là ".into()));
    assert!(matches!(
        &parts[1],
        InterpolatedPart::Expr(e) if matches!(&e.kind, ExprKind::Binary { op: BinaryOp::Add, .. })
    ));
}

#[test]
fn test_parse_if_elif_else() {
    let src = "\
nếu điểm >= 8.0:
    loại = \"Giỏi\"
hoặc_nếu điểm >= 6.5:
    loại = \"Khá\"
không_thì:
    loại = \"Cần cố gắng\"
";
    let prog = parse(src).unwrap();
    assert_eq!(prog.statements.len(), 1);
    let StmtKind::If {
        then_body,
        elif_branches,
        else_body,
        ..
    } = &prog.statements[0].kind
    else {
        panic!("expected If");
    };
    assert_eq!(then_body.len(), 1);
    assert_eq!(elif_branches.len(), 1);
    assert_eq!(else_body.as_ref().unwrap().len(), 1);
}

#[test]
fn test_parse_loops_and_control_flow() {
    let src = "\
lặp 4 lần:
    BútVẽ.đi(100)
khi i < 10:
    nếu i == 5:
        dừng
    i += 1
mỗi x trong ds:
    nếu x < 0:
        bỏ_qua
    hiện(x)
";
    let prog = parse(src).unwrap();
    assert_eq!(prog.statements.len(), 3);
    assert!(matches!(&prog.statements[0].kind, StmtKind::Repeat { .. }));
    assert!(matches!(&prog.statements[1].kind, StmtKind::While { .. }));
    assert!(matches!(
        &prog.statements[2].kind,
        StmtKind::ForEach { var, .. } if var == "x"
    ));
}

#[test]
fn test_parse_func_def_with_defaults_and_vararg() {
    let src = "\
hàm tính_tổng(a, b=0, *thêm):
    trả_về a + b
";
    let prog = parse(src).unwrap();
    let StmtKind::FuncDef { name, params, body } = &prog.statements[0].kind else {
        panic!("expected FuncDef");
    };
    assert_eq!(name, "tính_tổng");
    assert_eq!(params.len(), 3);
    assert_eq!(params[0].name, "a");
    assert!(params[0].default.is_none());
    assert_eq!(params[1].name, "b");
    assert!(params[1].default.is_some());
    assert_eq!(params[2].name, "thêm");
    assert!(params[2].is_vararg);
    assert!(matches!(&body[0].kind, StmtKind::Return(Some(_))));
}

#[test]
fn test_parse_return_without_value() {
    let src = "hàm dừng_sớm():\n    trả_về\n";
    let prog = parse(src).unwrap();
    let StmtKind::FuncDef { body, .. } = &prog.statements[0].kind else {
        panic!("expected FuncDef");
    };
    assert!(matches!(&body[0].kind, StmtKind::Return(None)));
}

#[test]
fn test_parse_class_def_and_inheritance() {
    let src = "\
lớp HọcSinh:
    hàm khởi_tạo(đối_tượng, tên):
        đối_tượng.tên = tên

lớp HọcSinhGiỏi(HọcSinh):
    hàm chào(đối_tượng):
        trả_về \"Xin chào {đối_tượng.tên}\"
";
    let prog = parse(src).unwrap();
    assert_eq!(prog.statements.len(), 2);
    assert!(matches!(
        &prog.statements[0].kind,
        StmtKind::ClassDef { name, parent: None, .. } if name == "HọcSinh"
    ));
    assert!(matches!(
        &prog.statements[1].kind,
        StmtKind::ClassDef { name, parent: Some(p), .. } if name == "HọcSinhGiỏi" && p == "HọcSinh"
    ));
}

#[test]
fn test_parse_imports() {
    let src = "\
sử_dụng BútVẽ
từ Toán sử_dụng căn, PI
từ BiểuĐồ sử_dụng *
";
    let prog = parse(src).unwrap();
    assert_eq!(prog.statements.len(), 3);
    assert!(matches!(
        &prog.statements[0].kind,
        StmtKind::Import { module } if module == "BútVẽ"
    ));
    assert!(matches!(
        &prog.statements[1].kind,
        StmtKind::FromImport { module, names } if module == "Toán" && names == &vec!["căn".to_string(), "PI".to_string()]
    ));
    assert!(matches!(
        &prog.statements[2].kind,
        StmtKind::FromImport { module, names } if module == "BiểuĐồ" && names == &vec!["*".to_string()]
    ));
}

#[test]
fn test_parse_try_catch() {
    let src = "\
thử:
    x = 10 / 0
nếu_lỗi:
    hiện(\"Có lỗi xảy ra\")

thử:
    y = số_nguyên(\"abc\")
nếu_lỗi lỗi:
    hiện(lỗi)
";
    let prog = parse(src).unwrap();
    assert_eq!(prog.statements.len(), 2);
    assert!(matches!(
        &prog.statements[0].kind,
        StmtKind::TryCatch {
            error_var: None,
            ..
        }
    ));
    assert!(matches!(
        &prog.statements[1].kind,
        StmtKind::TryCatch {
            error_var: Some(v),
            ..
        } if v == "lỗi"
    ));
}

// ==================== VIETNAMESE ERROR MESSAGE TESTS ====================

#[test]
fn test_error_missing_colon_in_if() {
    let err = parse("nếu x > 5\n    hiện(x)\n").unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiCuPhap);
    assert_eq!(err.dong, 1);
    assert!(err.thong_bao.contains("hai chấm"));
    assert!(err.goi_y.is_some());
}

#[test]
fn test_error_missing_colon_in_func() {
    let err = parse("hàm chào()\n    hiện(\"hi\")\n").unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiCuPhap);
    assert!(err.thong_bao.contains("hai chấm"));
}

#[test]
fn test_error_missing_indent_after_colon() {
    let err = parse("nếu đúng:\nhiện(1)\n").unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiThutLe);
    assert_eq!(err.dong, 2);
}

#[test]
fn test_error_leading_indent_at_top_level() {
    let err = parse("    x = 1\n").unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiThutLe);
    assert_eq!(err.dong, 1);
}

#[test]
fn test_error_repeat_missing_lan() {
    let err = parse("lặp 5:\n    hiện(1)\n").unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiCuPhap);
    assert!(err.thong_bao.contains("lần"));
}

#[test]
fn test_error_elif_without_if() {
    let err = parse("hoặc_nếu đúng:\n    hiện(1)\n").unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiCuPhap);
    assert!(err.thong_bao.contains("hoặc_nếu"));
}

#[test]
fn test_error_catch_without_try() {
    let err = parse("nếu_lỗi:\n    hiện(1)\n").unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiCuPhap);
    assert!(err.thong_bao.contains("nếu_lỗi"));
}

#[test]
fn test_error_non_default_param_after_default() {
    let err = parse("hàm f(a=1, b):\n    trả_về a\n").unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiCuPhap);
}

#[test]
fn test_error_positional_arg_after_keyword_arg() {
    let err = parse("f(tên=\"An\", 10)").unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiCuPhap);
}

#[test]
fn test_error_invalid_assignment_target() {
    let err = parse("10 = 20").unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiCuPhap);
}

#[test]
fn test_error_display_format() {
    let err = parse("nếu đúng\n    hiện(1)\n").unwrap_err();
    let formatted = err.to_string();
    assert!(formatted.contains("LỗiCúPháp"));
    assert!(formatted.contains("dòng 1"));
    assert!(formatted.contains("Gợi ý:"));
}

#[test]
fn test_parse_full_realistic_program() {
    let src = "\
sử_dụng BútVẽ
từ Toán sử_dụng căn

lớp HìnhVuông:
    hàm khởi_tạo(đối_tượng, cạnh=100):
        đối_tượng.cạnh = cạnh

    hàm vẽ(đối_tượng, màu_sắc=\"đỏ\"):
        BútVẽ.màu(màu_sắc)
        lặp 4 lần:
            BútVẽ.đi(đối_tượng.cạnh)
            BútVẽ.phải(90)

hv = HìnhVuông(120)
hv.vẽ(\"xanh dương\")
hiện(\"Đường chéo: {căn(2) * hv.cạnh}\")
";
    let prog = parse(src).unwrap();
    assert_eq!(prog.statements.len(), 6);
}
