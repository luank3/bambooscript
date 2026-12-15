# Lịch sử phiên bản (Changelog)

## v1.0.0 — 2026-12-15

Phiên bản phát hành đầu tiên của **Bamboo Script** bởi **luank3**:

- **Ngôn ngữ lõi (`bamboo-core`):**
  - Lexer hỗ trợ đầy đủ định danh Unicode tiếng Việt, thụt lề `INDENT`/`DEDENT`, nội suy chuỗi `"{...}"`.
  - Parser (Recursive Descent + Pratt) và cây AST cho toàn bộ bảng từ khóa tiếng Việt.
  - Trình thông dịch hỗ trợ hàm (tham số mặc định, `*args`, đệ quy), OOP (`lớp`, `khởi_tạo`, `đối_tượng`, `kế_thừa()`), `thử`/`nếu_lỗi`, kiểm kiểu chặt, gợi ý tên biến Levenshtein và bộ giới hạn 100.000 bước.
  - Thư viện chuẩn `BútVẽ`, `Toán`, `BiểuĐồ` và bộ chuyển đổi AST → Python 3 (`transpiler`).
- **WASM & CLI:**
  - `bamboo-wasm` export `run_bamboo`, `transpile_to_python`, `check_syntax`.
  - `bamboo-cli` hỗ trợ `bamboo run <tệp.bs>` và `bamboo to-py <tệp.bs>`.
- **Nền tảng Web (`web/`):**
  - Playground với CodeMirror 6 (tô màu cú pháp, tự thụt lề, gợi ý tiếng Việt có dấu & không dấu, gạch chân lỗi trực tiếp), Web Worker có nút Dừng, Console, `TurtleCanvas`, `ChartRenderer` và đối chiếu mã Python 3.
  - Giáo trình 11 chương tương tác, 10 ví dụ `.bs` mẫu và 12 đề bài tập chấm tự động trên trình duyệt.
