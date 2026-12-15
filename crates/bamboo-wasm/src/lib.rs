//! Lớp vỏ wasm-bindgen cho Bamboo Script xuất API JSON cho Web Worker.

use std::collections::HashSet;

use bamboo_core::{
    parse, run_session, to_python, BambooError, ChartSpec, DrawCommand, Interpreter, RunStatus,
    SoundCommand, TraceFrame, TraceVar, DEFAULT_MAX_STEPS,
};
use serde::Serialize;
use wasm_bindgen::prelude::*;

#[cfg(target_arch = "wasm32")]
#[wasm_bindgen(inline_js = "
export function js_now_ms() {
    return typeof performance !== 'undefined' ? performance.now() : Date.now();
}
export function js_random_seed() {
    return Math.floor(Math.random() * 0xffffffff);
}
")]
extern "C" {
    fn js_now_ms() -> f64;
    fn js_random_seed() -> u32;
}

fn now_ms() -> f64 {
    #[cfg(target_arch = "wasm32")]
    {
        js_now_ms()
    }
    #[cfg(not(target_arch = "wasm32"))]
    {
        use std::time::{SystemTime, UNIX_EPOCH};
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_secs_f64() * 1000.0)
            .unwrap_or(0.0)
    }
}

#[derive(Serialize)]
struct ErrorJson {
    loai_loi: String,
    dong: usize,
    cot: usize,
    thong_bao: String,
    goi_y: Option<String>,
}

impl From<&BambooError> for ErrorJson {
    fn from(err: &BambooError) -> Self {
        Self {
            loai_loi: err.loai_loi.label().to_string(),
            dong: err.dong,
            cot: err.cot,
            thong_bao: err.thong_bao.clone(),
            goi_y: err.goi_y.clone(),
        }
    }
}

