# Chương 3: Rẽ nhánh với `nếu`, `hoặc_nếu`, `không_thì`

Câu lệnh rẽ nhánh giúp chương trình ra quyết định dựa trên điều kiện `đúng` hay `sai`.

## 1. Cấu trúc cơ bản & Thụt đầu dòng

Nhớ đặt dấu hai chấm `:` ở cuối dòng điều kiện và thụt vào **4 dấu cách** cho khối lệnh bên trong!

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

## 2. Toán tử so sánh và Logic

- So sánh: `==` (bằng), `!=` (khác), `<`, `<=`, `>`, `>=`.
- Kết hợp điều kiện: `và` (cả hai cùng đúng), `hoặc` (chỉ cần một đúng), `không` (phủ định).

```bamboo
năm = 2024
nếu (năm % 400 == 0) hoặc (năm % 4 == 0 và năm % 100 != 0):
    hiện("Năm {năm} là năm nhuận!")
không_thì:
    hiện("Năm {năm} không phải năm nhuận.")
```
