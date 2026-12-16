import type { ReactNode } from "react";

const KEYWORDS = new Set([
  "và",
  "hoặc",
  "không",
  "trong",
  "nếu",
  "hoặc_nếu",
  "không_thì",
  "lặp",
  "lần",
  "khi",
  "mỗi",
  "dừng",
  "bỏ_qua",
  "trả_về",
  "hàm",
  "lớp",
  "sử_dụng",
  "từ",
  "thử",
  "nếu_lỗi",
]);

const ATOMS = new Set([
  "đúng",
  "sai",
  "rỗng",
  "đối_tượng",
  "khởi_tạo",
  "kế_thừa",
]);

const BUILTINS = new Set([
  "hiện",
  "nhập",
  "số_nguyên",
  "số_thực",
  "chuỗi",
  "logic",
  "độ_dài",
  "dãy_số",
  "ngẫu_nhiên",
  "tổng",
  "lớn_nhất",
  "nhỏ_nhất",
  "kiểu",
  "bút_vẽ",
  "toán",
  "biểu_đồ",
  "âm_thanh",
  "trò_chơi",
  "BútVẽ",
  "Toán",
  "BiểuĐồ",
  "ÂmThanh",
  "TròChơi",
]);

const OPERATOR_RE = /^(\*\*|\/\/=?|[+\-*/=<>!]=?|[%])$/;
const PUNCT_RE = /^[()[\]{},.:]$/;

/** Tô màu cú pháp độ tương phản cao cho khối mã Bamboo Script trên nền tối (#0f172a). */
export function highlightBambooCode(code: string): ReactNode[] {
  const lines = code.split(/\r?\n/);
  const tokenRegex =
    /(#.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b[0-9][0-9_]*(?:\.[0-9_]+)?\b|\*\*|\/\/=?|[+\-*/=<>!]=?|[%]|[()[\]{},.:]|[\p{L}_][\p{L}\p{N}_]*)/gu;

  return lines.map((line, lineIdx) => {
    const parts: ReactNode[] = [];
    let lastIndex = 0;

    for (const match of line.matchAll(tokenRegex)) {
      const idx = match.index ?? 0;
      if (idx > lastIndex) {
        parts.push(
          <span key={`${lineIdx}-ws-${lastIndex}`} className="text-slate-100">
            {line.slice(lastIndex, idx)}
          </span>,
        );
      }

      const tok = match[0];
      let cls = "text-slate-100";
      if (tok.startsWith("#")) {
        cls = "text-slate-400 italic";
      } else if (tok.startsWith('"') || tok.startsWith("'")) {
        cls = "text-amber-300";
      } else if (/^[0-9]/.test(tok)) {
        cls = "text-orange-300";
      } else if (OPERATOR_RE.test(tok)) {
        cls = "text-pink-300";
      } else if (PUNCT_RE.test(tok)) {
        cls = "text-slate-300";
      } else if (KEYWORDS.has(tok)) {
        cls = "text-emerald-300 font-semibold";
      } else if (ATOMS.has(tok)) {
        cls = "text-violet-300 font-semibold";
      } else if (BUILTINS.has(tok)) {
        cls = "text-sky-300";
      }

      parts.push(
        <span key={`${lineIdx}-${idx}`} className={cls}>
          {tok}
        </span>,
      );
      lastIndex = idx + tok.length;
    }

    if (lastIndex < line.length) {
      parts.push(
        <span key={`${lineIdx}-tail`} className="text-slate-100">
          {line.slice(lastIndex)}
        </span>,
      );
    }

    return (
      <div key={lineIdx} className="min-h-[1.35em]">
        {parts.length > 0 ? parts : " "}
      </div>
    );
  });
}
