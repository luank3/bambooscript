# Bamboo Script — Đặc tả Kỹ thuật & Kế hoạch Triển khai cho AI Agents

> **Hướng dẫn sử dụng cho AI Coding Agent:** Tài liệu này là bản đặc tả nguồn duy nhất (Single Source of Truth) để thiết kế, lập trình, kiểm thử và triển khai dự án **Bamboo Script** — ngôn ngữ lập trình tiếng Việt viết bằng **Rust**, biên dịch sang **WebAssembly (WASM)** để chạy trực tiếp trên trình duyệt cùng hệ sinh thái **Playground, Tài liệu (Docs), Ví dụ (Examples) và Hệ thống Đề bài tập chấm tự động (Exercises)**. Hãy thực hiện tuần tự theo từng Milestone ở cuối tài liệu và chạy đủ lệnh kiểm thử sau mỗi bước.

## 1. Tổng quan & Triết lý Thiết kế

* **Tên dự án:** Bamboo Script (phần mở rộng tệp: `.bs`).
* **Đối tượng mục tiêu:** Trẻ nhỏ (tiểu học lớp 3–5), học sinh THCS (lớp 6–9) và THPT (lớp 10–12) tại Việt Nam.
* **Triết lý cốt lõi:**
  1. **Tiếng Việt chuẩn chính tả:** Bắt buộc viết có dấu tiếng Việt đầy đủ cho cả từ khóa lẫn tên biến/hàm/lớp để rõ nghĩa và rèn chính tả.
  2. **Đồng bộ 1-1 với Python:** Dùng thụt đầu dòng (4 dấu cách), chỉ số bắt đầu từ `0`, toán tử toán học chuẩn (`=`, `==`, `!=`), hỗ trợ đầy đủ hướng đối tượng (`lớp`, `kế_thừa()`), giúp học sinh chuyển tiếp sang Python chuyên nghiệp không bị bỡ ngỡ.
  3. **Mọi từ khóa là 1 token đơn:** Từ khóa ghép sử dụng dấu gạch dưới `_` (`hoặc_nếu`, `trả_về`, `khởi_tạo`, `sử_dụng`...) giúp bộ tách từ (lexer) đơn giản, không nhập nhằng và tô màu cú pháp chính xác.
  4. **Kiểm kiểu chặt & Nội suy chuỗi tự nhiên:** Hỗ trợ nội suy `"{biến}"` mặc định trong mọi chuỗi; báo lỗi rõ ràng khi dùng `+` giữa chuỗi và số.
  5. **Không cần cài đặt:** Chạy hoàn toàn trên trình duyệt thông qua Rust → WASM, tích hợp sẵn khung vẽ `BútVẽ`, vẽ `BiểuĐồ`, chế độ **Xem mã Python tương ứng** và bộ chấm bài tập tự động.

## 2. Đặc tả Ngôn ngữ Bamboo Script v1.0

### 2.1. Quy tắc từ vựng (Lexical Rules)

* **Mã hóa:** UTF-8. Định danh (identifier) cho phép mọi chữ cái Unicode (bao gồm đầy đủ chữ cái có dấu tiếng Việt), chữ số (không đứng đầu) và dấu `_`.
* **Khối lệnh:** Sử dụng thụt đầu dòng tương tự Python (`INDENT` / `DEDENT` tokens). Dấu `:` kết thúc dòng tiêu đề của `nếu`, `hoặc_nếu`, `không_thì`, `lặp`, `khi`, `mỗi`, `hàm`, `lớp`, `thử`, `nếu_lỗi`.
* **Ghi chú:** Bắt đầu bằng `#` đến hết dòng.
* **Chuỗi ký tự & Nội suy:** Hỗ trợ cả `"..."` và `'...'`. Biểu thức nằm trong `{...}` bên trong chuỗi sẽ được tự động nội suy (tương đương f-string trong Python). Dùng `{{` và `}}` để hiển thị dấu ngoặc nhọn thật.
* **Kiểu dữ liệu cơ bản:** `SốNguyên` (`i64`), `SốThực` (`f64`), `Chuỗi` (`String`), `Logic` (`bool`), `DanhSách` (`Vec<Value>`), `TừĐiển` (`IndexMap<Value, Value>`), `Rỗng` (`None`), `Hàm`, `Lớp`, `ThểHiện` (Instance).

### 2.2. Bảng từ khóa chuẩn (Ánh xạ 1-1 sang Python)

