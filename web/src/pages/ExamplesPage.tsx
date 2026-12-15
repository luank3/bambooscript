import { Play, Sparkles } from "lucide-react";
import { EXAMPLES, type ExampleEntry } from "../examples/examplesData";
import { highlightBambooCode } from "../editor/bambooHighlight";

interface ExamplesPageProps {
  onOpenInPlayground: (code: string, slug?: string) => void;
}

const EXAMPLE_META: Record<string, { group: string; desc: string }> = {
  "01_xin_chao": {
    group: "Khởi đầu",
    desc: "Làm quen biến và nội suy chuỗi tiếng Việt tự nhiên.",
  },
  "02_may_tinh_bo_tui": {
    group: "Khởi đầu",
    desc: "Xây dựng hàm tính cộng, trừ, nhân, chia với rẽ nhánh.",
  },
  "03_nam_nhuan": {
    group: "Khởi đầu",
    desc: "Kiểm tra năm nhuận bằng toán tử logic và chia lấy dư.",
  },
  "04_bong_hoa_6_canh": {
    group: "Bút Vẽ nghệ thuật",
    desc: "Kết hợp vòng lặp lồng nhau để vẽ bông hoa hình học.",
  },
  "05_ngoi_sao_5_canh": {
    group: "Bút Vẽ nghệ thuật",
    desc: "Dùng BútVẽ và góc quay 144° tạo ngôi sao 5 cánh vàng rực.",
  },
  "06_xoan_oc_cau_vong": {
    group: "Bút Vẽ nghệ thuật",
    desc: "Đổi màu liên tục theo bảng màu tiếng Việt tạo đường xoắn ốc.",
  },
  "07_gieo_xuc_xac": {
    group: "Toán & Biểu Đồ",
    desc: "Mô phỏng 60 lần gieo xúc xắc và vẽ biểu đồ cột tần suất.",
  },
  "08_do_thi_parabol": {
    group: "Toán & Biểu Đồ",
    desc: "Lấy mẫu và vẽ đồ thị hàm số parabol y = x² - 4.",
  },
  "09_thong_ke_diem_thi": {
    group: "Toán & Biểu Đồ",
    desc: "Tính điểm cao nhất, thấp nhất, trung bình, trung vị và vẽ cột.",
  },
  "10_quan_ly_hoc_sinh_oop": {
    group: "Trò chơi & OOP",
    desc: "Minh họa lớp HọcSinh và HọcSinhGiỏi dùng kế_thừa().",
  },
  "11_giai_dieu_vui": {
    group: "Trò chơi & OOP",
    desc: "Phát giai điệu piano bằng thư viện ÂmThanh (Web Audio API).",
  },
  "12_game_hung_sao": {
    group: "Trò chơi & OOP",
    desc: "Mini-game Hứng Sao kết hợp TròChơi 2D và hiệu ứng ÂmThanh.",
  },
};

const GROUPS = [
  "Khởi đầu",
  "Bút Vẽ nghệ thuật",
  "Toán & Biểu Đồ",
  "Trò chơi & OOP",
];

export function ExamplesPage({ onOpenInPlayground }: ExamplesPageProps) {
  const grouped = GROUPS.map((group) => ({
    group,
    items: EXAMPLES.filter(
      (ex) => (EXAMPLE_META[ex.id]?.group ?? "Khởi đầu") === group,
    ),
  }));

  return (
    <div className="flex-1 min-w-0 max-w-full overflow-y-auto bg-emerald-50/30 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-8 min-w-0">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Kho Ví dụ mẫu Bamboo Script
            </h2>
            <p className="text-xs text-slate-600">
              10 chương trình mẫu chạy được ngay — bấm &ldquo;Chạy thử trong Playground&rdquo; để khám phá và chỉnh sửa.
            </p>
          </div>
        </div>

        {grouped.map(({ group, items }) => (
          <section key={group} className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-800 border-b border-emerald-200 pb-1.5">
              {group}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((ex: ExampleEntry) => {
                const meta = EXAMPLE_META[ex.id];
                return (
                  <div
                    key={ex.id}
                    className="flex min-w-0 flex-col justify-between rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs hover:shadow-md transition"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-bold text-slate-800 text-sm truncate">
                          {ex.label}
                        </h4>
                        <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                          .bs
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                        {meta?.desc}
                      </p>
                      <pre className="mt-3 max-h-28 overflow-x-auto overflow-y-hidden rounded-xl bg-slate-900 p-3 font-mono text-[11px] text-slate-100">
                        {highlightBambooCode(ex.code)}
                      </pre>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenInPlayground(ex.code, ex.id)}
                      className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer transition"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Chạy thử trong Playground
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
