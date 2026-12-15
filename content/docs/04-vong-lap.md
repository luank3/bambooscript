# Chương 4: Vòng lặp `lặp`, `khi`, `mỗi ... trong ...`

## 1. Lặp một số lần xác định: `lặp N lần:`

Rất tiện lợi khi bạn muốn lặp lại một hành động đúng `N` lần.

```bamboo
lặp 4 lần:
    hiện("Cố lên!")
```

## 2. Vòng lặp `mỗi ... trong ...:` và `dãy_số`

Dùng để duyệt từng phần tử trong danh sách, chuỗi hoặc `dãy_số(bắt_đầu, kết_thúc, bước)`.

```bamboo
tổng_chẵn = 0
mỗi số trong dãy_số(2, 11, 2):
    tổng_chẵn += số
hiện("Tổng các số chẵn từ 2 đến 10 là {tổng_chẵn}")
```

## 3. Vòng lặp điều kiện `khi`, `dừng` và `bỏ_qua`

- `dừng`: Thoát ngay khỏi vòng lặp.
- `bỏ_qua`: Bỏ qua phần còn lại của lượt hiện tại để sang lượt tiếp theo.

```bamboo
đếm = 0
khi đếm < 10:
    đếm += 1
    nếu đếm % 2 == 0:
        bỏ_qua
    nếu đếm > 7:
        dừng
    hiện(đếm)
```
