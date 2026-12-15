//! Hệ thống thông báo lỗi tiếng Việt thân thiện cho Bamboo Script.

use std::fmt;

/// Phân loại lỗi biên dịch và thực thi trong Bamboo Script.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ErrorKind {
    /// Lỗi cú pháp (`LỗiCúPháp`)
    LoiCuPhap,
    /// Lỗi thụt đầu dòng (`LỗiThụtLề`)
    LoiThutLe,
    /// Lỗi tên biến chưa khai báo (`LỗiTênBiến`)
    LoiTenBien,
    /// Lỗi kiểu dữ liệu (`LỗiKiểuDữLiệu`)
    LoiKieuDuLieu,
    /// Lỗi truy cập chỉ số (`LỗiChỉSố`)
    LoiChiSo,
    /// Lỗi chia cho 0 (`LỗiChiaChoKhông`)
    LoiChiaChoKhong,
    /// Lỗi vượt quá giới hạn bước thực thi (`LỗiVượtGiớiHạnBước`)
    LoiVuotGioiHanBuoc,
    /// Lỗi thực thi chung (`LỗiThựcThi`)
    LoiThucThi,
}

impl ErrorKind {
    /// Tên tiếng Việt hiển thị cho loại lỗi.
    pub fn label(&self) -> &'static str {
        match self {
            ErrorKind::LoiCuPhap => "LỗiCúPháp",
            ErrorKind::LoiThutLe => "LỗiThụtLề",
            ErrorKind::LoiTenBien => "LỗiTênBiến",
            ErrorKind::LoiKieuDuLieu => "LỗiKiểuDữLiệu",
            ErrorKind::LoiChiSo => "LỗiChỉSố",
            ErrorKind::LoiChiaChoKhong => "LỗiChiaChoKhông",
            ErrorKind::LoiVuotGioiHanBuoc => "LỗiVượtGiớiHạnBước",
            ErrorKind::LoiThucThi => "LỗiThựcThi",
        }
    }
}

impl fmt::Display for ErrorKind {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.label())
    }
}

/// Vị trí trong mã nguồn (dòng và cột bắt đầu từ 1).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct Span {
    pub line: usize,
    pub col: usize,
}

impl Span {
    pub fn new(line: usize, col: usize) -> Self {
        Self { line, col }
    }
}

/// Cấu trúc lỗi chuẩn của Bamboo Script.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BambooError {
    pub loai_loi: ErrorKind,
    pub dong: usize,
    pub cot: usize,
    pub thong_bao: String,
    pub goi_y: Option<String>,
}

impl BambooError {
    pub fn new(
        loai_loi: ErrorKind,
        dong: usize,
        cot: usize,
        thong_bao: impl Into<String>,
        goi_y: Option<String>,
    ) -> Self {
        Self {
            loai_loi,
            dong,
            cot,
            thong_bao: thong_bao.into(),
            goi_y,
        }
    }

    pub fn syntax(
        dong: usize,
        cot: usize,
        thong_bao: impl Into<String>,
        goi_y: impl Into<String>,
    ) -> Self {
        Self::new(
            ErrorKind::LoiCuPhap,
            dong,
            cot,
            thong_bao,
            Some(goi_y.into()),
        )
    }

    pub fn indentation(
        dong: usize,
        cot: usize,
        thong_bao: impl Into<String>,
        goi_y: impl Into<String>,
    ) -> Self {
        Self::new(
            ErrorKind::LoiThutLe,
            dong,
            cot,
            thong_bao,
            Some(goi_y.into()),
        )
    }

    pub fn missing_colon(dong: usize, cot: usize) -> Self {
        Self::syntax(
            dong,
            cot,
            format!("Thiếu dấu hai chấm `:` ở cuối dòng {}.", dong),
            "Hãy thêm `:` để bắt đầu khối lệnh bên trong nhé!",
        )
    }
}

impl fmt::Display for BambooError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(
            f,
            "{} (dòng {}, cột {}): {}",
            self.loai_loi, self.dong, self.cot, self.thong_bao
        )?;
        if let Some(ref hint) = self.goi_y {
            write!(f, " Gợi ý: {}", hint)?;
        }
        Ok(())
    }
}

impl std::error::Error for BambooError {}
