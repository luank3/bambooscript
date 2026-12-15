# Ví dụ 3: Kiểm tra năm nhuận (Khởi đầu)
hàm là_năm_nhuận(năm):
    nếu (năm % 400 == 0) hoặc (năm % 4 == 0 và năm % 100 != 0):
        trả_về đúng
    trả_về sai

các_năm = [2000, 2024, 2100, 2026]
mỗi năm trong các_năm:
    nếu là_năm_nhuận(năm):
        hiện("Năm {năm} là năm nhuận")
    không_thì:
        hiện("Năm {năm} không phải năm nhuận")
