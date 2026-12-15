# Chương 7: Tra cứu Hàm toàn cục & Phương thức

Tất cả hàm toàn cục dưới đây đều dùng được **ngay lập tức** mà không cần `sử_dụng`.

## 1. Bảng đầy đủ Hàm toàn cục

| Hàm & Tham số | Giá trị trả về | Mô tả & Hành vi | Python |
| :--- | :--- | :--- | :--- |
| `hiện(*giá_trị)` | `Rỗng` | In các giá trị ra Console, cách nhau bởi dấu cách | `print(*args)` |
| `nhập(lời_nhắc="")` | `Chuỗi` | Đọc 1 dòng từ hàng đợi đầu vào (hỗ trợ `lời_nhắc=...`) | `input(prompt)` |
| `số_nguyên(x)` | `SốNguyên` | Ép `SốNguyên`, `SốThực` (cắt phần lẻ), `Logic`, `Chuỗi` sang số nguyên | `int(x)` |
| `số_thực(x)` | `SốThực` | Ép `SốNguyên`, `SốThực`, `Logic`, `Chuỗi` sang số thực | `float(x)` |
| `chuỗi(x)` | `Chuỗi` | Chuyển mọi giá trị sang dạng chuỗi hiển thị | `str(x)` |
| `logic(x)` | `Logic` | Trả về `đúng` hoặc `sai` theo giá trị chân lý | `bool(x)` |
| `độ_dài(x)` | `SốNguyên` | Độ dài của `Chuỗi` (số ký tự), `DanhSách` hoặc `TừĐiển` | `len(x)` |
| `dãy_số(bắt_đầu, kết_thúc, bước)` | `DanhSách` | Hỗ trợ 1, 2 hoặc 3 tham số (nhận bước âm, cấm `bước == 0`) | `list(range(...))` |
| `ngẫu_nhiên(a, b)` | `SốNguyên` | Số nguyên ngẫu nhiên trong đoạn `[a, b]` (bao gồm cả `a` và `b`) | `random.randint(a, b)` |
| `tổng(ds)` | `SốNguyên` / `SốThực` | Cộng tất cả phần tử số trong `DanhSách` | `sum(ds)` |
| `lớn_nhất(ds)` / `lớn_nhất(a, b, ...)` | Giá trị | Phần tử lớn nhất trong `DanhSách` hoặc các đối số | `max(...)` |
| `nhỏ_nhất(ds)` / `nhỏ_nhất(a, b, ...)` | Giá trị | Phần tử nhỏ nhất trong `DanhSách` hoặc các đối số | `min(...)` |
| `kiểu(x)` | `Chuỗi` | Trả về tên kiểu tiếng Việt (`"SốNguyên"`, `"Chuỗi"`, ...) | `type(x)` |

```bamboo
# Ví dụ kết hợp nhiều hàm toàn cục
dãy = dãy_số(1, 6)
hiện("Dãy số:", dãy, "| Độ dài:", độ_dài(dãy))
hiện("Tổng:", tổng(dãy), "| Lớn nhất:", lớn_nhất(dãy), "| Nhỏ nhất:", nhỏ_nhất(dãy))
hiện("Xúc xắc ngẫu nhiên:", ngẫu_nhiên(1, 6))
hiện("Kiểu của dãy:", kiểu(dãy))
```

## 2. Phương thức của Danh sách (`DanhSách`)

| Phương thức | Trả về | Mô tả |
| :--- | :--- | :--- |
| `ds.thêm(x)` | `Rỗng` | Thêm `x` vào cuối danh sách |
| `ds.chèn(vị_trí, x)` | `Rỗng` | Chèn `x` tại chỉ số `vị_trí` (hỗ trợ chỉ số âm) |
| `ds.xóa(x)` | `Rỗng` | Xóa phần tử đầu tiên bằng `x` (báo `LỗiThựcThi` nếu không thấy) |
| `ds.lấy_cuối(vị_trí?)` | Phần tử | Lấy và xóa phần tử cuối (hoặc tại `vị_trí`); báo `LỗiChỉSố` nếu rỗng |
| `ds.sắp_xếp()` | `Rỗng` | Sắp xếp danh sách tăng dần tại chỗ |
| `ds.đảo_ngược()` | `Rỗng` | Đảo ngược thứ tự phần tử tại chỗ |
| `ds.đếm(x)` | `SốNguyên` | Đếm số lần `x` xuất hiện trong danh sách |
| `ds.vị_trí(x)` | `SốNguyên` | Trả về chỉ số đầu tiên của `x` (báo `LỗiThựcThi` nếu không thấy) |

```bamboo
điểm = [7, 9, 5, 9]
điểm.thêm(8)
điểm.chèn(0, 10)
điểm.xóa(5)
điểm.sắp_xếp()
điểm.đảo_ngược()
hiện("Danh sách sau xử lý:", điểm)
hiện("Số lần điểm 9 xuất hiện:", điểm.đếm(9))
hiện("Vị trí của điểm 8:", điểm.vị_trí(8))
```

## 3. Phương thức của Chuỗi (`Chuỗi`) & Từ điển (`TừĐiển`)

| Kiểu | Phương thức | Trả về | Mô tả |
| :--- | :--- | :--- | :--- |
| `Chuỗi` | `s.chữ_hoa()` | `Chuỗi` | Đổi toàn bộ sang chữ IN HOA |
| `Chuỗi` | `s.chữ_thường()` | `Chuỗi` | Đổi toàn bộ sang chữ thường |
| `Chuỗi` | `s.cắt_trống()` | `Chuỗi` | Xóa khoảng trắng thừa ở đầu và cuối |
| `Chuỗi` | `s.tách(ký_tự?)` | `DanhSách` | Không truyền tham số: tách theo khoảng trắng; có `ký_tự`: tách theo `ký_tự` |
| `Chuỗi` | `s.thay(cũ, mới)` | `Chuỗi` | Thay thế mọi đoạn `cũ` bằng `mới` |
| `TừĐiển` | `d.khóa()` | `DanhSách` | Danh sách tất cả khóa |
| `TừĐiển` | `d.giá_trị()` | `DanhSách` | Danh sách tất cả giá trị |
| `TừĐiển` | `d.lấy(khóa, mặc_định=rỗng)` | Giá trị | Lấy giá trị theo `khóa`, nếu chưa có trả về `mặc_định` |

```bamboo
văn_bản = "  Bamboo Script, Python  "
hiện(văn_bản.cắt_trống().chữ_hoa())
hiện("a,b,c".tách(","))
hiện("xin chào".thay("chào", "cảm ơn"))

tđ = {"toán": 9, "văn": 8}
hiện("Khóa:", tđ.khóa(), "| Giá trị:", tđ.giá_trị())
hiện("Điểm Anh:", tđ.lấy("anh", "Chưa có"))
```
