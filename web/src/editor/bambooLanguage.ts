import { StreamLanguage, type StringStream } from "@codemirror/language";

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

const ATOMS = new Set(["đúng", "sai", "rỗng", "đối_tượng", "khởi_tạo", "kế_thừa"]);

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

interface BambooState {
  inString: '"' | "'" | null;
}

export const bambooLanguage = StreamLanguage.define<BambooState>({
  name: "bamboo",
  startState(): BambooState {
    return { inString: null };
  },
  token(stream: StringStream, state: BambooState): string | null {
    if (state.inString) {
      while (!stream.eol()) {
        const ch = stream.next();
        if (ch === "\\") {
          stream.next();
        } else if (ch === state.inString) {
          state.inString = null;
          return "string";
        }
      }
      return "string";
    }

    if (stream.eatSpace()) return null;

    if (stream.peek() === "#") {
      stream.skipToEnd();
      return "comment";
    }

    const quote = stream.peek();
    if (quote === '"' || quote === "'") {
      stream.next();
      state.inString = quote;
      while (!stream.eol()) {
        const ch = stream.next();
        if (ch === "\\") {
          stream.next();
        } else if (ch === quote) {
          state.inString = null;
          break;
        }
      }
      return "string";
    }

    if (stream.match(/^[0-9][0-9_]*(\.[0-9_]+)?([eE][+-]?[0-9_]+)?/)) {
      return "number";
    }

    if (stream.match(/^(\*\*|\/\/=?|[+\-*/=<>!]=?|[%])/)) {
      return "operator";
    }

    if (stream.match(/^[()[\]{},.:]/)) {
      return "punctuation";
    }

    if (stream.match(/^[\p{L}_][\p{L}\p{N}_]*/u)) {
      const word = stream.current();
      if (KEYWORDS.has(word)) return "keyword";
      if (ATOMS.has(word)) return "atom";
      if (BUILTINS.has(word)) return "typeName";
      return "variableName";
    }

    stream.next();
    return null;
  },
});
