//! Hàm toàn cục, phương thức của Danh sách / Chuỗi / Từ điển và cầu nối thư viện chuẩn.

use std::collections::HashMap;

use crate::error::{BambooError, ErrorKind, Span};
use crate::interpreter::{ExecInterrupt, Interpreter, Value};
use crate::stdlib::{toan, ChartKind, ChartSpec, FUNCTION_SAMPLE_POINTS};

/// Danh sách tên hàm toàn cục tích hợp sẵn.
pub const GLOBAL_BUILTINS: &[&str] = &[
    "hiện",
    "nhập",
    "số_nguyên",
    "số_thực",
    "chuỗi",
    "logic",
    "độ_dài",
    "dãy_số",
    "ngẫu_nhiên",
    "tổng",
    "lớn_nhất",
    "nhỏ_nhất",
    "kiểu",
    "kế_thừa",
];

fn err_type(span: Span, msg: impl Into<String>, hint: impl Into<String>) -> BambooError {
    BambooError::new(ErrorKind::LoiKieuDuLieu, span.line, span.col, msg, Some(hint.into()))
}

fn err_arg_count(span: Span, name: &str, expected: &str, got: usize) -> BambooError {
    BambooError::new(
        ErrorKind::LoiKieuDuLieu,
        span.line,
        span.col,
        format!("Hàm `{}` cần {} đối số nhưng lại nhận {} đối số.", name, expected, got),
        Some("Hãy kiểm tra lại số lượng đối số truyền vào hàm nhé!".into()),
    )
}

fn as_f64(val: &Value, span: Span, ctx: &str) -> Result<f64, BambooError> {
    match val {
        Value::Int(n) => Ok(*n as f64),
        Value::Float(f) => Ok(*f),
        other => Err(err_type(
            span,
            format!("{} phải là số, không thể dùng kiểu `{}`.", ctx, other.type_name()),
            "Hãy truyền một giá trị số nguyên hoặc số thực nhé!",
        )),
    }
}

fn as_i64(val: &Value, span: Span, ctx: &str) -> Result<i64, BambooError> {
    match val {
        Value::Int(n) => Ok(*n),
        other => Err(err_type(
            span,
            format!("{} phải là số nguyên, không thể dùng kiểu `{}`.", ctx, other.type_name()),
            "Hãy truyền một giá trị số nguyên nhé!",
        )),
    }
}

fn as_str<'a>(val: &'a Value, span: Span, ctx: &str) -> Result<&'a str, BambooError> {
    match val {
        Value::String(s) => Ok(s.as_str()),
        other => Err(err_type(
            span,
            format!("{} phải là chuỗi, không thể dùng kiểu `{}`.", ctx, other.type_name()),
            "Hãy truyền một chuỗi ký tự đặt trong dấu ngoặc kép `\"...\"` nhé!",
        )),
    }
}

fn extract_number_list(val: &Value, span: Span, ctx: &str) -> Result<Vec<f64>, BambooError> {
    match val {
        Value::List(items) => {
            let borrow = items.borrow();
            let mut out = Vec::with_capacity(borrow.len());
            for item in borrow.iter() {
                out.push(as_f64(item, span, ctx)?);
            }
            Ok(out)
        }
        other => Err(err_type(
            span,
            format!("{} phải là DanhSách, không thể dùng `{}`.", ctx, other.type_name()),
            "Hãy truyền vào một danh sách như `[1, 2, 3]` nhé!",
        )),
    }
}

fn extract_string_list(val: &Value, span: Span, ctx: &str) -> Result<Vec<String>, BambooError> {
    match val {
        Value::List(items) => {
            let borrow = items.borrow();
            Ok(borrow.iter().map(|v| v.to_display_string()).collect())
        }
        other => Err(err_type(
            span,
            format!("{} phải là DanhSách, không thể dùng `{}`.", ctx, other.type_name()),
            "Hãy truyền vào một danh sách nhãn như `[\"Toán\", \"Văn\"]` nhé!",
        )),
    }
}

/// Tạo đối tượng module cho `sử_dụng BútVẽ | Toán | BiểuĐồ`.
pub fn create_stdlib_module(name: &str, span: Span) -> Result<Value, BambooError> {
    let mut exports = HashMap::new();
    match name {
        "bút_vẽ" | "BútVẽ" => {
            for func in [
                "đi",
                "lùi",
                "trái",
                "phải",
                "tròn",
                "đến",
                "màu",
                "nét",
                "nhấc",
                "hạ",
                "tô_màu",
                "xóa_hết",
            ] {
                exports.insert(
                    func.to_string(),
                    Value::BuiltinFunction {
                        name: format!("bút_vẽ.{}", func),
                    },
                );
            }
        }
        "toán" | "Toán" => {
            for func in [
                "căn",
                "lũy_thừa",
                "trị_tuyệt_đối",
                "làm_tròn",
                "sin",
                "cos",
                "trung_bình",
                "trung_vị",
            ] {
                exports.insert(
                    func.to_string(),
                    Value::BuiltinFunction {
                        name: format!("toán.{}", func),
                    },
                );
            }
            exports.insert("PI".to_string(), Value::Float(toan::TOAN_PI));
        }
        "biểu_đồ" | "BiểuĐồ" => {
            for func in ["vẽ_cột", "vẽ_đường", "vẽ_tròn", "vẽ_hàm"] {
                exports.insert(
                    func.to_string(),
                    Value::BuiltinFunction {
                        name: format!("biểu_đồ.{}", func),
                    },
                );
            }
        }
        "âm_thanh" | "ÂmThanh" => {
            for func in ["nhạc_cụ", "phát_nốt", "phát_tần_số", "nghỉ", "hiệu_ứng"] {
                exports.insert(
                    func.to_string(),
                    Value::BuiltinFunction {
                        name: format!("âm_thanh.{}", func),
                    },
                );
            }
        }
        "trò_chơi" | "TròChơi" => {
            for func in [
                "tạo_màn_hình",
                "tạo_nhân_vật",
                "phím_đang_bấm",
                "va_chạm",
                "điểm",
                "hiện_chữ",
                "kết_thúc",
                "vòng_lặp",
            ] {
                exports.insert(
                    func.to_string(),
                    Value::BuiltinFunction {
                        name: format!("trò_chơi.{}", func),
                    },
                );
            }
        }
        _ => {
            return Err(BambooError::new(
                ErrorKind::LoiThucThi,
                span.line,
                span.col,
                format!("Không tìm thấy thư viện `{}`.", name),
                Some("Bamboo Script hiện hỗ trợ 5 thư viện tích hợp: `bút_vẽ`, `toán`, `biểu_đồ`, `âm_thanh`, `trò_chơi`.".into()),
            ));
        }
    }

    Ok(Value::Module {
        name: name.to_string(),
        exports,
    })
}

