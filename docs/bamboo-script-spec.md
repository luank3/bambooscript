# Bamboo Script — Đặc tả Kỹ thuật & Kiến trúc Hệ thống (v2.0)

> **Tài liệu nguồn duy nhất (Single Source of Truth):** Đặc tả ngôn ngữ, kiến trúc Rust + WebAssembly, giao thức Cloudflare Workers + D1, và hệ sinh thái học tập của **Bamboo Script** (`https://bambooscript.io.vn/`, phát triển bởi **luank3**).

---

## 1. Tổng quan & Triết lý Thiết kế

* **Tên dự án:** Bamboo Script (phần mở rộng tệp: `.bs`).
* **Đối tượng mục tiêu:** Học sinh Tiểu học (lớp 3–5), THCS (lớp 6–9) và THPT (lớp 10–12) tại Việt Nam theo chương trình Tin học GDPT 2018.
* **Triết lý cốt lõi:**
  1. **Tiếng Việt chuẩn chính tả:** Từ khóa, tên biến, hàm và lớp viết bằng tiếng Việt có dấu đầy đủ để rõ nghĩa và rèn chính tả.
  2. **Đồng bộ tư duy và cú pháp nền tảng với Python 3:** Dùng thụt đầu dòng (4 dấu cách), chỉ số bắt đầu từ `0`, toán tử toán học chuẩn (`=`, `==`, `!=`), hỗ trợ hướng đối tượng (`lớp`, `khởi_tạo`, `kế_thừa()`), giúp học sinh chuyển tiếp sang Python 3 mượt mà (xem giới hạn minh bạch tại Chương 14).
  3. **Mọi từ khóa là 1 token đơn:** Từ khóa ghép sử dụng dấu gạch dưới `_` (`hoặc_nếu`, `trả_về`, `khởi_tạo`, `sử_dụng`...) giúp bộ tách từ (lexer) đơn giản, không nhập nhằng và tô màu cú pháp chính xác.
  4. **Kiểm kiểu chặt & Nội suy chuỗi tự nhiên:** Hỗ trợ nội suy `"{biến}"` mặc định trong mọi chuỗi; báo lỗi tiếng Việt rõ ràng khi dùng `+` giữa chuỗi và số.
  5. **Không cần cài đặt:** Chạy 100% client-side trên trình duyệt thông qua Rust → WASM trong Web Worker, tích hợp sẵn 5 thư viện chuẩn (`bút_vẽ`, `toán`, `biểu_đồ`, `âm_thanh`, `trò_chơi`), chế độ **Từng bước**, **Xem mã Python**, **Lộ trình 60 bài tập**, **Chế độ Giáo viên** và **Thư viện Cộng đồng**.

---

## 2. Đặc tả Ngôn ngữ Bamboo Script

### 2.1. Quy tắc từ vựng (Lexical Rules)

* **Mã hóa:** UTF-8. Định danh (identifier) cho phép mọi chữ cái Unicode (bao gồm đầy đủ chữ cái có dấu tiếng Việt), chữ số (không đứng đầu) và dấu `_`.
* **Khối lệnh:** Sử dụng thụt đầu dòng tương tự Python (`INDENT` / `DEDENT` tokens). Dấu `:` kết thúc dòng tiêu đề của `nếu`, `hoặc_nếu`, `không_thì`, `lặp`, `khi`, `mỗi`, `hàm`, `lớp`, `thử`, `nếu_lỗi`.
* **Ghi chú:** Bắt đầu bằng `#` đến hết dòng.
* **Chuỗi ký tự & Nội suy:** Hỗ trợ cả `"..."` và `'...'`. Biểu thức nằm trong `{...}` bên trong chuỗi sẽ được tự động nội suy (tương đương f-string trong Python). Dùng `{{` và `}}` để hiển thị dấu ngoặc nhọn thật.
* **Kiểu dữ liệu cơ bản:** `SốNguyên` (`i64`), `SốThực` (`f64`), `Chuỗi` (`String`), `Logic` (`bool`), `DanhSách` (`Vec<Value>`), `TừĐiển` (`IndexMap<Value, Value>`), `Rỗng` (`None`), `Hàm`, `Lớp`, `ThểHiện` (Instance).

### 2.2. Bảng từ khóa chuẩn (Ánh xạ nền tảng sang Python 3)