| Nhóm | Từ khóa Bamboo Script | Python 3 tương ứng |
| :--- | :--- | :--- |
| Giá trị & Logic | `đúng`, `sai`, `rỗng`, `và`, `hoặc`, `không`, `trong` | `True`, `False`, `None`, `and`, `or`, `not`, `in` |
| Nhập / Xuất | `hiện(...)`, `nhập(...)` | `print(...)`, `input(...)` |
| Rẽ nhánh | `nếu`, `hoặc_nếu`, `không_thì` | `if`, `elif`, `else` |
| Vòng lặp | `lặp N lần:`, `khi ...:`, `mỗi x trong ds:` | `for _ in range(N):`, `while ...:`, `for x in ds:` |
| Điều khiển | `dừng`, `bỏ_qua`, `trả_về` | `break`, `continue`, `return` |
| Hàm | `hàm tên(tham_số):` | `def tên(tham_số):` |
| Hướng đối tượng | `lớp`, `khởi_tạo`, `đối_tượng`, `kế_thừa()` | `class`, `__init__`, `self`, `super()` |
| Thư viện | `sử_dụng <thư_viện>`, `từ <thư_viện> sử_dụng <tên>` | `import <lib>`, `from <lib> import <name>` |
| Xử lý lỗi | `thử:`, `nếu_lỗi:` | `try:`, `except:` |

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

#### Phương thức của Danh sách (`ds`) và Chuỗi (`s`)

* **Danh sách:** `ds.thêm(x)`, `ds.chèn(vị_trí, x)`, `ds.xóa(x)`, `ds.lấy_cuối()`, `ds.sắp_xếp()`, `ds.đảo_ngược()`, `ds.đếm(x)`, `ds.vị_trí(x)`.
* **Chuỗi:** `s.chữ_hoa()`, `s.chữ_thường()`, `s.cắt_trống()`, `s.tách(ký_tự=" ")`, `s.thay(cũ, mới)`.

#### Ba thư viện tích hợp (nạp bằng `sử_dụng`)

1. **`BútVẽ` (Đồ họa Rùa 2D):**
   * Di chuyển & vẽ: `đi(d)`, `lùi(d)`, `trái(góc)`, `phải(góc)`, `tròn(bán_kính)`, `đến(x, y)`.
   * Kiểu nét & màu: `màu(tên_hoặc_hex)`, `nét(độ_rộng)`, `nhấc()`, `hạ()`, `tô_màu(tên_hoặc_hex)`, `xóa_hết()`.
   * Bảng màu tiếng Việt tích hợp sẵn: `"đỏ"`, `"xanh dương"`, `"xanh lá"`, `"vàng"`, `"cam"`, `"tím"`, `"hồng"`, `"nâu"`, `"đen"`, `"trắng"`, `"xám"`.
2. **`Toán` (Toán học & Thống kê):**
   * `căn(x)`, `lũy_thừa(a, b)`, `trị_tuyệt_đối(x)`, `làm_tròn(x, chữ_số=0)`, `sin(x)`, `cos(x)`, `PI`, `trung_bình(ds)`, `trung_vị(ds)`.
3. **`BiểuĐồ` (Trực quan hóa dữ liệu):**
   * `vẽ_cột(nhãn, giá_trị, tiêu_đề="")`
   * `vẽ_đường(nhãn, giá_trị, tiêu_đề="")`
   * `vẽ_tròn(nhãn, giá_trị, tiêu_đề="")`
   * `vẽ_hàm(hàm_số, từ, đến, tiêu_đề="")` (lấy mẫu đều khoảng 200 điểm trên đoạn `[từ, đến]` và truyền sang Canvas/Chart renderer).

### 2.5. Hệ thống Thông báo Lỗi Thân thiện

Mọi lỗi biên dịch và thực thi phải trả về cấu trúc có `loại_lỗi`, `dòng`, `cột`, `thông_báo` (tiếng Việt dễ hiểu) và `gợi_ý` (cách sửa cụ thể):

* `LỗiCúPháp`: ví dụ thiếu dấu `:` sau `nếu ...` → *"Thiếu dấu hai chấm `:` ở cuối dòng 4. Hãy thêm `:` để bắt đầu khối lệnh bên trong nhé!"*
* `LỗiThụtLề`: thụt đầu dòng không khớp cấp.
* `LỗiTênBiến`: dùng biến chưa khai báo (gợi ý tên biến gần đúng nhất bằng khoảng cách Levenshtein nếu có).
* `LỗiKiểuDữLiệu`: ví dụ `"Điểm: " + 10` → *"Không thể dùng dấu `+` để ghép chữ với số. Hãy viết `"Điểm: {điểm}"` hoặc dùng `chuỗi(10)` nhé!"*
* `LỗiChỉSố`: truy cập vượt quá `độ_dài(ds) - 1` (nhắc khéo chỉ số bắt đầu từ `0`).
* `LỗiChiaChoKhông`: chia cho `0`.
* `LỗiVượtGiớiHạnBước`: vượt quá giới hạn bước thực thi (mặc định `100_000` bước) để ngăn vòng lặp vô hạn làm treo trình duyệt.

