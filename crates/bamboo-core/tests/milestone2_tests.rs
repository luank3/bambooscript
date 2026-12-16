use std::fs;
use std::path::PathBuf;
use std::process::Command;

use bamboo_core::{
    run, run_session, to_python, ChartKind, DrawCommand, ErrorKind, RunStatus, SoundCommand,
    DEFAULT_MAX_STEPS,
};

#[test]
fn test_scope_closure_and_recursion() {
    let src = "\
hàm tạo_bộ_đếm(bắt_đầu):
    trả_về bắt_đầu

hàm giai_thừa(n):
    nếu n <= 1:
        trả_về 1
    trả_về n * giai_thừa(n - 1)

hiện(tạo_bộ_đếm(5))
hiện(giai_thừa(6))
";
    let res = run(src, vec![], DEFAULT_MAX_STEPS).unwrap();
    assert_eq!(res.stdout, vec!["5", "720"]);
}

#[test]
fn test_strict_type_error_string_plus_number() {
    let err = run("x = \"Điểm: \" + 10", vec![], DEFAULT_MAX_STEPS).unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiKieuDuLieu);
    assert!(err.thong_bao.contains("+"));
    assert!(err.goi_y.unwrap().contains("chuỗi"));
}

#[test]
fn test_levenshtein_variable_suggestion() {
    let src = "\
điểm_toán = 9
hiện(điểm_toan)
";
    let err = run(src, vec![], DEFAULT_MAX_STEPS).unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiTenBien);
    let hint = err.goi_y.unwrap();
    assert!(hint.contains("điểm_toán"), "hint was: {}", hint);
}

