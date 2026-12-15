//! Thư viện âm thanh `ÂmThanh` (tổng hợp qua Web Audio API ở trình duyệt).

/// Lệnh phát âm thanh sinh ra trong quá trình chạy chương trình.
#[derive(Debug, Clone, PartialEq)]
pub enum SoundCommand {
    Tone {
        instrument: String,
        freq: f64,
        duration: f64,
    },
    Rest {
        duration: f64,
    },
    Effect {
        name: String,
    },
}

/// Quy đổi tên nốt chuẩn quốc tế (vd `"C4"`, `"F#4"`, `"Bb3"`, `"A4"`) sang tần số Hz.
pub fn note_to_freq(note: &str) -> Option<f64> {
    let s = note.trim();
    if s.is_empty() {
        return None;
    }
    let mut chars = s.chars();
    let letter = chars.next()?.to_ascii_uppercase();
    let base_semitone: i32 = match letter {
        'C' => 0,
        'D' => 2,
        'E' => 4,
        'F' => 5,
        'G' => 7,
        'A' => 9,
        'B' => 11,
        _ => return None,
    };

    let rest: String = chars.collect();
    let (accidental, oct_str) = if let Some(after) = rest.strip_prefix('#') {
        (1, after)
    } else if let Some(after) = rest.strip_prefix('b') {
        (-1, after)
    } else {
        (0, rest.as_str())
    };

    let octave: i32 = oct_str.parse().ok()?;
    if !(0..=8).contains(&octave) {
        return None;
    }

    let midi = (octave + 1) * 12 + base_semitone + accidental;
    Some(440.0 * 2f64.powf((midi as f64 - 69.0) / 12.0))
}

/// Chuẩn hóa tên nhạc cụ tiếng Việt.
pub fn normalize_instrument(kind: &str) -> Option<&'static str> {
    match kind.trim().to_lowercase().as_str() {
        "piano" => Some("piano"),
        "sin" | "sine" => Some("sin"),
        "vuông" | "square" => Some("vuông"),
        "tam_giác" | "tam giác" | "triangle" => Some("tam_giác"),
        "răng_cưa" | "răng cưa" | "sawtooth" => Some("răng_cưa"),
        _ => None,
    }
}

/// Chuẩn hóa tên hiệu ứng game.
pub fn normalize_effect(name: &str) -> Option<&'static str> {
    match name.trim().to_lowercase().as_str() {
        "ăn_điểm" | "ăn điểm" => Some("ăn_điểm"),
        "nhảy" => Some("nhảy"),
        "thắng" => Some("thắng"),
        "thua" => Some("thua"),
        _ => None,
    }
}

/// Trạng thái hiện tại của bộ phát `ÂmThanh`.
#[derive(Debug, Clone)]
pub struct SoundState {
    pub instrument: String,
    pub commands: Vec<SoundCommand>,
}

impl Default for SoundState {
    fn default() -> Self {
        Self {
            instrument: "piano".to_string(),
            commands: Vec::new(),
        }
    }
}

impl SoundState {
    pub fn set_instrument(&mut self, kind: &str) -> bool {
        if let Some(norm) = normalize_instrument(kind) {
            self.instrument = norm.to_string();
            true
        } else {
            false
        }
    }

    pub fn play_note(&mut self, note: &str, duration: f64) -> bool {
        if let Some(freq) = note_to_freq(note) {
            self.commands.push(SoundCommand::Tone {
                instrument: self.instrument.clone(),
                freq,
                duration: duration.clamp(0.02, 5.0),
            });
            true
        } else {
            false
        }
    }

    pub fn play_freq(&mut self, freq: f64, duration: f64) {
        if freq > 0.0 {
            self.commands.push(SoundCommand::Tone {
                instrument: self.instrument.clone(),
                freq: freq.clamp(20.0, 20000.0),
                duration: duration.clamp(0.02, 5.0),
            });
        }
    }

    pub fn rest(&mut self, duration: f64) {
        self.commands.push(SoundCommand::Rest {
            duration: duration.clamp(0.01, 5.0),
        });
    }

    pub fn play_effect(&mut self, name: &str) -> bool {
        if let Some(norm) = normalize_effect(name) {
            self.commands.push(SoundCommand::Effect {
                name: norm.to_string(),
            });
            true
        } else {
            false
        }
    }
}
