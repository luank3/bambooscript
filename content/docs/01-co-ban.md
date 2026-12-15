# Chương 1: Giới thiệu Bamboo Script & lệnh hiện, nhập

**Bamboo Script** (`.bs`) là ngôn ngữ lập trình tiếng Việt thuần túy, thiết kế đồng bộ **1-1 với Python 3**: dùng thụt đầu dòng 4 dấu cách, chỉ số bắt đầu từ `0` và mọi từ khóa đều có dấu tiếng Việt chuẩn chính tả.

## 1. Chương trình đầu tiên với `hiện(...)`

Hàm `hiện(*giá_trị)` in một hoặc nhiều giá trị ra khung **Kết quả (Console)**, tự động cách nhau bởi một dấu cách (tương đương `print(...)` trong Python).

```bamboo
# In một câu chào đơn giản
hiện("Xin chào Bamboo Script!")

# In nhiều giá trị trên cùng một dòng
hiện("Tôi năm nay", 12, "tuổi.")
```

## 2. Đọc dữ liệu từ người dùng với `nhập(...)`

Hàm `nhập(lời_nhắc="")` đọc một dòng văn bản do người dùng nhập vào và **luôn trả về kiểu `Chuỗi`** (tương đương `input(...)` trong Python).

```bamboo
# Đọc tên từ hàng đợi đầu vào
tên = nhập("Bạn tên là gì? ")

# In câu chào bằng nội suy chuỗi
hiện("Rất vui được làm quen với {tên}!")
```

> **Mẹo sử dụng Playground:** Ở tab **Kết quả (Console)**, bạn hãy nhập sẵn dữ liệu cho các lần gọi `nhập()` vào ô **Dữ liệu đầu vào** (mỗi dòng tương ứng 1 lần gọi `nhập()`).

## 3. Quy tắc viết mã & Ghi chú (`#`)

| Quy tắc | Mô tả | Tương ứng Python 3 |
| :--- | :--- | :--- |
| Ghi chú một dòng | Bắt đầu bằng `#` đến hết dòng | `# ...` |
| Khối lệnh | Kết thúc dòng tiêu đề bằng `:` và thụt **4 dấu cách** | `:` + 4 spaces |
| Ngắt câu lệnh | Mỗi câu lệnh nằm trên 1 dòng riêng | Xuống dòng |
| Tên định danh | Chữ cái tiếng Việt có dấu, chữ số (không đứng đầu), `_` | Unicode identifiers |

> **Lưu ý hay gặp lỗi:** Không dùng phím `Tab` để thụt đầu dòng trong Bamboo Script vì trình biên dịch sẽ báo `LỗiThụtLề`. Khi nhấn `Enter` sau dấu `:`, trình soạn thảo sẽ tự động thụt vào 4 dấu cách giúp bạn.