| Nhóm | Từ khóa Bamboo Script | Python 3 tương ứng |
| :--- | :--- | :--- |
| Giá trị & Logic | `đúng`, `sai`, `rỗng`, `và`, `hoặc`, `không`, `trong` | `True`, `False`, `None`, `and`, `or`, `not`, `in` |
| Nhập / Xuất | `hiện(...)`, `nhập(...)` | `print(...)`, `input(...)` |
| Rẽ nhánh | `nếu`, `hoặc_nếu`, `không_thì` | `if`, `elif`, `else` |
| Vòng lặp | `lặp N lần:`, `khi ...:`, `mỗi x trong ds:` | `for _ in range(N):`, `while ...:`, `for x in ds:` |
| Điều khiển | `dừng`, `bỏ_qua`, `trả_về` | `break`, `continue`, `return` |
| Hàm | `hàm tên(tham_số):` | `def tên(tham_số):` |
| Hướng đối tượng | `lớp`, `khởi_tạo`, `đối_tượng` / `chính_mình`, `kế_thừa()` | `class`, `__init__`, `self`, `super()` |
| Thư viện | `sử_dụng <thư_viện>`, `từ <thư_viện> sử_dụng <tên>` | `import <lib>`, `from <lib> import <name>` |
| Xử lý lỗi | `thử:`, `nếu_lỗi:` (hoặc `nếu_lỗi e:`) | `try:`, `except:` (hoặc `except Exception as e:`) |

### 2.3. Toán tử & Thứ tự ưu tiên (từ cao đến thấp)

1. Ngoặc tròn `(...)`, truy cập chỉ số `ds[i]`, cắt đoạn `ds[a:b]`, gọi hàm `f(...)`, truy cập thuộc tính `a.b`.
2. Lũy thừa `**`.
3. Dấu âm `-x`, phủ định `không x`.
4. Nhân `*`, chia thực `/`, chia lấy nguyên `//`, chia lấy dư `%`.
5. Cộng `+`, trừ `-` (chỉ cho phép `Số + Số`, `Chuỗi + Chuỗi`, `DanhSách + DanhSách`; báo `LỗiKiểuDữLiệu` nếu cộng `Chuỗi + Số`).
6. So sánh `==`, `!=`, `<`, `<=`, `>`, `>=`, `trong`, `không trong`.
7. Logic `và`, sau đó đến `hoặc`.
8. Gán `=`, `+=`, `-=`, `*=`, `/=`.

### 2.4. Thư viện chuẩn & Hàm tích hợp

#### Hàm toàn cục (không cần `sử_dụng`)

| Hàm Bamboo Script | Mô tả | Python tương ứng |
| :--- | :--- | :--- |
| `hiện(*giá_trị)` | In ra console, cách nhau bởi dấu cách | `print(*args)` |
| `nhập(lời_nhắc="")` | Đọc một dòng văn bản từ người dùng | `input(prompt)` |
| `số_nguyên(x)` | Ép kiểu sang số nguyên | `int(x)` |
| `số_thực(x)` | Ép kiểu sang số thực | `float(x)` |
| `chuỗi(x)` | Ép kiểu sang chuỗi | `str(x)` |
| `logic(x)` | Ép kiểu sang đúng/sai | `bool(x)` |
| `độ_dài(x)` | Độ dài chuỗi, danh sách, từ điển | `len(x)` |
| `dãy_số(bắt_đầu, kết_thúc, bước)` | Tạo dãy số (hỗ trợ 1, 2 hoặc 3 tham số) | `range(...)` |
| `ngẫu_nhiên(a, b)` | Số nguyên ngẫu nhiên trong đoạn `[a, b]` | `random.randint(a, b)` |
| `tổng(ds)`, `lớn_nhất(ds)`, `nhỏ_nhất(ds)` | Tính tổng, giá trị lớn nhất, nhỏ nhất | `sum`, `max`, `min` |
| `kiểu(x)` | Trả về tên kiểu dữ liệu bằng tiếng Việt | `type(x)` |

#### Phương thức của Danh sách (`ds`), Chuỗi (`s`) và Từ điển (`td`)

