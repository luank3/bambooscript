//! Bamboo Script CLI: `bamboo run <file.bs>` và `bamboo to-py <file.bs>`.

use std::env;
use std::fs;
use std::io::{self, BufRead, Write};
use std::process;

use bamboo_core::{parse, to_python, Interpreter, DEFAULT_MAX_STEPS};

fn print_usage() {
    eprintln!("Bamboo Script v{} — © 2026 luank3", env!("CARGO_PKG_VERSION"));
    eprintln!("Cách dùng:");
    eprintln!("  bamboo run <tệp.bs>     Chạy chương trình Bamboo Script");
    eprintln!("  bamboo to-py <tệp.bs>   Chuyển đổi sang mã Python 3");
    eprintln!("  bamboo --help           Hiển thị hướng dẫn");
    eprintln!("  bamboo --version        Hiển thị phiên bản");
}

fn read_source(path: &str) -> String {
    match fs::read_to_string(path) {
        Ok(s) => s,
        Err(e) => {
            eprintln!("Không thể đọc tệp `{}`: {}", path, e);
            process::exit(1);
        }
    }
}

fn main() {
    let args: Vec<String> = env::args().collect();
    if args.len() >= 2 && matches!(args[1].as_str(), "--help" | "-h") {
        print_usage();
        return;
    }
    if args.len() >= 2 && matches!(args[1].as_str(), "--version" | "-V") {
        println!("Bamboo Script v{} — © 2026 luank3", env!("CARGO_PKG_VERSION"));
        return;
    }
    if args.len() < 3 {
        print_usage();
        process::exit(1);
    }

    let cmd = args[1].as_str();
    let path = args[2].as_str();
    let source = read_source(path);

    match cmd {
        "run" => {
            let program = match parse(&source) {
                Ok(p) => p,
                Err(err) => {
                    eprintln!("{}", err);
                    process::exit(1);
                }
            };

            let interp = Interpreter::new(Vec::new(), DEFAULT_MAX_STEPS).with_input_reader(Box::new(
                |prompt| {
                    if !prompt.is_empty() {
                        print!("{}", prompt);
                        let _ = io::stdout().flush();
                    }
                    let stdin = io::stdin();
                    let mut line = String::new();
                    let _ = stdin.lock().read_line(&mut line);
                    line.trim_end_matches(['\r', '\n']).to_string()
                },
            ));

            let mut interp = interp;
            match interp.execute_program(&program) {
                Ok(res) => {
                    for line in res.stdout {
                        println!("{}", line);
                    }
                }
                Err(err) => {
                    eprintln!("{}", err);
                    process::exit(1);
                }
            }
        }
        "to-py" => match to_python(&source) {
            Ok(py) => print!("{}", py),
            Err(err) => {
                eprintln!("{}", err);
                process::exit(1);
            }
        },
        _ => {
            eprintln!("Lệnh không hợp lệ: `{}`", cmd);
            print_usage();
            process::exit(1);
        }
    }
}