/// Thực thi lời gọi hàm tích hợp toàn cục hoặc hàm trong `BútVẽ`/`Toán`/`BiểuĐồ`.
pub(crate) fn call_builtin(
    interp: &mut Interpreter,
    name: &str,
    pos_args: Vec<Value>,
    kw_args: HashMap<String, Value>,
    span: Span,
) -> Result<Value, ExecInterrupt> {
    match name {
        "nhập" => {
            if pos_args.len() > 1 {
                return Err(err_arg_count(span, "nhập", "0 hoặc 1", pos_args.len()).into());
            }
            let prompt = pos_args
                .first()
                .or_else(|| kw_args.get("lời_nhắc"))
                .map(|v| v.to_display_string())
                .unwrap_or_default();
            let line = interp.read_input_interactive(&prompt, span)?;
            Ok(Value::String(line))
        }
        "biểu_đồ.vẽ_hàm" => {
            if pos_args.len() < 3 || pos_args.len() > 4 {
                return Err(
                    err_arg_count(span, "biểu_đồ.vẽ_hàm", "3 hoặc 4", pos_args.len()).into(),
                );
            }
            let func = pos_args[0].clone();
            let from_x = as_f64(&pos_args[1], span, "Giá trị `từ`")?;
            let to_x = as_f64(&pos_args[2], span, "Giá trị `đến`")?;
            let title = pos_args
                .get(3)
                .or_else(|| kw_args.get("tiêu_đề"))
                .map(|v| v.to_display_string())
                .unwrap_or_default();

            let n = FUNCTION_SAMPLE_POINTS;
            let mut labels = Vec::with_capacity(n);
            let mut values = Vec::with_capacity(n);
            let step = if n > 1 {
                (to_x - from_x) / ((n - 1) as f64)
            } else {
                0.0
            };

            for i in 0..n {
                let x = from_x + (i as f64) * step;
                let y_val = interp.call_value_internal(
                    func.clone(),
                    vec![Value::Float(x)],
                    HashMap::new(),
                    span,
                )?;
                let y = as_f64(&y_val, span, "Giá trị trả về của hàm vẽ")?;
                labels.push(format!("{:.2}", x));
                values.push(y);
            }

            interp.charts.push(ChartSpec {
                kind: ChartKind::Function,
                title,
                labels,
                values,
            });
            Ok(Value::Null)
        }
        _ => call_builtin_sync(interp, name, pos_args, kw_args, span).map_err(ExecInterrupt::Error),
    }
}

