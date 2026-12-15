# Chương 4: Vòng lặp lặp, khi, mỗi ... trong ...

## 1. Mục tiêu bài học
- Biết chọn đúng loại vòng lặp: `lặp N lần:` (biết trước số lần), `mỗi x trong ds:` (duyệt dãy/danh sách) và `khi đk:` (lặp theo điều kiện).
- Hiểu cách dùng `dãy_số(...)` để tạo dãy số tăng hoặc giảm tùy ý.
- Biết điều khiển vòng lặp linh hoạt với `dừng` và `bỏ_qua`.

## 2. Giải thích trực quan bằng ví dụ đời thường

- **`lặp 4 lần:`** giống như huấn luyện viên hô *"Chạy quanh sân 4 vòng!"* — đếm đủ 4 lần là dừng.
- **`mỗi bạn trong danh_sách:`** giống như cô giáo điểm danh lần lượt từng bạn có mặt trong lớp.
- **`khi còn_đói:`** giống như việc *"Cứ ăn tiếp khi bụng còn đói"* — không cần biết trước mấy miếng, chỉ cần kiểm tra điều kiện.

| Cú pháp vòng lặp | Khi nào nên dùng? | Python 3 |
| :--- | :--- | :--- |
| `lặp N lần:` | Lặp lại đúng `N` lần | `for _ in range(N):` |
| `mỗi x trong ds:` | Duyệt từng phần tử của danh sách, chuỗi, `dãy_số` | `for x in ds:` |
| `khi điều_kiện:` | Lặp cho đến khi điều kiện thành `sai` | `while điều_kiện:` |
| `dừng` / `bỏ_qua` | Thoát hẳn vòng lặp / Sang lượt kế tiếp | `break` / `continue` |

## 3. Ví dụ minh họa tăng dần

### Ví dụ 1: Lặp cố định & tính tổng từ 1 đến 5
```bamboo
# In câu cổ vũ 3 lần
lặp 3 lần:
    hiện("Cố lên nào!")

# Duyệt dãy số từ 1 đến 5
tổng_cộng = 0
mỗi i trong dãy_số(1, 6):
    tổng_cộng += i
hiện("Tổng 1..5 =", tổng_cộng)
```

### Ví dụ 2: Vòng lặp `khi` đếm ngược
```bamboo
đếm = 5
khi đếm > 0:
    hiện("Còn {đếm} giây...")
    đếm -= 1
hiện("Bắt đầu!")
```

### Ví dụ 3: Dùng `bỏ_qua` và `dừng`
```bamboo
mỗi số trong dãy_số(1, 11):
    nếu số % 2 == 0:
        bỏ_qua          # Bỏ qua các số chẵn
    nếu số > 7:
        dừng            # Dừng ngay khi gặp số lớn hơn 7
    hiện("Số lẻ:", số)
```

## 4. So sánh nhanh Bamboo Script ↔ Python 3

| Bamboo Script | Python 3 tương ứng |
| :--- | :--- |
| `lặp 5 lần:` | `for _ in range(5):` |
| `mỗi x trong dãy_số(1, 6):` | `for x in range(1, 6):` |
| `khi x < 10:` | `while x < 10:` |
| `dừng`, `bỏ_qua` | `break`, `continue` |

## 5. Lỗi hay gặp & Thử thách nhanh 1 phút

- **Vòng lặp `khi` không tăng/giảm biến đếm:** Gây lặp vô hạn, Bamboo Script sẽ tự ngắt sau **100.000 bước** và báo `LỗiVượtGiớiHạnBước`.
- **Quên rằng `dãy_số(1, 5)` dừng trước số 5:** `dãy_số(1, 5)` chỉ gồm `[1, 2, 3, 4]`. Muốn có cả số 5, hãy viết `dãy_số(1, 6)`.
- **Thử thách 1 phút:** Dùng `mỗi` và `dãy_số` để in bảng nhân `5` từ `5 x 1 = 5` đến `5 x 10 = 50`.
