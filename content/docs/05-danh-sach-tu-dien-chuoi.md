# Chương 5: Danh sách, Từ điển và Thao tác chuỗi

## 1. Mục tiêu bài học
- Biết lưu nhiều phần tử vào `DanhSách`, truy cập theo chỉ số từ `0` và cắt đoạn `ds[a:b]`.
- Biết dùng `TừĐiển` để lưu thông tin theo cặp `khóa: giá_trị`.
- Thành thạo các phương thức xử lý `Chuỗi` tiếng Việt (`cắt_trống`, `tách`, `chữ_hoa`, `thay`) và kiểm tra `trong`.

## 2. Giải thích trực quan bằng ví dụ đời thường

- **`DanhSách`** giống như **ngăn kéo đánh số từ 0**: ngăn `0` đựng món đầu tiên, ngăn `1` đựng món thứ hai, ngăn `-1` là món cuối cùng!
- **`TừĐiển`** giống như **danh bạ điện thoại**: tra theo tên (`"An"`) để lấy số điện thoại hoặc điểm số tương ứng.

| Kiểu dữ liệu | Cách tạo | Truy cập phần tử | Đo độ dài |
| :--- | :--- | :--- | :--- |
| `DanhSách` | `ds = [10, 20, 30]` | `ds[0]` → `10`, `ds[-1]` → `30` | `độ_dài(ds)` → `3` |
| `TừĐiển` | `tđ = {"tên": "An", "tuổi": 11}` | `tđ["tên"]` → `"An"` | `độ_dài(tđ)` → `2` |
| `Chuỗi` | `s = "Bamboo"` | `s[0]` → `"B"`, `s[0:3]` → `"Bam"` | `độ_dài(s)` → `6` |

## 3. Ví dụ minh họa tăng dần

### Ví dụ 1: Thao tác với `DanhSách`
```bamboo
môn = ["Toán", "Văn", "Anh"]
môn.thêm("Tin học")             # Thêm vào cuối
môn.sắp_xếp()                   # Sắp xếp theo thứ tự ABC

hiện("Tất cả môn:", môn)
hiện("Môn đầu tiên:", môn[0])
hiện("Hai môn đầu:", môn[0:2])
```

### Ví dụ 2: Lưu hồ sơ bằng `TừĐiển`
```bamboo
học_sinh = {"tên": "Lan", "lớp": "7A", "điểm": 9.0}
học_sinh["điểm"] = 9.5          # Cập nhật điểm mới

hiện("Bạn {học_sinh['tên']} lớp {học_sinh['lớp']}")
hiện("Điểm Tin:", học_sinh.lấy("tin", "Chưa có"))
hiện("Danh sách khóa:", học_sinh.khóa())
```

### Ví dụ 3: Làm sạch và tách từ trong `Chuỗi`
```bamboo
câu = "   Xin chào   Việt Nam   "
sạch = câu.cắt_trống()          # Bỏ khoảng trắng đầu & cuối
từ_list = sạch.tách()           # Tách thành danh sách các từ

hiện("Chữ hoa:", sạch.chữ_hoa())
hiện("Số từ:", độ_dài(từ_list), "->", từ_list)
hiện("Có từ 'Việt'?", "Việt" trong sạch)
```

## 4. So sánh nhanh Bamboo Script ↔ Python 3

| Bamboo Script | Python 3 tương ứng |
| :--- | :--- |
| `ds.thêm(x)`, `ds.sắp_xếp()` | `ds.append(x)`, `ds.sort()` |
| `s.cắt_trống()`, `s.tách()` | `s.strip()`, `s.split()` |
| `tđ.khóa()`, `tđ.lấy(k, 0)` | `tđ.keys()`, `tđ.get(k, 0)` |
| `"a" trong ds`, `"a" không trong ds` | `"a" in ds`, `"a" not in ds` |

## 5. Lỗi hay gặp & Thử thách nhanh 1 phút

- **Truy cập chỉ số vượt quá `độ_dài(ds) - 1`:** Với danh sách 3 phần tử, chỉ số hợp lệ là `0, 1, 2`. Gọi `ds[3]` sẽ báo `LỗiChỉSố`.
- **Tra khóa chưa có trong Từ điển bằng `tđ["abc"]`:** Sẽ báo `LỗiChỉSố`. *Cách sửa:* Dùng `tđ.lấy("abc", mặc_định)` để an toàn.
- **Thử thách 1 phút:** Cho `ds = [4, 8, 2, 10]`, hãy thêm số `6` vào `ds`, sắp xếp tăng dần rồi in ra phần tử lớn nhất và nhỏ nhất.