## 3. Kiến trúc Hệ thống (Rust + WASM + Web)

### 3.1. Cấu trúc Monorepo đề xuất

```text
bamboo-script/
├── Cargo.toml                  # Rust workspace root
├── crates/
│   ├── bamboo-core/            # Thư viện lõi (không phụ thuộc WASM/DOM)
│   │   └── src/
│   │       ├── lexer.rs        # Tokenizer Unicode + INDENT/DEDENT + nội suy chuỗi
│   │       ├── ast.rs          # Định nghĩa cây cú pháp trừu tượng
│   │       ├── parser.rs       # Recursive descent + Pratt expression parser
│   │       ├── interpreter.rs  # Tree-walking interpreter + step limiter + OOP
│   │       ├── builtins.rs     # Hàm toàn cục, phương thức list/string
│   │       ├── stdlib/         # but_ve.rs, toan.rs, bieu_do.rs
│   │       ├── transpiler.rs   # Chuyển đổi AST -> mã Python 3 chuẩn xác 1-1
│   │       └── error.rs        # Hệ thống lỗi tiếng Việt thân thiện
│   ├── bamboo-wasm/            # Lớp vỏ wasm-bindgen biên dịch ra WebAssembly
│   │   └── src/lib.rs          # Export API JSON cho Web Worker
│   └── bamboo-cli/             # CLI nội bộ: `bamboo run`, `bamboo to-py`, `bamboo test`
├── content/
│   ├── docs/                   # Bài học Markdown tiếng Việt (01-co-ban -> 08-oop)
│   ├── examples/               # Kho tệp .bs mẫu phân loại theo chủ đề
│   └── exercises/              # Bộ đề bài tập JSON/YAML kèm test case chấm tự động
└── web/                        # Ứng dụng web (React + TypeScript + Vite + Tailwind)
    └── src/
        ├── worker/             # Web Worker nạp bamboo-wasm để chạy không chặn UI
        ├── editor/             # CodeMirror 6 + grammar tô màu & gợi ý Bamboo Script
        ├── components/         # TurtleCanvas, ChartRenderer, PythonDiffPane, Console
        └── pages/              # PlaygroundPage, DocsPage, ExamplesPage, ExercisesPage
```

### 3.2. Giao thức WASM ↔ Trình duyệt

* **Chạy trong Web Worker:** Toàn bộ lời gọi `bamboo-wasm` phải chạy trong Web Worker để người dùng có thể bấm nút **Dừng** bất cứ lúc nào nếu viết vòng lặp vô hạn.
* **API export từ `bamboo-wasm`:**
  * `run_bamboo(source: &str, inputs_json: &str, max_steps: usize) -> String`: chạy chương trình với hàng đợi đầu vào `inputs` (hoặc hỗ trợ cơ chế tạm dừng chờ `nhập()` qua Worker message) và trả về JSON:

    ```json
    {
      "ok": true,
      "stdout": ["Xin chào An"],
      "draw_commands": [
        { "type": "color", "value": "#e11d48" },
        { "type": "line", "x1": 0, "y1": 0, "x2": 100, "y2": 0, "width": 2 }
      ],
      "charts": [
        { "kind": "bar", "title": "Bảng điểm", "labels": ["Toán"], "values": [9.0] }
      ],
      "python_code": "print(f\"Xin chào {tên}\")",
      "error": null,
      "stats": { "steps": 42, "duration_ms": 1.3 }
    }
    ```
  * `transpile_to_python(source: &str) -> String`: dịch tức thì sang mã Python 3 để hiển thị song song khi người dùng đang gõ.
  * `check_syntax(source: &str) -> String`: kiểm tra cú pháp tức thì để vẽ gạch chân đỏ (diagnostics) ngay trong trình soạn thảo.

## 4. Yêu cầu Giao diện & Nội dung Nền tảng Web

### 4.1. Playground (Sân chơi lập trình)