* **Danh sách:** `ds.thêm(x)`, `ds.chèn(vị_trí, x)`, `ds.xóa(x)`, `ds.lấy_cuối()`, `ds.sắp_xếp()`, `ds.đảo_ngược()`, `ds.đếm(x)`, `ds.vị_trí(x)`.
* **Chuỗi:** `s.chữ_hoa()`, `s.chữ_thường()`, `s.cắt_trống()`, `s.tách(ký_tự=" ")`, `s.thay(cũ, mới)`.
* **Từ điển:** `td.khóa()`, `td.giá_trị()`, `td.mục()`, `td.lấy(k, mặc_định=rỗng)`, `td.xóa(k)`.

#### Năm thư viện tích hợp chuẩn (nạp bằng `sử_dụng`)

> **Quy ước đặt tên & Tương thích ngược:** Tên chuẩn chính thức của 5 thư viện dùng dạng chữ thường `snake_case` (`bút_vẽ`, `toán`, `biểu_đồ`, `âm_thanh`, `trò_chơi`) để dễ gõ với bộ gõ tiếng Việt. Các tên `PascalCase` cũ (`BútVẽ`, `Toán`, `BiểuĐồ`, `ÂmThanh`, `TròChơi`) vẫn được giữ làm bí danh (alias) tương thích ngược trong `bamboo-core` và `transpiler.rs`.

1. **`bút_vẽ` (Đồ họa Rùa 2D — alias: `BútVẽ`):**
   * Di chuyển & vẽ: `đi(d)`, `lùi(d)`, `trái(góc)`, `phải(góc)`, `tròn(bán_kính)`, `đến(x, y)`.
   * Kiểu nét & màu: `màu(tên_hoặc_hex)`, `nét(độ_rộng)`, `nhấc()`, `hạ()`, `tô_màu(tên_hoặc_hex)`, `xóa_hết()`.
   * Bảng màu tiếng Việt tích hợp sẵn: `"đỏ"`, `"xanh dương"`, `"xanh lá"`, `"vàng"`, `"cam"`, `"tím"`, `"hồng"`, `"nâu"`, `"đen"`, `"trắng"`, `"xám"` (cùng mã hex `#RRGGBB`).
2. **`toán` (Toán học & Thống kê — alias: `Toán`):**
   * `căn(x)`, `lũy_thừa(a, b)`, `trị_tuyệt_đối(x)`, `làm_tròn(x, chữ_số=0)`, `sin(x)`, `cos(x)`, `PI`, `trung_bình(ds)`, `trung_vị(ds)`.
3. **`biểu_đồ` (Trực quan hóa dữ liệu — alias: `BiểuĐồ`):**
   * `vẽ_cột(nhãn, giá_trị, tiêu_đề="")`
   * `vẽ_đường(nhãn, giá_trị, tiêu_đề="")`
   * `vẽ_tròn(nhãn, giá_trị, tiêu_đề="")`
   * `vẽ_hàm(hàm_số, từ, đến, tiêu_đề="")` (lấy mẫu đều ~200 điểm trên đoạn `[từ, đến]` và trả về `ChartSpec`).
4. **`âm_thanh` (Tổng hợp âm thanh Web Audio API — alias: `ÂmThanh`):**
   * `nhạc_cụ(loại)` (`"piano"`, `"sin"`, `"vuông"`, `"tam_giác"`, `"răng_cưa"`).
   * `phát_nốt(nốt, thời_lượng=0.35)` (hỗ trợ nốt chuẩn quốc tế `C4`..`B5`, dấu thăng `#` / giáng `b`), `phát_tần_số(hz, thời_lượng=0.3)`, `nghỉ(thời_lượng=0.25)`.
   * `hiệu_ứng(tên)` (`"ăn_điểm"`, `"nhảy"`, `"thắng"`, `"thua"`).
5. **`trò_chơi` (Mini-game Canvas 2D — alias: `TròChơi`):**
   * `tạo_màn_hình(rộng=480, cao=360, nền="#0f172a")`.
   * `tạo_nhân_vật(tên, x, y, rộng, cao, màu="#22c55e", biểu_tượng="")` trả về `NhânVật` có thuộc tính `.x`, `.y`, `.rộng`, `.cao`, `.màu`, `.ẩn` và phương thức `.di_chuyển(dx, dy)`.
   * `phím_đang_bấm(tên_phím)` (`"trái"`, `"phải"`, `"lên"`, `"xuống"`, `"cách"`), `va_chạm(a, b)` (AABB), `điểm(giá_trị)`, `hiện_chữ(nội_dung, x, y, màu="#ffffff")`, `kết_thúc(thông_báo)`, `vòng_lặp(hàm_cập_nhật)`.