#[test]
fn test_step_limiter_prevents_infinite_loop_even_in_try_catch() {
    let src = "\
thử:
    khi đúng:
        x = 1
nếu_lỗi:
    hiện(\"Bắt được lỗi\")
";
    let err = run(src, vec![], 500).unwrap_err();
    assert_eq!(err.loai_loi, ErrorKind::LoiVuotGioiHanBuoc);
}

#[test]
fn test_try_catch_and_error_var() {
    let src = "\
thử:
    x = 10 / 0
nếu_lỗi lỗi:
    hiện(\"Đã xử lý\")
    hiện(lỗi)
";
    let res = run(src, vec![], DEFAULT_MAX_STEPS).unwrap();
    assert_eq!(res.stdout[0], "Đã xử lý");
    assert!(res.stdout[1].contains("LỗiChiaChoKhông"));
}

#[test]
fn test_oop_class_inheritance_and_super() {
    let src = "\
lớp ĐộngVật:
    hàm khởi_tạo(đối_tượng, tên):
        đối_tượng.tên = tên

    hàm kêu(đối_tượng):
        trả_về \"{đối_tượng.tên} kêu\"

lớp Mèo(ĐộngVật):
    hàm khởi_tạo(đối_tượng, tên, màu):
        kế_thừa().khởi_tạo(tên)
        đối_tượng.màu = màu

    hàm kêu(đối_tượng):
        trả_về \"{kế_thừa().kêu()} meo meo ({đối_tượng.màu})\"

m = Mèo(\"Mướp\", \"tam thể\")
hiện(m.kêu())
";
    let res = run(src, vec![], DEFAULT_MAX_STEPS).unwrap();
    assert_eq!(res.stdout, vec!["Mướp kêu meo meo (tam thể)"]);
}

#[test]
fn test_builtins_io_casts_range_random_stats_type() {
    let src = "\
tên = nhập(\"Tên: \")
tuổi = số_nguyên(nhập())
điểm = số_thực(\"8.5\")
hiện(\"Chào {tên}, {tuổi} tuổi, điểm {chuỗi(điểm)}\")
hiện(logic(0), logic(1))
hiện(độ_dài(\"Việt\"))
hiện(dãy_số(5))
hiện(dãy_số(2, 10, 3))
hiện(tổng([1, 2, 3, 4]))
hiện(lớn_nhất([3, 9, 2]), nhỏ_nhất([3, 9, 2]))
hiện(kiểu(10), kiểu(3.5), kiểu(\"a\"), kiểu(đúng), kiểu([1]), kiểu(rỗng))
r = ngẫu_nhiên(1, 6)
hiện(r >= 1 và r <= 6)
";
    let res = run(src, vec!["An".into(), "12".into()], DEFAULT_MAX_STEPS).unwrap();
    assert_eq!(
        res.stdout,
        vec![
            "Chào An, 12 tuổi, điểm 8.5",
            "sai đúng",
            "4",
            "[0, 1, 2, 3, 4]",
            "[2, 5, 8]",
            "10",
            "9 2",
            "SốNguyên SốThực Chuỗi Logic DanhSách Rỗng",
            "đúng",
        ]
    );
}

#[test]
fn test_list_string_and_dict_methods() {
    let src = "\
ds = [3, 1, 2]
ds.thêm(4)
ds.chèn(0, 9)
ds.xóa(1)
cuối = ds.lấy_cuối()
ds.sắp_xếp()
ds.đảo_ngược()
hiện(cuối, ds, ds.đếm(9), ds.vị_trí(3))

s = \"  Xin Chào Bamboo  \"
hiện(s.cắt_trống().chữ_hoa())
hiện(s.cắt_trống().chữ_thường())
hiện(\"a,b,c\".tách(\",\"))
hiện(\"xin chào\".thay(\"chào\", \"cảm ơn\"))

tđ = {\"a\": 1}
hiện(tđ.khóa(), tđ.giá_trị(), tđ.lấy(\"b\", 99))
";
    let res = run(src, vec![], DEFAULT_MAX_STEPS).unwrap();
    assert_eq!(
        res.stdout,
        vec![
            "4 [9, 3, 2] 1 1",
            "XIN CHÀO BAMBOO",
            "xin chào bamboo",
            "['a', 'b', 'c']",
            "xin cảm ơn",
            "['a'] [1] 99",
        ]
    );
}

#[test]
fn test_but_ve_commands_and_vietnamese_colors() {
    let src = "\
sử_dụng BútVẽ
BútVẽ.màu(\"đỏ\")
BútVẽ.nét(3)
BútVẽ.đi(100)
BútVẽ.nhấc()
BútVẽ.đến(50, 50)
BútVẽ.hạ()
BútVẽ.tròn(25)
BútVẽ.tô_màu(\"vàng\")
";
    let res = run(src, vec![], DEFAULT_MAX_STEPS).unwrap();
    assert_eq!(res.draw_commands.len(), 4);
    assert_eq!(
        res.draw_commands[0],
        DrawCommand::Color {
            value: "#e11d48".into()
        }
    );
    assert!(matches!(res.draw_commands[1], DrawCommand::Line { .. }));
    assert!(matches!(res.draw_commands[2], DrawCommand::Circle { radius, .. } if radius == 25.0));
    assert_eq!(
        res.draw_commands[3],
        DrawCommand::Fill {
            color: "#eab308".into()
        }
    );
}

#[test]
fn test_toan_and_bieu_do_stdlib() {
    let src = "\
sử_dụng Toán
sử_dụng BiểuĐồ

hiện(Toán.căn(16))
hiện(Toán.lũy_thừa(2, 3))
hiện(Toán.trị_tuyệt_đối(-7))
hiện(Toán.làm_tròn(3.14159, chữ_số=2))
hiện(Toán.trung_bình([2, 4, 6]))
hiện(Toán.trung_vị([1, 5, 2, 8]))

hàm f(x):
    trả_về x * x

BiểuĐồ.vẽ_cột([\"A\", \"B\"], [10, 20], tiêu_đề=\"Cột\")
BiểuĐồ.vẽ_đường([\"T1\", \"T2\"], [5, 8], \"Đường\")
BiểuĐồ.vẽ_tròn([\"X\", \"Y\"], [30, 70])
BiểuĐồ.vẽ_hàm(f, -2, 2, tiêu_đề=\"Parabol\")
";
    let res = run(src, vec![], DEFAULT_MAX_STEPS).unwrap();
    assert_eq!(res.stdout, vec!["4.0", "8.0", "7", "3.14", "4.0", "3.5"]);
    assert_eq!(res.charts.len(), 4);
    assert_eq!(res.charts[0].kind, ChartKind::Bar);
    assert_eq!(res.charts[1].kind, ChartKind::Line);
    assert_eq!(res.charts[2].kind, ChartKind::Pie);
    assert_eq!(res.charts[3].kind, ChartKind::Function);
    assert_eq!(res.charts[3].values.len(), 200);
}

#[test]
fn test_all_10_examples_run_and_match_python3() {
    let examples_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .unwrap()
        .parent()
        .unwrap()
        .join("content/examples");

    let mut files: Vec<PathBuf> = fs::read_dir(&examples_dir)
        .unwrap()
        .filter_map(|e| e.ok().map(|x| x.path()))
        .filter(|p| p.extension().and_then(|s| s.to_str()) == Some("bs"))
        .collect();
    files.sort();
    assert!(files.len() >= 10, "Phải có ít nhất 10 tệp ví dụ .bs");

    let has_python3 = Command::new("python3").arg("--version").output().is_ok();

    for path in &files {
        let name = path.file_name().unwrap().to_string_lossy();
        let src = fs::read_to_string(path).unwrap();

        // 1. Chạy qua trình thông dịch Bamboo
        let bamboo_res = run(&src, vec![], DEFAULT_MAX_STEPS)
            .unwrap_or_else(|e| panic!("Lỗi khi chạy {}: {}", name, e));
        assert!(
            !bamboo_res.stdout.is_empty(),
            "Ví dụ {} phải in ra ít nhất 1 dòng",
            name
        );

        // 2. Dịch sang Python 3
        let py_code = to_python(&src)
            .unwrap_or_else(|e| panic!("Lỗi khi dịch {} sang Python: {}", name, e));
        assert!(!py_code.trim().is_empty());

        // 3. Đối chiếu kết quả thực thi với python3 cho các ví dụ không dùng GUI (turtle/matplotlib)
        let uses_gui = name.starts_with("04_")
            || name.starts_with("05_")
            || name.starts_with("06_")
            || name.starts_with("07_")
            || name.starts_with("08_")
            || name.starts_with("09_")
            || name.starts_with("11_")
            || name.starts_with("12_");

        if has_python3 && !uses_gui {
            let py_out = Command::new("python3")
                .arg("-c")
                .arg(&py_code)
                .output()
                .expect("failed to execute python3");
            assert!(
                py_out.status.success(),
                "python3 chạy {} thất bại:\n{}\nMã Python:\n{}",
                name,
                String::from_utf8_lossy(&py_out.stderr),
                py_code
            );
            let py_stdout: Vec<String> = String::from_utf8_lossy(&py_out.stdout)
                .lines()
                .map(|l| l.to_string())
                .collect();
            assert_eq!(
                bamboo_res.stdout, py_stdout,
                "Kết quả của {} khác giữa Bamboo và Python 3!\nMã Python:\n{}",
                name, py_code
            );
        }
    }
}

#[test]
fn test_session_interactive_input_suspend_resume_and_fixed_seed() {
    let src = "\
bí_mật = ngẫu_nhiên(1, 100)
hiện(\"Bắt đầu\")
tên = nhập(\"Tên của bạn: \")
tuổi = số_nguyên(nhập(\"Tuổi: \"))
hiện(\"Chào {tên}, {tuổi} tuổi, số bí mật {bí_mật}\")
";
    let seed = 424242u64;

    // Lần 1: chưa có input -> tạm dừng ở dòng 3 với prompt "Tên của bạn: "
    let s1 = run_session(src, vec![], Some(seed), DEFAULT_MAX_STEPS, true, false);
    assert_eq!(
        s1.status,
        RunStatus::WaitingInput {
            prompt: "Tên của bạn: ".into(),
            line: 3
        }
    );
    assert_eq!(s1.stdout, vec!["Bắt đầu"]);

    // Lần 2: cung cấp tên -> tạm dừng ở dòng 4 với prompt "Tuổi: "
    let s2 = run_session(
        src,
        vec!["An".into()],
        Some(seed),
        DEFAULT_MAX_STEPS,
        true,
        false,
    );
    assert_eq!(
        s2.status,
        RunStatus::WaitingInput {
            prompt: "Tuổi: ".into(),
            line: 4
        }
    );

    // Lần 3: cung cấp đủ cả 2 input -> hoàn tất với cùng số bí mật
    let s3 = run_session(
        src,
        vec!["An".into(), "12".into()],
        Some(seed),
        DEFAULT_MAX_STEPS,
        true,
        false,
    );
    assert_eq!(s3.status, RunStatus::Completed);
    assert_eq!(s3.stdout.len(), 2);
    assert!(s3.stdout[1].starts_with("Chào An, 12 tuổi, số bí mật "));

    // Chạy lại với cùng seed phải cho ra đúng số bí mật giống hệt
    let s3_again = run_session(
        src,
        vec!["An".into(), "12".into()],
        Some(seed),
        DEFAULT_MAX_STEPS,
        true,
        false,
    );
    assert_eq!(s3.stdout, s3_again.stdout);
}

#[test]
fn test_session_record_trace_frames() {
    let src = "\
sử_dụng BútVẽ
hàm cộng(a, b):
    trả_về a + b
x = cộng(2, 3)
hiện(x)
BútVẽ.đi(50)
";
    let res = run_session(src, vec![], Some(1), DEFAULT_MAX_STEPS, false, true);
    assert_eq!(res.status, RunStatus::Completed);
    assert!(!res.trace.is_empty());

    // Kiểm tra có frame bên trong hàm `cộng` với call_stack = ["cộng"]
    let in_func = res
        .trace
        .iter()
        .find(|f| f.call_stack == vec!["cộng".to_string()])
        .expect("Phải có trace frame trong hàm cộng");
    assert_eq!(in_func.line, 3);
    assert!(in_func.variables.iter().any(|v| v.name == "a" && v.value == "2"));

    // Frame dòng 6 (BútVẽ.đi) có stdout_count == 1 (sau hiện(x)) và draw_count == 0 (trước khi vẽ)
    let before_draw = res.trace.iter().find(|f| f.line == 6).unwrap();
    assert!(!before_draw.finished);
    assert_eq!(before_draw.stdout_count, 1);
    assert_eq!(before_draw.draw_count, 0);

    // Frame cuối cùng đánh dấu finished == true, line == 0 và đủ stdout_count / draw_count
    let last_frame = res.trace.last().unwrap();
    assert!(last_frame.finished);
    assert_eq!(last_frame.line, 0);
    assert_eq!(last_frame.stdout_count, 1);
    assert_eq!(last_frame.draw_count, 1);
    assert!(last_frame
        .variables
        .iter()
        .any(|v| v.name == "x" && v.value == "5"));
}

#[test]
fn test_am_thanh_play_note_and_effects() {
    let src = "\
sử_dụng ÂmThanh
ÂmThanh.nhạc_cụ(\"sin\")
ÂmThanh.phát_nốt(\"A4\", 0.5)
ÂmThanh.nghỉ(0.1)
ÂmThanh.hiệu_ứng(\"ăn_điểm\")
";
    let res = run(src, vec![], DEFAULT_MAX_STEPS).unwrap();
    assert_eq!(res.sounds.len(), 3);
    match &res.sounds[0] {
        SoundCommand::Tone {
            instrument,
            freq,
            duration,
        } => {
            assert_eq!(instrument, "sin");
            assert!((freq - 440.0).abs() < 0.01);
            assert!((duration - 0.5).abs() < 0.001);
        }
        other => panic!("Expected Tone, got {:?}", other),
    }
    assert_eq!(res.sounds[1], SoundCommand::Rest { duration: 0.1 });
    assert_eq!(
        res.sounds[2],
        SoundCommand::Effect {
            name: "ăn_điểm".into()
        }
    );
}

#[test]
fn test_tro_choi_sprite_collision_and_movement() {
    let src = "\
sử_dụng TròChơi
a = TròChơi.tạo_nhân_vật(\"a\", 0, 0, 20, 20)
b = TròChơi.tạo_nhân_vật(\"b\", 30, 0, 20, 20)
hiện(TròChơi.va_chạm(a, b))
a.di_chuyển(15, 0)
hiện(a.x, TròChơi.va_chạm(a, b))
";
    let res = run(src, vec![], DEFAULT_MAX_STEPS).unwrap();
    assert_eq!(res.stdout, vec!["sai", "15.0 đúng"]);
}

#[test]
fn test_snake_case_stdlib_and_legacy_aliases() {
    let src_new = r#"
sử_dụng bút_vẽ
sử_dụng toán
từ toán sử_dụng căn
sử_dụng biểu_đồ
sử_dụng âm_thanh
sử_dụng trò_chơi

bút_vẽ.đi(50)
hiện(toán.làm_tròn(căn(25), 1))
biểu_đồ.vẽ_cột(["A"], [10])
âm_thanh.phát_nốt("C4", 0.2)
sp = trò_chơi.tạo_nhân_vật("p", 0, 0, 10, 10)
hiện(sp.x)
"#;
    let res_new = run(src_new, vec![], DEFAULT_MAX_STEPS).unwrap();
    assert_eq!(res_new.stdout, vec!["5.0", "0.0"]);
    assert!(!res_new.draw_commands.is_empty());
    assert_eq!(res_new.charts.len(), 1);
    assert_eq!(res_new.sounds.len(), 1);

    let py_new = to_python(src_new).unwrap();
    assert!(py_new.contains("import turtle"));
    assert!(py_new.contains("import math"));
    assert!(py_new.contains("turtle.forward(50)"));

    let src_legacy = r#"
sử_dụng BútVẽ
sử_dụng Toán
từ Toán sử_dụng căn
sử_dụng BiểuĐồ
sử_dụng ÂmThanh
sử_dụng TròChơi

BútVẽ.đi(50)
hiện(Toán.làm_tròn(căn(25), 1))
BiểuĐồ.vẽ_cột(["A"], [10])
ÂmThanh.phát_nốt("C4", 0.2)
sp = TròChơi.tạo_nhân_vật("p", 0, 0, 10, 10)
hiện(sp.x)
"#;
    let res_legacy = run(src_legacy, vec![], DEFAULT_MAX_STEPS).unwrap();
    assert_eq!(res_legacy.stdout, vec!["5.0", "0.0"]);
    assert!(!res_legacy.draw_commands.is_empty());
    assert_eq!(res_legacy.charts.len(), 1);
    assert_eq!(res_legacy.sounds.len(), 1);
}