#[derive(Serialize)]
#[serde(tag = "type", rename_all = "snake_case")]
enum DrawCommandJson {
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

impl From<&DrawCommand> for DrawCommandJson {
    fn from(cmd: &DrawCommand) -> Self {
        match cmd {
            DrawCommand::Color { value } => DrawCommandJson::Color {
                value: value.clone(),
            },
            DrawCommand::Line {
                x1,
                y1,
                x2,
                y2,
                width,
                color,
            } => DrawCommandJson::Line {
                x1: *x1,
                y1: *y1,
                x2: *x2,
                y2: *y2,
                width: *width,
                color: color.clone(),
            },
            DrawCommand::Circle {
                x,
                y,
                radius,
                width,
                color,
            } => DrawCommandJson::Circle {
                x: *x,
                y: *y,
                radius: *radius,
                width: *width,
                color: color.clone(),
            },
            DrawCommand::Fill { color } => DrawCommandJson::Fill {
                color: color.clone(),
            },
            DrawCommand::Clear => DrawCommandJson::Clear,
        }
    }
}

#[derive(Serialize)]
struct ChartJson {
    kind: String,
    title: String,
    labels: Vec<String>,
    values: Vec<f64>,
}

impl From<&ChartSpec> for ChartJson {
    fn from(c: &ChartSpec) -> Self {
        Self {
            kind: c.kind.as_str().to_string(),
            title: c.title.clone(),
            labels: c.labels.clone(),
            values: c.values.clone(),
        }
    }
}

#[derive(Serialize)]
#[serde(tag = "type", rename_all = "snake_case")]
enum SoundCommandJson {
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

impl From<&SoundCommand> for SoundCommandJson {
    fn from(s: &SoundCommand) -> Self {
        match s {
            SoundCommand::Tone {
                instrument,
                freq,
                duration,
            } => SoundCommandJson::Tone {
                instrument: instrument.clone(),
                freq: *freq,
                duration: *duration,
            },
            SoundCommand::Rest { duration } => SoundCommandJson::Rest {
                duration: *duration,
            },
            SoundCommand::Effect { name } => SoundCommandJson::Effect { name: name.clone() },
        }
    }
}

#[derive(Serialize)]
struct StatsJson {
    steps: usize,
    duration_ms: f64,
}

#[derive(Serialize)]
struct RunResponseJson {
    ok: bool,
    stdout: Vec<String>,
    draw_commands: Vec<DrawCommandJson>,
    charts: Vec<ChartJson>,
    sounds: Vec<SoundCommandJson>,
    python_code: Option<String>,
    error: Option<ErrorJson>,
    stats: StatsJson,
}

#[derive(Serialize)]
struct TraceVarJson {
    name: String,
    value: String,
    type_name: String,
}

impl From<&TraceVar> for TraceVarJson {
    fn from(v: &TraceVar) -> Self {
        Self {
            name: v.name.clone(),
            value: v.value.clone(),
            type_name: v.type_name.clone(),
        }
    }
}

#[derive(Serialize)]
struct TraceFrameJson {
    step: usize,
    line: usize,
    finished: bool,
    call_stack: Vec<String>,
    variables: Vec<TraceVarJson>,
    stdout_count: usize,
    draw_count: usize,
}

impl From<&TraceFrame> for TraceFrameJson {
    fn from(f: &TraceFrame) -> Self {
        Self {
            step: f.step,
            line: f.line,
            finished: f.finished,
            call_stack: f.call_stack.clone(),
            variables: f.variables.iter().map(TraceVarJson::from).collect(),
            stdout_count: f.stdout_count,
            draw_count: f.draw_count,
        }
    }
}

#[derive(Serialize)]
struct SessionResponseJson {
    status: &'static str,
    input_prompt: Option<String>,
    input_line: Option<usize>,
    stdout: Vec<String>,
    draw_commands: Vec<DrawCommandJson>,
    charts: Vec<ChartJson>,
    sounds: Vec<SoundCommandJson>,
    trace: Vec<TraceFrameJson>,
    python_code: Option<String>,
    error: Option<ErrorJson>,
    stats: StatsJson,
}

#[derive(Serialize)]
struct TranspileResponseJson {
    ok: bool,
    python_code: Option<String>,
    error: Option<ErrorJson>,
}

#[derive(Serialize)]
struct DiagnosticJson {
    line: usize,
    col: usize,
    severity: &'static str,
    loai_loi: String,
    message: String,
    hint: Option<String>,
}

#[derive(Serialize)]
struct CheckSyntaxResponseJson {
    ok: bool,
    diagnostics: Vec<DiagnosticJson>,
}

/// Chạy chương trình Bamboo Script với hàng đợi đầu vào JSON và trả về JSON chuẩn mục 3.2.
#[wasm_bindgen]
pub fn run_bamboo(source: &str, inputs_json: &str, max_steps: usize) -> String {
    let start = now_ms();

    let inputs: Vec<String> = if inputs_json.trim().is_empty() {
        Vec::new()
    } else {
        match serde_json::from_str(inputs_json) {
            Ok(v) => v,
            Err(e) => {
                let resp = RunResponseJson {
                    ok: false,
                    stdout: Vec::new(),
                    draw_commands: Vec::new(),
                    charts: Vec::new(),
                    sounds: Vec::new(),
                    python_code: None,
                    error: Some(ErrorJson {
                        loai_loi: "LỗiĐầuVào".to_string(),
                        dong: 1,
                        cot: 1,
                        thong_bao: format!("Dữ liệu đầu vào JSON không hợp lệ: {}", e),
                        goi_y: Some("Hãy truyền mảng JSON các chuỗi, ví dụ `[\"An\", \"12\"]`.".into()),
                    }),
                    stats: StatsJson {
                        steps: 0,
                        duration_ms: (now_ms() - start).max(0.0),
                    },
                };
                return serde_json::to_string(&resp).unwrap_or_else(|_| "{}".to_string());
            }
        }
    };

    let program = match parse(source) {
        Ok(p) => p,
        Err(err) => {
            let resp = RunResponseJson {
                ok: false,
                stdout: Vec::new(),
                draw_commands: Vec::new(),
                charts: Vec::new(),
                sounds: Vec::new(),
                python_code: None,
                error: Some(ErrorJson::from(&err)),
                stats: StatsJson {
                    steps: 0,
                    duration_ms: (now_ms() - start).max(0.0),
                },
            };
            return serde_json::to_string(&resp).unwrap_or_else(|_| "{}".to_string());
        }
    };

    let python_code = to_python(source).ok();
    let effective_max_steps = if max_steps == 0 {
        DEFAULT_MAX_STEPS
    } else {
        max_steps
    };

    let mut interp = Interpreter::new(inputs, effective_max_steps);
    #[cfg(target_arch = "wasm32")]
    {
        interp.set_seed(js_random_seed() as u64);
    }

    let resp = match interp.execute_program(&program) {
        Ok(res) => RunResponseJson {
            ok: true,
            stdout: res.stdout,
            draw_commands: res.draw_commands.iter().map(DrawCommandJson::from).collect(),
            charts: res.charts.iter().map(ChartJson::from).collect(),
            sounds: res.sounds.iter().map(SoundCommandJson::from).collect(),
            python_code,
            error: None,
            stats: StatsJson {
                steps: res.steps,
                duration_ms: (now_ms() - start).max(0.0),
            },
        },
        Err(err) => RunResponseJson {
            ok: false,
            stdout: interp.stdout,
            draw_commands: interp
                .turtle
                .commands
                .iter()
                .map(DrawCommandJson::from)
                .collect(),
            charts: interp.charts.iter().map(ChartJson::from).collect(),
            sounds: interp.sound.commands.iter().map(SoundCommandJson::from).collect(),
            python_code,
            error: Some(ErrorJson::from(&err)),
            stats: StatsJson {
                steps: interp.steps,
                duration_ms: (now_ms() - start).max(0.0),
            },
        },
    };

    serde_json::to_string(&resp).unwrap_or_else(|_| "{}".to_string())
}

/// Chạy phiên tương tác (hỗ trợ tạm dừng chờ `nhập()`, seed cố định và ghi `trace` từng bước).
#[wasm_bindgen]
pub fn run_bamboo_session(
    source: &str,
    inputs_json: &str,
    seed: u64,
    max_steps: usize,
    record_trace: bool,
) -> String {
    let start = now_ms();

    let inputs: Vec<String> = if inputs_json.trim().is_empty() {
        Vec::new()
    } else {
        match serde_json::from_str(inputs_json) {
            Ok(v) => v,
            Err(e) => {
                let resp = SessionResponseJson {
                    status: "error",
                    input_prompt: None,
                    input_line: None,
                    stdout: Vec::new(),
                    draw_commands: Vec::new(),
                    charts: Vec::new(),
                    sounds: Vec::new(),
                    trace: Vec::new(),
                    python_code: None,
                    error: Some(ErrorJson {
                        loai_loi: "LỗiĐầuVào".to_string(),
                        dong: 1,
                        cot: 1,
                        thong_bao: format!("Dữ liệu đầu vào JSON không hợp lệ: {}", e),
                        goi_y: Some("Hãy truyền mảng JSON các chuỗi, ví dụ `[\"An\", \"12\"]`.".into()),
                    }),
                    stats: StatsJson {
                        steps: 0,
                        duration_ms: (now_ms() - start).max(0.0),
                    },
                };
                return serde_json::to_string(&resp).unwrap_or_else(|_| "{}".to_string());
            }
        }
    };

    let effective_max_steps = if max_steps == 0 {
        DEFAULT_MAX_STEPS
    } else {
        max_steps
    };
    let effective_seed = if seed == 0 {
        #[cfg(target_arch = "wasm32")]
        {
            js_random_seed() as u64
        }
        #[cfg(not(target_arch = "wasm32"))]
        {
            0x9E37_79B9_7F4A_7C15u64
        }
    } else {
        seed
    };

    let python_code = to_python(source).ok();
    let res = run_session(
        source,
        inputs,
        Some(effective_seed),
        effective_max_steps,
        true,
        record_trace,
    );

    let (status, input_prompt, input_line, error) = match &res.status {
        RunStatus::Completed => ("completed", None, None, None),
        RunStatus::WaitingInput { prompt, line } => (
            "waiting_input",
            Some(prompt.clone()),
            Some(*line),
            None,
        ),
        RunStatus::Error(err) => ("error", None, None, Some(ErrorJson::from(err))),
    };

    let resp = SessionResponseJson {
        status,
        input_prompt,
        input_line,
        stdout: res.stdout,
        draw_commands: res.draw_commands.iter().map(DrawCommandJson::from).collect(),
        charts: res.charts.iter().map(ChartJson::from).collect(),
        sounds: res.sounds.iter().map(SoundCommandJson::from).collect(),
        trace: res.trace.iter().map(TraceFrameJson::from).collect(),
        python_code,
        error,
        stats: StatsJson {
            steps: res.steps,
            duration_ms: (now_ms() - start).max(0.0),
        },
    };

    serde_json::to_string(&resp).unwrap_or_else(|_| "{}".to_string())
}

/// Dịch tức thì mã nguồn Bamboo Script sang Python 3 và trả về JSON `{ ok, python_code, error }`.
#[wasm_bindgen]
pub fn transpile_to_python(source: &str) -> String {
    let resp = match to_python(source) {
        Ok(py) => TranspileResponseJson {
            ok: true,
            python_code: Some(py),
            error: None,
        },
        Err(err) => TranspileResponseJson {
            ok: false,
            python_code: None,
            error: Some(ErrorJson::from(&err)),
        },
    };
    serde_json::to_string(&resp).unwrap_or_else(|_| "{}".to_string())
}

/// Kiểm tra cú pháp tức thì để CodeMirror vẽ gạch chân lỗi và trả về JSON `{ ok, diagnostics }`.
#[wasm_bindgen]
pub fn check_syntax(source: &str) -> String {
    let resp = match parse(source) {
        Ok(_) => CheckSyntaxResponseJson {
            ok: true,
            diagnostics: Vec::new(),
        },
        Err(err) => CheckSyntaxResponseJson {
            ok: false,
            diagnostics: vec![DiagnosticJson {
                line: err.dong,
                col: err.cot,
                severity: "error",
                loai_loi: err.loai_loi.label().to_string(),
                message: err.thong_bao,
                hint: err.goi_y,
            }],
        },
    };
    serde_json::to_string(&resp).unwrap_or_else(|_| "{}".to_string())
}

#[derive(Serialize)]
struct SpriteJson {
    id: usize,
    name: String,
    x: f64,
    y: f64,
    width: f64,
    height: f64,
    color: String,
    icon: String,
    hidden: bool,
}

#[derive(Serialize)]
struct GameTextJson {
    text: String,
    x: f64,
    y: f64,
    color: String,
}

#[derive(Serialize)]
struct GameSnapshotJson {
    width: f64,
    height: f64,
    background: String,
    sprites: Vec<SpriteJson>,
    texts: Vec<GameTextJson>,
    score: i64,
    game_over: bool,
    message: String,
    sounds: Vec<SoundCommandJson>,
    stdout: Vec<String>,
    error: Option<ErrorJson>,
}

/// Phiên chạy game 2D bền vững giữa các khung hình (~30-60fps).
#[wasm_bindgen]
pub struct BambooGameSession {
    interp: Interpreter,
    init_error: Option<BambooError>,
}

#[wasm_bindgen]
impl BambooGameSession {
    #[wasm_bindgen(constructor)]
    pub fn new(source: &str, seed: u64) -> Self {
        let mut interp = Interpreter::new(Vec::new(), DEFAULT_MAX_STEPS);
        let effective_seed = if seed == 0 {
            #[cfg(target_arch = "wasm32")]
            {
                js_random_seed() as u64
            }
            #[cfg(not(target_arch = "wasm32"))]
            {
                0x9E37_79B9_7F4A_7C15u64
            }
        } else {
            seed
        };
        interp.set_seed(effective_seed);

        let init_error = match parse(source) {
            Ok(program) => interp.execute_program(&program).err(),
            Err(err) => Some(err),
        };

        Self { interp, init_error }
    }

