export interface ExampleEntry {
  id: string;
  label: string;
  code: string;
}

const rawModules = import.meta.glob("../../../content/examples/*.bs", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const LABELS: Record<string, string> = {
  "01_xin_chao": "01. Xin chào (Khởi đầu)",
  "02_may_tinh_bo_tui": "02. Máy tính bỏ túi",
  "03_nam_nhuan": "03. Kiểm tra năm nhuận",
  "04_bong_hoa_6_canh": "04. Bông hoa 6 cánh (BútVẽ)",
  "05_ngoi_sao_5_canh": "05. Ngôi sao 5 cánh (BútVẽ)",
  "06_xoan_oc_cau_vong": "06. Xoắn ốc cầu vồng (BútVẽ)",
  "07_gieo_xuc_xac": "07. Gieo xúc xắc (BiểuĐồ)",
  "08_do_thi_parabol": "08. Đồ thị parabol (BiểuĐồ)",
  "09_thong_ke_diem_thi": "09. Thống kê điểm thi",
  "10_quan_ly_hoc_sinh_oop": "10. Quản lý HọcSinh (OOP)",
  "11_giai_dieu_vui": "11. Giai điệu vui (ÂmThanh)",
  "12_game_hung_sao": "12. Game Hứng Sao (TròChơi)",
};

export const EXAMPLES: ExampleEntry[] = Object.entries(rawModules)
  .map(([path, code]) => {
    const file = path.split("/").pop()?.replace(/\.bs$/, "") ?? path;
    return {
      id: file,
      label: LABELS[file] ?? file,
      code,
    };
  })
  .sort((a, b) => a.id.localeCompare(b.id));
