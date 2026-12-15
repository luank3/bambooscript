# Chương 2: Biến, kiểu dữ liệu, phép toán & nội suy chuỗi

## 1. Đặt tên biến tiếng Việt chuẩn chính tả

Tên biến có thể chứa chữ cái tiếng Việt có dấu, chữ số (không đứng đầu) và dấu gạch dưới `_`.

```bamboo
tên_học_sinh = "Minh Anh"
điểm_toán = 9.5
đã_hoàn_thành = đúng
```

## 2. Các kiểu dữ liệu cơ bản

- `SốNguyên`: `10`, `-5`, `100_000`
- `SốThực`: `3.14`, `8.5`
- `Chuỗi`: `"Xin chào"`, `'Bamboo'`
- `Logic`: `đúng`, `sai`
- `Rỗng`: `rỗng`

Bạn có thể kiểm tra kiểu bằng `kiểu(x)` hoặc ép kiểu với `số_nguyên()`, `số_thực()`, `chuỗi()`, `logic()`.

```bamboo
tuổi_chữ = "14"
tuổi_số = số_nguyên(tuổi_chữ)
hiện(kiểu(tuổi_chữ), kiểu(tuổi_số))
```

## 3. Phép toán & Nội suy chuỗi `"{biến}"`

Bamboo Script hỗ trợ `+`, `-`, `*`, `/` (chia thực), `//` (chia lấy nguyên), `%` (chia lấy dư), `**` (lũy thừa).

Khi ghép chữ với số, Bamboo Script không cho dùng `"Điểm: " + 10` để tránh nhầm lẫn. Thay vào đó, hãy dùng **nội suy chuỗi** `"{...}"` cực kỳ tiện lợi:

```bamboo
số_kẹo = 12
số_bạn = 5
mỗi_bạn = số_kẹo // số_bạn
còn_dư = số_kẹo % số_bạn
hiện("Mỗi bạn được {mỗi_bạn} cái kẹo, còn dư {còn_dư} cái.")
```
