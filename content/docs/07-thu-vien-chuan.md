# Chương 7: Thư viện `BútVẽ`, `Toán` và `BiểuĐồ`

## 1. Vẽ hình nghệ thuật với `BútVẽ`

Các lệnh chính: `đi(d)`, `lùi(d)`, `trái(góc)`, `phải(góc)`, `tròn(bán_kính)`, `đến(x, y)`, `màu(...)`, `nét(...)`, `nhấc()`, `hạ()`.

```bamboo
sử_dụng BútVẽ

BútVẽ.màu("đỏ")
BútVẽ.nét(3)
lặp 4 lần:
    BútVẽ.đi(100)
    BútVẽ.phải(90)
```

## 2. Tính toán & Thống kê với `Toán`

```bamboo
sử_dụng Toán

điểm = [8.0, 9.0, 7.5, 9.5]
hiện("Trung bình:", Toán.trung_bình(điểm))
hiện("Trung vị:", Toán.trung_vị(điểm))
hiện("Căn bậc hai của 81:", Toán.căn(81))
```

## 3. Trực quan hóa dữ liệu với `BiểuĐồ`

```bamboo
sử_dụng BiểuĐồ

nhãn = ["Toán", "Lý", "Hóa", "Tin"]
giá_trị = [9.0, 8.5, 8.0, 9.5]
BiểuĐồ.vẽ_cột(nhãn, giá_trị, tiêu_đề="Điểm tổng kết")
```
