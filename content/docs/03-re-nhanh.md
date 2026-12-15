# Chương 3: Rẽ nhánh với nếu, hoặc_nếu, không_thì

## 1. Mục tiêu bài học
- Biết dùng `nếu`, `hoặc_nếu`, `không_thì` để máy tính tự ra quyết định theo điều kiện.
- Sử dụng thành thạo 6 phép so sánh (`==`, `!=`, `<`, `<=`, `>`, `>=`) và 3 từ khóa logic (`và`, `hoặc`, `không`).
- Hiểu rõ vai trò của dấu `:` và thụt lề 4 dấu cách trong khối lệnh rẽ nhánh.

## 2. Giải thích trực quan bằng ví dụ đời thường

Mỗi sáng thức dậy, bạn nhìn ra cửa sổ:
- **Nếu** trời mưa: bạn mang theo áo mưa.
- **Hoặc nếu** trời nắng gắt: bạn đội mũ rộng vành.
- **Không thì**: bạn đi học bình thường.

| Từ khóa / Toán tử | Ý nghĩa | Ví dụ |
| :--- | :--- | :--- |
| `==` / `!=` | So sánh bằng / khác nhau | `tuổi == 10`, `mật_khẩu != "123"` |
| `<`, `<=`, `>`, `>=` | Nhỏ hơn, nhỏ hơn hoặc bằng, lớn hơn, lớn hơn hoặc bằng | `điểm >= 8.0` |
| `và` | **Cả hai** điều kiện cùng đúng | `tuổi >= 6 và tuổi <= 11` |
| `hoặc` | **Ít nhất một** điều kiện đúng | `thứ == "T7" hoặc thứ == "CN"` |
| `không` | Đảo ngược kết quả (`đúng` ↔ `sai`) | `không trời_mưa` |

## 3. Ví dụ minh họa tăng dần

### Ví dụ 1: Kiểm tra số chẵn hay lẻ (`nếu` / `không_thì`)
```bamboo
số = 14

nếu số % 2 == 0:
    hiện("{số} là số chẵn")
không_thì:
    hiện("{số} là số lẻ")
```

### Ví dụ 2: Xếp loại học lực (`nếu` / `hoặc_nếu` / `không_thì`)
```bamboo
điểm = 7.6

nếu điểm >= 8.0:
    hiện("Xếp loại: Giỏi")
hoặc_nếu điểm >= 6.5:
    hiện("Xếp loại: Khá")
hoặc_nếu điểm >= 5.0:
    hiện("Xếp loại: Trung bình")
không_thì:
    hiện("Xếp loại: Cần cố gắng")
```

### Ví dụ 3: Điều kiện kết hợp (`và`, `hoặc`, `không`)
```bamboo
năm = 2024

# Năm nhuận: chia hết cho 400, hoặc chia hết cho 4 nhưng không chia hết cho 100
nếu (năm % 400 == 0) hoặc (năm % 4 == 0 và năm % 100 != 0):
    hiện("Năm {năm} là năm nhuận!")
không_thì:
    hiện("Năm {năm} không phải năm nhuận.")
```

## 4. So sánh nhanh Bamboo Script ↔ Python 3

| Bamboo Script | Python 3 tương ứng |
| :--- | :--- |
| `nếu điều_kiện:` | `if điều_kiện:` |
| `hoặc_nếu điều_kiện:` | `elif điều_kiện:` |
| `không_thì:` | `else:` |
| `và`, `hoặc`, `không` | `and`, `or`, `not` |

## 5. Lỗi hay gặp & Thử thách nhanh 1 phút

- **Nhầm `=` (gán) với `==` (so sánh):** Viết `nếu x = 5:` sẽ báo `LỗiCúPháp`. *Cách sửa:* Khi so sánh luôn dùng hai dấu bằng `==`.
- **Quên dấu `:` ở cuối dòng `nếu` hoặc `không_thì`:** Trình biên dịch báo `LỗiCúPháp` kèm gợi ý thêm `:`.
- **Thử thách 1 phút:** Nhập vào một số nguyên `x`, in ra `"Số dương"`, `"Số âm"` hoặc `"Số không"`.