    fn build_snapshot(&self, frame_error: Option<&BambooError>) -> String {
        let sprites = self
            .interp
            .game
            .sprites
            .iter()
            .map(|s| {
                let sp = s.borrow();
                SpriteJson {
                    id: sp.id,
                    name: sp.name.clone(),
                    x: sp.x,
                    y: sp.y,
                    width: sp.width,
                    height: sp.height,
                    color: sp.color.clone(),
                    icon: sp.icon.clone(),
                    hidden: sp.hidden,
                }
            })
            .collect();

        let texts = self
            .interp
            .game
            .texts
            .iter()
            .map(|t| GameTextJson {
                text: t.text.clone(),
                x: t.x,
                y: t.y,
                color: t.color.clone(),
            })
            .collect();

        let snap = GameSnapshotJson {
            width: self.interp.game.width,
            height: self.interp.game.height,
            background: self.interp.game.background.clone(),
            sprites,
            texts,
            score: self.interp.game.score,
            game_over: self.interp.game.game_over,
            message: self.interp.game.message.clone(),
            sounds: self
                .interp
                .sound
                .commands
                .iter()
                .map(SoundCommandJson::from)
                .collect(),
            stdout: self.interp.stdout.clone(),
            error: frame_error.map(ErrorJson::from),
        };

        serde_json::to_string(&snap).unwrap_or_else(|_| "{}".to_string())
    }