fn call_builtin_sync(
    interp: &mut Interpreter,
    name: &str,
    pos_args: Vec<Value>,
    kw_args: HashMap<String, Value>,
    span: Span,
) -> Result<Value, BambooError> {
    match name {
        "hiện" => {
            let line = pos_args
                .iter()
                .map(|v| v.to_display_string())
                .collect::<Vec<_>>()
                .join(" ");
            interp.stdout.push(line);
            Ok(Value::Null)
        }
        "số_nguyên" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "số_nguyên", "1", pos_args.len()));
            }
            match &pos_args[0] {
                Value::Int(n) => Ok(Value::Int(*n)),
                Value::Float(f) => Ok(Value::Int(*f as i64)),
                Value::Bool(b) => Ok(Value::Int(if *b { 1 } else { 0 })),
                Value::String(s) => s.trim().parse::<i64>().map(Value::Int).map_err(|_| {
                    err_type(
                        span,
                        format!("Không thể chuyển chuỗi `\"{}\"` thành số nguyên.", s),
                        "Chuỗi truyền vào `số_nguyên()` phải chỉ chứa các chữ số (ví dụ `\"42\"`).",
                    )
                }),
                other => Err(err_type(
                    span,
                    format!("Không thể chuyển kiểu `{}` sang số nguyên.", other.type_name()),
                    "Hãy truyền số thực, logic hoặc chuỗi số vào `số_nguyên()`.",
                )),
            }
        }
        "số_thực" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "số_thực", "1", pos_args.len()));
            }
            match &pos_args[0] {
                Value::Int(n) => Ok(Value::Float(*n as f64)),
                Value::Float(f) => Ok(Value::Float(*f)),
                Value::Bool(b) => Ok(Value::Float(if *b { 1.0 } else { 0.0 })),
                Value::String(s) => s.trim().parse::<f64>().map(Value::Float).map_err(|_| {
                    err_type(
                        span,
                        format!("Không thể chuyển chuỗi `\"{}\"` thành số thực.", s),
                        "Chuỗi truyền vào `số_thực()` phải có dạng số hợp lệ (ví dụ `\"3.14\"`).",
                    )
                }),
                other => Err(err_type(
                    span,
                    format!("Không thể chuyển kiểu `{}` sang số thực.", other.type_name()),
                    "Hãy truyền số hoặc chuỗi số vào `số_thực()`.",
                )),
            }
        }
        "chuỗi" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "chuỗi", "1", pos_args.len()));
            }
            Ok(Value::String(pos_args[0].to_display_string()))
        }
        "logic" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "logic", "1", pos_args.len()));
            }
            Ok(Value::Bool(pos_args[0].is_truthy()))
        }
        "độ_dài" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "độ_dài", "1", pos_args.len()));
            }
            let len = match &pos_args[0] {
                Value::String(s) => s.chars().count(),
                Value::List(l) => l.borrow().len(),
                Value::Dict(d) => d.borrow().len(),
                other => {
                    return Err(err_type(
                        span,
                        format!("Không thể đo `độ_dài` của kiểu `{}`.", other.type_name()),
                        "`độ_dài()` chỉ dùng cho Chuỗi, DanhSách hoặc TừĐiển.",
                    ))
                }
            };
            Ok(Value::Int(len as i64))
        }
        "dãy_số" => {
            let (start, end, step) = match pos_args.len() {
                1 => (0, as_i64(&pos_args[0], span, "Tham số của `dãy_số`")?, 1),
                2 => (
                    as_i64(&pos_args[0], span, "Tham số `bắt_đầu`")?,
                    as_i64(&pos_args[1], span, "Tham số `kết_thúc`")?,
                    1,
                ),
                3 => (
                    as_i64(&pos_args[0], span, "Tham số `bắt_đầu`")?,
                    as_i64(&pos_args[1], span, "Tham số `kết_thúc`")?,
                    as_i64(&pos_args[2], span, "Tham số `bước`")?,
                ),
                n => return Err(err_arg_count(span, "dãy_số", "1 đến 3", n)),
            };
            if step == 0 {
                return Err(BambooError::new(
                    ErrorKind::LoiThucThi,
                    span.line,
                    span.col,
                    "Bước nhảy của `dãy_số()` không thể bằng 0.",
                    Some("Hãy dùng bước nhảy khác 0 (ví dụ `1` hoặc `-1`) nhé!".into()),
                ));
            }
            let mut res = Vec::new();
            let mut cur = start;
            if step > 0 {
                while cur < end {
                    res.push(Value::Int(cur));
                    cur += step;
                }
            } else {
                while cur > end {
                    res.push(Value::Int(cur));
                    cur += step;
                }
            }
            Ok(Value::new_list(res))
        }
        "ngẫu_nhiên" => {
            if pos_args.len() != 2 {
                return Err(err_arg_count(span, "ngẫu_nhiên", "2", pos_args.len()));
            }
            let a = as_i64(&pos_args[0], span, "Cận dưới `a`")?;
            let b = as_i64(&pos_args[1], span, "Cận trên `b`")?;
            if a > b {
                return Err(BambooError::new(
                    ErrorKind::LoiThucThi,
                    span.line,
                    span.col,
                    format!("Trong `ngẫu_nhiên({}, {})`, cận dưới phải nhỏ hơn hoặc bằng cận trên.", a, b),
                    Some("Hãy đảo lại thứ tự hai số nhé!".into()),
                ));
            }
            let val = interp.next_random_range(a, b);
            Ok(Value::Int(val))
        }
        "tổng" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "tổng", "1", pos_args.len()));
            }
            let Value::List(items) = &pos_args[0] else {
                return Err(err_type(
                    span,
                    format!("`tổng()` cần một DanhSách, không phải `{}`.", pos_args[0].type_name()),
                    "Hãy truyền một danh sách các số vào `tổng(ds)` nhé!",
                ));
            };
            let borrow = items.borrow();
            let mut int_sum: i64 = 0;
            let mut float_sum: f64 = 0.0;
            let mut has_float = false;
            for item in borrow.iter() {
                match item {
                    Value::Int(n) => {
                        int_sum += n;
                        float_sum += *n as f64;
                    }
                    Value::Float(f) => {
                        has_float = true;
                        float_sum += f;
                    }
                    other => {
                        return Err(err_type(
                            span,
                            format!("Danh sách truyền vào `tổng()` chứa phần tử `{}` không phải số.", other.type_name()),
                            "Mọi phần tử trong danh sách đều phải là số nhé!",
                        ));
                    }
                }
            }
            if has_float {
                Ok(Value::Float(float_sum))
            } else {
                Ok(Value::Int(int_sum))
            }
        }
        "lớn_nhất" | "nhỏ_nhất" => {
            let is_max = name == "lớn_nhất";
            let candidates: Vec<Value> = if pos_args.len() == 1 {
                if let Value::List(l) = &pos_args[0] {
                    l.borrow().clone()
                } else {
                    return Err(err_type(
                        span,
                        format!("`{}` cần một DanhSách hoặc nhiều đối số.", name),
                        "Hãy truyền danh sách như `lớn_nhất([1, 5, 3])` nhé!",
                    ));
                }
            } else if pos_args.len() >= 2 {
                pos_args
            } else {
                return Err(err_arg_count(span, name, "ít nhất 1", 0));
            };
            if candidates.is_empty() {
                return Err(BambooError::new(
                    ErrorKind::LoiThucThi,
                    span.line,
                    span.col,
                    format!("Không thể tìm `{}` của một danh sách rỗng.", name),
                    Some("Hãy đảm bảo danh sách có ít nhất 1 phần tử nhé!".into()),
                ));
            }
            let mut best = candidates[0].clone();
            for item in candidates.into_iter().skip(1) {
                let cmp = interp.compare_values(&item, &best, span)?;
                if (is_max && cmp == std::cmp::Ordering::Greater)
                    || (!is_max && cmp == std::cmp::Ordering::Less)
                {
                    best = item;
                }
            }
            Ok(best)
        }
        "kiểu" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "kiểu", "1", pos_args.len()));
            }
            Ok(Value::String(pos_args[0].type_name().to_string()))
        }
        "kế_thừa" => {
            if !pos_args.is_empty() {
                return Err(err_arg_count(span, "kế_thừa", "0", pos_args.len()));
            }
            interp.create_super_proxy(span)
        }

        // ==================== BÚT VẼ ====================
        "bút_vẽ.đi" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "bút_vẽ.đi", "1", pos_args.len()));
            }
            let d = as_f64(&pos_args[0], span, "Khoảng cách `đi`")?;
            interp.turtle.forward(d);
            Ok(Value::Null)
        }
        "bút_vẽ.lùi" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "bút_vẽ.lùi", "1", pos_args.len()));
            }
            let d = as_f64(&pos_args[0], span, "Khoảng cách `lùi`")?;
            interp.turtle.backward(d);
            Ok(Value::Null)
        }
        "bút_vẽ.trái" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "bút_vẽ.trái", "1", pos_args.len()));
            }
            let a = as_f64(&pos_args[0], span, "Góc quay `trái`")?;
            interp.turtle.left(a);
            Ok(Value::Null)
        }
        "bút_vẽ.phải" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "bút_vẽ.phải", "1", pos_args.len()));
            }
            let a = as_f64(&pos_args[0], span, "Góc quay `phải`")?;
            interp.turtle.right(a);
            Ok(Value::Null)
        }
        "bút_vẽ.tròn" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "bút_vẽ.tròn", "1", pos_args.len()));
            }
            let r = as_f64(&pos_args[0], span, "Bán kính `tròn`")?;
            interp.turtle.circle(r);
            Ok(Value::Null)
        }
        "bút_vẽ.đến" => {
            if pos_args.len() != 2 {
                return Err(err_arg_count(span, "bút_vẽ.đến", "2", pos_args.len()));
            }
            let x = as_f64(&pos_args[0], span, "Tọa độ `x`")?;
            let y = as_f64(&pos_args[1], span, "Tọa độ `y`")?;
            interp.turtle.goto(x, y);
            Ok(Value::Null)
        }
        "bút_vẽ.màu" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "bút_vẽ.màu", "1", pos_args.len()));
            }
            let c = as_str(&pos_args[0], span, "Tên màu")?;
            interp.turtle.set_color(c);
            Ok(Value::Null)
        }
        "bút_vẽ.nét" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "bút_vẽ.nét", "1", pos_args.len()));
            }
            let w = as_f64(&pos_args[0], span, "Độ rộng nét")?;
            interp.turtle.set_width(w);
            Ok(Value::Null)
        }
        "bút_vẽ.nhấc" => {
            interp.turtle.pen_up();
            Ok(Value::Null)
        }
        "bút_vẽ.hạ" => {
            interp.turtle.pen_down();
            Ok(Value::Null)
        }
        "bút_vẽ.tô_màu" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "bút_vẽ.tô_màu", "1", pos_args.len()));
            }
            let c = as_str(&pos_args[0], span, "Tên màu tô")?;
            interp.turtle.fill(c);
            Ok(Value::Null)
        }
        "bút_vẽ.xóa_hết" => {
            interp.turtle.clear();
            Ok(Value::Null)
        }

        // ==================== TOÁN ====================
        "toán.căn" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "toán.căn", "1", pos_args.len()));
            }
            let x = as_f64(&pos_args[0], span, "Đối số của `căn`")?;
            if x < 0.0 {
                return Err(BambooError::new(
                    ErrorKind::LoiThucThi,
                    span.line,
                    span.col,
                    "Không thể tính căn bậc hai của số âm.",
                    Some("Hãy truyền số lớn hơn hoặc bằng 0 vào `toán.căn()` nhé!".into()),
                ));
            }
            Ok(Value::Float(x.sqrt()))
        }
        "toán.lũy_thừa" => {
            if pos_args.len() != 2 {
                return Err(err_arg_count(span, "toán.lũy_thừa", "2", pos_args.len()));
            }
            let a = as_f64(&pos_args[0], span, "Cơ số `a`")?;
            let b = as_f64(&pos_args[1], span, "Số mũ `b`")?;
            Ok(Value::Float(a.powf(b)))
        }
        "toán.trị_tuyệt_đối" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "toán.trị_tuyệt_đối", "1", pos_args.len()));
            }
            match &pos_args[0] {
                Value::Int(n) => Ok(Value::Int(n.abs())),
                Value::Float(f) => Ok(Value::Float(f.abs())),
                other => Err(err_type(
                    span,
                    format!("`trị_tuyệt_đối()` cần số, không phải `{}`.", other.type_name()),
                    "Hãy truyền vào số nguyên hoặc số thực.",
                )),
            }
        }
        "toán.làm_tròn" => {
            if pos_args.is_empty() || pos_args.len() > 2 {
                return Err(err_arg_count(span, "toán.làm_tròn", "1 hoặc 2", pos_args.len()));
            }
            let x = as_f64(&pos_args[0], span, "Số cần làm tròn")?;
            let digits_val = pos_args.get(1).or_else(|| kw_args.get("chữ_số"));
            if let Some(d_val) = digits_val {
                let d = as_i64(d_val, span, "Số chữ số thập phân")?;
                Ok(Value::Float(toan::round_with_digits(x, d)))
            } else {
                Ok(Value::Int(x.round() as i64))
            }
        }
        "toán.sin" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "toán.sin", "1", pos_args.len()));
            }
            let x = as_f64(&pos_args[0], span, "Góc radian")?;
            Ok(Value::Float(x.sin()))
        }
        "toán.cos" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "toán.cos", "1", pos_args.len()));
            }
            let x = as_f64(&pos_args[0], span, "Góc radian")?;
            Ok(Value::Float(x.cos()))
        }
        "toán.trung_bình" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "toán.trung_bình", "1", pos_args.len()));
            }
            let nums = extract_number_list(&pos_args[0], span, "Đối số của `trung_bình`")?;
            let avg = toan::mean(&nums).ok_or_else(|| {
                BambooError::new(
                    ErrorKind::LoiThucThi,
                    span.line,
                    span.col,
                    "Không thể tính `trung_bình` của danh sách rỗng.",
                    Some("Hãy truyền danh sách có ít nhất 1 số nhé!".into()),
                )
            })?;
            Ok(Value::Float(avg))
        }
        "toán.trung_vị" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "toán.trung_vị", "1", pos_args.len()));
            }
            let nums = extract_number_list(&pos_args[0], span, "Đối số của `trung_vị`")?;
            let med = toan::median(&nums).ok_or_else(|| {
                BambooError::new(
                    ErrorKind::LoiThucThi,
                    span.line,
                    span.col,
                    "Không thể tính `trung_vị` của danh sách rỗng.",
                    Some("Hãy truyền danh sách có ít nhất 1 số nhé!".into()),
                )
            })?;
            Ok(Value::Float(med))
        }

        // ==================== BIỂU ĐỒ ====================
        "biểu_đồ.vẽ_cột" | "biểu_đồ.vẽ_đường" | "biểu_đồ.vẽ_tròn" => {
            if pos_args.len() < 2 || pos_args.len() > 3 {
                return Err(err_arg_count(span, name, "2 hoặc 3", pos_args.len()));
            }
            let kind = match name {
                "biểu_đồ.vẽ_cột" => ChartKind::Bar,
                "biểu_đồ.vẽ_đường" => ChartKind::Line,
                _ => ChartKind::Pie,
            };
            let labels = extract_string_list(&pos_args[0], span, "Danh sách `nhãn`")?;
            let values = extract_number_list(&pos_args[1], span, "Danh sách `giá_trị`")?;
            let title = pos_args
                .get(2)
                .or_else(|| kw_args.get("tiêu_đề"))
                .map(|v| v.to_display_string())
                .unwrap_or_default();
            interp.charts.push(ChartSpec {
                kind,
                title,
                labels,
                values,
            });
            Ok(Value::Null)
        }

        // ==================== ÂM THANH ====================
        "âm_thanh.nhạc_cụ" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "âm_thanh.nhạc_cụ", "1", pos_args.len()));
            }
            let kind = as_str(&pos_args[0], span, "Loại nhạc cụ")?;
            if !interp.sound.set_instrument(kind) {
                return Err(BambooError::new(
                    ErrorKind::LoiThucThi,
                    span.line,
                    span.col,
                    format!("Nhạc cụ `{}` chưa được hỗ trợ.", kind),
                    Some("Hãy chọn một trong 5 loại: `\"piano\"`, `\"sin\"`, `\"vuông\"`, `\"tam_giác\"`, `\"răng_cưa\"`.".into()),
                ));
            }
            Ok(Value::Null)
        }
        "âm_thanh.phát_nốt" => {
            if pos_args.is_empty() || pos_args.len() > 2 {
                return Err(err_arg_count(span, "âm_thanh.phát_nốt", "1 hoặc 2", pos_args.len()));
            }
            let note = as_str(&pos_args[0], span, "Tên nốt nhạc")?;
            let dur_val = pos_args.get(1).or_else(|| kw_args.get("thời_lượng"));
            let dur = match dur_val {
                Some(v) => as_f64(v, span, "Thời lượng nốt")?,
                None => 0.35,
            };
            if !interp.sound.play_note(note, dur) {
                return Err(BambooError::new(
                    ErrorKind::LoiThucThi,
                    span.line,
                    span.col,
                    format!("Tên nốt `{}` không hợp lệ.", note),
                    Some("Hãy dùng nốt chuẩn quốc tế như `\"C4\"`, `\"D4\"`, `\"F#4\"`, `\"A4\"`, `\"C5\"`.".into()),
                ));
            }
            Ok(Value::Null)
        }
        "âm_thanh.phát_tần_số" => {
            if pos_args.is_empty() || pos_args.len() > 2 {
                return Err(err_arg_count(span, "âm_thanh.phát_tần_số", "1 hoặc 2", pos_args.len()));
            }
            let hz = as_f64(&pos_args[0], span, "Tần số Hz")?;
            let dur_val = pos_args.get(1).or_else(|| kw_args.get("thời_lượng"));
            let dur = match dur_val {
                Some(v) => as_f64(v, span, "Thời lượng")?,
                None => 0.3,
            };
            interp.sound.play_freq(hz, dur);
            Ok(Value::Null)
        }
        "âm_thanh.nghỉ" => {
            if pos_args.len() > 1 {
                return Err(err_arg_count(span, "âm_thanh.nghỉ", "0 hoặc 1", pos_args.len()));
            }
            let dur_val = pos_args.first().or_else(|| kw_args.get("thời_lượng"));
            let dur = match dur_val {
                Some(v) => as_f64(v, span, "Thời lượng nghỉ")?,
                None => 0.25,
            };
            interp.sound.rest(dur);
            Ok(Value::Null)
        }
        "âm_thanh.hiệu_ứng" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "âm_thanh.hiệu_ứng", "1", pos_args.len()));
            }
            let effect = as_str(&pos_args[0], span, "Tên hiệu ứng")?;
            if !interp.sound.play_effect(effect) {
                return Err(BambooError::new(
                    ErrorKind::LoiThucThi,
                    span.line,
                    span.col,
                    format!("Hiệu ứng `{}` chưa được hỗ trợ.", effect),
                    Some("Các hiệu ứng có sẵn: `\"ăn_điểm\"`, `\"nhảy\"`, `\"thắng\"`, `\"thua\"`.".into()),
                ));
            }
            Ok(Value::Null)
        }

        // ==================== TRÒ CHƠI ====================
        "trò_chơi.tạo_màn_hình" => {
            if pos_args.len() > 3 {
                return Err(err_arg_count(span, "trò_chơi.tạo_màn_hình", "0 đến 3", pos_args.len()));
            }
            let w_val = pos_args.first().or_else(|| kw_args.get("rộng"));
            let h_val = pos_args.get(1).or_else(|| kw_args.get("cao"));
            let bg_val = pos_args.get(2).or_else(|| kw_args.get("nền"));
            let w = match w_val {
                Some(v) => as_f64(v, span, "Chiều rộng")?,
                None => 480.0,
            };
            let h = match h_val {
                Some(v) => as_f64(v, span, "Chiều cao")?,
                None => 360.0,
            };
            let bg = match bg_val {
                Some(v) => as_str(v, span, "Màu nền")?,
                None => "#0f172a",
            };
            interp.game.create_screen(w, h, bg);
            Ok(Value::Null)
        }
        "trò_chơi.tạo_nhân_vật" => {
            if pos_args.len() < 5 || pos_args.len() > 7 {
                return Err(err_arg_count(span, "trò_chơi.tạo_nhân_vật", "5 đến 7", pos_args.len()));
            }
            let sprite_name = as_str(&pos_args[0], span, "Tên nhân vật")?.to_string();
            let x = as_f64(&pos_args[1], span, "Tọa độ x")?;
            let y = as_f64(&pos_args[2], span, "Tọa độ y")?;
            let w = as_f64(&pos_args[3], span, "Chiều rộng")?;
            let h = as_f64(&pos_args[4], span, "Chiều cao")?;
            let color_val = pos_args.get(5).or_else(|| kw_args.get("màu"));
            let icon_val = pos_args.get(6).or_else(|| kw_args.get("biểu_tượng"));
            let color = match color_val {
                Some(v) => as_str(v, span, "Màu nhân vật")?,
                None => "#22c55e",
            };
            let icon = match icon_val {
                Some(v) => as_str(v, span, "Biểu tượng")?.to_string(),
                None => String::new(),
            };
            let sprite = interp.game.create_sprite(sprite_name, x, y, w, h, color, icon);
            Ok(Value::Sprite(sprite))
        }
        "trò_chơi.phím_đang_bấm" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "trò_chơi.phím_đang_bấm", "1", pos_args.len()));
            }
            let key = as_str(&pos_args[0], span, "Tên phím")?;
            Ok(Value::Bool(interp.game.is_key_pressed(key)))
        }
        "trò_chơi.va_chạm" => {
            if pos_args.len() != 2 {
                return Err(err_arg_count(span, "trò_chơi.va_chạm", "2", pos_args.len()));
            }
            let (Value::Sprite(a), Value::Sprite(b)) = (&pos_args[0], &pos_args[1]) else {
                return Err(err_type(
                    span,
                    "`trò_chơi.va_chạm(a, b)` cần hai đối tượng NhânVật.",
                    "Hãy truyền hai nhân vật tạo bởi `trò_chơi.tạo_nhân_vật(...)`.",
                ));
            };
            Ok(Value::Bool(a.borrow().collides_with(&b.borrow())))
        }
        "trò_chơi.điểm" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "trò_chơi.điểm", "1", pos_args.len()));
            }
            let score = as_i64(&pos_args[0], span, "Điểm số")?;
            interp.game.enabled = true;
            interp.game.score = score;
            Ok(Value::Null)
        }
        "trò_chơi.hiện_chữ" => {
            if pos_args.len() < 3 || pos_args.len() > 4 {
                return Err(err_arg_count(span, "trò_chơi.hiện_chữ", "3 hoặc 4", pos_args.len()));
            }
            let text = pos_args[0].to_display_string();
            let x = as_f64(&pos_args[1], span, "Tọa độ x")?;
            let y = as_f64(&pos_args[2], span, "Tọa độ y")?;
            let color_val = pos_args.get(3).or_else(|| kw_args.get("màu"));
            let color = match color_val {
                Some(v) => as_str(v, span, "Màu chữ")?,
                None => "#ffffff",
            };
            interp.game.add_text(text, x, y, color);
            Ok(Value::Null)
        }
        "trò_chơi.kết_thúc" => {
            if pos_args.len() > 1 {
                return Err(err_arg_count(span, "trò_chơi.kết_thúc", "0 hoặc 1", pos_args.len()));
            }
            let msg_val = pos_args.first().or_else(|| kw_args.get("thông_báo"));
            let msg = match msg_val {
                Some(v) => v.to_display_string(),
                None => "Trò chơi kết thúc!".to_string(),
            };
            interp.game.finish(msg);
            Ok(Value::Null)
        }
        "trò_chơi.vòng_lặp" => {
            if pos_args.len() != 1 {
                return Err(err_arg_count(span, "trò_chơi.vòng_lặp", "1", pos_args.len()));
            }
            match &pos_args[0] {
                Value::Function(_) => {
                    interp.game.enabled = true;
                    interp.game_loop_fn = Some(pos_args[0].clone());
                    Ok(Value::Null)
                }
                other => Err(err_type(
                    span,
                    format!("`trò_chơi.vòng_lặp()` cần một Hàm, không phải `{}`.", other.type_name()),
                    "Hãy định nghĩa `hàm cập_nhật():` rồi truyền `trò_chơi.vòng_lặp(cập_nhật)`.",
                )),
            }
        }
        _ => Err(BambooError::new(
            ErrorKind::LoiThucThi,
            span.line,
            span.col,
            format!("Hàm tích hợp `{}` chưa được hỗ trợ.", name),
            None,
        )),
    }
}

