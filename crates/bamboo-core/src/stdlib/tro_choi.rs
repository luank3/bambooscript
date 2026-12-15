//! Thư viện làm mini-game 2D tối giản `TròChơi`.

use std::cell::RefCell;
use std::collections::HashSet;
use std::rc::Rc;

use crate::stdlib::but_ve::resolve_color;

/// Dữ liệu một nhân vật (sprite) trên màn hình `TròChơi`.
#[derive(Debug, Clone)]
pub struct SpriteData {
    pub id: usize,
    pub name: String,
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
    pub color: String,
    pub icon: String,
    pub hidden: bool,
}

impl SpriteData {
    pub fn collides_with(&self, other: &SpriteData) -> bool {
        if self.hidden || other.hidden {
            return false;
        }
        self.x < other.x + other.width
            && self.x + self.width > other.x
            && self.y < other.y + other.height
            && self.y + self.height > other.y
    }
}

/// Dòng chữ hiển thị trên màn hình `TròChơi`.
#[derive(Debug, Clone, PartialEq)]
pub struct GameText {
    pub text: String,
    pub x: f64,
    pub y: f64,
    pub color: String,
}

/// Trạng thái màn hình và vòng lặp của `TròChơi`.
#[derive(Debug, Clone)]
pub struct GameState {
    pub enabled: bool,
    pub width: f64,
    pub height: f64,
    pub background: String,
    pub sprites: Vec<Rc<RefCell<SpriteData>>>,
    pub texts: Vec<GameText>,
    pub score: i64,
    pub game_over: bool,
    pub message: String,
    pub pressed_keys: HashSet<String>,
    next_sprite_id: usize,
}

impl Default for GameState {
    fn default() -> Self {
        Self {
            enabled: false,
            width: 480.0,
            height: 360.0,
            background: "#0f172a".to_string(),
            sprites: Vec::new(),
            texts: Vec::new(),
            score: 0,
            game_over: false,
            message: String::new(),
            pressed_keys: HashSet::new(),
            next_sprite_id: 1,
        }
    }
}

impl GameState {
    pub fn create_screen(&mut self, width: f64, height: f64, background: &str) {
        self.enabled = true;
        self.width = width.clamp(160.0, 1280.0);
        self.height = height.clamp(120.0, 960.0);
        self.background = resolve_color(background);
    }

    pub fn create_sprite(
        &mut self,
        name: String,
        x: f64,
        y: f64,
        width: f64,
        height: f64,
        color: &str,
        icon: String,
    ) -> Rc<RefCell<SpriteData>> {
        self.enabled = true;
        let id = self.next_sprite_id;
        self.next_sprite_id += 1;
        let sprite = Rc::new(RefCell::new(SpriteData {
            id,
            name,
            x,
            y,
            width: width.max(1.0),
            height: height.max(1.0),
            color: resolve_color(color),
            icon,
            hidden: false,
        }));
        self.sprites.push(Rc::clone(&sprite));
        sprite
    }

    pub fn is_key_pressed(&self, key: &str) -> bool {
        let norm = key.trim().to_lowercase();
        self.pressed_keys.contains(&norm)
    }

    pub fn add_text(&mut self, text: String, x: f64, y: f64, color: &str) {
        self.enabled = true;
        self.texts.push(GameText {
            text,
            x,
            y,
            color: resolve_color(color),
        });
    }

    pub fn finish(&mut self, message: String) {
        self.game_over = true;
        self.message = message;
    }
}
