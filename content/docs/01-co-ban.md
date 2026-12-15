# Chương 1: Giới thiệu Bamboo Script & lệnh `hiện`, `nhập`

**Bamboo Script** (`.bs`) là ngôn ngữ lập trình tiếng Việt thuần túy, giữ nguyên cấu trúc và tư duy 1-1 với Python 3 để bạn làm quen thật tự nhiên.

## 1. In thông tin ra màn hình với `hiện(...)`

Hàm `hiện(...)` in một hoặc nhiều giá trị ra khung Kết quả (Console), cách nhau bởi dấu cách.

```bamboo
hiện("Xin chào Bamboo Script!")
hiện("Tôi năm nay", 12, "tuổi.")
```

## 2. Nhận dữ liệu từ người dùng với `nhập(...)`

Hàm `nhập(lời_nhắc="")` đọc một dòng văn bản mà người dùng nhập vào (luôn trả về kiểu **Chuỗi**).

```bamboo
tên = nhập("Bạn tên là gì? ")
hiện("Rất vui được làm quen với {tên}!")
```

> **Mẹo nhỏ:** Ở Playground, bạn có thể gõ trước dữ liệu cho các lần gọi `nhập()` vào ô **Dữ liệu đầu vào** (mỗi dòng tương ứng 1 lần gọi).

## 3. Ghi chú (Comment)

Mọi nội dung sau dấu `#` trên một dòng sẽ được bỏ qua khi chạy, giúp bạn giải thích mã nguồn dễ hiểu hơn.

```bamboo
# Đây là dòng ghi chú
hiện("Dòng này sẽ được in ra")
```