/// Thực thi phương thức của `DanhSách`, `Chuỗi` và `TừĐiển`.
pub fn call_value_method(
    interp: &mut Interpreter,
    receiver: &Value,
    method: &str,
    pos_args: Vec<Value>,
    kw_args: HashMap<String, Value>,
    span: Span,
) -> Result<Value, BambooError> {
    match receiver {
        Value::List(list_rc) => match method {
            "thêm" => {
                if pos_args.len() != 1 {
                    return Err(err_arg_count(span, "thêm", "1", pos_args.len()));
                }
                list_rc.borrow_mut().push(pos_args[0].clone());
                Ok(Value::Null)
            }
            "chèn" => {
                if pos_args.len() != 2 {
                    return Err(err_arg_count(span, "chèn", "2", pos_args.len()));
                }
                let idx = as_i64(&pos_args[0], span, "Vị trí `chèn`")?;
                let mut list = list_rc.borrow_mut();
                let len = list.len() as i64;
                let pos = if idx < 0 {
                    (len + idx).max(0) as usize
                } else {
                    idx.min(len) as usize
                };
                list.insert(pos, pos_args[1].clone());
                Ok(Value::Null)
            }
            "xóa" => {
                if pos_args.len() != 1 {
                    return Err(err_arg_count(span, "xóa", "1", pos_args.len()));
                }
                let mut list = list_rc.borrow_mut();
                if let Some(pos) = list.iter().position(|x| x.eq_value(&pos_args[0])) {
                    list.remove(pos);
                    Ok(Value::Null)
                } else {
                    Err(BambooError::new(
                        ErrorKind::LoiThucThi,
                        span.line,
                        span.col,
                        format!("Không tìm thấy `{}` trong danh sách để xóa.", pos_args[0].to_display_string()),
                        Some("Hãy kiểm tra lại phần tử cần xóa xem có nằm trong danh sách không nhé!".into()),
                    ))
                }
            }
            "lấy_cuối" => {
                let mut list = list_rc.borrow_mut();
                if list.is_empty() {
                    return Err(BambooError::new(
                        ErrorKind::LoiChiSo,
                        span.line,
                        span.col,
                        "Không thể `lấy_cuối()` từ danh sách rỗng.",
                        Some("Hãy kiểm tra `độ_dài(ds) > 0` trước khi lấy phần tử nhé!".into()),
                    ));
                }
                if pos_args.is_empty() {
                    Ok(list.pop().unwrap())
                } else if pos_args.len() == 1 {
                    let idx = as_i64(&pos_args[0], span, "Vị trí `lấy_cuối`")?;
                    let len = list.len() as i64;
                    let norm = if idx < 0 { len + idx } else { idx };
                    if norm < 0 || norm >= len {
                        return Err(BambooError::new(
                            ErrorKind::LoiChiSo,
                            span.line,
                            span.col,
                            format!("Chỉ số `{}` vượt quá phạm vi danh sách (độ dài {}).", idx, len),
                            Some("Lưu ý: chỉ số danh sách bắt đầu từ 0 đến `độ_dài(ds) - 1`.".into()),
                        ));
                    }
                    Ok(list.remove(norm as usize))
                } else {
                    Err(err_arg_count(span, "lấy_cuối", "0 hoặc 1", pos_args.len()))
                }
            }
            "sắp_xếp" => {
                let mut items = list_rc.borrow().clone();
                // Kiểm tra so sánh hợp lệ trước khi sort
                for i in 1..items.len() {
                    interp.compare_values(&items[i - 1], &items[i], span)?;
                }
                items.sort_by(|a, b| {
                    interp
                        .compare_values(a, b, span)
                        .unwrap_or(std::cmp::Ordering::Equal)
                });
                *list_rc.borrow_mut() = items;
                Ok(Value::Null)
            }
            "đảo_ngược" => {
                list_rc.borrow_mut().reverse();
                Ok(Value::Null)
            }
            "đếm" => {
                if pos_args.len() != 1 {
                    return Err(err_arg_count(span, "đếm", "1", pos_args.len()));
                }
                let count = list_rc
                    .borrow()
                    .iter()
                    .filter(|x| x.eq_value(&pos_args[0]))
                    .count();
                Ok(Value::Int(count as i64))
            }
            "vị_trí" => {
                if pos_args.len() != 1 {
                    return Err(err_arg_count(span, "vị_trí", "1", pos_args.len()));
                }
                if let Some(pos) = list_rc.borrow().iter().position(|x| x.eq_value(&pos_args[0])) {
                    Ok(Value::Int(pos as i64))
                } else {
                    Err(BambooError::new(
                        ErrorKind::LoiThucThi,
                        span.line,
                        span.col,
                        format!("Không tìm thấy `{}` trong danh sách.", pos_args[0].to_display_string()),
                        Some("Hãy dùng `x trong ds` để kiểm tra trước nhé!".into()),
                    ))
                }
            }
            _ => Err(BambooError::new(
                ErrorKind::LoiThucThi,
                span.line,
                span.col,
                format!("DanhSách không có phương thức `{}`.", method),
                Some("Các phương thức của DanhSách: `thêm`, `chèn`, `xóa`, `lấy_cuối`, `sắp_xếp`, `đảo_ngược`, `đếm`, `vị_trí`.".into()),
            )),
        },
        Value::String(s) => match method {
            "chữ_hoa" => Ok(Value::String(s.to_uppercase())),
            "chữ_thường" => Ok(Value::String(s.to_lowercase())),
            "cắt_trống" => Ok(Value::String(s.trim().to_string())),
            "tách" => {
                let sep_opt = pos_args.first().or_else(|| kw_args.get("ký_tự"));
                let parts: Vec<Value> = match sep_opt {
                    None | Some(Value::Null) => s
                        .split_whitespace()
                        .map(|p| Value::String(p.to_string()))
                        .collect(),
                    Some(val) => {
                        let sep = as_str(val, span, "Ký tự phân tách")?;
                        if sep.is_empty() {
                            return Err(BambooError::new(
                                ErrorKind::LoiThucThi,
                                span.line,
                                span.col,
                                "Ký tự phân tách trong `tách()` không được để trống.",
                                None,
                            ));
                        }
                        s.split(sep).map(|p| Value::String(p.to_string())).collect()
                    }
                };
                Ok(Value::new_list(parts))
            }
            "thay" => {
                if pos_args.len() != 2 {
                    return Err(err_arg_count(span, "thay", "2", pos_args.len()));
                }
                let old = as_str(&pos_args[0], span, "Chuỗi cũ")?;
                let new = as_str(&pos_args[1], span, "Chuỗi mới")?;
                Ok(Value::String(s.replace(old, new)))
            }
            _ => Err(BambooError::new(
                ErrorKind::LoiThucThi,
                span.line,
                span.col,
                format!("Chuỗi không có phương thức `{}`.", method),
                Some("Các phương thức của Chuỗi: `chữ_hoa`, `chữ_thường`, `cắt_trống`, `tách`, `thay`.".into()),
            )),
        },
        Value::Dict(dict_rc) => match method {
            "khóa" => {
                let keys = dict_rc.borrow().iter().map(|(k, _)| k.clone()).collect();
                Ok(Value::new_list(keys))
            }
            "giá_trị" => {
                let vals = dict_rc.borrow().iter().map(|(_, v)| v.clone()).collect();
                Ok(Value::new_list(vals))
            }
            "lấy" => {
                if pos_args.is_empty() || pos_args.len() > 2 {
                    return Err(err_arg_count(span, "lấy", "1 hoặc 2", pos_args.len()));
                }
                let default = pos_args.get(1).cloned().unwrap_or(Value::Null);
                let found = dict_rc
                    .borrow()
                    .iter()
                    .find(|(k, _)| k.eq_value(&pos_args[0]))
                    .map(|(_, v)| v.clone())
                    .unwrap_or(default);
                Ok(found)
            }
            _ => Err(BambooError::new(
                ErrorKind::LoiThucThi,
                span.line,
                span.col,
                format!("TừĐiển không có phương thức `{}`.", method),
                None,
            )),
        },
        Value::Sprite(sprite_rc) => match method {
            "di_chuyển" => {
                if pos_args.len() != 2 {
                    return Err(err_arg_count(span, "di_chuyển", "2", pos_args.len()));
                }
                let dx = as_f64(&pos_args[0], span, "Độ dời dx")?;
                let dy = as_f64(&pos_args[1], span, "Độ dời dy")?;
                let mut sp = sprite_rc.borrow_mut();
                sp.x += dx;
                sp.y += dy;
                Ok(Value::Null)
            }
            _ => Err(BambooError::new(
                ErrorKind::LoiThucThi,
                span.line,
                span.col,
                format!("NhânVật không có phương thức `{}`.", method),
                Some("NhânVật hỗ trợ phương thức `di_chuyển(dx, dy)` và các thuộc tính `.x`, `.y`, `.rộng`, `.cao`, `.màu`, `.ẩn`.".into()),
            )),
        },
        other => Err(BambooError::new(
            ErrorKind::LoiThucThi,
            span.line,
            span.col,
            format!("Kiểu `{}` không có phương thức `{}`.", other.type_name(), method),
            None,
        )),
    }
}
