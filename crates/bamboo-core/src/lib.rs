//! Thư viện lõi của Bamboo Script: lexer, parser, AST và hệ thống lỗi tiếng Việt.

pub mod ast;
pub mod builtins;
pub mod error;
pub mod interpreter;
pub mod lexer;
pub mod parser;
pub mod stdlib;
pub mod transpiler;

pub use error::{BambooError, ErrorKind, Span};
pub use lexer::tokenize;
pub use parser::parse;
