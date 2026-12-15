# Ví dụ 9: Thống kê điểm thi lớp học (Toán & Biểu Đồ)
sử_dụng Toán
sử_dụng BiểuĐồ

tên_học_sinh = ["An", "Bình", "Chi", "Dũng", "Hà"]
điểm_số = [8.5, 7.0, 9.5, 6.5, 8.5]

tb = Toán.làm_tròn(Toán.trung_bình(điểm_số), chữ_số=2)
tv = Toán.trung_vị(điểm_số)

hiện("Điểm cao nhất: {lớn_nhất(điểm_số)}")
hiện("Điểm thấp nhất: {nhỏ_nhất(điểm_số)}")
hiện("Điểm trung bình: {tb}")
hiện("Trung vị: {tv}")

BiểuĐồ.vẽ_cột(tên_học_sinh, điểm_số, tiêu_đề="Bảng điểm lớp học")
