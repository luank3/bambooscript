# Chương 10: Thư viện biểu_đồ (Trực quan hóa dữ liệu)

Nạp thư viện bằng `sử_dụng biểu_đồ`. Sau khi chạy, hãy chuyển sang tab **Biểu Đồ** ở khung bên phải để xem đồ thị sắc nét.

## 1. Bảng đầy đủ các hàm của `biểu_đồ`

| Hàm | Tham số bắt buộc | Tham số tùy chọn | Mô tả |
| :--- | :--- | :--- | :--- |
| `biểu_đồ.vẽ_cột(nhãn, giá_trị, tiêu_đề="")` | `nhãn`: `DanhSách`, `giá_trị`: `DanhSách` số | `tiêu_đề`: `Chuỗi` | Vẽ biểu đồ cột (`bar`) so sánh theo từng nhóm |
| `biểu_đồ.vẽ_đường(nhãn, giá_trị, tiêu_đề="")` | `nhãn`: `DanhSách`, `giá_trị`: `DanhSách` số | `tiêu_đề`: `Chuỗi` | Vẽ biểu đồ đường (`line`) theo dõi xu hướng |
| `biểu_đồ.vẽ_tròn(nhãn, giá_trị, tiêu_đề="")` | `nhãn`: `DanhSách`, `giá_trị`: `DanhSách` số | `tiêu_đề`: `Chuỗi` | Vẽ biểu đồ tròn (`pie`) thể hiện tỷ lệ phần trăm |
| `biểu_đồ.vẽ_hàm(hàm_số, từ, đến, tiêu_đề="")` | `hàm_số`: `Hàm` 1 tham số, `từ`, `đến`: số | `tiêu_đề`: `Chuỗi` | Tự động lấy mẫu đều **200 điểm** trên đoạn `[từ, đến]` và vẽ đồ thị |

> **Mẹo:** Bạn có thể truyền tham số `tiêu_đề="..."` theo vị trí thứ 3 hoặc dùng đối số có tên `tiêu_đề="Bảng điểm"`.

## 2. Ví dụ 1: Biểu đồ cột (`vẽ_cột`)

```bamboo
sử_dụng biểu_đồ

môn = ["Toán", "Văn", "Anh", "Tin"]
điểm = [9.0, 8.0, 8.5, 9.5]
biểu_đồ.vẽ_cột(môn, điểm, tiêu_đề="Điểm trung bình các môn")
```

## 3. Ví dụ 2: Biểu đồ đường (`vẽ_đường`)

```bamboo
sử_dụng biểu_đồ

tháng = ["T1", "T2", "T3", "T4", "T5", "T6"]
lượng_mưa = [25, 30, 55, 110, 190, 240]
biểu_đồ.vẽ_đường(tháng, lượng_mưa, tiêu_đề="Lượng mưa trung bình (mm)")
```

## 4. Ví dụ 3: Biểu đồ tròn (`vẽ_tròn`)

```bamboo
sử_dụng biểu_đồ

hoạt_động = ["Học tập", "Ngủ", "Thể thao", "Giải trí"]
số_giờ = [8, 8, 2, 6]
biểu_đồ.vẽ_tròn(hoạt_động, số_giờ, tiêu_đề="Phân bổ 24 giờ mỗi ngày")
```

## 5. Ví dụ 4: Vẽ đồ thị hàm số (`vẽ_hàm`)

Định nghĩa một `hàm` nhận `x` và `trả_về` giá trị `y`, rồi truyền thẳng tên hàm đó vào `biểu_đồ.vẽ_hàm`:

```bamboo
sử_dụng biểu_đồ

hàm parabol(x):
    trả_về x ** 2 - 4

biểu_đồ.vẽ_hàm(parabol, -4, 4, tiêu_đề="Đồ thị hàm số y = x² - 4")
```
