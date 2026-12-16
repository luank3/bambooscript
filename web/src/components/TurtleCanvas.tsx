import { useEffect, useRef, useState } from "react";
import { Download, RotateCcw } from "lucide-react";
import type { DrawCommand } from "../types/bamboo";

interface TurtleCanvasProps {
  commands: DrawCommand[];
  instant?: boolean;
}

export function TurtleCanvas({ commands, instant = false }: TurtleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [speed, setSpeed] = useState<number>(60); // 1 (chậm) -> 100 (tức thì)
  const [replayTick, setReplayTick] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const cx = width / 2;
    const cy = height / 2;

    const drawGridAndBg = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);

      // Lưới tọa độ nhẹ
      ctx.strokeStyle = "#f1f5f9";
      ctx.lineWidth = 1;
      for (let x = 0; x <= width; x += 25) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y += 25) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Trục tâm nhẹ
      ctx.strokeStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, height);
      ctx.moveTo(0, cy);
      ctx.lineTo(width, cy);
      ctx.stroke();
    };

    const drawUpTo = (limit: number) => {
      drawGridAndBg();
      let lastX = cx;
      let lastY = cy;

      for (let i = 0; i < limit; i++) {
        const cmd = commands[i];
        if (cmd.type === "clear") {
          drawGridAndBg();
          lastX = cx;
          lastY = cy;
        } else if (cmd.type === "line") {
          ctx.strokeStyle = cmd.color;
          ctx.lineWidth = cmd.width;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(cx + cmd.x1, cy - cmd.y1);
          ctx.lineTo(cx + cmd.x2, cy - cmd.y2);
          ctx.stroke();
          lastX = cx + cmd.x2;
          lastY = cy - cmd.y2;
        } else if (cmd.type === "circle") {
          ctx.strokeStyle = cmd.color;
          ctx.lineWidth = cmd.width;
          ctx.beginPath();
          ctx.arc(cx + cmd.x, cy - cmd.y, cmd.radius, 0, Math.PI * 2);
          ctx.stroke();
          lastX = cx + cmd.x;
          lastY = cy - cmd.y;
        } else if (cmd.type === "fill") {
          ctx.fillStyle = cmd.color;
          ctx.globalAlpha = 0.18;
          ctx.fillRect(0, 0, width, height);
          ctx.globalAlpha = 1;
        }
      }

      // Vẽ biểu tượng chú rùa ở vị trí cuối
      if (commands.length > 0) {
        ctx.fillStyle = "#059669";
        ctx.beginPath();
        ctx.arc(lastX, lastY, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    };

    if (commands.length === 0 || instant || speed >= 98) {
      drawUpTo(commands.length);
      return;
    }

    let index = 0;
    let rafId = 0;
    let lastTime = performance.now();
    // Chuyển tốc độ (1..97) thành số ms giữa mỗi lệnh
    const intervalMs = Math.max(10, Math.round((100 - speed) * 2.5));

    drawGridAndBg();

    const step = (now: number) => {
      if (now - lastTime >= intervalMs) {
        const stepsPerFrame = speed > 75 ? 3 : 1;
        index = Math.min(commands.length, index + stepsPerFrame);
        drawUpTo(index);
        lastTime = now;
      }
      if (index < commands.length) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [commands, speed, replayTick, instant]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = "bamboo-but-ve.png";
    a.click();
  };

  return (
    <div className="flex h-full min-w-0 max-w-full flex-col gap-3 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/50 px-3 py-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 text-xs font-medium text-emerald-900">
          <span className="shrink-0">Tốc độ:</span>
          <input
            type="range"
            min={1}
            max={100}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="w-24 sm:w-32 accent-emerald-600 cursor-pointer"
          />
          <span className="shrink-0 text-emerald-700">
            {speed >= 98 ? "Tức thì" : `${speed}%`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setReplayTick((t) => t + 1)}
            disabled={commands.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-50 disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Vẽ lại
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Tải PNG
          </button>
        </div>
      </div>

      <div className="relative flex-1 min-w-0 flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 overflow-hidden p-2">
        <canvas
          ref={canvasRef}
          data-bamboo-canvas="turtle"
          width={560}
          height={420}
          className="w-full max-w-[560px] h-auto max-h-full rounded-lg border border-slate-200 bg-white shadow-sm"
        />
        {commands.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="rounded-lg bg-white/90 px-3 py-1.5 text-xs text-slate-500 shadow-sm border border-slate-200">
              Chưa có nét vẽ. Hãy dùng <code className="text-emerald-700">sử_dụng bút_vẽ</code> để bắt đầu vẽ!
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
