# Chương 5: Danh sách, Từ điển và Thao tác chuỗi

## 1. Danh sách (`DanhSách`)

Chỉ số danh sách bắt đầu từ `0`. Bạn có thể cắt đoạn `ds[a:b]` và dùng các phương thức `thêm`, `chèn`, `xóa`, `lấy_cuối`, `sắp_xếp`, `đảo_ngược`, `đếm`, `vị_trí`.

```bamboo
môn_học = ["Toán", "Văn", "Anh"]
môn_học.thêm("Tin học")
hiện("Môn đầu tiên:", môn_học[0])
hiện("Hai môn đầu:", môn_học[0:2])
hiện("Tổng số môn:", độ_dài(môn_học))
```

## 2. Từ điển (`TừĐiển`)

Lưu trữ dữ liệu theo từng cặp `khóa: giá_trị`.

```bamboo
học_sinh = {"tên": "Lan", "tuổi": 13, "lớp": "7A"}
học_sinh["điểm"] = 9.0
hiện("Bạn {học_sinh['tên']} học lớp {học_sinh['lớp']}")
hiện("Các khóa:", học_sinh.khóa())
```

## 3. Thao tác chuỗi (`Chuỗi`)

Các phương thức hay dùng: `chữ_hoa()`, `chữ_thường()`, `cắt_trống()`, `tách(ký_tự)`, `thay(cũ, mới)`.

```bamboo
câu = "  Xin chào Việt Nam  "
sạch = câu.cắt_trống()
hiện(sạch.chữ_hoa())
hiện(sạch.tách(" "))
```
