use std::fs;
use std::path::PathBuf;

use bamboo_wasm::run_bamboo;
use serde::Deserialize;
use serde_json::Value as JsonValue;

#[derive(Deserialize)]
struct ExpectedDraw {
    color: String,
    exact_lines: usize,
}

#[derive(Deserialize)]
struct TestCase {
    inputs: Vec<String>,
    expected_stdout: Vec<String>,
    expected_draw: Option<ExpectedDraw>,
}

#[derive(Deserialize)]
struct Exercise {
    id: String,
    cấp_học: String,
    độ_khó: String,
    lời_giải_mẫu: String,
    test_cases: Vec<TestCase>,
}

#[test]
fn test_all_12_exercises_sample_solutions_pass_100_percent() {
    let exercises_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .unwrap()
        .parent()
        .unwrap()
        .join("content/exercises");

    let mut files: Vec<PathBuf> = fs::read_dir(&exercises_dir)
        .unwrap()
        .filter_map(|e| e.ok().map(|x| x.path()))
        .filter(|p| p.extension().and_then(|s| s.to_str()) == Some("json"))
        .collect();
    files.sort();
    assert_eq!(files.len(), 12, "Phải có đủ 12 đề bài tập .json");

    for path in &files {
        let raw = fs::read_to_string(path).unwrap();
        let ex: Exercise = serde_json::from_str(&raw)
            .unwrap_or_else(|e| panic!("Lỗi đọc JSON {:?}: {}", path, e));

        assert!(
            matches!(ex.cấp_học.as_str(), "Tiểu học" | "THCS" | "THPT"),
            "Cấp học không hợp lệ ở {}",
            ex.id
        );
        assert!(
            matches!(ex.độ_khó.as_str(), "Dễ" | "Trung bình" | "Khó"),
            "Độ khó không hợp lệ ở {}",
            ex.id
        );
        assert!(
            !ex.test_cases.is_empty(),
            "Đề {} phải có ít nhất 1 test case",
            ex.id
        );

        for (idx, tc) in ex.test_cases.iter().enumerate() {
            let inputs_json = serde_json::to_string(&tc.inputs).unwrap();
            let out = run_bamboo(&ex.lời_giải_mẫu, &inputs_json, 100_000);
            let res: JsonValue = serde_json::from_str(&out).unwrap();

            assert_eq!(
                res["ok"], true,
                "Bài {} test #{} gặp lỗi: {}",
                ex.id, idx + 1, res["error"]
            );

            if let Some(ref draw_spec) = tc.expected_draw {
                let cmds = res["draw_commands"].as_array().unwrap();
                let line_count = cmds
                    .iter()
                    .filter(|c| c["type"] == "line")
                    .count();
                let has_color = cmds.iter().any(|c| {
                    c["type"] == "color"
                        && c["value"].as_str().unwrap_or("").eq_ignore_ascii_case(&draw_spec.color)
                });
                assert_eq!(
                    line_count, draw_spec.exact_lines,
                    "Bài {} sai số nét vẽ",
                    ex.id
                );
                assert!(has_color, "Bài {} thiếu màu {}", ex.id, draw_spec.color);
            } else {
                let actual: Vec<String> = res["stdout"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|v| v.as_str().unwrap().trim_end().to_string())
                    .collect();
                let expected: Vec<String> = tc
                    .expected_stdout
                    .iter()
                    .map(|s| s.trim_end().to_string())
                    .collect();
                assert_eq!(
                    actual, expected,
                    "Bài {} test #{} sai đầu ra",
                    ex.id, idx + 1
                );
            }
        }
    }
}