### 2.5. Hệ thống Thông báo Lỗi Thân thiện

Mọi lỗi biên dịch và thực thi đều trả về cấu trúc có `loại_lỗi`, `dòng`, `cột`, `thông_báo` và `gợi_ý` tiếng Việt:

* `LỗiCúPháp`, `LỗiThụtLề`, `LỗiTênBiến` (gợi ý tên gần đúng bằng khoảng cách Levenshtein), `LỗiKiểuDữLiệu`, `LỗiChỉSố`, `LỗiChiaChoKhông`, `LỗiVượtGiớiHạnBước` (`max_steps = 100_000`, hoặc `20_000` mỗi khung hình trong vòng lặp game).

---

## 3. Kiến trúc Hệ thống (Rust + WASM + Web + Cloudflare D1)

### 3.1. Cấu trúc Monorepo thực tế

```text
bamboo-script/
├── Cargo.toml                      # Rust workspace root (authors = ["luank3"], MIT)
├── wrangler.jsonc                  # Cloudflare Workers Static Assets + D1 + Cron
├── migrations/
│   ├── 0001_init.sql               # Bảng snippets, assignments, submissions
│   ├── 0002_gallery.sql            # Bảng gallery_items + indexes
│   └── 0003_seed_gallery.sql       # Seed 4 tác phẩm mẫu nổi bật
├── worker/
│   ├── tsconfig.json
│   └── src/index.ts                # API /api/snippets, /api/assignments, /api/gallery + Cron
├── crates/
│   ├── bamboo-core/                # Thư viện lõi (không phụ thuộc WASM/DOM)
│   │   └── src/
│   │       ├── lexer.rs            # Tokenizer Unicode + INDENT/DEDENT + nội suy chuỗi
│   │       ├── ast.rs              # Cây cú pháp trừu tượng
│   │       ├── parser.rs           # Recursive descent + Pratt parser
│   │       ├── interpreter.rs      # Interpreter, Suspend/Resume nhập(), TraceFrame, Game loop
│   │       ├── builtins.rs         # Hàm toàn cục, phương thức, 5 stdlib + aliases
│   │       ├── stdlib/             # but_ve.rs, toan.rs, bieu_do.rs, am_thanh.rs, tro_choi.rs
│   │       ├── transpiler.rs       # Chuyển đổi AST -> Python 3
│   │       └── error.rs            # Hệ thống lỗi tiếng Việt + Levenshtein
│   ├── bamboo-wasm/                # Lớp vỏ wasm-bindgen biên dịch ra WebAssembly
│   │   └── src/lib.rs              # run_bamboo, run_bamboo_session, BambooGameSession, transpile_to_python, check_syntax
│   └── bamboo-cli/                 # CLI: `bamboo run <file.bs>`, `bamboo to-py <file.bs>`
├── content/
│   ├── docs/                       # 14 chương Markdown tiếng Việt (01-co-ban -> 14-tuong-thich-python)
│   ├── examples/                   # 12 tệp .bs mẫu
│   └── exercises/                  # 60 đề bài JSON chia theo 5 khối lớp (lop-5, lop-6, lop-7, lop-8, lop-10)
├── scripts/
│   └── build-pages.sh              # Script build CI/CD tự động cài Rust/wasm-pack + Vite
└── web/                            # Ứng dụng web (React 19 + TypeScript + Vite 6 + Tailwind v4)
    ├── scripts/prerender-seo.mjs   # Sinh HTML tĩnh + sitemap.xml + robots.txt sau vite build
    └── src/
        ├── api/cloudApi.ts         # Client gọi /api/snippets, /api/assignments, /api/gallery
        ├── audio/soundPlayer.ts    # Bộ phát Web Audio API cho SoundCommand
        ├── worker/                 # Web Worker nạp bamboo-wasm + hỗ trợ Stop/Terminate
        ├── editor/                 # CodeMirror 6 + tô màu + gợi ý không dấu + activeLine
        ├── components/             # ConsolePane, TurtleCanvas, ChartRenderer, GameCanvas, PythonDiffPane
        ├── utils/captureThumbnail.ts # Chụp & nén JPEG preview từ TurtleCanvas / GameCanvas
        └── pages/                  # PlaygroundPage, DocsPage, ExamplesPage, ExercisesPage, GalleryPage, TeacherPage, StudentAssignmentPage, TeacherDashboardPage
```

