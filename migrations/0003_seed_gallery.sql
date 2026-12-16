INSERT OR IGNORE INTO gallery_items
  (id, title, author_name, category, description, code, thumbnail_data, likes, remixes, created_at)
VALUES
  (
    'mau-but-ve',
    'Đường xoắn ốc cầu vồng',
    'Bamboo Team',
    'but_ve',
    'Vẽ đường xoắn ốc 6 sắc màu cầu vồng bằng vòng lặp và thư viện BútVẽ.',
    '# Ví dụ 6: Đường xoắn ốc cầu vồng (Bút Vẽ nghệ thuật)
sử_dụng BútVẽ

bảng_màu = ["đỏ", "cam", "vàng", "xanh lá", "xanh dương", "tím"]
BútVẽ.nét(2)

mỗi bước trong dãy_số(1, 31):
    màu_hiện_tại = bảng_màu[bước % độ_dài(bảng_màu)]
    BútVẽ.màu(màu_hiện_tại)
    BútVẽ.đi(bước * 4)
    BútVẽ.trái(59)

hiện("Đã vẽ xong đường xoắn ốc cầu vồng!")',
    '',
    24,
    8,
    1765000000
  ),
  (
    'mau-tro-choi',
    'Mini-game Hứng Sao',
    'Bamboo Team',
    'tro_choi',
    'Điều khiển giỏ hứng sao rơi và nghe hiệu ứng ăn điểm bằng TròChơi + ÂmThanh.',
    '# Ví dụ 12: Mini-game Hứng Sao (TròChơi + ÂmThanh)
sử_dụng TròChơi
sử_dụng ÂmThanh

TròChơi.tạo_màn_hình(480, 360, "#0f172a")
giỏ = TròChơi.tạo_nhân_vật("giỏ", 210, 310, 64, 28, "#22c55e", "🧺")
sao = TròChơi.tạo_nhân_vật("sao", ngẫu_nhiên(20, 430), 10, 28, 28, "#eab308", "⭐")

điểm = 0
tốc_độ = 3.2

hàm cập_nhật():
    nếu TròChơi.phím_đang_bấm("trái") và giỏ.x > 0:
        giỏ.di_chuyển(-6, 0)
    nếu TròChơi.phím_đang_bấm("phải") và giỏ.x < 416:
        giỏ.di_chuyển(6, 0)

    sao.di_chuyển(0, tốc_độ)
    nếu TròChơi.va_chạm(giỏ, sao):
        điểm += 1
        TròChơi.điểm(điểm)
        ÂmThanh.hiệu_ứng("ăn_điểm")
        sao.x = ngẫu_nhiên(20, 430)
        sao.y = 0
    hoặc_nếu sao.y > 360:
        ÂmThanh.hiệu_ứng("thua")
        TròChơi.kết_thúc("Hết lượt! Bạn hứng được {điểm} sao.")

    TròChơi.hiện_chữ("Hứng thật nhiều sao nhé!", 12, 12, "#94a3b8")

TròChơi.vòng_lặp(cập_nhật)
hiện("Dùng phím Trái / Phải để di chuyển giỏ hứng sao!")',
    '',
    31,
    12,
    1764900000
  ),
  (
    'mau-am-thanh',
    'Giai điệu vui với ÂmThanh',
    'Bamboo Team',
    'am_thanh',
    'Phát giai điệu piano từ danh sách nốt nhạc bằng Web Audio API tích hợp.',
    '# Ví dụ 11: Giai điệu vui (ÂmThanh Web Audio)
sử_dụng ÂmThanh

ÂmThanh.nhạc_cụ("piano")
giai_điệu = ["C4", "E4", "G4", "C5", "G4", "E4", "C4"]

mỗi nốt trong giai_điệu:
    ÂmThanh.phát_nốt(nốt, thời_lượng=0.28)
    ÂmThanh.nghỉ(0.04)

hiện("Đã phát xong giai điệu {độ_dài(giai_điệu)} nốt!")',
    '',
    19,
    5,
    1764800000
  ),
  (
    'mau-bieu-do',
    'Đồ thị parabol y = x^2 - 4',
    'Bamboo Team',
    'bieu_do',
    'Vẽ đồ thị hàm số bậc hai bằng thư viện BiểuĐồ ngay trên trình duyệt.',
    '# Ví dụ 8: Vẽ đồ thị parabol y = x^2 - 4 (Toán & Biểu Đồ)
sử_dụng BiểuĐồ

hàm parabol(x):
    trả_về x ** 2 - 4

BiểuĐồ.vẽ_hàm(parabol, -4, 4, tiêu_đề="Đồ thị y = x^2 - 4")
hiện("parabol(-2) = {parabol(-2)}")
hiện("parabol(0) = {parabol(0)}")
hiện("parabol(3) = {parabol(3)}")',
    '',
    15,
    4,
    1764700000
  );
