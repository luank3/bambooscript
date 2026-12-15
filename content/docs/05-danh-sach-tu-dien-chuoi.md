# Chương 5: Danh sách, Từ điển và Thao tác chuỗi

## 1. Danh sách (`DanhSách`) & Cắt đoạn `ds[a:b]`

Danh sách lưu một dãy nhiều giá trị theo thứ tự, **chỉ số bắt đầu từ `0`** (hỗ trợ chỉ số âm như `-1` cho phần tử cuối cùng).

```bamboo
môn_học = ["Toán", "Văn", "Anh"]
môn_học.thêm("Tin học")         # Thêm vào cuối danh sách

hiện("Môn đầu tiên:", môn_học[0])
hiện("Môn cuối cùng:", môn_học[-1])
hiện("Hai môn đầu:", môn_học[0:2])
hiện("Tổng số môn:", độ_dài(môn_học))
```

## 2. Từ điển (`TừĐiển`)

Từ điển lưu dữ liệu theo từng cặp `khóa: giá_trị`, giữ đúng thứ tự thêm vào.

```bamboo
học_sinh = {"tên": "Lan", "tuổi": 13, "lớp": "7A"}
học_sinh["điểm"] = 9.5          # Thêm hoặc cập nhật khóa

hiện("Bạn {học_sinh['tên']} học lớp {học_sinh['lớp']}")
hiện("Điểm Tin (mặc định 0):", học_sinh.lấy("tin", 0))
hiện("Danh sách khóa:", học_sinh.khóa())
```

## 3. Thao tác Chuỗi (`Chuỗi`) & Kiểm tra `trong`

Chuỗi hỗ trợ đầy đủ Unicode tiếng Việt (đo độ dài theo số ký tự, cắt đoạn theo ký tự) và từ khóa `trong` / `không trong`.

```bamboo
câu = "  Xin chào Việt Nam  "
sạch = câu.cắt_trống()          # Xóa khoảng trắng hai đầu

hiện("Chữ hoa:", sạch.chữ_hoa())
hiện("Tách từ:", sạch.tách(" "))
hiện("Thay thế:", sạch.thay("Việt Nam", "Bamboo"))
hiện("Có từ 'Việt' không?", "Việt" trong sạch)
```

> **Lưu ý hay gặp lỗi:** Truy cập `ds[i]` với `i >= độ_dài(ds)` sẽ báo `LỗiChỉSố`. Với từ điển, dùng `từ_điển.lấy(khóa, mặc_định)` thay cho `từ_điển[khóa]` khi chưa chắc khóa đã tồn tại.
