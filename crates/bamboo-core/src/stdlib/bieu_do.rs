//! Thư viện `BiểuĐồ` (Trực quan hóa dữ liệu).

/// Loại biểu đồ được hỗ trợ.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ChartKind {
    Bar,
    Line,
    Pie,
    Function,
}

impl ChartKind {
    pub fn as_str(&self) -> &'static str {
        match self {
            ChartKind::Bar => "bar",
            ChartKind::Line => "line",
            ChartKind::Pie => "pie",
            ChartKind::Function => "function",
        }
    }
}

/// Đặc tả biểu đồ để truyền sang Canvas/Chart renderer ở giao diện Web.
#[derive(Debug, Clone, PartialEq)]
pub struct ChartSpec {
    pub kind: ChartKind,
    pub title: String,
    pub labels: Vec<String>,
    pub values: Vec<f64>,
}

/// Số điểm lấy mẫu mặc định cho `vẽ_hàm`.
pub const FUNCTION_SAMPLE_POINTS: usize = 200;
