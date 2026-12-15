export interface BambooError {
  loai_loi: string;
  dong: number;
  cot: number;
  thong_bao: string;
  goi_y: string | null;
}

export type DrawCommand =
  | { type: "color"; value: string }
  | {
      type: "line";
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      width: number;
      color: string;
    }
  | {
      type: "circle";
      x: number;
      y: number;
      radius: number;
      width: number;
      color: string;
    }
  | { type: "fill"; color: string }
  | { type: "clear" };

export interface ChartSpec {
  kind: "bar" | "line" | "pie" | "function";
  title: string;
  labels: string[];
  values: number[];
}

export interface RunStats {
  steps: number;
  duration_ms: number;
}

export interface RunResult {
  ok: boolean;
  stdout: string[];
  draw_commands: DrawCommand[];
  charts: ChartSpec[];
  python_code: string | null;
  error: BambooError | null;
  stats: RunStats;
}

export interface TranspileResult {
  ok: boolean;
  python_code: string | null;
  error: BambooError | null;
}

export interface SyntaxDiagnostic {
  line: number;
  col: number;
  severity: "error";
  loai_loi: string;
  message: string;
  hint: string | null;
}

export interface CheckSyntaxResult {
  ok: boolean;
  diagnostics: SyntaxDiagnostic[];
}