    pub fn initial_snapshot(&self) -> String {
        self.build_snapshot(self.init_error.as_ref())
    }

    pub fn tick(&mut self, pressed_keys_json: &str, max_steps_per_frame: usize) -> String {
        if let Some(ref err) = self.init_error {
            return self.build_snapshot(Some(err));
        }

        let keys: HashSet<String> = if pressed_keys_json.trim().is_empty() {
            HashSet::new()
        } else {
            serde_json::from_str::<Vec<String>>(pressed_keys_json)
                .unwrap_or_default()
                .into_iter()
                .map(|k| k.trim().to_lowercase())
                .collect()
        };

        let limit = if max_steps_per_frame == 0 {
            20_000
        } else {
            max_steps_per_frame
        };

        let err = self.interp.tick_game_frame(keys, limit).err();
        self.build_snapshot(err.as_ref())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::Value as JsonValue;

    #[test]
    fn test_wasm_run_bamboo_success_and_input() {
        let src = "\
tên = nhập()
hiện(\"Xin chào {tên}\")
";
        let out = run_bamboo(src, r#"["An"]"#, 100_000);
        let v: JsonValue = serde_json::from_str(&out).unwrap();
        assert_eq!(v["ok"], true);
        assert_eq!(v["stdout"][0], "Xin chào An");
        assert!(v["error"].is_null());
        assert!(v["python_code"].as_str().unwrap().contains("print"));
        assert!(v["stats"]["steps"].as_u64().unwrap() > 0);
        assert!(v["stats"]["duration_ms"].as_f64().is_some());
    }

    #[test]
    fn test_wasm_run_bamboo_but_ve_and_bieu_do() {
        let src = "\
sử_dụng BútVẽ
sử_dụng BiểuĐồ
BútVẽ.màu(\"đỏ\")
BútVẽ.đi(100)
BiểuĐồ.vẽ_cột([\"Toán\"], [9.0], tiêu_đề=\"Bảng điểm\")
";
        let out = run_bamboo(src, "[]", 0);
        let v: JsonValue = serde_json::from_str(&out).unwrap();
        assert_eq!(v["ok"], true);
        assert_eq!(v["draw_commands"][0]["type"], "color");
        assert_eq!(v["draw_commands"][0]["value"], "#e11d48");
        assert_eq!(v["draw_commands"][1]["type"], "line");
        assert_eq!(v["draw_commands"][1]["x2"], 100.0);
        assert_eq!(v["charts"][0]["kind"], "bar");
        assert_eq!(v["charts"][0]["title"], "Bảng điểm");
        assert_eq!(v["charts"][0]["labels"][0], "Toán");
        assert_eq!(v["charts"][0]["values"][0], 9.0);
    }

    #[test]
    fn test_wasm_run_bamboo_syntax_error() {
        let out = run_bamboo("nếu đúng\n    hiện(1)\n", "[]", 100_000);
        let v: JsonValue = serde_json::from_str(&out).unwrap();
        assert_eq!(v["ok"], false);
        assert_eq!(v["error"]["loai_loi"], "LỗiCúPháp");
        assert_eq!(v["error"]["dong"], 1);
        assert!(v["error"]["goi_y"].as_str().is_some());
    }

    #[test]
    fn test_wasm_run_bamboo_runtime_error() {
        let out = run_bamboo("x = \"Điểm: \" + 10", "[]", 100_000);
        let v: JsonValue = serde_json::from_str(&out).unwrap();
        assert_eq!(v["ok"], false);
        assert_eq!(v["error"]["loai_loi"], "LỗiKiểuDữLiệu");
        assert!(v["python_code"].as_str().is_some());
    }

    #[test]
    fn test_wasm_transpile_to_python_success_and_error() {
        let ok_json = transpile_to_python("hiện(\"Chào\")");
        let v_ok: JsonValue = serde_json::from_str(&ok_json).unwrap();
        assert_eq!(v_ok["ok"], true);
        assert_eq!(v_ok["python_code"], "print(\"Chào\")\n");
        assert!(v_ok["error"].is_null());

        let err_json = transpile_to_python("hàm f(\n");
        let v_err: JsonValue = serde_json::from_str(&err_json).unwrap();
        assert_eq!(v_err["ok"], false);
        assert!(v_err["python_code"].is_null());
        assert_eq!(v_err["error"]["loai_loi"], "LỗiCúPháp");
    }

    #[test]
    fn test_wasm_check_syntax_ok_and_diagnostics() {
        let ok_json = check_syntax("x = 1 + 2");
        let v_ok: JsonValue = serde_json::from_str(&ok_json).unwrap();
        assert_eq!(v_ok["ok"], true);
        assert_eq!(v_ok["diagnostics"].as_array().unwrap().len(), 0);

        let err_json = check_syntax("nếu x > 0\n    hiện(x)\n");
        let v_err: JsonValue = serde_json::from_str(&err_json).unwrap();
        assert_eq!(v_err["ok"], false);
        let diags = v_err["diagnostics"].as_array().unwrap();
        assert_eq!(diags.len(), 1);
        assert_eq!(diags[0]["line"], 1);
        assert_eq!(diags[0]["severity"], "error");
        assert_eq!(diags[0]["loai_loi"], "LỗiCúPháp");
    }

    #[test]
    fn test_wasm_run_bamboo_session_waiting_input_and_trace() {
        let src = "\
tên = nhập(\"Nhập tên: \")
hiện(\"Chào {tên}\")
";
        let s1 = run_bamboo_session(src, "[]", 99, 100_000, true);
        let v1: JsonValue = serde_json::from_str(&s1).unwrap();
        assert_eq!(v1["status"], "waiting_input");
        assert_eq!(v1["input_prompt"], "Nhập tên: ");
        assert_eq!(v1["input_line"], 1);
        assert!(!v1["trace"].as_array().unwrap().is_empty());

        let s2 = run_bamboo_session(src, r#"["Bình"]"#, 99, 100_000, true);
        let v2: JsonValue = serde_json::from_str(&s2).unwrap();
        assert_eq!(v2["status"], "completed");
        assert_eq!(v2["stdout"][0], "Chào Bình");
        assert!(v2["trace"].as_array().unwrap().len() >= 2);
    }

    #[test]
    fn test_wasm_game_session_multi_frame_ticks() {
        let src = "\
sử_dụng TròChơi
sử_dụng ÂmThanh
TròChơi.tạo_màn_hình(300, 200)
p = TròChơi.tạo_nhân_vật(\"p\", 10, 10, 20, 20)
s = 0
hàm cập_nhật():
    nếu TròChơi.phím_đang_bấm(\"phải\"):
        p.di_chuyển(5, 0)
        s += 1
        TròChơi.điểm(s)
        ÂmThanh.hiệu_ứng(\"ăn_điểm\")
    nếu s >= 2:
        TròChơi.kết_thúc(\"Thắng!\")
TròChơi.vòng_lặp(cập_nhật)
";
        let mut session = BambooGameSession::new(src, 1);

        let f1: JsonValue = serde_json::from_str(&session.tick(r#"["phải"]"#, 20_000)).unwrap();
        assert_eq!(f1["score"], 1);
        assert_eq!(f1["game_over"], false);
        assert_eq!(f1["sprites"][0]["x"], 15.0);
        assert_eq!(f1["sounds"][0]["type"], "effect");

        let f2: JsonValue = serde_json::from_str(&session.tick(r#"["phải"]"#, 20_000)).unwrap();
        assert_eq!(f2["score"], 2);
        assert_eq!(f2["game_over"], true);
        assert_eq!(f2["message"], "Thắng!");
        assert_eq!(f2["sprites"][0]["x"], 20.0);
    }
}
