# Chương 4: Vòng lặp lặp, khi, mỗi ... trong ...

Vòng lặp giúp thực hiện một khối lệnh nhiều lần mà không phải viết lặp lại.

## 1. Lặp cố định: `lặp N lần:`

Phù hợp khi biết trước số lần lặp (tương đương `for _ in range(N):` trong Python).

```bamboo
# Lặp lại đúng 4 lần
lặp 4 lần:
    hiện("Chăm ngoan, học giỏi!")
```

## 2. Duyệt tập hợp: `mỗi x trong ds:`

Dùng để duyệt từng phần tử trong `DanhSách`, từng ký tự trong `Chuỗi`, từng khóa trong `TừĐiển`, hoặc một `dãy_số(...)`.

```bamboo
tổng_chẵn = 0

# dãy_số(2, 11, 2) tạo ra [2, 4, 6, 8, 10]
mỗi số trong dãy_số(2, 11, 2):
    tổng_chẵn += số

hiện("Tổng các số chẵn từ 2 đến 10 là: {tổng_chẵn}")
```

## 3. Vòng lặp điều kiện `khi`, `dừng` và `bỏ_qua`

| Từ khóa | Tác dụng | Python |
| :--- | :--- | :--- |
| `khi <đk>:` | Lặp khi điều kiện còn `đúng` | `while <cond>:` |
| `dừng` | Thoát khỏi vòng lặp ngay lập tức | `break` |
| `bỏ_qua` | Bỏ qua phần còn lại của lượt hiện tại, sang lượt sau | `continue` |

```bamboo
đếm = 0

khi đếm < 10:
    đếm += 1
    nếu đếm % 2 == 0:
        bỏ_qua          # Bỏ qua số chẵn
    nếu đếm > 7:
        dừng            # Dừng hẳn khi vượt quá 7
    hiện("Số lẻ:", đếm)
```

> **Lưu ý an toàn:** Để tránh vòng lặp vô hạn làm treo trình duyệt (ví dụ quên tăng biến `đếm` trong `khi`), Bamboo Script giới hạn tối đa **100.000 bước** thực thi và sẽ báo `LỗiVượtGiớiHạnBước`.
