//! Thư viện chuẩn tích hợp: `BútVẽ`, `Toán`, `BiểuĐồ`.

pub mod bieu_do;
pub mod but_ve;
pub mod toan;

pub use bieu_do::{ChartKind, ChartSpec, FUNCTION_SAMPLE_POINTS};
pub use but_ve::{resolve_color, DrawCommand, TurtleState};
