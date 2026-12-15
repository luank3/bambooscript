# Chương 8: Thư viện BútVẽ (Đồ họa Rùa 2D)

Nạp thư viện bằng `sử_dụng BútVẽ`. Khi bắt đầu, chú rùa đứng ở tâm `(0, 0)` của khung vẽ (`560 x 420`), hướng về **bên phải (góc 0°)**, nét mặc định màu đen (`#111827`), độ rộng `2.0` và bút đang hạ sẵn.

> **Hệ tọa độ & Góc quay:** Trục `x` hướng sang phải, trục `y` hướng lên trên. Lệnh `trái(góc)` xoay **ngược chiều kim đồng hồ** (`+góc`), còn `phải(góc)` xoay **cùng chiều kim đồng hồ** (`-góc`).

## 1. Bảng đầy đủ các hàm của `BútVẽ`

| Hàm | Tham số | Mô tả |
| :--- | :--- | :--- |
| `BútVẽ.đi(d)` | `d`: số | Đi thẳng `d` bước theo hướng hiện tại (vẽ nét nếu bút đang hạ) |
| `BútVẽ.lùi(d)` | `d`: số | Đi lùi `d` bước (ngược hướng hiện tại) |
| `BútVẽ.trái(góc)` | `góc`: số (độ) | Xoay trái `góc` độ |
| `BútVẽ.phải(góc)` | `góc`: số (độ) | Xoay phải `góc` độ |
| `BútVẽ.tròn(bán_kính)` | `bán_kính`: số | Vẽ đường tròn tâm tại vị trí hiện tại với bán kính `\|bán_kính\|` |
| `BútVẽ.đến(x, y)` | `x, y`: số | Di chuyển thẳng tới tọa độ `(x, y)` |
| `BútVẽ.màu(tên_hoặc_hex)` | `Chuỗi` | Đổi màu nét vẽ theo tên tiếng Việt hoặc mã `#RRGGBB` |
| `BútVẽ.nét(độ_rộng)` | `độ_rộng`: số | Đặt độ dày nét vẽ (tối thiểu `0.5`) |
| `BútVẽ.nhấc()` | không có | Nhấc bút lên (di chuyển không để lại nét) |
| `BútVẽ.hạ()` | không có | Hạ bút xuống để tiếp tục vẽ |
| `BútVẽ.tô_màu(tên_hoặc_hex)` | `Chuỗi` | Phủ màu nền nhẹ cho khung vẽ theo màu chỉ định |
| `BútVẽ.xóa_hết()` | không có | Xóa toàn bộ nét vẽ cũ và đưa rùa về lại `(0, 0)`, hướng `0°` |

## 2. Bảng 11 màu tiếng Việt tích hợp sẵn

| Tên màu | Mã Hex | Tên màu | Mã Hex |
| :--- | :--- | :--- | :--- |
| `"đỏ"` | `#e11d48` | `"hồng"` | `#ec4899` |
| `"xanh dương"` (hoặc `"xanh_dương"`) | `#2563eb` | `"nâu"` | `#92400e` |
| `"xanh lá"` (hoặc `"xanh_lá"`) | `#16a34a` | `"đen"` | `#111827` |
| `"vàng"` | `#eab308` | `"trắng"` | `#ffffff` |
| `"cam"` | `#f97316` | `"xám"` | `#6b7280` |
| `"tím"` | `#9333ea` | Mã tùy chỉnh | `"#0ea5e9"`, ... |

## 3. Ví dụ 1 (Cơ bản): Vẽ hình vuông màu đỏ

```bamboo
sử_dụng BútVẽ

BútVẽ.màu("đỏ")
BútVẽ.nét(3)

lặp 4 lần:
    BútVẽ.đi(100)
    BútVẽ.phải(90)
```

## 4. Ví dụ 2 (Trung bình): Vẽ 3 hình tròn đồng tâm bằng `nhấc()` / `hạ()`

```bamboo
sử_dụng BútVẽ

BútVẽ.tô_màu("vàng")
BútVẽ.nhấc()
BútVẽ.đến(0, 0)
BútVẽ.hạ()

màu_sắc = ["đỏ", "xanh dương", "xanh lá"]
mỗi i trong dãy_số(3):
    BútVẽ.màu(màu_sắc[i])
    BútVẽ.nét(3)
    BútVẽ.tròn(35 + i * 25)
```

## 5. Ví dụ 3 (Nâng cao): Vẽ họa tiết hoa 12 cánh bằng mã Hex

```bamboo
sử_dụng BútVẽ

BútVẽ.nét(2)
mỗi bước trong dãy_số(12):
    nếu bước % 2 == 0:
        BútVẽ.màu("#059669")
    không_thì:
        BútVẽ.màu("hồng")
    lặp 6 lần:
        BútVẽ.đi(55)
        BútVẽ.trái(60)
    BútVẽ.trái(30)
```
