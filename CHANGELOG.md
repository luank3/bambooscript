# Lịch sử phiên bản (Changelog)

## v1.1.0 — 2026-12-15

Bản nâng cấp trải nghiệm học tập tương tác cho **Bamboo Script**:

- **Tương tác `nhập()` trực tiếp trên Console (Suspend / Resume):**
  - Bổ sung `run_session` (`bamboo-core`) và `run_bamboo_session` (`bamboo-wasm`) cho phép tạm dừng an toàn khi gặp `nhập(lời_nhắc)` và tiếp tục phiên chạy với `seed` cố định cho `ngẫu_nhiên()`.
  - Hiển thị ô nhập trực tiếp ngay trong Console (`ConsolePane.tsx`), tự động focus và nhấn `Enter` để gửi câu trả lời; thu gọn phần nhập sẵn nhiều dòng thành nút tùy chọn.
- **Chế độ Chạy từng bước (Step-by-step Visualizer):**
  - Ghi nhận `TraceFrame` (giới hạn 2.000 bước) kèm `call_stack`, giá trị biến, `stdout_count` và `draw_count`.
  - Tô sáng & tự cuộn tới dòng đang chạy trên CodeMirror 6 (`BambooEditor`), bảng theo dõi biến tự động làm nổi bật biến vừa thay đổi, đồng bộ trực tiếp Console & `BútVẽ` theo từng bước.
- **Tối ưu tốc độ tải (Code-splitting):**
  - Tải lười (`React.lazy` + `Suspense`) cho `DocsPage`, `ExamplesPage`, `ExercisesPage` và tách chunk `codemirror`, `react-vendor`, `lucide` trong `vite.config.ts`.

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
