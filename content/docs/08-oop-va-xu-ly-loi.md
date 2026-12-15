# Chương 8: Lập trình Hướng đối tượng (`lớp`) & Xử lý lỗi (`thử`)

## 1. Lớp, Khởi tạo & Kế thừa

- `lớp`: định nghĩa khuôn mẫu đối tượng.
- `khởi_tạo`: hàm chạy tự động khi tạo đối tượng mới.
- `đối_tượng`: đại diện cho chính thể hiện đang thao tác (tương đương `self` trong Python).
- `kế_thừa()`: gọi phương thức từ lớp cha (tương đương `super()`).

```bamboo
lớp NhânVật:
    hàm khởi_tạo(đối_tượng, tên, máu=100):
        đối_tượng.tên = tên
        đối_tượng.máu = máu

    hàm giới_thiệu(đối_tượng):
        hiện("{đối_tượng.tên} có {đối_tượng.máu} máu.")

lớp PhápSư(NhânVật):
    hàm khởi_tạo(đối_tượng, tên, phép):
        kế_thừa().khởi_tạo(tên, 80)
        đối_tượng.phép = phép

    hàm giới_thiệu(đối_tượng):
        kế_thừa().giới_thiệu()
        hiện("Chiêu thức: {đối_tượng.phép}")

ps = PhápSư("Lạc Long", "Cầu Lửa")
ps.giới_thiệu()
```

## 2. Bắt lỗi an toàn với `thử` / `nếu_lỗi`

```bamboo
thử:
    kq = 10 / 0
    hiện(kq)
nếu_lỗi lỗi:
    hiện("Đã xử lý sự cố an toàn!")
```
