# Chương 12: Thư viện âm_thanh (Phát nhạc & Hiệu ứng)

Nạp thư viện bằng `sử_dụng âm_thanh`. Thư viện tổng hợp âm thanh trực tiếp qua **Web Audio API** ngay trên trình duyệt mà không cần tải tệp MP3 ngoài.

## 1. Bảng đầy đủ các hàm của `âm_thanh`

| Hàm | Tham số | Mô tả |
| :--- | :--- | :--- |
| `âm_thanh.nhạc_cụ(loại)` | `"piano"`, `"sin"`, `"vuông"`, `"tam_giác"`, `"răng_cưa"` | Chọn dạng sóng âm thanh (mặc định `"piano"`) |
| `âm_thanh.phát_nốt(nốt, thời_lượng=0.35)` | `nốt`: chuỗi (`"C4"`, `"F#4"`, `"A4"`, `"C5"`), `thời_lượng`: giây | Quy đổi nốt quốc tế sang Hz và phát với ADSR mượt |
| `âm_thanh.phát_tần_số(hz, thời_lượng=0.3)` | `hz`: số (20–20000), `thời_lượng`: giây | Phát âm thanh ở tần số bất kỳ |
| `âm_thanh.nghỉ(thời_lượng=0.25)` | `thời_lượng`: giây | Tạo khoảng lặng giữa các nốt |
| `âm_thanh.hiệu_ứng(tên)` | `"ăn_điểm"`, `"nhảy"`, `"thắng"`, `"thua"` | Phát hiệu ứng âm thanh dựng sẵn cho trò chơi |

> **Mẹo:** Bạn có thể bật hoặc tắt tiếng bất cứ lúc nào bằng nút **Âm thanh / Tắt tiếng** trên thanh công cụ Playground.

## 2. Ví dụ: Đàn một đoạn nhạc ngắn bằng vòng lặp

```bamboo
sử_dụng âm_thanh

âm_thanh.nhạc_cụ("piano")
giai_điệu = ["C4", "D4", "E4", "G4", "E4", "G4", "C5"]

mỗi nốt trong giai_điệu:
    âm_thanh.phát_nốt(nốt, thời_lượng=0.25)
    âm_thanh.nghỉ(0.05)

âm_thanh.hiệu_ứng("thắng")
hiện("Đã phát xong bản nhạc!")
```
