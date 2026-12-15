# Ví dụ 6: Đường xoắn ốc cầu vồng (Bút Vẽ nghệ thuật)
sử_dụng BútVẽ

bảng_màu = ["đỏ", "cam", "vàng", "xanh lá", "xanh dương", "tím"]
BútVẽ.nét(2)

mỗi bước trong dãy_số(1, 31):
    màu_hiện_tại = bảng_màu[bước % độ_dài(bảng_màu)]
    BútVẽ.màu(màu_hiện_tại)
    BútVẽ.đi(bước * 4)
    BútVẽ.trái(59)

hiện("Đã vẽ xong đường xoắn ốc cầu vồng!")
