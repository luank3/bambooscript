import { useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Download,
  Gamepad2,
  Pause,
  PenTool,
  Play,
  Share2,
  SkipBack,
  Sparkles,
  Square,
  StepForward,
  Terminal,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { BambooEditor } from "../editor/BambooEditor";
import { ConsolePane } from "../components/ConsolePane";
import { TurtleCanvas } from "../components/TurtleCanvas";
import { ChartRenderer } from "../components/ChartRenderer";
import { GameCanvas } from "../components/GameCanvas";
import { PythonDiffPane } from "../components/PythonDiffPane";
import { EXAMPLES } from "../examples/examplesData";
import { soundPlayer } from "../audio/soundPlayer";
import { BambooWorkerClient } from "../worker/bambooClient";
import {
  fetchSnippet,
  formatKb,
  formatViDate,
  MAX_CODE_BYTES,
  publishToGallery,
  saveSnippet,
  utf8ByteSize,
  type GalleryCategory,
} from "../api/cloudApi";
import { capturePlaygroundThumbnail } from "../utils/captureThumbnail";
import type {
  BambooError,
  ChartSpec,
  DrawCommand,
  GameSnapshot,
  RunStats,
  SessionResult,
  SyntaxDiagnostic,
  TraceFrame,
} from "../types/bamboo";

const STORAGE_KEY = "bamboo_playground_code_v1";

function getInitialCode(): string {
  if (typeof window !== "undefined") {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved !== null && saved.trim().length > 0) {
      return saved;
    }
  }
  return EXAMPLES[0]?.code ?? 'hiện("Xin chào Bamboo Script!")\n';
}

function createSessionSeed(): number {
  return Math.floor(Math.random() * 0x7fffffff) + 1;
}

type ResultTab = "console" | "turtle" | "charts" | "game";

interface PlaygroundPageProps {
  externalCode?: string | null;
  onExternalCodeConsumed?: () => void;
  snippetId?: string | null;
}

