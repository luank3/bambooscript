# Bamboo Script

![Bamboo Script Preview](web/public/og-thumbnail.png)

![Rust](https://img.shields.io/badge/Rust-2021-orange?logo=rust)
![WebAssembly](https://img.shields.io/badge/WebAssembly-wasm--bindgen-654FF0?logo=webassembly)
![License: MIT](https://img.shields.io/badge/License-MIT-059669.svg)

**Bamboo Script** (`.bs`) là ngôn ngữ lập trình tiếng Việt thuần túy viết bằng **Rust**, biên dịch sang **WebAssembly (WASM)** để chạy trực tiếp trên trình duyệt — tích hợp sẵn **Playground**, **Giáo trình 11 chương**, **Kho ví dụ** và **Hệ thống 12 bài tập chấm tự động**.

---

## Điểm nổi bật

- **Tiếng Việt chuẩn chính tả:** Từ khóa, tên biến, hàm và lớp đều viết bằng tiếng Việt có dấu (`nếu`, `hoặc_nếu`, `không_thì`, `lặp ... lần`, `hàm`, `lớp`, `kế_thừa()`).
- **Đồng bộ tư duy và cú pháp nền tảng với Python 3:** Thụt đầu dòng 4 dấu cách, chỉ số bắt đầu từ `0`, có chế độ **Xem mã Python** song song theo thời gian thực (xem chi tiết tại [Chương 14: Tương thích với Python 3](https://bambooscript.io.vn/tai-lieu/14-tuong-thich-python)).
- **Kiểm kiểu chặt & Nội suy chuỗi tự nhiên:** Hỗ trợ `"{biến}"` mặc định trong mọi chuỗi và thông báo lỗi tiếng Việt kèm gợi ý sửa (Levenshtein cho `LỗiTênBiến`).
- **Thư viện chuẩn tích hợp:** `bút_vẽ` (đồ họa rùa 2D có hoạt ảnh & xuất PNG), `toán` (toán học & thống kê), `biểu_đồ` (cột, đường, tròn, đồ thị hàm số).
- **An toàn trên trình duyệt:** Chạy trong Web Worker có nút **Dừng** tức thì và giới hạn bước thực thi (`100_000` bước) chống treo tab.

## Ví dụ cú pháp nhanh

```bamboo
sử_dụng bút_vẽ

hàm vẽ_hình_vuông(cạnh, màu_sắc="đỏ"):
    bút_vẽ.màu(màu_sắc)
    lặp 4 lần:
        bút_vẽ.đi(cạnh)
        bút_vẽ.phải(90)

vẽ_hình_vuông(100, "xanh dương")
hiện("Đã vẽ xong hình vuông!")
```

## Chạy ở máy cá nhân (Local Development)

### Yêu cầu
- [Rust & Cargo](https://rustup.rs/) + target `wasm32-unknown-unknown`
- `wasm-pack`
- Node.js `>= 20` (khuyên dùng `22`)

### 1. Chạy kiểm thử & CLI (`bamboo run` / `bamboo to-py`)

```bash
# Chạy toàn bộ unit & integration tests
cargo test --workspace

# Chạy một tệp Bamboo Script
cargo run -p bamboo-cli -- run content/examples/10_quan_ly_hoc_sinh_oop.bs

# Chuyển đổi sang mã Python 3
cargo run -p bamboo-cli -- to-py content/examples/10_quan_ly_hoc_sinh_oop.bs
```

### 2. Chạy Web Playground

```bash
# Build WASM bindings vào web/src/wasm
wasm-pack build crates/bamboo-wasm --target web --release --out-dir ../../web/src/wasm

# Cài dependencies và khởi động Vite dev server
cd web
npm ci
npm run dev
```

## Deploy trực tiếp lên Cloudflare Pages

Kết nối trực tiếp GitHub repository trên Cloudflare Pages với cấu hình sau:

| Thiết lập | Giá trị |
| :--- | :--- |
| **Build command** | `bash scripts/build-pages.sh` |
| **Build output directory** | `web/dist` |
| **Root directory** | `/` (để trống) |
| **Environment variable** | `NODE_VERSION = 22` |

Tệp `web/public/_headers` đã được cấu hình sẵn cho MIME type `application/wasm`, và `wrangler.jsonc` cấu hình sẵn Workers Static Assets + D1 Database.

### Cấu hình Cloudflare D1 (Lưu & Chia sẻ code + Chế độ Giáo viên)

```bash
# 1. Tạo D1 database và điền database_id vào wrangler.jsonc
npx wrangler d1 create bambooscript-db

# 2. Chạy toàn bộ migrations (0001_init.sql & 0002_gallery.sql) lên D1 remote
npx wrangler d1 migrations apply bambooscript-db --remote
```

> **Lưu ý khi nâng cấp lên v2.0.0:** Hãy chạy lại `npx wrangler d1 migrations apply bambooscript-db --remote` để áp dụng `migrations/0002_gallery.sql` cho bảng `gallery_items` của Thư viện Cộng đồng.

## Cấu trúc Monorepo

```text
bamboo-script/
├── crates/
│   ├── bamboo-core/      # Lexer Unicode, Parser AST, Interpreter, Stdlib, Python Transpiler
│   ├── bamboo-wasm/      # Bindings wasm-bindgen cho Web Worker
│   └── bamboo-cli/       # CLI: bamboo run / bamboo to-py
├── content/
│   ├── docs/             # Giáo trình Markdown 13 chương
│   ├── examples/         # 12 tệp ví dụ .bs mẫu
│   └── exercises/        # 12 đề bài tập JSON kèm test case chấm tự động
├── migrations/           # Migration SQL cho Cloudflare D1
├── scripts/
│   └── build-pages.sh    # Script build tự động cho Cloudflare Pages
├── worker/               # Cloudflare Worker API (/api/snippets, /api/assignments)
└── web/                  # Ứng dụng web React + TypeScript + Tailwind + CodeMirror 6
```

## Bản quyền

Phát hành theo giấy phép [MIT License](LICENSE).  
© 2026 **luank3**
