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

export type SoundCommand =
  | { type: "tone"; instrument: string; freq: number; duration: number }
  | { type: "rest"; duration: number }
  | { type: "effect"; name: string };

export interface GameSprite {
  id: number;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  icon: string;
  hidden: boolean;
}

export interface GameText {
  text: string;
  x: number;
  y: number;
  color: string;
}

export interface GameSnapshot {
  width: number;
  height: number;
  background: string;
  sprites: GameSprite[];
  texts: GameText[];
  score: number;
  game_over: boolean;
  message: string;
  sounds: SoundCommand[];
  stdout: string[];
  error: BambooError | null;
}

export interface RunResult {
  ok: boolean;
  stdout: string[];
  draw_commands: DrawCommand[];
  charts: ChartSpec[];
  sounds: SoundCommand[];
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

export interface TraceVar {
  name: string;
  value: string;
  type_name: string;
}

export interface TraceFrame {
  step: number;
  line: number;
  finished: boolean;
  call_stack: string[];
  variables: TraceVar[];
  stdout_count: number;
  draw_count: number;
}

export type SessionStatus = "completed" | "waiting_input" | "error";

export interface SessionResult {
  status: SessionStatus;
  input_prompt: string | null;
  input_line: number | null;
  stdout: string[];
  draw_commands: DrawCommand[];
  charts: ChartSpec[];
  sounds: SoundCommand[];
  trace: TraceFrame[];
  python_code: string | null;
  error: BambooError | null;
  stats: RunStats;
}