export function PlaygroundPage({
  externalCode,
  onExternalCodeConsumed,
  snippetId = null,
}: PlaygroundPageProps) {
  const [code, setCode] = useState<string>(getInitialCode);
  const [inputsText, setInputsText] = useState<string>("");
  const [selectedExample, setSelectedExample] = useState<string>("");
  const [showPython, setShowPython] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<ResultTab>("console");
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [hasRun, setHasRun] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);

  // Lưu & Chia sẻ NanoID modal
  const [shareOpen, setShareOpen] = useState<boolean>(false);
  const [shareTitle, setShareTitle] = useState<string>("");
  const [shareLoading, setShareLoading] = useState<boolean>(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareExpiresAt, setShareExpiresAt] = useState<number | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const [loadedSnippetBanner, setLoadedSnippetBanner] = useState<{
    title: string;
    expiresAt: number;
  } | null>(null);
  const [snippetLoadError, setSnippetLoadError] = useState<string | null>(null);
  const mutedRef = useRef<boolean>(false);
  mutedRef.current = muted;

  // Trạng thái Game 2D
  const [gameSnapshot, setGameSnapshot] = useState<GameSnapshot | null>(null);
  const [isGamePlaying, setIsGamePlaying] = useState<boolean>(false);
  const pressedKeysRef = useRef<string[]>([]);
  const gameLoopActiveRef = useRef<boolean>(false);

  // Phiên chạy tương tác (Suspend / Resume cho nhập())
  const [sessionSeed, setSessionSeed] = useState<number>(createSessionSeed);
  const [sessionInputs, setSessionInputs] = useState<string[]>([]);
  const [waitingPrompt, setWaitingPrompt] = useState<string | null>(null);

  // Chế độ chạy từng bước (Step-by-step Visualizer)
  const [isStepMode, setIsStepMode] = useState<boolean>(false);
  const [traceFrames, setTraceFrames] = useState<TraceFrame[]>([]);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [autoPlay, setAutoPlay] = useState<boolean>(false);
  const [stepSpeedMs, setStepSpeedMs] = useState<number>(450);

  const [stdout, setStdout] = useState<string[]>([]);
  const [drawCommands, setDrawCommands] = useState<DrawCommand[]>([]);
  const [charts, setCharts] = useState<ChartSpec[]>([]);
  const [runError, setRunError] = useState<BambooError | null>(null);
  const [stats, setStats] = useState<RunStats | null>(null);

  const [pythonCode, setPythonCode] = useState<string | null>(null);
  const [transpileError, setTranspileError] = useState<BambooError | null>(null);
  const [diagnostics, setDiagnostics] = useState<SyntaxDiagnostic[]>([]);

  // Modal Đăng lên Thư viện Cộng đồng
  const [publishOpen, setPublishOpen] = useState<boolean>(false);
  const [publishTitle, setPublishTitle] = useState<string>("");
  const [publishAuthor, setPublishAuthor] = useState<string>("");
  const [publishCategory, setPublishCategory] =
    useState<GalleryCategory>("khac");
  const [publishDesc, setPublishDesc] = useState<string>("");
  const [publishThumb, setPublishThumb] = useState<string>("");
  const [publishLoading, setPublishLoading] = useState<boolean>(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishResultUrl, setPublishResultUrl] = useState<string | null>(null);
  const [copiedPublishLink, setCopiedPublishLink] = useState<boolean>(false);

  const clientRef = useRef<BambooWorkerClient | null>(null);

  useEffect(() => {
    const client = new BambooWorkerClient();
    clientRef.current = client;
    return () => {
      gameLoopActiveRef.current = false;
      soundPlayer.stopAll();
      client.dispose();
      clientRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (externalCode !== undefined && externalCode !== null) {
      setCode(externalCode);
      setRunError(null);
      setWaitingPrompt(null);
      setIsStepMode(false);
      setAutoPlay(false);
      setLoadedSnippetBanner(null);
      setSnippetLoadError(null);
      onExternalCodeConsumed?.();
    }
  }, [externalCode, onExternalCodeConsumed]);

  // Nạp mã khi truy cập /s/:id
  useEffect(() => {
    if (!snippetId) return;
    let cancelled = false;
    setSnippetLoadError(null);
    fetchSnippet(snippetId)
      .then((snip) => {
        if (cancelled) return;
        setCode(snip.code);
        setLoadedSnippetBanner({
          title: snip.title,
          expiresAt: snip.expires_at,
        });
        setRunError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setSnippetLoadError(
          err instanceof Error
            ? err.message
            : "Không thể tải liên kết chia sẻ.",
        );
      });
    return () => {
      cancelled = true;
    };
  }, [snippetId]);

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

  // Tự chạy từng bước khi bật autoPlay
  useEffect(() => {
    if (!isStepMode || !autoPlay) return;
    if (stepIndex >= traceFrames.length - 1) {
      setAutoPlay(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((idx) => Math.min(traceFrames.length - 1, idx + 1));
    }, stepSpeedMs);
    return () => window.clearTimeout(timer);
  }, [isStepMode, autoPlay, stepIndex, traceFrames.length, stepSpeedMs]);

  const parsedPresetInputs = useMemo(() => {
    if (inputsText.length === 0) return [];
    return inputsText.split(/\r?\n/);
  }, [inputsText]);

  const applySessionResult = (res: SessionResult, stepMode: boolean) => {
    setStdout(res.stdout);
    setDrawCommands(res.draw_commands);
    setCharts(res.charts);
    setRunError(res.error);
    setStats(res.stats);
    if (res.python_code) {
      setPythonCode(res.python_code);
    }
    if (res.sounds && res.sounds.length > 0) {
      soundPlayer.playSequence(res.sounds, mutedRef.current);
    }

    if (res.status === "waiting_input") {
      setWaitingPrompt(res.input_prompt ?? "");
      setActiveTab("console");
      if (stepMode) {
        setIsStepMode(false);
        setAutoPlay(false);
      }
      return;
    }

    setWaitingPrompt(null);

    if (stepMode && res.trace.length > 0) {
      setTraceFrames(res.trace);
      setStepIndex(0);
      setIsStepMode(true);
      setAutoPlay(false);
      if (res.draw_commands.length > 0 && res.charts.length === 0) {
        setActiveTab("turtle");
      } else {
        setActiveTab("console");
      }
      return;
    }

    if (res.draw_commands.length > 0 && res.charts.length === 0 && !res.error) {
      setActiveTab("turtle");
    } else if (res.charts.length > 0 && !res.error) {
      setActiveTab("charts");
    } else if (res.error) {
      setActiveTab("console");
    }
  };

  const executeSession = async (
    inputs: string[],
    seed: number,
    recordTrace: boolean,
  ) => {
    const client = clientRef.current;
    if (!client) return;
    setIsRunning(true);
    setHasRun(true);
    try {
      const res = await client.runSession(code, inputs, seed, 100_000, recordTrace);
      applySessionResult(res, recordTrace);
    } catch (err) {
      setWaitingPrompt(null);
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

  const startGameSession = async () => {
    const client = clientRef.current;
    if (!client) return;

    gameLoopActiveRef.current = false;
    soundPlayer.stopAll();
    setIsStepMode(false);
    setAutoPlay(false);
    setWaitingPrompt(null);
    setHasRun(true);
    setIsRunning(true);
    setRunError(null);

    const seed = createSessionSeed();
    try {
      const initSnap = await client.gameInit(code, seed);
      setGameSnapshot(initSnap);
      if (initSnap.sounds.length > 0) {
        soundPlayer.playSequence(initSnap.sounds, mutedRef.current);
      }
      if (initSnap.error) {
        setRunError(initSnap.error);
        setActiveTab("console");
        setIsRunning(false);
        setIsGamePlaying(false);
        return;
      }

      setActiveTab("game");
      if (initSnap.game_over) {
        setIsRunning(false);
        setIsGamePlaying(false);
        return;
      }

      gameLoopActiveRef.current = true;
      setIsGamePlaying(true);

      let lastTick = performance.now();
      const loop = async (now: number) => {
        if (!gameLoopActiveRef.current || !clientRef.current) return;
        if (now - lastTick >= 33) {
          lastTick = now;
          try {
            const snap = await clientRef.current.gameTick(
              pressedKeysRef.current,
              20_000,
            );
            if (!gameLoopActiveRef.current) return;
            setGameSnapshot(snap);
            if (snap.sounds.length > 0) {
              soundPlayer.playSequence(snap.sounds, mutedRef.current);
            }
            if (snap.stdout.length > 0) {
              setStdout((prev) => [...prev, ...snap.stdout]);
            }
            if (snap.error) {
              gameLoopActiveRef.current = false;
              setIsGamePlaying(false);
              setIsRunning(false);
              setRunError(snap.error);
              setActiveTab("console");
              return;
            }
            if (snap.game_over) {
              gameLoopActiveRef.current = false;
              setIsGamePlaying(false);
              setIsRunning(false);
              return;
            }
          } catch {
            gameLoopActiveRef.current = false;
            setIsGamePlaying(false);
            setIsRunning(false);
            return;
          }
        }
        if (gameLoopActiveRef.current) {
          requestAnimationFrame(loop);
        }
      };

      requestAnimationFrame(loop);
    } catch (err) {
      gameLoopActiveRef.current = false;
      setIsGamePlaying(false);
      setIsRunning(false);
      setRunError({
        loai_loi: "LỗiTròChơi",
        dong: 1,
        cot: 1,
        thong_bao: err instanceof Error ? err.message : "Không thể khởi động trò chơi.",
        goi_y: null,
      });
    }
  };

  const handleRun = async () => {
    const usesGame = /(?:^|\n)\s*(?:sử_dụng\s+TròChơi|từ\s+TròChơi\s+sử_dụng)/.test(
      code,
    );
    if (usesGame) {
      await startGameSession();
      return;
    }

    gameLoopActiveRef.current = false;
    setIsGamePlaying(false);
    setIsStepMode(false);
    setAutoPlay(false);
    const seed = createSessionSeed();
    const initialInputs = [...parsedPresetInputs];
    setSessionSeed(seed);
    setSessionInputs(initialInputs);
    await executeSession(initialInputs, seed, false);
  };

  const handleStartStepMode = async () => {
    setAutoPlay(false);
    const seed = createSessionSeed();
    const initialInputs = [...parsedPresetInputs];
    setSessionSeed(seed);
    setSessionInputs(initialInputs);
    await executeSession(initialInputs, seed, true);
  };

  const handleSubmitInteractiveInput = async (answer: string) => {
    const nextInputs = [...sessionInputs, answer];
    setSessionInputs(nextInputs);
    await executeSession(nextInputs, sessionSeed, false);
  };

  const handleStop = () => {
    gameLoopActiveRef.current = false;
    setIsGamePlaying(false);
    soundPlayer.stopAll();
    clientRef.current?.stopAndReset();
    setIsRunning(false);
    setWaitingPrompt(null);
    setAutoPlay(false);
  };

  const handleSelectExample = (id: string) => {
    setSelectedExample(id);
    const found = EXAMPLES.find((e) => e.id === id);
    if (found) {
      setCode(found.code);
      setRunError(null);
      setWaitingPrompt(null);
      setIsStepMode(false);
      setAutoPlay(false);
    }
  };

  const codeBytes = useMemo(() => utf8ByteSize(code), [code]);
  const codeTooLarge = codeBytes > MAX_CODE_BYTES;

  const handleOpenShareModal = () => {
    setShareUrl(null);
    setShareExpiresAt(null);
    setShareError(null);
    setCopiedLink(false);
    setShareOpen(true);
  };

  const handleCreateCloudShare = async () => {
    if (codeTooLarge) {
      setShareError("Mã nguồn vượt quá giới hạn 50 KB.");
      return;
    }
    setShareLoading(true);
    setShareError(null);
    try {
      const res = await saveSnippet(code, shareTitle || "Đoạn mã Bamboo Script");
      const fullUrl = `${window.location.origin}${res.url}`;
      setShareUrl(fullUrl);
      setShareExpiresAt(res.expires_at);
    } catch (err) {
      setShareError(
        err instanceof Error
          ? err.message
          : "Không kết nối được máy chủ lưu trữ. Vui lòng thử lại sau.",
      );
    } finally {
      setShareLoading(false);
    }
  };

  const handleCopyShareUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Bỏ qua
    }
  };

  const detectDefaultCategory = (src: string): GalleryCategory => {
    if (src.includes("TròChơi")) return "tro_choi";
    if (src.includes("BútVẽ")) return "but_ve";
    if (src.includes("ÂmThanh")) return "am_thanh";
    if (src.includes("BiểuĐồ")) return "bieu_do";
    return "khac";
  };

  const handleOpenPublishModal = () => {
    setPublishCategory(detectDefaultCategory(code));
    setPublishThumb(
      capturePlaygroundThumbnail(drawCommands, Boolean(gameSnapshot)),
    );
    setPublishError(null);
    setPublishResultUrl(null);
    setCopiedPublishLink(false);
    setPublishOpen(true);
  };

  const handlePublishToGallery = async () => {
    if (codeTooLarge) {
      setPublishError("Mã nguồn vượt quá giới hạn 50 KB.");
      return;
    }
    if (!publishTitle.trim() || !publishAuthor.trim()) {
      setPublishError("Vui lòng nhập đầy đủ Tiêu đề và Tên tác giả.");
      return;
    }
    setPublishLoading(true);
    setPublishError(null);
    try {
      const res = await publishToGallery({
        title: publishTitle.trim(),
        author_name: publishAuthor.trim(),
        category: publishCategory,
        description: publishDesc.trim(),
        code,
        thumbnail_data: publishThumb,
      });
      setPublishResultUrl(`${window.location.origin}${res.url}`);
    } catch (err) {
      setPublishError(
        err instanceof Error
          ? err.message
          : "Không thể đăng lên Cộng đồng lúc này. Vui lòng thử lại.",
      );
    } finally {
      setPublishLoading(false);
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

  const currentFrame =
    isStepMode && traceFrames.length > 0 ? traceFrames[stepIndex] : null;
  const prevFrame =
    isStepMode && stepIndex > 0 ? traceFrames[stepIndex - 1] : null;

  const changedVarNames = useMemo(() => {
    if (!currentFrame || !prevFrame) return new Set<string>();
    const prevMap = new Map(
      prevFrame.variables.map((v) => [v.name, `${v.type_name}:${v.value}`]),
    );
    const changed = new Set<string>();
    for (const v of currentFrame.variables) {
      if (prevMap.get(v.name) !== `${v.type_name}:${v.value}`) {
        changed.add(v.name);
      }
    }
    return changed;
  }, [currentFrame, prevFrame]);

  const displayedStdout = currentFrame
    ? stdout.slice(0, currentFrame.stdout_count)
    : stdout;
  const displayedDrawCommands = currentFrame
    ? drawCommands.slice(0, currentFrame.draw_count)
    : drawCommands;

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

          <button
            type="button"
            onClick={handleStartStepMode}
            disabled={isRunning}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-semibold transition cursor-pointer disabled:opacity-50 ${
              isStepMode
                ? "border-amber-500 bg-amber-50 text-amber-800"
                : "border-emerald-300 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100"
            }`}
          >
            <StepForward className="h-4 w-4" />
            Từng bước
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

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !muted;
              setMuted(next);
              if (next) soundPlayer.stopAll();
            }}
            title={muted ? "Bật tiếng" : "Tắt tiếng"}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
              muted
                ? "border-rose-300 bg-rose-50 text-rose-700"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{muted ? "Tắt tiếng" : "Âm thanh"}</span>
          </button>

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
            onClick={handleOpenShareModal}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
            Lưu &amp; Chia sẻ
            <span
              className={`hidden sm:inline text-[10px] ${
                codeTooLarge ? "text-rose-600 font-bold" : "text-emerald-700"
              }`}
            >
              ({formatKb(codeBytes)})
            </span>
          </button>

          <button
            type="button"
            onClick={handleOpenPublishModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600 shadow-xs cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Đăng Cộng đồng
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

      {/* Banner thông tin snippet khi mở từ /s/:id */}
      {loadedSnippetBanner && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200 bg-emerald-50 px-4 py-1.5 text-xs text-emerald-900">
          <span>
            Đang xem đoạn mã chia sẻ: <strong>{loadedSnippetBanner.title}</strong>
          </span>
          <span className="text-emerald-700">
            Hết hạn ngày {formatViDate(loadedSnippetBanner.expiresAt)}
          </span>
        </div>
      )}
      {snippetLoadError && (
        <div className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-800">
          {snippetLoadError}
        </div>
      )}

      {/* Thanh điều khiển chế độ Chạy từng bước */}
      {isStepMode && currentFrame && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50/90 px-3 sm:px-4 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setAutoPlay(false);
                setStepIndex(0);
              }}
              disabled={stepIndex === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2 py-1 font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-40 cursor-pointer"
            >
              <SkipBack className="h-3.5 w-3.5" />
              Đầu
            </button>
            <button
              type="button"
              onClick={() => {
                setAutoPlay(false);
                setStepIndex((i) => Math.max(0, i - 1));
              }}
              disabled={stepIndex === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2 py-1 font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Lùi
            </button>
            <button
              type="button"
              onClick={() => setAutoPlay((p) => !p)}
              disabled={stepIndex >= traceFrames.length - 1 && !autoPlay}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 font-semibold text-white hover:bg-amber-700 disabled:opacity-40 cursor-pointer"
            >
              {autoPlay ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Tạm dừng
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Tự chạy
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setAutoPlay(false);
                setStepIndex((i) => Math.min(traceFrames.length - 1, i + 1));
              }}
              disabled={stepIndex >= traceFrames.length - 1}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2 py-1 font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-40 cursor-pointer"
            >
              Tiếp
              <ChevronRight className="h-3.5 w-3.5" />
            </button>

            <select
              value={stepSpeedMs}
              onChange={(e) => setStepSpeedMs(Number(e.target.value))}
              className="rounded-lg border border-amber-300 bg-white px-2 py-1 text-xs font-medium text-amber-900 cursor-pointer"
            >
              <option value={900}>0.5x</option>
              <option value={450}>1x</option>
              <option value={220}>2x</option>
              <option value={90}>4x</option>
            </select>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-semibold text-amber-950">
              Bước {stepIndex + 1} / {traceFrames.length} (
              {currentFrame.finished || currentFrame.line === 0
                ? "Hoàn tất"
                : `Dòng ${currentFrame.line}`}
              )
            </span>
            {currentFrame.call_stack.length > 0 && (
              <span className="hidden sm:inline rounded-md bg-white/80 px-2 py-0.5 font-mono text-[11px] text-amber-900 border border-amber-200">
                Hàm: {currentFrame.call_stack.join(" → ")}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setIsStepMode(false);
                setAutoPlay(false);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Thoát
            </button>
          </div>
        </div>
      )}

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
              <span className="sm:hidden">Soạn thảo</span>
              <span className="hidden sm:inline">Trình soạn thảo Bamboo Script</span>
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
                activeLine={
                  currentFrame && !currentFrame.finished && currentFrame.line > 0
                    ? currentFrame.line
                    : null
                }
              />
            </div>
            {showPython && (
              <div className="h-[220px] md:h-full min-w-0 overflow-hidden">
                <PythonDiffPane pythonCode={pythonCode} error={transpileError} />
              </div>
            )}
          </div>
        </div>

        {/* Cột phải: Bảng biến (nếu đang Từng bước) + Kết quả đa chế độ */}
        <div
          className={`flex min-w-0 flex-col bg-white overflow-hidden min-h-[340px] lg:min-h-0 ${
            showPython ? "lg:col-span-5" : "lg:col-span-6"
          }`}
        >
          {isStepMode && currentFrame && (
            <div className="border-b border-amber-200 bg-amber-50/40 p-3 max-h-48 overflow-y-auto">
              <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-amber-950">
                <span>Biến hiện tại ({currentFrame.variables.length})</span>
                <span className="font-normal text-[11px] text-amber-800">
                  Màu vàng = vừa thay đổi
                </span>
              </div>
              {currentFrame.variables.length === 0 ? (
                <p className="text-xs text-slate-500 italic">
                  (Chưa có biến nào được tạo tại bước này)
                </p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-amber-200 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-amber-50/80 text-[11px] text-amber-900 border-b border-amber-200">
                      <tr>
                        <th className="px-2.5 py-1 font-semibold">Tên biến</th>
                        <th className="px-2.5 py-1 font-semibold">Kiểu</th>
                        <th className="px-2.5 py-1 font-semibold">Giá trị</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                      {currentFrame.variables.map((v) => {
                        const changed = changedVarNames.has(v.name);
                        return (
                          <tr
                            key={v.name}
                            className={changed ? "bg-amber-100/80 font-semibold" : ""}
                          >
                            <td className="px-2.5 py-1 text-emerald-800">{v.name}</td>
                            <td className="px-2.5 py-1 text-slate-500">{v.type_name}</td>
                            <td className="px-2.5 py-1 text-slate-800 break-all">
                              {v.value}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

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
              {displayedDrawCommands.length > 0 && (
                <span className="rounded-full bg-emerald-100 px-1.5 py-0.2 text-[10px] text-emerald-800">
                  {displayedDrawCommands.length}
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

            <button
              type="button"
              onClick={() => setActiveTab("game")}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-t-lg px-3 sm:px-3.5 py-2 text-xs font-semibold border-b-2 transition cursor-pointer ${
                activeTab === "game"
                  ? "border-emerald-600 bg-white text-emerald-800"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <Gamepad2 className="h-3.5 w-3.5" />
              Trò Chơi
              {isGamePlaying && (
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              )}
            </button>
          </div>

          <div className="flex-1 min-w-0 overflow-hidden">
            {activeTab === "console" && (
              <ConsolePane
                stdout={displayedStdout}
                error={runError}
                stats={stats}
                inputsText={inputsText}
                onInputsChange={setInputsText}
                hasRun={hasRun}
                waitingPrompt={waitingPrompt}
                onSubmitInteractiveInput={handleSubmitInteractiveInput}
              />
            )}
            {activeTab === "turtle" && (
              <TurtleCanvas commands={displayedDrawCommands} instant={isStepMode} />
            )}
            {activeTab === "charts" && <ChartRenderer charts={charts} />}
            {activeTab === "game" && (
              <GameCanvas
                snapshot={gameSnapshot}
                isPlaying={isGamePlaying}
                onRestart={startGameSession}
                onKeysChange={(keys) => {
                  pressedKeysRef.current = keys;
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Modal Lưu & Chia sẻ NanoID */}
      {shareOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl border border-emerald-200 bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Lưu &amp; Chia sẻ đoạn mã
              </h3>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-slate-700">
                  Tiêu đề đoạn mã (tùy chọn)
                </label>
                <span
                  className={
                    codeTooLarge
                      ? "font-semibold text-rose-600"
                      : "text-slate-500"
                  }
                >
                  {formatKb(codeBytes)} / 50.0 KB
                </span>
              </div>
              <input
                type="text"
                value={shareTitle}
                onChange={(e) => setShareTitle(e.target.value)}
                placeholder="Ví dụ: Vẽ bông hoa 6 cánh"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {shareError && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                {shareError}
              </div>
            )}

            {shareUrl ? (
              <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                <div className="text-xs font-semibold text-emerald-900">
                  Liên kết chia sẻ của bạn:
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    className="flex-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopyShareUrl(shareUrl)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    {copiedLink ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Share2 className="h-3.5 w-3.5" />
                    )}
                    {copiedLink ? "Đã chép" : "Chép"}
                  </button>
                </div>
                {shareExpiresAt && (
                  <p className="text-[11px] text-emerald-700">
                    Tự động xóa sau 90 ngày (hết hạn:{" "}
                    {formatViDate(shareExpiresAt)}).
                  </p>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={handleCreateCloudShare}
                disabled={shareLoading || codeTooLarge}
                className="w-full rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                {shareLoading ? "Đang lưu..." : "Tạo liên kết chia sẻ (/s/...)"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Modal Đăng tác phẩm lên Thư viện Cộng đồng */}
      {publishOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Sparkles className="h-4 w-4 text-amber-500" />
                Đăng lên Thư viện Cộng đồng
              </h3>
              <button
                type="button"
                onClick={() => setPublishOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {publishThumb && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">
                    Ảnh preview chụp tự động từ Canvas
                  </span>
                  <button
                    type="button"
                    onClick={() => setPublishThumb("")}
                    className="text-[11px] font-medium text-rose-600 hover:underline cursor-pointer"
                  >
                    Bỏ ảnh
                  </button>
                </div>
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 flex justify-center">
                  <img
                    src={publishThumb}
                    alt="Preview tác phẩm"
                    className="max-h-44 w-auto object-contain"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Tiêu đề tác phẩm *
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={publishTitle}
                  onChange={(e) => setPublishTitle(e.target.value)}
                  placeholder="Ví dụ: Hoa hướng dương 36 cánh"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Tên tác giả *
                </label>
                <input
                  type="text"
                  maxLength={50}
                  value={publishAuthor}
                  onChange={(e) => setPublishAuthor(e.target.value)}
                  placeholder="Ví dụ: Minh Khôi - Lớp 6A"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Danh mục
              </label>
              <select
                value={publishCategory}
                onChange={(e) =>
                  setPublishCategory(e.target.value as GalleryCategory)
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              >
                <option value="but_ve">Bút Vẽ (Đồ họa Rùa)</option>
                <option value="tro_choi">Trò Chơi (Mini-game)</option>
                <option value="am_thanh">Âm Thanh (Nhạc &amp; Hiệu ứng)</option>
                <option value="bieu_do">Biểu Đồ (Dữ liệu)</option>
                <option value="khac">Khác (Thuật toán / OOP)</option>
              </select>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-slate-700">
                  Mô tả ngắn (tối đa 240 ký tự)
                </label>
                <span className="text-[11px] text-slate-400">
                  {publishDesc.length}/240
                </span>
              </div>
              <textarea
                rows={2}
                maxLength={240}
                value={publishDesc}
                onChange={(e) => setPublishDesc(e.target.value)}
                placeholder="Giới thiệu cách chơi hoặc ý tưởng chương trình của bạn..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {publishError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                {publishError}
              </div>
            )}

            {publishResultUrl ? (
              <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                <div className="text-xs font-semibold text-emerald-900">
                  Đã đăng lên Cộng đồng thành công!
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={publishResultUrl}
                    className="flex-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(publishResultUrl);
                        setCopiedPublishLink(true);
                        setTimeout(() => setCopiedPublishLink(false), 2000);
                      } catch {
                        // Bỏ qua
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    {copiedPublishLink ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Share2 className="h-3.5 w-3.5" />
                    )}
                    {copiedPublishLink ? "Đã chép" : "Chép"}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={handlePublishToGallery}
                disabled={publishLoading || codeTooLarge}
                className="w-full rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-50 cursor-pointer"
              >
                {publishLoading ? "Đang đăng bài..." : "Đăng lên Thư viện Cộng đồng"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
