# Chương 1: Giới thiệu Bamboo Script & lệnh hiện, nhập

## 1. Mục tiêu bài học
- Hiểu cách máy tính đọc và thực hiện từng dòng lệnh từ trên xuống dưới.
- Biết sử dụng lệnh `hiện(...)` để in chữ, số ra màn hình và `nhập(...)` để hỏi thông tin từ người dùng.
- Nắm vững quy tắc ghi chú `#` và thụt đầu dòng **4 dấu cách** chuẩn tiếng Việt.

## 2. Giải thích trực quan bằng ví dụ đời thường

Hãy tưởng tượng máy tính giống như một người bạn rất chăm chỉ nhưng chỉ làm đúng theo từng bước bạn dặn:
- **`hiện(...)`** giống như việc bạn nói to một câu để mọi người cùng nghe thấy trên màn hình **Kết quả (Console)**.
- **`nhập(...)`** giống như khi bạn hỏi bạn mình *"Bạn tên là gì?"* và chờ bạn ấy gõ câu trả lời gửi lại.
- **`#`** là tờ giấy nhớ dán bên lề: máy tính bỏ qua không đọc, chỉ để người viết và bạn bè đọc cho dễ hiểu.

| Thành phần | Cú pháp Bamboo Script | Ý nghĩa |
| :--- | :--- | :--- |
| In ra màn hình | `hiện("Xin chào")` | Hiển thị văn bản hoặc số lên Console |
| In nhiều giá trị | `hiện("Tuổi:", 11)` | Tự động nối các giá trị bằng 1 dấu cách |
| Hỏi người dùng | `tên = nhập("Tên? ")` | Đọc 1 dòng chữ người dùng nhập (trả về `Chuỗi`) |
| Ghi chú | `# Lời giải thích` | Bỏ qua khi chạy, giúp mã nguồn dễ đọc |

## 3. Ví dụ minh họa tăng dần

### Ví dụ 1: Lời chào đầu tiên
```bamboo
# Dòng này chỉ để ghi chú, máy tính sẽ bỏ qua
hiện("Xin chào thế giới lập trình!")
hiện("Mình đang học Bamboo Script.")
```

### Ví dụ 2: Kết hợp chữ và số trên cùng một dòng
```bamboo
# In nhiều thành phần cách nhau bởi dấu phẩy
hiện("Lớp:", "5A", "| Sĩ số:", 35, "bạn")
hiện("Kết quả 12 + 8 là:", 12 + 8)
```

### Ví dụ 3: Giao tiếp tương tác với `nhập()`
```bamboo
# Hỏi tên và lớp học rồi lưu vào hai biến
tên = nhập("Bạn tên là gì? ")
lớp_học = nhập("Bạn học lớp mấy? ")

# In câu chào hoàn chỉnh bằng nội suy chuỗi {tên_biến}
hiện("Chào bạn {tên} học sinh lớp {lớp_học}!")
```

## 4. So sánh nhanh Bamboo Script ↔ Python 3

| Bamboo Script | Python 3 tương ứng |
| :--- | :--- |
| `hiện("Xin chào")` | `print("Xin chào")` |
| `tên = nhập("Tên: ")` | `tên = input("Tên: ")` |
| `# Ghi chú tiếng Việt` | `# Ghi chú tiếng Việt` |
| Thụt lề 4 dấu cách | Thụt lề 4 dấu cách |

## 5. Lỗi hay gặp & Thử thách nhanh 1 phút

- **Quên dấu ngoặc kép quanh chữ (`hiện(Xin chào)`):** Máy tính tưởng `Xin` là tên biến chưa khai báo và báo `LỗiCúPháp` hoặc `LỗiTênBiến`. *Cách sửa:* Luôn bọc chữ trong `"..."` hoặc `'...'`.
- **Dùng phím `Tab` để thụt đầu dòng:** Trình thông dịch báo `LỗiThụtLề`. *Cách sửa:* Dùng **4 dấu cách** (trình soạn thảo tự thụt giúp bạn sau dấu `:`).
- **Thử thách 1 phút:** Viết 3 dòng code hỏi **món ăn yêu thích** và **màu sắc yêu thích** của bạn bằng `nhập()`, rồi in ra câu `"Mình thích ăn {món} và thích màu {màu}!"`.
