# Chương 8: Thư viện bút_vẽ (Đồ họa Rùa 2D)

Nạp thư viện bằng `sử_dụng bút_vẽ`. Khi bắt đầu, chú rùa đứng ở tâm `(0, 0)` của khung vẽ (`560 x 420`), hướng về **bên phải (góc 0°)**, nét mặc định màu đen (`#111827`), độ rộng `2.0` và bút đang hạ sẵn.

> **Hệ tọa độ & Góc quay:** Trục `x` hướng sang phải, trục `y` hướng lên trên. Lệnh `trái(góc)` xoay **ngược chiều kim đồng hồ** (`+góc`), còn `phải(góc)` xoay **cùng chiều kim đồng hồ** (`-góc`). Tên viết hoa cũ (`BútVẽ`) vẫn được hỗ trợ để tương thích ngược với các mã cũ.

## 1. Bảng đầy đủ các hàm của `bút_vẽ`

| Hàm | Tham số | Mô tả |
| :--- | :--- | :--- |
| `bút_vẽ.đi(d)` | `d`: số | Đi thẳng `d` bước theo hướng hiện tại (vẽ nét nếu bút đang hạ) |
| `bút_vẽ.lùi(d)` | `d`: số | Đi lùi `d` bước (ngược hướng hiện tại) |
| `bút_vẽ.trái(góc)` | `góc`: số (độ) | Xoay trái `góc` độ |
| `bút_vẽ.phải(góc)` | `góc`: số (độ) | Xoay phải `góc` độ |
| `bút_vẽ.tròn(bán_kính)` | `bán_kính`: số | Vẽ đường tròn tâm tại vị trí hiện tại với bán kính `\|bán_kính\|` |
| `bút_vẽ.đến(x, y)` | `x, y`: số | Di chuyển thẳng tới tọa độ `(x, y)` |
| `bút_vẽ.màu(tên_hoặc_hex)` | `Chuỗi` | Đổi màu nét vẽ theo tên tiếng Việt hoặc mã `#RRGGBB` |
| `bút_vẽ.nét(độ_rộng)` | `độ_rộng`: số | Đặt độ dày nét vẽ (tối thiểu `0.5`) |
| `bút_vẽ.nhấc()` | không có | Nhấc bút lên (di chuyển không để lại nét) |
| `bút_vẽ.hạ()` | không có | Hạ bút xuống để tiếp tục vẽ |
| `bút_vẽ.tô_màu(tên_hoặc_hex)` | `Chuỗi` | Phủ màu nền nhẹ cho khung vẽ theo màu chỉ định |
| `bút_vẽ.xóa_hết()` | không có | Xóa toàn bộ nét vẽ cũ và đưa rùa về lại `(0, 0)`, hướng `0°` |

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
sử_dụng bút_vẽ

bút_vẽ.màu("đỏ")
bút_vẽ.nét(3)

lặp 4 lần:
    bút_vẽ.đi(100)
    bút_vẽ.phải(90)
```

## 4. Ví dụ 2 (Trung bình): Vẽ 3 hình tròn đồng tâm bằng `nhấc()` / `hạ()`

```bamboo
sử_dụng bút_vẽ

bút_vẽ.tô_màu("vàng")
bút_vẽ.nhấc()
bút_vẽ.đến(0, 0)
bút_vẽ.hạ()

màu_sắc = ["đỏ", "xanh dương", "xanh lá"]
mỗi i trong dãy_số(3):
    bút_vẽ.màu(màu_sắc[i])
    bút_vẽ.nét(3)
    bút_vẽ.tròn(35 + i * 25)
```

## 5. Ví dụ 3 (Nâng cao): Vẽ họa tiết hoa 12 cánh bằng mã Hex

```bamboo
sử_dụng bút_vẽ

bút_vẽ.nét(2)
mỗi bước trong dãy_số(12):
    nếu bước % 2 == 0:
        bút_vẽ.màu("#059669")
    không_thì:
        bút_vẽ.màu("hồng")
    lặp 6 lần:
        bút_vẽ.đi(55)
        bút_vẽ.trái(60)
    bút_vẽ.trái(30)
```
