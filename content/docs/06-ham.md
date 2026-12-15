# Chương 6: Định nghĩa `hàm` và `trả_về`

Hàm giúp chia nhỏ chương trình thành các khối có thể tái sử dụng nhiều lần.

## 1. Khai báo hàm & giá trị trả về

```bamboo
hàm diện_tích_hcn(dài, rộng):
    trả_về dài * rộng

kq = diện_tích_hcn(8, 5)
hiện("Diện tích hình chữ nhật là: {kq}")
```

## 2. Tham số mặc định & Đệ quy

Bạn có thể gán giá trị mặc định cho tham số, hoặc để hàm tự gọi lại chính nó (đệ quy).

```bamboo
hàm chào(tên, lời_nhắc="Xin chào"):
    hiện("{lời_nhắc}, {tên}!")

chào("An")
chào("Bình", "Chúc buổi sáng tốt lành")

hàm giai_thừa(n):
    nếu n <= 1:
        trả_về 1
    trả_về n * giai_thừa(n - 1)

hiện("5! = {giai_thừa(5)}")
```
