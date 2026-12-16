import {
  autocompletion,
  type Completion,
  type CompletionContext,
  type CompletionResult,
} from "@codemirror/autocomplete";

/** Chuẩn hóa tiếng Việt về không dấu để học sinh gõ không dấu vẫn gợi ý đúng từ có dấu. */
export function stripDiacritics(input: string): string {
  return input
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

interface BambooCompletionItem {
  label: string;
  type: Completion["type"];
  detail: string;
  apply?: string;
}

const ITEMS: BambooCompletionItem[] = [
  // Từ khóa
  { label: "nếu", type: "keyword", detail: "Rẽ nhánh điều kiện (if)", apply: "nếu " },
  { label: "hoặc_nếu", type: "keyword", detail: "Nhánh điều kiện phụ (elif)", apply: "hoặc_nếu " },
  { label: "không_thì", type: "keyword", detail: "Nhánh mặc định (else)", apply: "không_thì:\n    " },
  { label: "lặp", type: "keyword", detail: "Lặp N lần", apply: "lặp 4 lần:\n    " },
  { label: "khi", type: "keyword", detail: "Vòng lặp điều kiện (while)", apply: "khi " },
  { label: "mỗi", type: "keyword", detail: "Duyệt danh sách (for ... in ...)", apply: "mỗi x trong " },
  { label: "trong", type: "keyword", detail: "Kiểm tra phần tử thuộc tập hợp" },
  { label: "dừng", type: "keyword", detail: "Thoát vòng lặp (break)" },
  { label: "bỏ_qua", type: "keyword", detail: "Bỏ qua lượt lặp (continue)" },
  { label: "hàm", type: "keyword", detail: "Định nghĩa hàm (def)", apply: "hàm " },
  { label: "trả_về", type: "keyword", detail: "Trả giá trị về (return)", apply: "trả_về " },
  { label: "lớp", type: "keyword", detail: "Định nghĩa lớp OOP (class)", apply: "lớp " },
  { label: "khởi_tạo", type: "keyword", detail: "Hàm khởi tạo đối tượng (__init__)" },
  { label: "đối_tượng", type: "keyword", detail: "Tham chiếu chính đối tượng (self)" },
  { label: "kế_thừa()", type: "function", detail: "Gọi lớp cha (super())" },
  { label: "sử_dụng", type: "keyword", detail: "Nạp thư viện (import)", apply: "sử_dụng " },
  { label: "từ", type: "keyword", detail: "Nạp thành phần từ thư viện (from ... import ...)" },
  { label: "thử", type: "keyword", detail: "Khối thử bắt lỗi (try)", apply: "thử:\n    " },
  { label: "nếu_lỗi", type: "keyword", detail: "Xử lý khi có lỗi (except)", apply: "nếu_lỗi:\n    " },
  { label: "đúng", type: "constant", detail: "Giá trị logic True" },
  { label: "sai", type: "constant", detail: "Giá trị logic False" },
  { label: "rỗng", type: "constant", detail: "Giá trị rỗng None" },
  { label: "và", type: "keyword", detail: "Toán tử logic AND" },
  { label: "hoặc", type: "keyword", detail: "Toán tử logic OR" },
  { label: "không", type: "keyword", detail: "Phủ định logic NOT" },

  // Hàm toàn cục
  { label: "hiện", type: "function", detail: "In ra màn hình console", apply: "hiện(" },
  { label: "nhập", type: "function", detail: "Đọc dữ liệu từ người dùng", apply: "nhập(" },
  { label: "số_nguyên", type: "function", detail: "Ép kiểu sang số nguyên", apply: "số_nguyên(" },
  { label: "số_thực", type: "function", detail: "Ép kiểu sang số thực", apply: "số_thực(" },
  { label: "chuỗi", type: "function", detail: "Ép kiểu sang chuỗi", apply: "chuỗi(" },
  { label: "logic", type: "function", detail: "Ép kiểu sang đúng/sai", apply: "logic(" },
  { label: "độ_dài", type: "function", detail: "Đo độ dài chuỗi/danh sách/từ điển", apply: "độ_dài(" },
  { label: "dãy_số", type: "function", detail: "Tạo dãy số nguyên (range)", apply: "dãy_số(" },
  { label: "ngẫu_nhiên", type: "function", detail: "Số nguyên ngẫu nhiên [a, b]", apply: "ngẫu_nhiên(" },
  { label: "tổng", type: "function", detail: "Tính tổng danh sách số", apply: "tổng(" },
  { label: "lớn_nhất", type: "function", detail: "Giá trị lớn nhất", apply: "lớn_nhất(" },
  { label: "nhỏ_nhất", type: "function", detail: "Giá trị nhỏ nhất", apply: "nhỏ_nhất(" },
  { label: "kiểu", type: "function", detail: "Trả về tên kiểu dữ liệu", apply: "kiểu(" },

  // Thư viện chuẩn
  { label: "bút_vẽ", type: "namespace", detail: "Thư viện đồ họa rùa 2D" },
  { label: "bút_vẽ.đi", type: "method", detail: "Đi thẳng d bước", apply: "bút_vẽ.đi(" },
  { label: "bút_vẽ.lùi", type: "method", detail: "Đi lùi d bước", apply: "bút_vẽ.lùi(" },
  { label: "bút_vẽ.trái", type: "method", detail: "Quay trái góc độ", apply: "bút_vẽ.trái(" },
  { label: "bút_vẽ.phải", type: "method", detail: "Quay phải góc độ", apply: "bút_vẽ.phải(" },
  { label: "bút_vẽ.tròn", type: "method", detail: "Vẽ hình tròn bán kính r", apply: "bút_vẽ.tròn(" },
  { label: "bút_vẽ.màu", type: "method", detail: "Đổi màu nét vẽ", apply: "bút_vẽ.màu(\"" },
  { label: "bút_vẽ.nét", type: "method", detail: "Đổi độ dày nét vẽ", apply: "bút_vẽ.nét(" },
  { label: "bút_vẽ.nhấc", type: "method", detail: "Nhấc bút lên", apply: "bút_vẽ.nhấc()" },
  { label: "bút_vẽ.hạ", type: "method", detail: "Hạ bút xuống", apply: "bút_vẽ.hạ()" },
  { label: "toán", type: "namespace", detail: "Thư viện Toán học & Thống kê" },
  { label: "toán.căn", type: "method", detail: "Căn bậc hai", apply: "toán.căn(" },
  { label: "toán.trung_bình", type: "method", detail: "Trung bình cộng danh sách", apply: "toán.trung_bình(" },
  { label: "toán.làm_tròn", type: "method", detail: "Làm tròn số", apply: "toán.làm_tròn(" },
  { label: "biểu_đồ", type: "namespace", detail: "Thư viện vẽ biểu đồ" },
  { label: "biểu_đồ.vẽ_cột", type: "method", detail: "Vẽ biểu đồ cột", apply: "biểu_đồ.vẽ_cột(" },
  { label: "biểu_đồ.vẽ_đường", type: "method", detail: "Vẽ biểu đồ đường", apply: "biểu_đồ.vẽ_đường(" },
  { label: "biểu_đồ.vẽ_tròn", type: "method", detail: "Vẽ biểu đồ tròn", apply: "biểu_đồ.vẽ_tròn(" },
  { label: "biểu_đồ.vẽ_hàm", type: "method", detail: "Vẽ đồ thị hàm số", apply: "biểu_đồ.vẽ_hàm(" },
  { label: "âm_thanh", type: "namespace", detail: "Thư viện phát nhạc & hiệu ứng Web Audio" },
  { label: "âm_thanh.nhạc_cụ", type: "method", detail: "Chọn nhạc cụ (piano, sin, vuông...)", apply: "âm_thanh.nhạc_cụ(\"" },
  { label: "âm_thanh.phát_nốt", type: "method", detail: "Phát nốt nhạc (C4, D4, A4...)", apply: "âm_thanh.phát_nốt(\"" },
  { label: "âm_thanh.phát_tần_số", type: "method", detail: "Phát âm thanh theo Hz", apply: "âm_thanh.phát_tần_số(" },
  { label: "âm_thanh.nghỉ", type: "method", detail: "Nghỉ theo giây", apply: "âm_thanh.nghỉ(" },
  { label: "âm_thanh.hiệu_ứng", type: "method", detail: "Hiệu ứng game (ăn_điểm, nhảy, thắng, thua)", apply: "âm_thanh.hiệu_ứng(\"" },
  { label: "trò_chơi", type: "namespace", detail: "Thư viện làm mini-game 2D" },
  { label: "trò_chơi.tạo_màn_hình", type: "method", detail: "Tạo màn hình game 2D", apply: "trò_chơi.tạo_màn_hình(" },
  { label: "trò_chơi.tạo_nhân_vật", type: "method", detail: "Tạo nhân vật (sprite)", apply: "trò_chơi.tạo_nhân_vật(\"" },
  { label: "trò_chơi.phím_đang_bấm", type: "method", detail: "Kiểm tra phím trái/phải/lên/xuống/cách", apply: "trò_chơi.phím_đang_bấm(\"" },
  { label: "trò_chơi.va_chạm", type: "method", detail: "Kiểm tra va chạm AABB giữa 2 nhân vật", apply: "trò_chơi.va_chạm(" },
  { label: "trò_chơi.điểm", type: "method", detail: "Cập nhật điểm số game", apply: "trò_chơi.điểm(" },
  { label: "trò_chơi.hiện_chữ", type: "method", detail: "Vẽ chữ lên màn hình game", apply: "trò_chơi.hiện_chữ(" },
  { label: "trò_chơi.kết_thúc", type: "method", detail: "Kết thúc game và hiện thông báo", apply: "trò_chơi.kết_thúc(\"" },
  { label: "trò_chơi.vòng_lặp", type: "method", detail: "Đăng ký hàm cập nhật mỗi khung hình", apply: "trò_chơi.vòng_lặp(" },
];

function bambooCompletionSource(context: CompletionContext): CompletionResult | null {
  const word = context.matchBefore(/[\p{L}\p{N}_.]+/u);
  if (!word || (word.from === word.to && !context.explicit)) {
    return null;
  }

  const queryNorm = stripDiacritics(word.text);
  const options: Completion[] = ITEMS.filter((item) =>
    stripDiacritics(item.label).includes(queryNorm),
  ).map((item) => ({
    label: item.label,
    type: item.type,
    detail: item.detail,
    apply: item.apply ?? item.label,
  }));

  if (options.length === 0) return null;

  return {
    from: word.from,
    options,
    filter: false,
  };
}

export const bambooAutocomplete = autocompletion({
  override: [bambooCompletionSource],
  activateOnTyping: true,
});