### 3.2. Giao thức WASM ↔ Trình duyệt

* **Web Worker (`web/src/worker/bambooWorker.ts`):** Toàn bộ lời gọi `bamboo-wasm` chạy trong Web Worker để giữ UI mượt và cho phép bấm **Dừng** (terminate + khởi tạo lại Worker) bất cứ lúc nào.
* **Các hàm & struct export từ `bamboo-wasm`:**
  * `run_bamboo(source, inputs_json, max_steps) -> String`: chạy 1 lượt (phục vụ chấm bài tự động và unit tests), trả JSON `{ ok, stdout, draw_commands, charts, sounds, python_code, error, stats }`.
  * `run_bamboo_session(source, inputs_json, seed, max_steps, record_trace) -> String`:
    * Hỗ trợ **Suspend / Resume** khi gặp `nhập(lời_nhắc)` mà hết hàng đợi: trả `status: "waiting_input"` cùng `input_prompt` và toàn bộ `stdout`/`draw_commands`/`charts`/`sounds` đã sinh tới thời điểm đó; dùng `seed` cố định để `ngẫu_nhiên()` nhất quán giữa các lần tiếp tục.
    * Khi `record_trace == true`, ghi tối đa `2_000` `TraceFrame` (kèm 1 frame cuối `finished: true` sau khi kết thúc) để phục vụ **Chế độ chạy từng bước**.
  * `BambooGameSession` (`#[wasm_bindgen] struct`): giữ `Interpreter` bền vững giữa các khung hình; `new(source, seed)` khởi tạo và `tick(pressed_keys_json, max_steps_per_frame)` trả snapshot `{ width, height, background, sprites, texts, score, game_over, message, sounds, stdout, error }`.
  * `transpile_to_python(source) -> String` & `check_syntax(source) -> String`.

### 3.3. Kiến trúc Cloudflare Workers Static Assets + D1

* **`wrangler.jsonc`:** Cấu hình `"main": "worker/src/index.ts"`, `"assets": { "directory": "./web/dist", "binding": "ASSETS", "not_found_handling": "single-page-application", "run_worker_first": ["/api/*"] }`, binding `DB` (`bambooscript-db`), và cron `"0 3 * * *"` tự động xóa `snippets` / `assignments` quá hạn 90 ngày.
* **API Endpoints (`worker/src/index.ts`):**
  * **Snippets:** `POST /api/snippets` (giới hạn 50 KB, NanoID 10 ký tự, TTL 90 ngày), `GET /api/snippets/:id`.
  * **Giáo viên & Bài tập lớp học:** `POST /api/assignments` (trả `student_url` + `teacher_url` với `teacher_key` 24 ký tự), `GET /api/assignments/:id` (ẩn `teacher_key`), `POST /api/assignments/:id/submissions`, `GET /api/assignments/:id/submissions?key=...`.
  * **Thư viện Cộng đồng (Gallery):** `GET /api/gallery?category=&q=&sort=newest|popular&page=1` (12 bài/trang), `POST /api/gallery` (validate `code <= 50 KB`, `thumbnail_data <= 150 KB` dạng base64 `png|jpeg|webp`), `GET /api/gallery/:id`, `POST /api/gallery/:id/like` (`{ action: "like" | "unlike" }` cập nhật nguyên tử `likes`), `POST /api/gallery/:id/remix` (tăng `remixes`).
  * Mọi đường dẫn ngoài `/api/*` được chuyển cho `env.ASSETS.fetch(request)` để phục vụ HTML prerender, `sitemap.xml`, `robots.txt` và SPA fallback.

---

## 4. Giao diện, Định tuyến & Hệ thống Nội dung Web

### 4.1. Playground (Sân chơi lập trình)

