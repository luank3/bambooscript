//! Thư viện đồ họa rùa 2D `BútVẽ`.

/// Lệnh vẽ 2D sinh ra bởi `BútVẽ` để trình duyệt hoặc test tiêu thụ.
#[derive(Debug, Clone, PartialEq)]
pub enum DrawCommand {
    Color {
        value: String,
    },
    Line {
        x1: f64,
        y1: f64,
        x2: f64,
        y2: f64,
        width: f64,
        color: String,
    },
    Circle {
        x: f64,
        y: f64,
        radius: f64,
        width: f64,
        color: String,
    },
    Fill {
        color: String,
    },
    Clear,
}

/// Ánh xạ tên màu tiếng Việt sang mã hex chuẩn.
pub fn resolve_color(name_or_hex: &str) -> String {
    let trimmed = name_or_hex.trim();
    match trimmed.to_lowercase().as_str() {
        "đỏ" => "#e11d48".to_string(),
        "xanh dương" | "xanh_dương" => "#2563eb".to_string(),
        "xanh lá" | "xanh_lá" => "#16a34a".to_string(),
        "vàng" => "#eab308".to_string(),
        "cam" => "#f97316".to_string(),
        "tím" => "#9333ea".to_string(),
        "hồng" => "#ec4899".to_string(),
        "nâu" => "#92400e".to_string(),
        "đen" => "#111827".to_string(),
        "trắng" => "#ffffff".to_string(),
        "xám" => "#6b7280".to_string(),
        _ => trimmed.to_string(),
    }
}

/// Trạng thái hiện tại của rùa `BútVẽ`.
#[derive(Debug, Clone)]
pub struct TurtleState {
    pub x: f64,
    pub y: f64,
    /// Góc hướng tính theo độ (0 = hướng phải / Đông, ngược chiều kim đồng hồ hoặc theo chuẩn Turtle).
    pub angle_deg: f64,
    pub pen_down: bool,
    pub color: String,
    pub width: f64,
    pub commands: Vec<DrawCommand>,
}

impl Default for TurtleState {
    fn default() -> Self {
        Self {
            x: 0.0,
            y: 0.0,
            angle_deg: 0.0,
            pen_down: true,
            color: "#111827".to_string(),
            width: 2.0,
            commands: Vec::new(),
        }
    }
}

impl TurtleState {
    pub fn forward(&mut self, distance: f64) {
        let rad = self.angle_deg.to_radians();
        let nx = self.x + distance * rad.cos();
        let ny = self.y + distance * rad.sin();
        if self.pen_down {
            self.commands.push(DrawCommand::Line {
                x1: self.x,
                y1: self.y,
                x2: nx,
                y2: ny,
                width: self.width,
                color: self.color.clone(),
            });
        }
        self.x = nx;
        self.y = ny;
    }

    pub fn backward(&mut self, distance: f64) {
        self.forward(-distance);
    }

    pub fn left(&mut self, angle: f64) {
        self.angle_deg += angle;
    }

    pub fn right(&mut self, angle: f64) {
        self.angle_deg -= angle;
    }

    pub fn circle(&mut self, radius: f64) {
        if self.pen_down {
            self.commands.push(DrawCommand::Circle {
                x: self.x,
                y: self.y,
                radius: radius.abs(),
                width: self.width,
                color: self.color.clone(),
            });
        }
    }

    pub fn goto(&mut self, x: f64, y: f64) {
        if self.pen_down {
            self.commands.push(DrawCommand::Line {
                x1: self.x,
                y1: self.y,
                x2: x,
                y2: y,
                width: self.width,
                color: self.color.clone(),
            });
        }
        self.x = x;
        self.y = y;
    }

    pub fn set_color(&mut self, name_or_hex: &str) {
        let resolved = resolve_color(name_or_hex);
        self.color = resolved.clone();
        self.commands.push(DrawCommand::Color { value: resolved });
    }

    pub fn set_width(&mut self, width: f64) {
        self.width = width.max(0.5);
    }

    pub fn pen_up(&mut self) {
        self.pen_down = false;
    }

    pub fn pen_down(&mut self) {
        self.pen_down = true;
    }

    pub fn fill(&mut self, name_or_hex: &str) {
        let resolved = resolve_color(name_or_hex);
        self.commands.push(DrawCommand::Fill { color: resolved });
    }

    pub fn clear(&mut self) {
        self.commands.clear();
        self.commands.push(DrawCommand::Clear);
        self.x = 0.0;
        self.y = 0.0;
        self.angle_deg = 0.0;
    }
}
