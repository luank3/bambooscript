//! Thư viện `Toán` (Toán học & Thống kê).

use std::f64::consts::PI;

pub const TOAN_PI: f64 = PI;

pub fn round_with_digits(x: f64, digits: i64) -> f64 {
    if digits <= 0 {
        x.round()
    } else {
        let factor = 10f64.powi(digits.min(15) as i32);
        (x * factor).round() / factor
    }
}

pub fn mean(values: &[f64]) -> Option<f64> {
    if values.is_empty() {
        return None;
    }
    let sum: f64 = values.iter().sum();
    Some(sum / (values.len() as f64))
}

pub fn median(values: &[f64]) -> Option<f64> {
    if values.is_empty() {
        return None;
    }
    let mut sorted = values.to_vec();
    sorted.sort_by(|a, b| a.total_cmp(b));
    let n = sorted.len();
    if n % 2 == 1 {
        Some(sorted[n / 2])
    } else {
        Some((sorted[n / 2 - 1] + sorted[n / 2]) / 2.0)
    }
}
