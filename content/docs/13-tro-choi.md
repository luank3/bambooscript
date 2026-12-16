# Chương 13: Thư viện trò_chơi (Làm Mini-Game 2D)

Nạp thư viện bằng `sử_dụng trò_chơi`. Bạn có thể tạo màn hình, nhân vật có emoji sinh động, bắt phím bấm, kiểm tra va chạm và chạy vòng lặp ~30 khung hình/giây ngay trên tab **Trò Chơi**.

## 1. Bảng đầy đủ các hàm của `trò_chơi`

| Hàm | Tham số | Trả về / Tác dụng |
| :--- | :--- | :--- |
| `trò_chơi.tạo_màn_hình(rộng=480, cao=360, nền="#0f172a")` | `rộng`, `cao`, `nền` (màu tiếng Việt hoặc hex) | Khởi tạo khung Canvas 2D cho game |
| `trò_chơi.tạo_nhân_vật(tên, x, y, rộng, cao, màu="#22c55e", biểu_tượng="")` | Tọa độ, kích thước, màu, emoji (vd `"🚀"`, `"⭐"`) | Trả về đối tượng `NhânVật` |
| `trò_chơi.phím_đang_bấm(tên_phím)` | `"trái"`, `"phải"`, `"lên"`, `"xuống"`, `"cách"` | Trả về `đúng` / `sai` (hỗ trợ cả D-pad cảm ứng) |
| `trò_chơi.va_chạm(a, b)` | Hai `NhânVật` | Kiểm tra giao nhau AABB, trả về `đúng` / `sai` |
| `trò_chơi.điểm(giá_trị)` | Số nguyên | Cập nhật điểm trên thanh trạng thái |
| `trò_chơi.hiện_chữ(nội_dung, x, y, màu="#ffffff")` | Chuỗi, tọa độ, màu | Vẽ chữ lên màn hình trong khung hình hiện tại |
| `trò_chơi.kết_thúc(thông_báo="Trò chơi kết thúc!")` | Chuỗi | Dừng vòng lặp game và hiện bảng kết thúc |
| `trò_chơi.vòng_lặp(hàm_cập_nhật)` | Một `hàm` không tham số | Đăng ký hàm chạy tự động mỗi khung hình |

## 2. Thuộc tính & Phương thức của `NhânVật`

- **Thuộc tính đọc/ghi:** `.x`, `.y`, `.rộng`, `.cao`, `.màu`, `.biểu_tượng`, `.ẩn` (`đúng`/`sai`).
- **Phương thức:** `nhân_vật.di_chuyển(dx, dy)` cộng thẳng `dx` vào `.x` và `dy` vào `.y`.

## 3. Ví dụ: Game Hứng Sao hoàn chỉnh

```bamboo
sử_dụng trò_chơi
sử_dụng âm_thanh

trò_chơi.tạo_màn_hình(480, 360, "#0f172a")
giỏ = trò_chơi.tạo_nhân_vật("giỏ", 210, 310, 64, 28, "#22c55e", "🧺")
sao = trò_chơi.tạo_nhân_vật("sao", ngẫu_nhiên(20, 430), 10, 28, 28, "#eab308", "⭐")
điểm = 0

hàm cập_nhật():
    nếu trò_chơi.phím_đang_bấm("trái") và giỏ.x > 0:
        giỏ.di_chuyển(-6, 0)
    nếu trò_chơi.phím_đang_bấm("phải") và giỏ.x < 416:
        giỏ.di_chuyển(6, 0)

    sao.di_chuyển(0, 3.2)
    nếu trò_chơi.va_chạm(giỏ, sao):
        điểm += 1
        trò_chơi.điểm(điểm)
        âm_thanh.hiệu_ứng("ăn_điểm")
        sao.x = ngẫu_nhiên(20, 430)
        sao.y = 0
    hoặc_nếu sao.y > 360:
        âm_thanh.hiệu_ứng("thua")
        trò_chơi.kết_thúc("Hết lượt! Điểm: {điểm}")

trò_chơi.vòng_lặp(cập_nhật)
```
