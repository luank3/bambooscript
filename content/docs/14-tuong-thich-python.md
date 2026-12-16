# Chương 14: Tương thích với Python 3 & Giới hạn hiện tại

Bamboo Script được thiết kế để **đồng bộ tư duy và cú pháp nền tảng với Python 3** (chuẩn Tin học GDPT 2018), giúp học sinh tiểu học – THPT làm quen bằng tiếng Việt thuần túy trước khi chuyển tiếp mượt mà sang Python thật.

Dưới đây là bảng đối chiếu minh bạch những gì **đã hỗ trợ tương đương Python 3** và những tính năng **chưa hỗ trợ** ở phiên bản hiện tại.

## Bảng 1: Đã hỗ trợ tương đương Python 3

| Nhóm tính năng | Trong Bamboo Script | Tương đương Python 3 |
|---|---|---|
| Cấu trúc khối lệnh | Thụt đầu dòng 4 dấu cách (`INDENT` / `DEDENT`), kết thúc dòng tiêu đề bằng `:` | Giống hệt Python 3 |
| Chỉ số phần tử | Danh sách và chuỗi đánh số từ `0`, hỗ trợ chỉ số âm (`ds[-1]`) và cắt lát (`ds[1:3]`) | Giống hệt Python 3 |
| Biến & Kiểu dữ liệu | `SốNguyên`, `SốThực`, `Chuỗi`, `Logic` (`đúng`/`sai`), `Rỗng` (`rỗng`), kiểm kiểu chặt | `int`, `float`, `str`, `bool`, `None` |
| Nội suy chuỗi | `"Xin chào {tên}, điểm {điểm + 1}"` (thoát ngoặc bằng `{{` và `}}`) | `f"Xin chào {ten}, diem {diem + 1}"` |
| Rẽ nhánh & Vòng lặp | `nếu` / `hoặc_nếu` / `không_thì`, `khi`, `mỗi ... trong ...`, `dừng`, `bỏ_qua` | `if` / `elif` / `else`, `while`, `for ... in ...`, `break`, `continue` |
| Hàm | `hàm`, `trả_về`, tham số mặc định, `*args`, tham số từ khóa, đệ quy & closure | `def`, `return`, default args, `*args`, kwargs, recursion |
| Lập trình hướng đối tượng | `lớp`, `khởi_tạo`, `chính_mình`, kế thừa đơn `lớp Con(Cha):` và `kế_thừa()` | `class`, `__init__`, `self`, `super()` |
| Xử lý ngoại lệ | `thử:` / `nếu_lỗi:` (hoặc `nếu_lỗi e:`) | `try:` / `except:` (hoặc `except Exception as e:`) |
| Cấu trúc dữ liệu | `DanhSách` (`[...]`), `TừĐiển` (`{...}`), `Chuỗi` cùng đầy đủ phương thức | `list`, `dict`, `str` |
| Chuyển mã tự động | Chế độ **Xem mã Python** trên Playground và lệnh `bamboo to-py` trong CLI | Sinh mã Python 3 chuẩn xác cho các cấu trúc trên |

## Bảng 2: Chưa hỗ trợ (và lý do sư phạm / kỹ thuật)

| Tính năng Python 3 | Trạng thái | Lý do sư phạm / kỹ thuật |
|---|---|---|
| `async` / `await` (bất đồng bộ) | Chưa hỗ trợ | Nằm ngoài chương trình phổ thông cơ bản; trình thông dịch chạy đồng bộ an toàn trong Web Worker với bộ giới hạn bước. |
| `yield` (Generator / Iterator lười) | Chưa hỗ trợ | Tập trung vào vòng lặp `mỗi`/`khi` và hàm `trả_về` danh sách để học sinh lớp 5–10 dễ theo dõi từng bước. |
| `match` / `case` (Pattern Matching) | Chưa hỗ trợ | Có thể thay thế trực quan hơn bằng chuỗi `nếu` / `hoặc_nếu` / `không_thì`. |
| Decorator (`@decorator`) | Chưa hỗ trợ | Khái niệm hàm bậc cao nâng cao, dễ gây rối cho người mới bắt đầu. |
| List / Dict Comprehension (`[x*x for x in ds]`) | Chưa hỗ trợ | Khuyến khích học sinh viết rõ vòng lặp `mỗi` và `.thêm()` để hiểu bản chất từng bước lặp. |
| Đa kế thừa (Multiple Inheritance) | Chưa hỗ trợ | Chỉ hỗ trợ đơn kế thừa (`kế_thừa()`) nhằm tránh phức tạp MRO (C3 linearization) ở bậc phổ thông. |
| `with` (Context Manager) | Chưa hỗ trợ | Chạy trong sandbox trình duyệt không đọc/ghi tệp hệ thống trực tiếp. |
| Cài thư viện `pip` ngoài trình duyệt | Chưa hỗ trợ | Môi trường WASM chạy 100% client-side, tích hợp sẵn `bút_vẽ`, `toán`, `biểu_đồ`, `âm_thanh`, `trò_chơi` không cần cài đặt. |

## Ví dụ chuyển đổi tương đương sang Python 3

Hãy thử chạy đoạn mã dưới đây và bật công tắc **Xem mã Python** trên Playground để quan sát mã Python 3 sinh ra song song:

```bamboo
hàm tính_tổng_bình_phương(n, bắt_đầu=1):
    tổng_kq = 0
    mỗi i trong dãy_số(bắt_đầu, n + 1):
        tổng_kq += i ** 2
    trả_về tổng_kq

kết_quả = tính_tổng_bình_phương(5)
hiện("Tổng bình phương từ 1 đến 5 là: {kết_quả}")
```

> **Ghi chú:** Khi học sinh đã thành thạo tư duy biến, vòng lặp, hàm, danh sách, từ điển và OOP trên Bamboo Script, việc chuyển sang viết code Python 3 thực tế gần như chỉ là đổi tên từ khóa sang tiếng Anh. Ngoài tên chuẩn mới (`bút_vẽ`, `toán`, `biểu_đồ`, `âm_thanh`, `trò_chơi`), các tên viết hoa cũ (`BútVẽ`, `Toán`, `BiểuĐồ`, `ÂmThanh`, `TròChơi`) vẫn chạy bình thường để tương thích ngược.
