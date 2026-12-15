# Ví dụ 7: Thí nghiệm gieo xúc xắc (Toán & Biểu Đồ)
sử_dụng BiểuĐồ

tần_suất = [0, 0, 0, 0, 0, 0]
lặp 60 lần:
    mặt = ngẫu_nhiên(1, 6)
    tần_suất[mặt - 1] += 1

nhãn = ["Mặt 1", "Mặt 2", "Mặt 3", "Mặt 4", "Mặt 5", "Mặt 6"]
BiểuĐồ.vẽ_cột(nhãn, tần_suất, tiêu_đề="Kết quả gieo xúc xắc 60 lần")
hiện("Tổng số lần gieo: {tổng(tần_suất)}")