* **Trình soạn thảo (CodeMirror 6):** Tô màu cú pháp riêng cho Bamboo Script, tự động thụt đầu dòng sau `:`, gợi ý tiếng Việt có dấu & không dấu, gạch chân lỗi trực tiếp, tô sáng dòng đang chạy (`activeLine`) trong chế độ Từng bước.
* **Khung kết quả đa chế độ:**
  * **Kết quả (Console):** In `stdout`, ô nhập trực tiếp ngay trong Console khi `waiting_input` (tự focus, nhấn `Enter` để chạy tiếp), kèm tùy chọn mở ô nhập sẵn nhiều dòng.
  * **Bút Vẽ (`TurtleCanvas`):** Vẽ lại lệnh của `bút_vẽ` với hoạt ảnh điều chỉnh tốc độ, nút vẽ lại và tải PNG.
  * **Biểu Đồ (`ChartRenderer`):** Render 4 loại biểu đồ (`bar`, `line`, `pie`, `function`) từ `biểu_đồ`.
  * **Trò Chơi (`GameCanvas`):** Chạy vòng lặp game 2D `trò_chơi`, lắng nghe bàn phím + D-pad cảm ứng cho điện thoại/tablet, phát `âm_thanh` qua Web Audio API (có nút Tắt/Bật tiếng).
* **Chế độ Từng bước (Step-by-step Visualizer):** Điều khiển `Đầu / Lùi / Tự chạy / Tiếp`, thanh tốc độ, bảng theo dõi biến tự tô sáng biến vừa thay đổi, đồng bộ Console và `bút_vẽ` theo từng bước.
* **Xem mã Python, Lưu & Chia sẻ:** Khung đối chiếu Python 3 thời gian thực, tự lưu `localStorage`, nút **Lưu & Chia sẻ** (`/s/:id` trên D1), nút **Đăng Cộng đồng** (tự chụp thumbnail JPEG từ Canvas) và tải `.bs` / `.py`.

### 4.2. Tài liệu học tập (14 Chương)

Hiển thị Markdown có mục lục 2 nhóm (**Học từ cơ bản** & **Thư viện & Nâng cao**), ô tìm kiếm, tô màu cú pháp khối mã, nút **Mở trong Playground** và **Sao chép link chương**:

1. `01-co-ban` — Làm quen với Bamboo Script (`hiện`, `nhập`)
2. `02-bien-va-kieu-du-lieu` — Biến, Kiểu dữ liệu & Nội suy chuỗi
3. `03-re-nhanh` — Rẽ nhánh điều kiện (`nếu`, `hoặc_nếu`, `không_thì`)
4. `04-vong-lap` — Vòng lặp (`lặp`, `khi`, `mỗi`)
5. `05-danh-sach-tu-dien-chuoi` — Danh sách, Từ điển & Chuỗi
6. `06-ham` — Hàm (`hàm`, `trả_về`, đệ quy)
7. `07-ham-va-phuong-thuc` — Tra cứu Hàm toàn cục & Phương thức
8. `08-but-ve` — Thư viện `bút_vẽ` (Đồ họa Rùa 2D)
9. `09-toan` — Thư viện `toán` (Toán học & Thống kê)
10. `10-bieu-do` — Thư viện `biểu_đồ` (Trực quan hóa dữ liệu)
11. `11-oop-va-loi` — Lập trình hướng đối tượng & Xử lý lỗi
12. `12-am-thanh` — Thư viện `âm_thanh` (Web Audio API)
13. `13-tro-choi` — Thư viện `trò_chơi` (Làm mini-game 2D)
14. `14-tuong-thich-python` — Tương thích với Python 3 & Giới hạn hiện tại

### 4.3. Kho Ví dụ mẫu (12 tệp `.bs`)

Gồm 12 chương trình `.bs` trong `content/examples/` chia theo 4 nhóm: Khởi đầu (`01`–`03`), `bút_vẽ` nghệ thuật (`04`–`06`), `toán` & `biểu_đồ` (`07`–`09`), OOP, `âm_thanh` & `trò_chơi` (`10`–`12`, gồm `11_giai_dieu_vui.bs` và `12_game_hung_sao.bs`).

### 4.4. Lộ trình 60 Bài tập Chấm tự động GDPT 2018

