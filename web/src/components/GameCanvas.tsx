import { useEffect, useRef } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Gamepad2,
  RotateCcw,
} from "lucide-react";
import type { GameSnapshot } from "../types/bamboo";

interface GameCanvasProps {
  snapshot: GameSnapshot | null;
  isPlaying: boolean;
  onRestart: () => void;
  onKeysChange: (keys: string[]) => void;
}

function mapDomKey(key: string): string | null {
  switch (key) {
    case "ArrowLeft":
    case "a":
    case "A":
      return "trái";
    case "ArrowRight":
    case "d":
    case "D":
      return "phải";
    case "ArrowUp":
    case "w":
    case "W":
      return "lên";
    case "ArrowDown":
    case "s":
    case "S":
      return "xuống";
    case " ":
      return "cách";
    default:
      return null;
  }
}

export function GameCanvas({
  snapshot,
  isPlaying,
  onRestart,
  onKeysChange,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pressedRef = useRef<Set<string>>(new Set());

  const syncKeys = () => {
    onKeysChange(Array.from(pressedRef.current));
  };

  // Lắng nghe bàn phím khi đang chơi game
  useEffect(() => {
    if (!isPlaying) {
      pressedRef.current.clear();
      syncKeys();
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      // Không chặn phím khi đang gõ trong ô nhập khác
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement | null)?.isContentEditable) {
        return;
      }
      const mapped = mapDomKey(e.key);
      if (mapped) {
        e.preventDefault();
        if (!pressedRef.current.has(mapped)) {
          pressedRef.current.add(mapped);
          syncKeys();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const mapped = mapDomKey(e.key);
      if (mapped && pressedRef.current.has(mapped)) {
        pressedRef.current.delete(mapped);
        syncKeys();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying]);

  // Vẽ khung hình hiện tại lên Canvas 2D
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !snapshot) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = snapshot.background || "#0f172a";
    ctx.fillRect(0, 0, snapshot.width, snapshot.height);

    for (const sp of snapshot.sprites) {
      if (sp.hidden) continue;
      if (sp.icon) {
        const fontSize = Math.max(16, Math.round(Math.min(sp.width, sp.height) * 0.9));
        ctx.font = `${fontSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(sp.icon, sp.x + sp.width / 2, sp.y + sp.height / 2);
      } else {
        ctx.fillStyle = sp.color || "#22c55e";
        ctx.beginPath();
        ctx.roundRect(sp.x, sp.y, sp.width, sp.height, 6);
        ctx.fill();
      }
    }

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = "bold 15px sans-serif";
    for (const t of snapshot.texts) {
      ctx.fillStyle = t.color || "#ffffff";
      ctx.fillText(t.text, t.x, t.y);
    }
  }, [snapshot]);

  const setVirtualKey = (keyName: string, down: boolean) => {
    if (down) {
      pressedRef.current.add(keyName);
    } else {
      pressedRef.current.delete(keyName);
    }
    syncKeys();
  };

  if (!snapshot) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-slate-400 text-xs">
        <Gamepad2 className="h-8 w-8 text-slate-300" />
        <span>
          Chưa có trò chơi. Hãy dùng <code className="text-emerald-700">sử_dụng TròChơi</code> và bấm Chạy!
        </span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex h-full min-w-0 max-w-full flex-col gap-2.5 p-3 sm:p-4 overflow-y-auto"
    >
      {/* Thanh trạng thái game */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs">
        <div className="flex items-center gap-3 font-semibold text-emerald-950">
          <span>Điểm: {snapshot.score}</span>
          <span className="text-[11px] font-normal text-emerald-700">
            Dùng phím mũi tên / WASD / Space
          </span>
        </div>
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Chơi lại
        </button>
      </div>

      {/* Khung Canvas 2D */}
      <div className="relative flex flex-1 min-h-[220px] items-center justify-center rounded-xl border border-slate-200 bg-slate-950/5 p-2 overflow-hidden">
        <canvas
          ref={canvasRef}
          data-bamboo-canvas="game"
          width={snapshot.width}
          height={snapshot.height}
          className="w-full max-w-[480px] h-auto max-h-full rounded-lg border border-slate-700 shadow-sm"
        />

        {snapshot.game_over && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-[1px]">
            <div className="rounded-2xl bg-white p-5 text-center shadow-lg max-w-xs w-full">
              <h3 className="text-base font-bold text-slate-900">
                {snapshot.message || "Trò chơi kết thúc!"}
              </h3>
              <p className="mt-1 text-sm font-semibold text-emerald-700">
                Điểm đạt được: {snapshot.score}
              </p>
              <button
                type="button"
                onClick={onRestart}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Chơi lại
              </button>
            </div>
          </div>
        )}
      </div>

      {/* D-pad cảm ứng cho điện thoại & máy tính bảng */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 select-none">
        <div className="flex items-center gap-1.5">
          {[
            { key: "trái", icon: <ArrowLeft className="h-4 w-4" />, label: "Trái" },
            { key: "lên", icon: <ArrowUp className="h-4 w-4" />, label: "Lên" },
            { key: "xuống", icon: <ArrowDown className="h-4 w-4" />, label: "Xuống" },
            { key: "phải", icon: <ArrowRight className="h-4 w-4" />, label: "Phải" },
          ].map((btn) => (
            <button
              key={btn.key}
              type="button"
              aria-label={btn.label}
              onPointerDown={() => setVirtualKey(btn.key, true)}
              onPointerUp={() => setVirtualKey(btn.key, false)}
              onPointerLeave={() => setVirtualKey(btn.key, false)}
              onPointerCancel={() => setVirtualKey(btn.key, false)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 active:bg-emerald-100 active:border-emerald-500 cursor-pointer touch-none"
            >
              {btn.icon}
            </button>
          ))}
        </div>

        <button
          type="button"
          onPointerDown={() => setVirtualKey("cách", true)}
          onPointerUp={() => setVirtualKey("cách", false)}
          onPointerLeave={() => setVirtualKey("cách", false)}
          onPointerCancel={() => setVirtualKey("cách", false)}
          className="h-10 rounded-xl border border-emerald-300 bg-emerald-50 px-4 text-xs font-bold text-emerald-800 active:bg-emerald-200 cursor-pointer touch-none"
        >
          Cách (Space)
        </button>
      </div>
    </div>
  );
}
