use std::collections::BTreeMap;
use std::fs;
use std::path::PathBuf;

use bamboo_wasm::run_bamboo;
use serde::Deserialize;
use serde_json::Value as JsonValue;

#[derive(Deserialize)]
struct ExpectedDraw {
    color: String,
    exact_lines: Option<usize>,
    min_lines: Option<usize>,
    min_circles: Option<usize>,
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
    khối_lớp: String,
    thứ_tự: usize,
    chủ_đề: String,
    độ_khó: String,
    gợi_ý: Vec<String>,
    lời_giải_mẫu: String,
    test_cases: Vec<TestCase>,
}

#[test]
fn test_all_60_exercises_sample_solutions_pass_100_percent() {
    let exercises_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .unwrap()
        .parent()
        .unwrap()
        .join("content/exercises");

    let grade_dirs = [
        ("lop-5", "Lớp 5"),
        ("lop-6", "Lớp 6"),
        ("lop-7", "Lớp 7"),
        ("lop-8", "Lớp 8"),
        ("lop-10", "Lớp 10"),
    ];

    let mut total_count = 0;
    let mut grade_counts: BTreeMap<&str, usize> = BTreeMap::new();

    for (dir_name, expected_grade) in grade_dirs {
        let dir_path = exercises_dir.join(dir_name);
        let mut files: Vec<PathBuf> = fs::read_dir(&dir_path)
            .unwrap_or_else(|e| panic!("Không đọc được thư mục {:?}: {}", dir_path, e))
            .filter_map(|e| e.ok().map(|x| x.path()))
            .filter(|p| p.extension().and_then(|s| s.to_str()) == Some("json"))
            .collect();
        files.sort();
        assert_eq!(
            files.len(),
            12,
            "Thư mục {} phải có đúng 12 bài tập .json",
            dir_name
        );

        for (i, path) in files.iter().enumerate() {
            let raw = fs::read_to_string(path).unwrap();
            let ex: Exercise = serde_json::from_str(&raw)
                .unwrap_or_else(|e| panic!("Lỗi đọc JSON {:?}: {}", path, e));

            assert_eq!(
                ex.khối_lớp, expected_grade,
                "Bài {} sai khối_lớp (mong đợi {})",
                ex.id, expected_grade
            );
            assert_eq!(
                ex.thứ_tự,
                i + 1,
                "Bài {} sai thứ_tự (mong đợi {})",
                ex.id,
                i + 1
            );
            assert!(
                !ex.chủ_đề.trim().is_empty(),
                "Bài {} thiếu chủ_đề",
                ex.id
            );
            assert!(
                matches!(ex.độ_khó.as_str(), "Dễ" | "Trung bình" | "Khó"),
                "Độ khó không hợp lệ ở {}",
                ex.id
            );
            assert!(
                ex.gợi_ý.len() >= 2,
                "Bài {} phải có tối thiểu 2 mức gợi_ý",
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
                    ex.id,
                    idx + 1,
                    res["error"]
                );

                if let Some(ref draw_spec) = tc.expected_draw {
                    let cmds = res["draw_commands"].as_array().unwrap();
                    let line_count = cmds.iter().filter(|c| c["type"] == "line").count();
                    let circle_count = cmds.iter().filter(|c| c["type"] == "circle").count();
                    let has_color = cmds.iter().any(|c| {
                        c["type"] == "color"
                            && c["value"]
                                .as_str()
                                .unwrap_or("")
                                .eq_ignore_ascii_case(&draw_spec.color)
                    });
                    if let Some(exact) = draw_spec.exact_lines {
                        assert_eq!(
                            line_count, exact,
                            "Bài {} sai số nét vẽ (line)",
                            ex.id
                        );
                    }
                    if let Some(min_l) = draw_spec.min_lines {
                        assert!(
                            line_count >= min_l,
                            "Bài {} cần tối thiểu {} nét vẽ, thực tế {}",
                            ex.id,
                            min_l,
                            line_count
                        );
                    }
                    if let Some(min_c) = draw_spec.min_circles {
                        assert!(
                            circle_count >= min_c,
                            "Bài {} cần tối thiểu {} hình tròn, thực tế {}",
                            ex.id,
                            min_c,
                            circle_count
                        );
                    }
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
                        actual,
                        expected,
                        "Bài {} test #{} sai đầu ra",
                        ex.id,
                        idx + 1
                    );
                }
            }

            total_count += 1;
            *grade_counts.entry(dir_name).or_insert(0) += 1;
        }
    }

    assert_eq!(total_count, 60, "Phải có tổng cộng 60 đề bài tập .json");
    assert_eq!(grade_counts.len(), 5);
}
