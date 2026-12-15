import { useState } from "react";
import { Check, Copy } from "lucide-react";
import type { BambooError } from "../types/bamboo";

interface PythonDiffPaneProps {
  pythonCode: string | null;
  error: BambooError | null;
}

export function PythonDiffPane({ pythonCode, error }: PythonDiffPaneProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!pythonCode) return;
    await navigator.clipboard.writeText(pythonCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex h-full min-w-0 max-w-full flex-col border-t md:border-t-0 md:border-l border-emerald-200 bg-slate-50">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-sky-500" />
          <span className="text-xs font-semibold text-slate-700">
            Mã Python 3 tương ứng
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          disabled={!pythonCode}
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Đã chép" : "Chép"}
        </button>
      </div>

      <div className="flex-1 overflow-auto p-3 font-mono text-xs leading-relaxed text-slate-800">
        {pythonCode ? (
          <pre className="whitespace-pre-wrap">{pythonCode}</pre>
        ) : error ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
            Đang chờ sửa lỗi cú pháp ở dòng {error.dong} để dịch sang Python 3...
          </div>
        ) : (
          <span className="text-slate-400 italic">Đang dịch...</span>
        )}
      </div>
    </div>
  );
}
