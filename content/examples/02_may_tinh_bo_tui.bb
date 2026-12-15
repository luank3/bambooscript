# Ví dụ 2: Máy tính bỏ túi (Khởi đầu)
hàm tính_toán(a, b, phép_tính):
    nếu phép_tính == "+":
        trả_về a + b
    hoặc_nếu phép_tính == "-":
        trả_về a - b
    hoặc_nếu phép_tính == "*":
        trả_về a * b
    hoặc_nếu phép_tính == "/":
        nếu b == 0:
            trả_về "Không thể chia cho 0"
        trả_về a / b
    không_thì:
        trả_về "Phép tính không hợp lệ"

hiện("15 + 7 = {tính_toán(15, 7, '+')}")
hiện("15 - 7 = {tính_toán(15, 7, '-')}")
hiện("15 * 7 = {tính_toán(15, 7, '*')}")
hiện("20 / 4 = {tính_toán(20, 4, '/')}")
