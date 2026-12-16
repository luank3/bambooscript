# Chương 9: Thư viện Toán (Toán học & Thống kê)

Nạp toàn bộ bằng `sử_dụng toán` hoặc nạp riêng từng hàm với `từ toán sử_dụng căn, PI`.

## 1. Bảng đầy đủ Hàm & Hằng số trong `toán`

| Thành phần | Tham số | Trả về | Mô tả chi tiết |
| :--- | :--- | :--- | :--- |
| `toán.PI` | (hằng số) | `SốThực` | Hằng số $\pi \approx 3.141592653589793$ |
| `toán.căn(x)` | `x >= 0` | `SốThực` | Căn bậc hai $\sqrt{x}$ (báo lỗi nếu `x < 0`) |
| `toán.lũy_thừa(a, b)` | `a, b`: số | `SốThực` | Tính $a^b$ |
| `toán.trị_tuyệt_đối(x)` | `x`: số | Giữ nguyên kiểu | Giá trị tuyệt đối $\|x\|$ (`SốNguyên` hoặc `SốThực`) |
| `toán.làm_tròn(x, chữ_số?)` | `x`: số, `chữ_số`: nguyên | `SốNguyên` / `SốThực` | 1 đối số: làm tròn thành `SốNguyên`; 2 đối số (hoặc `chữ_số=...`): làm tròn `SốThực` tối đa 15 chữ số |
| `toán.sin(x)` | `x`: số (**radian**) | `SốThực` | Tính $\sin(x)$ với góc đo bằng **radian** |
| `toán.cos(x)` | `x`: số (**radian**) | `SốThực` | Tính $\cos(x)$ với góc đo bằng **radian** |
| `toán.trung_bình(ds)` | `ds`: danh sách số | `SốThực` | Trung bình cộng các phần tử (báo lỗi nếu `ds` rỗng) |
| `toán.trung_vị(ds)` | `ds`: danh sách số | `SốThực` | Giá trị trung vị sau khi sắp xếp (báo lỗi nếu `ds` rỗng) |

> **Lưu ý đơn vị góc:** `toán.sin(x)` và `toán.cos(x)` nhận góc theo **radian**. Để đổi từ độ sang radian, hãy tính `góc_độ * toán.PI / 180`.

## 2. Ví dụ 1: Giải toán hình học & lượng giác

```bamboo
sử_dụng toán

# Tính cạnh huyền tam giác vuông có hai cạnh góc vuông 3 và 4
cạnh_huyền = toán.căn(toán.lũy_thừa(3, 2) + toán.lũy_thừa(4, 2))
hiện("Cạnh huyền:", cạnh_huyền)

# Chu vi và diện tích hình tròn bán kính r = 5
r = 5
chu_vi = toán.làm_tròn(2 * toán.PI * r, chữ_số=2)
diện_tích = toán.làm_tròn(toán.PI * r ** 2, chữ_số=2)
hiện("Chu vi: {chu_vi} | Diện tích: {diện_tích}")

# Tính sin(30 độ) bằng cách đổi sang radian
rad = 30 * toán.PI / 180
hiện("sin(30°) =", toán.làm_tròn(toán.sin(rad), chữ_số=2))
```

## 3. Ví dụ 2: Thống kê điểm kiểm tra với `trung_bình` & `trung_vị`

```bamboo
từ toán sử_dụng trung_bình, trung_vị, làm_tròn

điểm_lớp = [7.5, 8.0, 9.5, 6.0, 8.5, 9.0]
tb = làm_tròn(trung_bình(điểm_lớp), chữ_số=2)
tv = trung_vị(điểm_lớp)

hiện("Điểm trung bình:", tb)
hiện("Điểm trung vị:", tv)
```
