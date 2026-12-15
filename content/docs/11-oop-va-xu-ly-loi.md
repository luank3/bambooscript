# Chương 11: Hướng đối tượng (lớp), Xử lý lỗi & Giải mã lỗi

## 1. Lập trình Hướng đối tượng (`lớp`, `khởi_tạo`, `đối_tượng`, `kế_thừa()`)

- `lớp TênLớp:` tạo khuôn mẫu cho đối tượng (`class`).
- `hàm khởi_tạo(đối_tượng, ...):` chạy tự động khi tạo mới đối tượng (`__init__`).
- `đối_tượng` là tham số đầu tiên của mỗi phương thức, đại diện cho thể hiện hiện tại (`self`).
- `kế_thừa()` gọi phương thức của lớp cha (`super()`).

```bamboo
lớp NhânVật:
    hàm khởi_tạo(đối_tượng, tên, máu=100):
        đối_tượng.tên = tên
        đối_tượng.máu = máu

    hàm giới_thiệu(đối_tượng):
        trả_về "{đối_tượng.tên} ({đối_tượng.máu} máu)"

lớp PhápSư(NhânVật):
    hàm khởi_tạo(đối_tượng, tên, phép):
        kế_thừa().khởi_tạo(tên, 80)
        đối_tượng.phép = phép

    hàm giới_thiệu(đối_tượng):
        cơ_bản = kế_thừa().giới_thiệu()
        trả_về "{cơ_bản} — Chiêu: {đối_tượng.phép}"

ps = PhápSư("Lạc Long", "Cầu Lửa")
hiện(ps.giới_thiệu())
```

## 2. Bắt lỗi an toàn với `thử:` và `nếu_lỗi:`

Dùng `thử:` bao quanh đoạn mã có thể phát sinh lỗi (như chia cho 0 hoặc ép kiểu chuỗi không hợp lệ) và xử lý ở `nếu_lỗi [biến]:`.

```bamboo
thử:
    x = số_nguyên("abc")
    hiện(x)
nếu_lỗi thông_tin_lỗi:
    hiện("Không thể chuyển đổi! Chi tiết:")
    hiện(thông_tin_lỗi)
```

> **Lưu ý:** Lỗi `LỗiVượtGiớiHạnBước` (vòng lặp vô hạn) sẽ không bị `thử`/`nếu_lỗi` nuốt để đảm bảo trình duyệt không bao giờ bị treo.

## 3. Bảng giải mã các lỗi thường gặp

| Loại lỗi | Nguyên nhân thường gặp | Cách sửa nhanh |
| :--- | :--- | :--- |
| `LỗiCúPháp` | Thiếu dấu `:` sau `nếu`/`hàm`/`lớp`, thiếu `)` hoặc `}` trong chuỗi nội suy | Kiểm tra lại dấu `:` ở cuối dòng tiêu đề và các cặp ngoặc |
| `LỗiThụtLề` | Dùng phím `Tab` thay cho dấu cách, hoặc các dòng trong khối không thẳng hàng | Dùng đúng **4 dấu cách** cho mỗi cấp thụt lề |
| `LỗiTênBiến` | Gọi biến/hàm chưa khai báo hoặc gõ thiếu dấu tiếng Việt | Đọc gợi ý tên gần đúng (Levenshtein) ngay trong thẻ lỗi |
| `LỗiKiểuDữLiệu` | Cộng trực tiếp `"Chữ" + 10` hoặc truyền sai kiểu tham số | Dùng nội suy `"{biến}"` hoặc `chuỗi(10)` |
| `LỗiChỉSố` | Truy cập `ds[i]` vượt quá `độ_dài(ds) - 1`, hoặc khóa không có trong `TừĐiển` | Nhớ chỉ số bắt đầu từ `0`; dùng `từ_điển.lấy(khóa, mặc_định)` |
| `LỗiChiaChoKhông` | Chia `/`, `//` hoặc `%` cho `0` | Kiểm tra `nếu mẫu != 0:` trước khi chia |
| `LỗiVượtGiớiHạnBước` | Vòng lặp `khi` không có điều kiện thoát hoặc đệ quy vô hạn (> 100.000 bước) | Kiểm tra biến đếm tăng/giảm và điều kiện dừng |
