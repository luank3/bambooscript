import { useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  Check,
  Code2,
  Download,
  PenTool,
  Play,
  Share2,
  Square,
  Terminal,
} from "lucide-react";
import { BambooEditor } from "../editor/BambooEditor";
import { ConsolePane } from "../components/ConsolePane";
import { TurtleCanvas } from "../components/TurtleCanvas";
import { ChartRenderer } from "../components/ChartRenderer";
import { PythonDiffPane } from "../components/PythonDiffPane";
import { EXAMPLES } from "../examples/examplesData";
import { BambooWorkerClient } from "../worker/bambooClient";
import type {
  BambooError,
  ChartSpec,
  DrawCommand,
  RunStats,
  SyntaxDiagnostic,
} from "../types/bamboo";

const STORAGE_KEY = "bamboo_playground_code_v1";

function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (const b of bytes) {
    bin += String.fromCharCode(b);
  }
  return btoa(bin);
}

function decodeUtf8Base64(b64: string): string | null {
  try {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

function getInitialCode(): string {
  if (typeof window !== "undefined") {
    const hash = window.location.hash;
    if (hash.startsWith("#code=")) {
      const decoded = decodeUtf8Base64(decodeURIComponent(hash.slice(6)));
      if (decoded !== null) return decoded;
    }
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved !== null && saved.trim().length > 0) {
      return saved;
    }
  }
  return EXAMPLES[0]?.code ?? 'hiện("Xin chào Bamboo Script!")\n';
}

type ResultTab = "console" | "turtle" | "charts";

interface PlaygroundPageProps {
  externalCode?: string | null;
  onExternalCodeConsumed?: () => void;
}

export function PlaygroundPage({
  externalCode,
  onExternalCodeConsumed,
}: PlaygroundPageProps) {
  const [code, setCode] = useState<string>(getInitialCode);
  const [inputsText, setInputsText] = useState<string>("");
  const [selectedExample, setSelectedExample] = useState<string>("");
  const [showPython, setShowPython] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<ResultTab>("console");
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [hasRun, setHasRun] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  const [stdout, setStdout] = useState<string[]>([]);
  const [drawCommands, setDrawCommands] = useState<DrawCommand[]>([]);
  const [charts, setCharts] = useState<ChartSpec[]>([]);
  const [runError, setRunError] = useState<BambooError | null>(null);
  const [stats, setStats] = useState<RunStats | null>(null);

  const [pythonCode, setPythonCode] = useState<string | null>(null);
  const [transpileError, setTranspileError] = useState<BambooError | null>(null);
  const [diagnostics, setDiagnostics] = useState<SyntaxDiagnostic[]>([]);

  const clientRef = useRef<BambooWorkerClient | null>(null);

  useEffect(() => {
    const client = new BambooWorkerClient();
    clientRef.current = client;
    return () => {
      client.dispose();
      clientRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (externalCode !== undefined && externalCode !== null) {
      setCode(externalCode);
      setRunError(null);
      onExternalCodeConsumed?.();
    }
  }, [externalCode, onExternalCodeConsumed]);

  // Tự lưu localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // Bỏ qua nếu localStorage bị khóa
    }
  }, [code]);

  // Kiểm tra cú pháp & dịch sang Python 3 theo thời gian thực (debounce 180ms)
  useEffect(() => {
    const timer = window.setTimeout(async () => {
      const client = clientRef.current;
      if (!client) return;
      try {
        const [syntaxRes, transpileRes] = await Promise.all([
          client.checkSyntax(code),
          client.transpile(code),
        ]);
        setDiagnostics(syntaxRes.diagnostics);
        setPythonCode(transpileRes.python_code);
        setTranspileError(transpileRes.error);
      } catch {
        // Bỏ qua nếu worker vừa bị dừng/khởi tạo lại
      }
    }, 180);

    return () => window.clearTimeout(timer);
  }, [code]);

  const parsedInputs = useMemo(() => {
    if (inputsText.length === 0) return [];
    return inputsText.split(/\r?\n/);
  }, [inputsText]);

  const handleRun = async () => {
    const client = clientRef.current;
    if (!client) return;
    setIsRunning(true);
    setHasRun(true);
    try {
      const res = await client.run(code, parsedInputs, 100_000);
      setStdout(res.stdout);
      setDrawCommands(res.draw_commands);
      setCharts(res.charts);
      setRunError(res.error);
      setStats(res.stats);
      if (res.python_code) {
        setPythonCode(res.python_code);
      }

      if (res.draw_commands.length > 0 && res.charts.length === 0 && !res.error) {
        setActiveTab("turtle");
      } else if (res.charts.length > 0 && !res.error) {
        setActiveTab("charts");
      } else if (res.error) {
        setActiveTab("console");
      }
    } catch (err) {
      setRunError({
        loai_loi: "ĐãDừng",
        dong: 1,
        cot: 1,
        thong_bao: err instanceof Error ? err.message : "Đã dừng thực thi.",
        goi_y: null,
      });
    } finally {
      setIsRunning(false);
    }
  };

  const handleStop = () => {
    clientRef.current?.stopAndReset();
    setIsRunning(false);
  };

  const handleSelectExample = (id: string) => {
    setSelectedExample(id);
    const found = EXAMPLES.find((e) => e.id === id);
    if (found) {
      setCode(found.code);
      setRunError(null);
    }
  };

  const handleShare = async () => {
    const encoded = encodeURIComponent(encodeUtf8Base64(code));
    const url = `${window.location.origin}${window.location.pathname}#code=${encoded}`;
    window.history.replaceState(null, "", `#code=${encoded}`);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Fallback: URL đã cập nhật trên thanh địa chỉ
    }
  };

  const downloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-1 min-w-0 max-w-full flex-col lg:overflow-hidden">
      {/* Thanh công cụ Playground */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200 bg-white px-3 sm:px-4 py-2.5 shadow-xs">
        <div className="flex flex-1 min-w-[240px] flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRun}
            disabled={isRunning}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 sm:px-4 py-1.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer transition"
          >
            <Play className="h-4 w-4 fill-current" />
            {isRunning ? "Đang chạy..." : "Chạy chương trình"}
          </button>

          {isRunning && (
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white hover:bg-rose-700 cursor-pointer transition"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              Dừng
            </button>
          )}

          <select
            value={selectedExample}
            onChange={(e) => handleSelectExample(e.target.value)}
            className="flex-1 min-w-[160px] max-w-full sm:flex-none rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-medium text-emerald-900 focus:border-emerald-500 focus:outline-none cursor-pointer"
          >
            <option value="">-- Nạp ví dụ mẫu --</option>
            {EXAMPLES.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPython((s) => !s)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              showPython
                ? "border-sky-500 bg-sky-50 text-sky-700"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Code2 className="h-4 w-4" />
            Xem mã Python
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {copiedLink ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Share2 className="h-3.5 w-3.5" />
            )}
            {copiedLink ? "Đã chép liên kết!" : "Chia sẻ"}
          </button>

          <button
            type="button"
            onClick={() => downloadFile("chuong_trinh.bs", code)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            .bs
          </button>

          <button
            type="button"
            onClick={() => pythonCode && downloadFile("chuong_trinh.py", pythonCode)}
            disabled={!pythonCode}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            .py
          </button>
        </div>
      </div>

      {/* Khu vực chia đôi: Trình soạn thảo (+ Python diff) | Khung kết quả */}
      <div className="grid flex-1 min-w-0 grid-cols-1 lg:grid-cols-12 lg:overflow-hidden">
        {/* Cột trái: Editor + Python Diff */}
        <div
          className={`flex min-w-0 flex-col border-b lg:border-b-0 lg:border-r border-emerald-200 overflow-hidden ${
            showPython ? "lg:col-span-7" : "lg:col-span-6"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-emerald-50/60 px-3 py-1.5 text-xs font-medium text-emerald-900">
            <span className="truncate">
              <span className="sm:hidden">Soạn thảo (.bs)</span>
              <span className="hidden sm:inline">Trình soạn thảo Bamboo Script (.bs)</span>
            </span>
            {diagnostics.length > 0 ? (
              <span className="shrink-0 text-rose-600 font-semibold">
                {diagnostics.length} lỗi cú pháp
              </span>
            ) : (
              <span className="shrink-0 text-emerald-700">Cú pháp hợp lệ</span>
            )}
          </div>

          <div
            className={`grid flex-1 min-w-0 overflow-hidden ${
              showPython ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1"
            }`}
          >
            <div className="h-[280px] sm:h-[340px] lg:h-full min-w-0 overflow-hidden">
              <BambooEditor
                value={code}
                onChange={setCode}
                diagnostics={diagnostics}
              />
            </div>
            {showPython && (
              <div className="h-[220px] md:h-full min-w-0 overflow-hidden">
                <PythonDiffPane pythonCode={pythonCode} error={transpileError} />
              </div>
            )}
          </div>
        </div>

        {/* Cột phải: Kết quả đa chế độ */}
        <div
          className={`flex min-w-0 flex-col bg-white overflow-hidden min-h-[340px] lg:min-h-0 ${
            showPython ? "lg:col-span-5" : "lg:col-span-6"
          }`}
        >
          <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50 px-2 sm:px-3 pt-2">
            <button
              type="button"
              onClick={() => setActiveTab("console")}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-t-lg px-3 sm:px-3.5 py-2 text-xs font-semibold border-b-2 transition cursor-pointer ${
                activeTab === "console"
                  ? "border-emerald-600 bg-white text-emerald-800"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <Terminal className="h-3.5 w-3.5" />
              Kết quả (Console)
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("turtle")}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-t-lg px-3 sm:px-3.5 py-2 text-xs font-semibold border-b-2 transition cursor-pointer ${
                activeTab === "turtle"
                  ? "border-emerald-600 bg-white text-emerald-800"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <PenTool className="h-3.5 w-3.5" />
              Bút Vẽ
              {drawCommands.length > 0 && (
                <span className="rounded-full bg-emerald-100 px-1.5 py-0.2 text-[10px] text-emerald-800">
                  {drawCommands.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("charts")}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-t-lg px-3 sm:px-3.5 py-2 text-xs font-semibold border-b-2 transition cursor-pointer ${
                activeTab === "charts"
                  ? "border-emerald-600 bg-white text-emerald-800"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Biểu Đồ
              {charts.length > 0 && (
                <span className="rounded-full bg-sky-100 px-1.5 py-0.2 text-[10px] text-sky-800">
                  {charts.length}
                </span>
              )}
            </button>
          </div>

          <div className="flex-1 min-w-0 overflow-hidden">
            {activeTab === "console" && (
              <ConsolePane
                stdout={stdout}
                error={runError}
                stats={stats}
                inputsText={inputsText}
                onInputsChange={setInputsText}
                hasRun={hasRun}
              />
            )}
            {activeTab === "turtle" && <TurtleCanvas commands={drawCommands} />}
            {activeTab === "charts" && <ChartRenderer charts={charts} />}
          </div>
        </div>
      </div>
    </div>
  );
}
