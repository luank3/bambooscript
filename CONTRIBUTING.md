# Hướng dẫn Đóng góp cho Bamboo Script

Cảm ơn bạn đã quan tâm đóng góp cho **Bamboo Script**! Mọi đóng góp từ sửa lỗi chính tả, thêm ví dụ học tập đến cải tiến trình thông dịch đều rất đáng quý.

## 1. Thêm Ví dụ mẫu (`.bs`)
- Tạo tệp `.bs` mới trong `content/examples/`.
- Đăng ký nhãn & mô tả trong `web/src/pages/ExamplesPage.tsx` và `web/src/examples/examplesData.ts`.
- Đảm bảo tệp chạy sạch qua `cargo run -p bamboo-cli -- run <tệp.bs>`.

## 2. Thêm Bài tập chấm tự động (`.json`)
- Tạo tệp `.json` trong `content/exercises/` theo cấu trúc:
  - `id`, `tiêu_đề`, `cấp_học` (`Tiểu học` | `THCS` | `THPT`), `độ_khó` (`Dễ` | `Trung bình` | `Khó`)
  - `mô_tả`, `mã_khởi_đầu`, `gợi_ý` (mảng nhiều bước), `lời_giải_mẫu`
  - `test_cases` (`inputs`, `expected_stdout`, tùy chọn `expected_draw`, `ẩn`)
- Chạy `cargo test -p bamboo-wasm` để xác nhận lời giải mẫu vượt qua 100% test cases.

## 3. Cập nhật Tài liệu (`.md`)
- Chỉnh sửa hoặc bổ sung các chương trong `content/docs/`.
- Kiểm tra mọi khối mã ```` ```bamboo ```` có thể chạy trực tiếp khi bấm **"Mở trong Playground"**.

## 4. Cải tiến Lõi (`bamboo-core` / `bamboo-wasm`) & Giao diện (`web/`)
Trước khi tạo Pull Request, hãy chạy đầy đủ bộ kiểm thử:

```bash
cargo test --workspace
wasm-pack build crates/bamboo-wasm --target web --release --out-dir ../../web/src/wasm
cd web && npm ci && npm run build
```