* **Trình soạn thảo (CodeMirror 6):** Tô màu cú pháp riêng cho Bamboo Script, tự động thụt đầu dòng sau dấu `:`, gợi ý từ khóa tiếng Việt khi gõ không dấu hoặc có dấu, hiển thị gạch chân lỗi kèm tooltip tiếng Việt.
* **Khung kết quả đa chế độ:**
  * Tab **Kết quả (Console):** Hiển thị `hiện()`, khung nhập dữ liệu cho `nhập()` và thông báo lỗi thân thiện.
  * Tab **Bút Vẽ (Canvas 2D):** Phát lại các lệnh vẽ với thanh chỉnh tốc độ (vẽ từng nét cho trẻ quan sát hoặc vẽ tức thì) và nút tải ảnh PNG.
  * Tab **Biểu Đồ:** Hiển thị biểu đồ cột, đường, tròn, đồ thị hàm số sắc nét (Canvas/SVG hoặc Chart.js).
* **Công tắc "Xem mã Python":** Mở bảng song song hiển thị mã Python 3 tương ứng theo thời gian thực để học sinh đối chiếu.
* **Chia sẻ & Lưu trữ:** Lưu bài tự động vào `localStorage`, nút **Chia sẻ liên kết** (mã hóa code vào URL hash) và nút **Tải về `.bs` / `.py`**.

### 4.2. Tài liệu học tập (Docs)

Xây dựng tối thiểu 8 chương bài học tiếng Việt ngắn gọn, có ví dụ minh họa và nút **"Mở trong Playground"** ngay trên mỗi khối mã:

1. Giới thiệu Bamboo Script & lệnh `hiện`, `nhập`.
2. Biến, kiểu dữ liệu, phép toán và nội suy chuỗi `"{biến}"`.
3. Rẽ nhánh với `nếu`, `hoặc_nếu`, `không_thì`.
4. Vòng lặp với `lặp ... lần`, `khi`, `mỗi ... trong ...`, `dừng`, `bỏ_qua`.
5. Danh sách, Từ điển và thao tác chuỗi.
6. Định nghĩa `hàm` và `trả_về`.
7. Vẽ hình với `BútVẽ`, tính toán với `Toán` và vẽ `BiểuĐồ`.
8. Lập trình hướng đối tượng với `lớp`, `khởi_tạo`, `đối_tượng`, `kế_thừa()` và xử lý lỗi `thử`/`nếu_lỗi`.

### 4.3. Kho Ví dụ mẫu (Examples)

Cung cấp ít nhất 10 tệp `.bs` chạy được ngay, phân theo 4 nhóm:

* **Khởi đầu:** Xin chào, Máy tính bỏ túi, Kiểm tra năm nhuận.
* **Bút Vẽ nghệ thuật:** Bông hoa 6 cánh, Ngôi sao 5 cánh, Đường xoắn ốc cầu vồng.
* **Toán & Biểu Đồ:** Thí nghiệm gieo xúc xắc (biểu đồ cột), Vẽ đồ thị parabol $y = x^2 - 4$, Thống kê điểm thi lớp học.
* **Trò chơi & OOP:** Trò chơi đoán số bí mật, Hệ thống quản lý `HọcSinh` / `HọcSinhGiỏi` có kế thừa.

### 4.4. Hệ thống Đề bài tập & Chấm tự động (Exercises)

