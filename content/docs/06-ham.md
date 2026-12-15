# Chương 6: Định nghĩa hàm và trả_về

## 1. Mục tiêu bài học
- Biết đóng gói một đoạn mã thành `hàm` riêng có tham số đầu vào và `trả_về` kết quả.
- Hiểu cách dùng tham số mặc định, đối số theo tên và tham số `*args`.
- Làm quen với **đệ quy** (hàm tự gọi lại chính nó để giải bài toán nhỏ hơn).

## 2. Giải thích trực quan bằng ví dụ đời thường

Hãy nghĩ **`hàm`** giống như một **công thức nấu ăn** hoặc một **chiếc máy xay sinh tố**:
- Bạn bỏ nguyên liệu (tham số) vào máy → máy thực hiện các bước bên trong → cho ra ly sinh tố (`trả_về`).
- Nhờ có hàm, bạn không phải viết đi viết lại cùng một đoạn tính toán ở nhiều nơi.

| Thành phần | Cú pháp | Tác dụng |
| :--- | :--- | :--- |
| Định nghĩa hàm | `hàm tên(a, b):` | Tạo hàm mới nhận tham số `a`, `b` |
| Trả kết quả | `trả_về kq` | Trả giá trị về nơi gọi và thoát hàm |
| Tham số mặc định | `hàm chào(tên, câu="Hi"):` | Nếu không truyền `câu`, tự lấy `"Hi"` |
| Nhiều đối số | `hàm tổng_nhiều(*số):` | Gom mọi đối số truyền vào thành `DanhSách` |

## 3. Ví dụ minh họa tăng dần

### Ví dụ 1: Hàm tính diện tích và trả về kết quả
```bamboo
hàm diện_tích_hcn(dài, rộng):
    trả_về dài * rộng

s1 = diện_tích_hcn(8, 5)
s2 = diện_tích_hcn(10, 4)
hiện("Diện tích 1:", s1, "| Diện tích 2:", s2)
```

### Ví dụ 2: Tham số mặc định và đối số có tên
```bamboo
hàm chào_hỏi(tên, lời_chào="Xin chào"):
    hiện("{lời_chào}, {tên}!")

chào_hỏi("Minh")
chào_hỏi("Lan", lời_chào="Chúc buổi tối vui vẻ")
```

### Ví dụ 3: Hàm đệ quy tính giai thừa
```bamboo
# n! = n * (n - 1)! với 0! = 1, 1! = 1
hàm giai_thừa(n):
    nếu n <= 1:
        trả_về 1
    trả_về n * giai_thừa(n - 1)

hiện("5! =", giai_thừa(5))
hiện("6! =", giai_thừa(6))
```

## 4. So sánh nhanh Bamboo Script ↔ Python 3

| Bamboo Script | Python 3 tương ứng |
| :--- | :--- |
| `hàm tính(a, b=0):` | `def tính(a, b=0):` |
| `trả_về a + b` | `return a + b` |
| `hàm gộp(*ds):` | `def gộp(*ds):` |
| Không có `trả_về` → trả `rỗng` | Không có `return` → trả `None` |

## 5. Lỗi hay gặp & Thử thách nhanh 1 phút

- **Quên từ khóa `trả_về`:** Nếu chỉ `hiện(kq)` trong hàm mà không `trả_về kq`, khi gán `x = hàm_đó()` thì `x` sẽ mang giá trị `rỗng`.
- **Đặt tham số không có mặc định sau tham số có mặc định:** Ví dụ `hàm f(a=1, b):` sẽ báo `LỗiCúPháp`. *Cách sửa:* Đưa `b` lên trước: `hàm f(b, a=1):`.
- **Thử thách 1 phút:** Viết `hàm gấp_đôi(x)` trả về `x * 2`, sau đó in ra `gấp_đôi(gấp_đôi(3))`.