* **Cấu trúc tệp đề bài JSON (`content/exercises/lop-{5,6,7,8,10}/*.json`):** gồm `id`, `tiêu_đề`, `khối_lớp`, `thứ_tự` (`1..12`), `chủ_đề`, `độ_khó` (`Dễ` | `Trung bình` | `Khó`), `mô_tả`, `mã_khởi_đầu`, `gợi_ý` (≥ 2 mức), `lời_giải_mẫu` và `test_cases` (công khai + ẩn; các bài `bút_vẽ` kiểm tra bằng `expected_draw`).
* **5 lộ trình theo khối lớp (12 bài/khối = 60 bài):**
  * **Lớp 5 (`lop-5`):** Khởi đầu (`hiện`/`nhập`, `nếu`, `lặp N lần`) & đồ họa `bút_vẽ`.
  * **Lớp 6 (`lop-6`):** Thuật toán & Cấu trúc điều khiển (`hoặc_nếu`, `khi`, năm nhuận, tiền điện, xử lý chữ số).
  * **Lớp 7 (`lop-7`):** Danh sách, Tìm kiếm tuần tự, Sắp xếp chọn / nổi bọt & Xử lý chuỗi.
  * **Lớp 8 (`lop-8`):** Hàm, Đệ quy, Số học (nguyên tố, Euclid, Fibonacci), Từ điển & Thống kê `toán`/`biểu_đồ`.
  * **Lớp 10 (`lop-10`):** Chuyên đề Python GDPT 2018, ma trận 2 chiều, Tìm kiếm nhị phân, Sàng Eratosthenes, Ngăn xếp, `thử`/`nếu_lỗi` và 3 bài OOP (`lớp`, `khởi_tạo`, `kế_thừa()`).

### 4.5. Định tuyến URL & Static SEO Prerendering

* **Deep-linking (`App.tsx`):** `/`, `/playground`, `/s/:id`, `/tai-lieu`, `/tai-lieu/:slug`, `/vi-du`, `/vi-du/:slug`, `/bai-tap`, `/bai-tap/lop-5` → `/bai-tap/lop-10`, `/bai-tap/de/:slug`, `/bai-tap/:id` (D1), `/cong-dong`, `/cong-dong/:id`, `/giao-vien`, `/giao-vien/:id?key=...`.
* **SEO & Static Prerender (`web/scripts/prerender-seo.mjs`):** Tự động chạy sau `vite build` để sinh 25 trang HTML tĩnh có nội dung ngữ nghĩa trong `<div id="root">`, meta/Open Graph/canonical riêng, `JSON-LD` (`SoftwareApplication` + `LearningResource`), `web/dist/sitemap.xml` và `web/dist/robots.txt`.

---

## 5. Lịch sử Hoàn thành các Milestone

| Milestone | Phiên bản | Nội dung chính | Trạng thái |
| :--- | :---: | :--- | :---: |
| **Milestone 1** | v1.0 | Core Lexer Unicode, `INDENT`/`DEDENT`, nội suy chuỗi, Parser AST & lỗi tiếng Việt | ✅ Hoàn thành |
| **Milestone 2** | v1.0 | Interpreter, Builtins, `bút_vẽ`/`toán`/`biểu_đồ`, Transpiler Python 3 & CLI | ✅ Hoàn thành |
| **Milestone 3** | v1.0 | `bamboo-wasm` (`run_bamboo`, `transpile_to_python`, `check_syntax`) | ✅ Hoàn thành |
| **Milestone 4** | v1.0 | Web Playground (CodeMirror 6, Web Worker, Canvas, ChartRenderer, Python Diff) | ✅ Hoàn thành |
| **Milestone 5** | v1.0 | Tài liệu học tập, Kho ví dụ `.bs` & Hệ thống bài tập chấm tự động | ✅ Hoàn thành |
| **v1.1** | v1.1 | Tương tác `nhập()` trực tiếp (Suspend/Resume), Chạy từng bước (`TraceFrame`), Code-splitting | ✅ Hoàn thành |
| **v1.5** | v1.5 | Thư viện `âm_thanh` & `trò_chơi` (`BambooGameSession`), Cloudflare D1 Chia sẻ `/s/:id` & Chế độ Giáo viên | ✅ Hoàn thành |
| **v2.0** | v2.0 | 6 chương nền tảng nâng sâu, Lộ trình 60 bài tập GDPT 2018, Thư viện Cộng đồng (Like/Unlike & Remix), chuẩn hóa `snake_case` stdlib, Chương 14 Python 3 & Static SEO Prerender | ✅ Hoàn thành |

**Lệnh kiểm thử toàn diện hiện tại:**

```bash
cargo test --workspace
wasm-pack build crates/bamboo-wasm --target web --release --out-dir ../../web/src/wasm
cd web && npm run build
./web/node_modules/.bin/tsc -p worker/tsconfig.json --noEmit
```
