# Chương 2: Biến, Kiểu dữ liệu, Phép toán & Nội suy chuỗi

## 1. Mục tiêu bài học
- Biết tạo **biến** tiếng Việt có dấu để lưu chữ, số và giá trị đúng/sai.
- Phân biệt được các kiểu dữ liệu cơ bản (`SốNguyên`, `SốThực`, `Chuỗi`, `Logic`, `Rỗng`) và dùng đúng phép toán.
- Thành thạo **nội suy chuỗi `"{biến}"`** để ghép chữ với số thật gọn và không bị lỗi kiểu.

## 2. Giải thích trực quan bằng ví dụ đời thường

Hãy hình dung **biến** giống như một **chiếc hộp có dán nhãn tên** trên bàn học:
- Chiếc hộp dán nhãn `tuổi` đựng con số `11` (`SốNguyên`).
- Chiếc hộp dán nhãn `điểm` đựng số có dấu chấm thập phân `9.5` (`SốThực`).
- Chiếc hộp dán nhãn `tên` đựng dòng chữ `"Minh Anh"` (`Chuỗi`).
- Chiếc hộp dán nhãn `đã_làm_bài` chỉ đựng `đúng` hoặc `sai` (`Logic`).

| Phép toán | Ý nghĩa | Ví dụ | Kết quả |
| :--- | :--- | :--- | :--- |
| `+`, `-`, `*` | Cộng, trừ, nhân | `7 + 3 * 2` | `13` |
| `/` | Chia lấy số thập phân | `7 / 2` | `3.5` |
| `//` | Chia lấy **phần nguyên** | `7 // 2` | `3` |
| `%` | Chia lấy **số dư** | `7 % 2` | `1` |
| `**` | Lũy thừa | `2 ** 3` | `8` |

## 3. Ví dụ minh họa tăng dần

### Ví dụ 1: Đặt biến & kiểm tra kiểu với `kiểu(...)`
```bamboo
tên = "Gia Bảo"         # Kiểu Chuỗi
tuổi = 11               # Kiểu SốNguyên
chiều_cao = 1.45        # Kiểu SốThực
chăm_chỉ = đúng         # Kiểu Logic

hiện(kiểu(tên), kiểu(tuổi), kiểu(chiều_cao), kiểu(chăm_chỉ))
```

### Ví dụ 2: Chia kẹo công bằng với `//` và `%`
```bamboo
số_kẹo = 17
số_bạn = 5

# Mỗi bạn nhận bao nhiêu cái và còn dư mấy cái?
mỗi_bạn = số_kẹo // số_bạn
còn_dư = số_kẹo % số_bạn

hiện("Mỗi bạn được {mỗi_bạn} cái kẹo, còn dư {còn_dư} cái.")
```

### Ví dụ 3: Chuyển đổi chuỗi nhập vào thành số để tính toán
```bamboo
# nhập() luôn trả về Chuỗi, cần ép sang số trước khi cộng
a = số_nguyên(nhập("Nhập số thứ nhất: "))
b = số_nguyên(nhập("Nhập số thứ hai: "))

hiện("Tổng của {a} và {b} là: {a + b}")
hiện("Trung bình cộng là: {(a + b) / 2}")
```

## 4. So sánh nhanh Bamboo Script ↔ Python 3

| Bamboo Script | Python 3 tương ứng |
| :--- | :--- |
| `đúng`, `sai`, `rỗng` | `True`, `False`, `None` |
| `số_nguyên("10")`, `số_thực("3.5")` | `int("10")`, `float("3.5")` |
| `chuỗi(10)`, `kiểu(x)` | `str(10)`, `type(x)` |
| `"Tuổi: {tuổi}"` | `f"Tuổi: {tuổi}"` |

## 5. Lỗi hay gặp & Thử thách nhanh 1 phút

- **Cộng trực tiếp chữ với số (`"Điểm: " + 10`):** Báo `LỗiKiểuDữLiệu`. *Cách sửa:* Viết `"Điểm: {điểm}"` hoặc `"Điểm: " + chuỗi(10)`.
- **Chia cho 0 (`10 / 0` hoặc `10 % 0`):** Báo `LỗiChiaChoKhông`. *Cách sửa:* Kiểm tra mẫu số khác `0` trước khi chia.
- **Thử thách 1 phút:** Nhập số giây `s = 135`, dùng `//` và `%` để in ra `"135 giây = 2 phút 15 giây"`.
