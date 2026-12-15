# Chương 3: Rẽ nhánh với nếu, hoặc_nếu, không_thì

Câu lệnh rẽ nhánh giúp chương trình kiểm tra điều kiện và chọn hướng xử lý phù hợp (tương ứng 1-1 với `if` / `elif` / `else` trong Python).

## 1. Cấu trúc đầy đủ

- `nếu <điều_kiện>:`: kiểm tra điều kiện đầu tiên.
- `hoặc_nếu <điều_kiện>:`: kiểm tra thêm nếu điều kiện trên sai (có thể có nhiều nhánh).
- `không_thì:`: thực hiện khi mọi điều kiện trên đều sai (tùy chọn).

```bamboo
điểm = 8.2

nếu điểm >= 8.0:
    hiện("Xếp loại: Giỏi")
hoặc_nếu điểm >= 6.5:
    hiện("Xếp loại: Khá")
hoặc_nếu điểm >= 5.0:
    hiện("Xếp loại: Trung bình")
không_thì:
    hiện("Xếp loại: Cần cố gắng")
```

## 2. Kết hợp điều kiện với `và`, `hoặc`, `không`

| Từ khóa | Ý nghĩa | Python | Ví dụ |
| :--- | :--- | :--- | :--- |
| `và` | Đúng khi **cả hai** vế đều đúng | `and` | `tuổi >= 6 và tuổi <= 10` |
| `hoặc` | Đúng khi **ít nhất một** vế đúng | `or` | `ngày == "T7" hoặc ngày == "CN"` |
| `không` | Đảo ngược `đúng` ↔ `sai` | `not` | `không đã_xong` |

```bamboo
năm = 2024

# Năm nhuận: chia hết cho 400, hoặc chia hết cho 4 nhưng không chia hết cho 100
nếu (năm % 400 == 0) hoặc (năm % 4 == 0 và năm % 100 != 0):
    hiện("Năm {năm} là năm nhuận!")
không_thì:
    hiện("Năm {năm} không phải năm nhuận.")
```

> **Mẹo:** Đừng quên dấu hai chấm `:` ở cuối dòng `nếu`, `hoặc_nếu`, `không_thì`. Thiếu `:` sẽ gặp `LỗiCúPháp`.
