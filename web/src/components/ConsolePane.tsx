import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  CornerDownLeft,
  Lightbulb,
  Terminal,
} from "lucide-react";
import type { BambooError, RunStats } from "../types/bamboo";

interface ConsolePaneProps {
  stdout: string[];
  error: BambooError | null;
  stats: RunStats | null;
  inputsText: string;
  onInputsChange: (next: string) => void;
  hasRun: boolean;
  waitingPrompt?: string | null;
  onSubmitInteractiveInput?: (answer: string) => void;
}

export function ConsolePane({
  stdout,
  error,
  stats,
  inputsText,
  onInputsChange,
  hasRun,
  waitingPrompt = null,
  onSubmitInteractiveInput,
}: ConsolePaneProps) {
  const [showPresetInputs, setShowPresetInputs] = useState(false);
  const [liveAnswer, setLiveAnswer] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (waitingPrompt !== null) {
      setLiveAnswer("");
      const t = window.setTimeout(() => inputRef.current?.focus(), 30);
      return () => window.clearTimeout(t);
    }
  }, [waitingPrompt]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSubmitInteractiveInput) return;
    onSubmitInteractiveInput(liveAnswer);
    setLiveAnswer("");
  };

  return (
    <div className="flex h-full min-w-0 max-w-full flex-col gap-3 p-3 sm:p-4 overflow-y-auto">
      {/* Khu vực kết quả stdout & nhập tương tác trực tiếp */}
      <div className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-900 p-3 sm:p-4 font-mono text-xs sm:text-sm text-emerald-100 overflow-auto min-h-[180px]">
        {!hasRun ? (
          <div className="flex h-full items-center justify-center text-slate-400 text-xs gap-2">
            <Terminal className="h-4 w-4" />
            <span>Bấm nút &ldquo;Chạy chương trình&rdquo; để xem kết quả tại đây.</span>
          </div>
        ) : stdout.length === 0 && !error && waitingPrompt === null ? (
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

        {/* Ô nhập trực tiếp ngay trong Console khi chương trình gặp nhập() */}
        {waitingPrompt !== null && (
          <form
            onSubmit={handleSubmit}
            className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-emerald-500/60 bg-slate-800/90 px-3 py-2"
          >
            <span className="text-amber-300 font-semibold">
              {waitingPrompt ? waitingPrompt : "Nhập giá trị:"}
            </span>
            <input
              ref={inputRef}
              type="text"
              value={liveAnswer}
              onChange={(e) => setLiveAnswer(e.target.value)}
              placeholder="Gõ câu trả lời rồi nhấn Enter..."
              className="flex-1 min-w-[140px] bg-transparent text-emerald-100 placeholder:text-slate-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-sans font-semibold text-white hover:bg-emerald-500 cursor-pointer"
            >
              Gửi
              <CornerDownLeft className="h-3 w-3" />
            </button>
          </form>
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

      {/* Tùy chọn mở rộng: Nhập sẵn nhiều dòng (thu gọn mặc định) */}
      <div className="min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/40">
        <button
          type="button"
          onClick={() => setShowPresetInputs((s) => !s)}
          className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold text-emerald-900 cursor-pointer"
        >
          <span>
            Nhập sẵn nhiều dòng cho <code className="rounded bg-emerald-100 px-1">nhập()</code> (tùy chọn)
          </span>
          {showPresetInputs ? (
            <ChevronUp className="h-4 w-4 shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0" />
          )}
        </button>
        {showPresetInputs && (
          <div className="border-t border-emerald-200 p-3 pt-2">
            <textarea
              rows={2}
              value={inputsText}
              onChange={(e) => onInputsChange(e.target.value)}
              placeholder={"Mỗi dòng tương ứng 1 lần gọi nhập(), ví dụ:\nAn\n12"}
              className="w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        )}
      </div>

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
