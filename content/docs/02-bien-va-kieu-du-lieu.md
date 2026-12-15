# Chương 2: Biến, Kiểu dữ liệu, Phép toán & Nội suy chuỗi

## 1. Khai báo biến tiếng Việt chuẩn chính tả

Biến là nơi lưu trữ dữ liệu để dùng lại nhiều lần. Trong Bamboo Script, bạn đặt tên biến trực tiếp bằng tiếng Việt có dấu và dùng dấu `=` để gán giá trị.

```bamboo
tên_học_sinh = "Minh Anh"   # Kiểu Chuỗi
tuổi = 12                   # Kiểu SốNguyên
điểm_toán = 9.5             # Kiểu SốThực
đã_nộp_bài = đúng           # Kiểu Logic
```

## 2. Các kiểu dữ liệu cơ bản

| Kiểu trong Bamboo | Giá trị ví dụ | Kết quả của `kiểu(x)` | Tương ứng Python |
| :--- | :--- | :--- | :--- |
| `SốNguyên` | `10`, `-5`, `100_000` | `"SốNguyên"` | `int` |
| `SốThực` | `3.14`, `0.5`, `1e5` | `"SốThực"` | `float` |
| `Chuỗi` | `"Xin chào"`, `'Bamboo'` | `"Chuỗi"` | `str` |
| `Logic` | `đúng`, `sai` | `"Logic"` | `bool` |
| `DanhSách` | `[1, 2, 3]` | `"DanhSách"` | `list` |
| `TừĐiển` | `{"tên": "An"}` | `"TừĐiển"` | `dict` |
| `Rỗng` | `rỗng` | `"Rỗng"` | `None` |

## 3. Bảng toán tử & Thứ tự ưu tiên (cao → thấp)

| Mức | Toán tử | Ý nghĩa |
| :--- | :--- | :--- |
| 1 | `(...)`, `ds[i]`, `ds[a:b]`, `f(...)`, `a.b` | Ngoặc, chỉ số, cắt đoạn, gọi hàm, thuộc tính |
| 2 | `**` | Lũy thừa (`2 ** 3 == 8`) |
| 3 | `-x`, `+x`, `không x` | Dấu âm/dương, phủ định logic (`not`) |
| 4 | `*`, `/`, `//`, `%` | Nhân, chia thực, chia lấy nguyên, chia lấy dư |
| 5 | `+`, `-` | Cộng, trừ |
| 6 | `==`, `!=`, `<`, `<=`, `>`, `>=`, `trong`, `không trong` | So sánh và kiểm tra thuộc tập hợp |
| 7 | `và`, sau đó đến `hoặc` | Toán tử logic (`and`, `or`) |
| 8 | `=`, `+=`, `-=`, `*=`, `/=`, `//=` | Gán và gán kết hợp |

## 4. Kiểm kiểu chặt & Nội suy chuỗi `"{biến}"`

Bamboo Script hỗ trợ nội suy biểu thức trực tiếp bên trong dấu `{...}` của mọi chuỗi (tương tự `f"..."` trong Python). Muốn in dấu ngoặc nhọn thật, hãy viết `{{` và `}}`.

```bamboo
số_kẹo = 14
số_bạn = 4
mỗi_bạn = số_kẹo // số_bạn
còn_dư = số_kẹo % số_bạn

# Nội suy trực tiếp biến và phép tính trong chuỗi
hiện("Mỗi bạn được {mỗi_bạn} cái, còn dư {còn_dư} cái.")
hiện("Tổng kiểm tra: {mỗi_bạn * số_bạn + còn_dư}")
```

> **Lưu ý hay gặp lỗi:** Bạn **không thể** dùng `"Điểm: " + 10` vì trình thông dịch kiểm kiểu chặt và sẽ báo `LỗiKiểuDữLiệu`. Hãy viết `"Điểm: {điểm}"` hoặc `"Điểm: " + chuỗi(10)` nhé!
