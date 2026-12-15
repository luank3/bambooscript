# Ví dụ 10: Hệ thống quản lý HọcSinh / HọcSinhGiỏi (OOP & Kế thừa)
lớp HọcSinh:
    hàm khởi_tạo(đối_tượng, tên, điểm):
        đối_tượng.tên = tên
        đối_tượng.điểm = điểm

    hàm giới_thiệu(đối_tượng):
        trả_về "Học sinh {đối_tượng.tên} đạt {đối_tượng.điểm} điểm"

lớp HọcSinhGiỏi(HọcSinh):
    hàm khởi_tạo(đối_tượng, tên, điểm, giải_thưởng):
        kế_thừa().khởi_tạo(tên, điểm)
        đối_tượng.giải_thưởng = giải_thưởng

    hàm giới_thiệu(đối_tượng):
        cơ_bản = kế_thừa().giới_thiệu()
        trả_về "{cơ_bản} (Giải: {đối_tượng.giải_thưởng})"

hs1 = HọcSinh("Nam", 7.5)
hs2 = HọcSinhGiỏi("Linh", 9.5, "Nhất Tin học")
hiện(hs1.giới_thiệu())
hiện(hs2.giới_thiệu())
