import { AlertTriangle, Lightbulb, Terminal } from "lucide-react";
import type { BambooError, RunStats } from "../types/bamboo";

interface ConsolePaneProps {
  stdout: string[];
  error: BambooError | null;
  stats: RunStats | null;
  inputsText: string;
  onInputsChange: (next: string) => void;
  hasRun: boolean;
}

export function ConsolePane({
  stdout,
  error,
  stats,
  inputsText,
  onInputsChange,
  hasRun,
}: ConsolePaneProps) {
  return (
    <div className="flex h-full min-w-0 max-w-full flex-col gap-3 p-3 sm:p-4 overflow-y-auto">
      {/* Ô nhập trước dữ liệu cho hàm nhập() */}
      <div className="min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
        <label className="mb-1.5 block text-xs font-semibold text-emerald-900">
          Dữ liệu đầu vào cho <code className="rounded bg-emerald-100 px-1">nhập()</code> (mỗi dòng 1 lần nhập):
        </label>
        <textarea
          rows={2}
          value={inputsText}
          onChange={(e) => onInputsChange(e.target.value)}
          placeholder={"Ví dụ:\nAn\n12"}
          className="w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
        />
      </div>

      {/* Khu vực kết quả stdout */}
      <div className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-900 p-3 sm:p-4 font-mono text-xs sm:text-sm text-emerald-100 overflow-auto min-h-[160px]">
        {!hasRun ? (
          <div className="flex h-full items-center justify-center text-slate-400 text-xs gap-2">
            <Terminal className="h-4 w-4" />
            <span>Bấm nút &ldquo;Chạy chương trình&rdquo; để xem kết quả tại đây.</span>
          </div>
        ) : stdout.length === 0 && !error ? (
          <div className="text-slate-400 text-xs italic">
            (Chương trình chạy xong, không có nội dung in ra console)
          </div>
        ) : (
          <div className="space-y-1">
            {stdout.map((line, idx) => (
              <div key={idx} className="whitespace-pre-wrap break-words leading-relaxed">
                {line}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Thẻ thông báo lỗi tiếng Việt thân thiện */}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 shadow-sm">
          <div className="flex items-center gap-2 font-semibold text-rose-700">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {error.loai_loi} (dòng {error.dong}, cột {error.cot})
            </span>
          </div>
          <p className="mt-1.5 text-rose-900">{error.thong_bao}</p>
          {error.goi_y && (
            <div className="mt-2.5 flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
              <Lightbulb className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <span>
                <strong>Gợi ý:</strong> {error.goi_y}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Thống kê thực thi */}
      {stats && hasRun && (
        <div className="flex items-center justify-between text-xs text-slate-500 px-1">
          <span>Số bước thực thi: {stats.steps.toLocaleString("vi-VN")}</span>
          <span>Thời gian: {stats.duration_ms.toFixed(2)} ms</span>
        </div>
      )}
    </div>
  );
}
