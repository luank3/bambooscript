# Lịch sử phiên bản (Changelog)

## v2.0.0 — 2026-12-15

Bổ sung lộ trình học tập GDPT 2018 toàn diện và **Thư viện Cộng đồng (Gallery)** trên Cloudflare D1:

- **Giáo trình nền tảng nâng sâu & Lộ trình 60 bài tập GDPT 2018 (v2.0a):**
  - Viết lại 6 chương tài liệu cơ bản (`01-co-ban.md` → `06-ham.md`) theo cấu trúc 5 phần dễ tự học cho học sinh lớp 5–6.
  - Tổ chức lại kho bài tập thành **5 lộ trình theo khối lớp** (`Lớp 5`, `Lớp 6`, `Lớp 7`, `Lớp 8`, `Lớp 10`), mỗi khối 12 bài (tổng 60 bài) kèm thanh tiến độ riêng và deep-link `/bai-tap/lop-5` → `/bai-tap/lop-10`.
- **Thư viện Cộng đồng / Gallery (v2.0b):**
  - Migration D1 `migrations/0002_gallery.sql` (`gallery_items`) và 5 endpoint `/api/gallery` (lọc danh mục, tìm kiếm, sắp xếp mới nhất/yêu thích nhất, phân trang, thả tim, remix).
  - Nút **Đăng Cộng đồng** ngay trên Playground kèm tự động chụp & nén ảnh thumbnail từ `TurtleCanvas` / `GameCanvas`.
  - Trang Cộng đồng (`/cong-dong` & `/cong-dong/:id`) cho phép duyệt, xem mã nguồn, thả tim và bấm **Remix / Chỉnh sửa trong Playground**.

## v1.5.0 — 2026-12-15

Bổ sung thư viện sáng tạo đa phương tiện và nền tảng lớp học trực tuyến trên Cloudflare Worker + D1:

- **Thư viện `ÂmThanh` & `TròChơi` (v1.5a):**
  - `ÂmThanh`: Tổng hợp âm thanh Web Audio API với 5 nhạc cụ (`piano`, `sin`, `vuông`, `tam_giác`, `răng_cưa`), `phát_nốt`, `phát_tần_số`, `nghỉ` và 4 hiệu ứng game (`ăn_điểm`, `nhảy`, `thắng`, `thua`).
  - `TròChơi`: Làm mini-game 2D với `tạo_màn_hình`, `tạo_nhân_vật` (`NhânVật` có `.di_chuyển()`, `.x`, `.y`, `.biểu_tượng` emoji), `phím_đang_bấm` (bàn phím + D-pad cảm ứng), `va_chạm` AABB, `vòng_lặp` và `BambooGameSession` chạy trong Web Worker.
  - Bổ sung 2 ví dụ (`11_giai_dieu_vui.bs`, `12_game_hung_sao.bs`) và Chương 12–13 trong giáo trình.
- **Cloudflare Worker + D1 Database (v1.5b):**
  - Schema D1 (`migrations/0001_init.sql`) và Worker API (`worker/src/index.ts`) kèm Cron tự dọn bản ghi hết hạn sau 90 ngày.
  - **Lưu & Chia sẻ code bằng NanoID:** Giới hạn 50 KB, hết hạn 90 ngày, mở trực tiếp qua `/s/:id`.
  - **Chế độ Giáo viên:** Tạo đề bài kèm test case công khai/ẩn (`TeacherPage`), học sinh làm bài & chấm tự động tại `/bai-tap/:id` (`StudentAssignmentPage`), giáo viên xem bảng điểm, xem mã bài làm và xuất `.csv` tại `/giao-vien/:id?key=...` (`TeacherDashboardPage`).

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
