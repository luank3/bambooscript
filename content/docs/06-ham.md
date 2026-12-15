# Chương 6: Định nghĩa hàm và trả_về

Hàm giúp đóng gói một đoạn mã thành khối đặt tên riêng để tái sử dụng nhiều lần (tương ứng `def` và `return` trong Python).

## 1. Khai báo hàm & Giá trị trả về

Nếu hàm không có `trả_về`, hàm mặc định trả về `rỗng`.

```bamboo
hàm diện_tích_hcn(dài, rộng):
    trả_về dài * rộng

kq = diện_tích_hcn(8, 5)
hiện("Diện tích hình chữ nhật là: {kq}")
```

## 2. Tham số mặc định, Đối số có tên & `*args`

- Tham số có giá trị mặc định phải đặt **sau** các tham số bắt buộc.
- Có thể truyền đối số theo tên (ví dụ `lời_nhắc="Chào"`).
- Dùng `*tên` để nhận số lượng đối số tùy ý dưới dạng `DanhSách`.

```bamboo
hàm chào(tên, lời_nhắc="Xin chào"):
    hiện("{lời_nhắc}, {tên}!")

chào("An")
chào("Bình", lời_nhắc="Chúc buổi sáng tốt lành")

hàm tính_tổng(*các_số):
    trả_về tổng(các_số)

hiện("Tổng 4 số:", tính_tổng(10, 20, 30, 40))
```

## 3. Đệ quy (Hàm tự gọi chính nó)

```bamboo
hàm giai_thừa(n):
    nếu n <= 1:
        trả_về 1
    trả_về n * giai_thừa(n - 1)

hiện("5! = {giai_thừa(5)}")
```