* **Cấu trúc tệp đề bài (JSON):** gồm `id`, `tiêu_đề`, `cấp_học` (`Tiểu học` | `THCS` | `THPT`), `độ_khó` (`Dễ` | `Trung bình` | `Khó`), `mô_tả`, `mã_khởi_đầu`, `gợi_ý` (mảng nhiều mức), và `test_cases` (`inputs`, `expected_stdout`, `ẩn`).
* **Bộ chấm bài trong trình duyệt:** Chạy mã học sinh qua `bamboo-wasm` trên từng test case, so sánh kết quả chuẩn hóa khoảng trắng cuối dòng, hiển thị bảng Đạt/Chưa đạt từng test và lưu tiến độ hoàn thành vào `localStorage`.
* **12 đề bài khởi đầu bắt buộc phải có:**
   1. *(Tiểu học — Dễ)* **Lời chào thân thiện:** Nhập tên và tuổi, in câu chào dùng nội suy chuỗi.
   2. *(Tiểu học — Dễ)* **Vẽ hình vuông sắc màu:** Dùng `BútVẽ` và `lặp 4 lần` vẽ hình vuông cạnh 100 màu đỏ.
   3. *(Tiểu học — Dễ)* **Chẵn hay Lẻ:** Nhập số nguyên, dùng `%` và `nếu`/`không_thì` phân loại.
   4. *(Tiểu học — Trung bình)* **Bảng cửu chương:** Nhập số `n`, in bảng nhân từ 1 đến 10.
   5. *(THCS — Dễ)* **Xếp loại học lực:** Nhập điểm trung bình, dùng `nếu` / `hoặc_nếu` / `không_thì` xếp loại Giỏi/Khá/Trung bình/Cần cố gắng.
   6. *(THCS — Trung bình)* **Tính tổng dãy số chẵn:** Dùng `dãy_số` hoặc `mỗi ... trong ...` tính tổng các số chẵn từ 1 đến `n`.
   7. *(THCS — Trung bình)* **Đếm nguyên âm trong câu:** Duyệt chuỗi tiếng Việt và đếm số ký tự nguyên âm.
   8. *(THCS — Trung bình)* **Lọc điểm cao nhất lớp:** Nhập danh sách điểm, in điểm lớn nhất, nhỏ nhất và trung bình (dùng `Toán.trung_bình`).
   9. *(THCS — Khó)* **Kiểm tra số nguyên tố:** Viết `hàm là_số_nguyên_tố(n)` trả về `đúng`/`sai`.
  10. *(THPT — Trung bình)* **Dãy Fibonacci:** Viết hàm trả về danh sách `n` số Fibonacci đầu tiên.
  11. *(THPT — Trung bình)* **Thống kê tần suất từ:** Dùng Từ điển đếm số lần xuất hiện của mỗi từ trong đoạn văn bản.
  12. *(THPT — Khó)* **Quản lý Tài khoản Tiết kiệm (OOP):** Tạo `lớp TàiKhoản` với `khởi_tạo`, `nạp_tiền`, `rút_tiền` (kiểm tra số dư) và `lớp TàiKhoảnTiếtKiệm(TàiKhoản)` có tính lãi suất.

## 5. Lộ trình Triển khai theo Milestone cho AI Agents

Thực hiện tuần tự từng Milestone, chỉ chuyển bước khi toàn bộ tiêu chí nghiệm thu đã xanh:

* **Milestone 1 — Core Lexer & Parser (`bamboo-core`):**
  * Hoàn thiện bộ tách từ Unicode tiếng Việt, xử lý `INDENT`/`DEDENT`, nội suy chuỗi `"{...}"` và cây AST cho toàn bộ bảng từ khóa ở mục 2.2.
  * *Nghiệm thu:* `cargo test -p bamboo-core` đạt 100% với ít nhất 40 unit tests (bao gồm edge cases thụt lề và báo lỗi cú pháp tiếng Việt).
* **Milestone 2 — Interpreter, Builtins, Stdlib & Python Transpiler:**
  * Hoàn thiện thực thi biến, hàm, đệ quy, `lớp`/`kế_thừa()`, `thử`/`nếu_lỗi`, step limiter, 3 thư viện `BútVẽ`/`Toán`/`BiểuĐồ` và bộ sinh mã Python 3.
  * *Nghiệm thu:* Chạy thành công toàn bộ 10 tệp ví dụ mẫu qua `bamboo-cli` và kiểm chứng mã Python sinh ra chạy ra kết quả khớp với trình thông dịch Bamboo.
* **Milestone 3 — WASM Bindings (`bamboo-wasm`):**
  * Build `wasm-pack build crates/bamboo-wasm --target web --release`, tối ưu kích thước tệp `.wasm`.
  * *Nghiệm thu:* Gọi được `run_bamboo`, `transpile_to_python`, `check_syntax` từ Web Worker không lỗi.
* **Milestone 4 — Web Playground:**
  * Hoàn thiện CodeMirror 6 (tô màu + gợi ý tiếng Việt), Console tương tác, `TurtleCanvas` có hoạt ảnh, `ChartRenderer`, bảng song song **Xem mã Python** và chia sẻ URL.
  * *Nghiệm thu:* Chạy mượt cả 3 kịch bản: in console, vẽ hình `BútVẽ` và vẽ `BiểuĐồ` trên trình duyệt.
* **Milestone 5 — Docs, Examples & Auto-Grader Exercises:**
  * Tích hợp đủ 8 chương tài liệu, 10 ví dụ mẫu và 12 bài tập chấm tự động kèm kiểm thử E2E.
  * *Nghiệm thu:* `npm run build` sạch lỗi; chạy qua toàn bộ 12 đề bài với lời giải mẫu đều đạt 100% test cases.
