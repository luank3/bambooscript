//! Thư viện lõi của Bamboo Script: lexer, parser, AST, interpreter, stdlib và Python transpiler.

pub mod ast;
pub mod builtins;
pub mod error;
pub mod interpreter;
pub mod lexer;
pub mod parser;
pub mod stdlib;
pub mod transpiler;

pub use error::{BambooError, ErrorKind, Span};
pub use interpreter::{
    run, run_session, Interpreter, RunResult, RunSessionResult, RunStatus, TraceFrame, TraceVar,
    Value, DEFAULT_MAX_STEPS, MAX_TRACE_FRAMES,
};
pub use lexer::tokenize;
pub use parser::parse;
pub use stdlib::{
    ChartKind, ChartSpec, DrawCommand, GameState, GameText, SoundCommand, SpriteData,
};
pub use transpiler::to_python;
