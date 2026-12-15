import type { DrawCommand } from "../types/bamboo";

function compressCanvasToJpeg(source: HTMLCanvasElement, maxWidth = 440): string {
  const ratio = source.width > maxWidth ? maxWidth / source.width : 1;
  const w = Math.max(1, Math.round(source.width * ratio));
  const h = Math.max(1, Math.round(source.height * ratio));

  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const ctx = out.getContext("2d");
  if (!ctx) return "";

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(source, 0, 0, w, h);

  const dataUrl = out.toDataURL("image/jpeg", 0.78);
  return dataUrl.length <= 145_000 ? dataUrl : out.toDataURL("image/jpeg", 0.55);
}

function renderDrawCommandsThumbnail(commands: DrawCommand[]): string {
  if (commands.length === 0) return "";
  const width = 440;
  const height = 330;
  const cx = width / 2;
  const cy = height / 2;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const drawBg = () => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#f1f5f9";
    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  };

  drawBg();
  const scale = 440 / 560;
  for (const cmd of commands) {
    if (cmd.type === "clear") {
      drawBg();
    } else if (cmd.type === "line") {
      ctx.strokeStyle = cmd.color;
      ctx.lineWidth = Math.max(1, cmd.width * scale);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx + cmd.x1 * scale, cy - cmd.y1 * scale);
      ctx.lineTo(cx + cmd.x2 * scale, cy - cmd.y2 * scale);
      ctx.stroke();
    } else if (cmd.type === "circle") {
      ctx.strokeStyle = cmd.color;
      ctx.lineWidth = Math.max(1, cmd.width * scale);
      ctx.beginPath();
      ctx.arc(
        cx + cmd.x * scale,
        cy - cmd.y * scale,
        cmd.radius * scale,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
    } else if (cmd.type === "fill") {
      ctx.fillStyle = cmd.color;
      ctx.globalAlpha = 0.18;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }
  }

  return canvas.toDataURL("image/jpeg", 0.78);
}

export function capturePlaygroundThumbnail(
  drawCommands: DrawCommand[],
  hasGame: boolean,
): string {
  try {
    if (hasGame) {
      const gameCanvas = document.querySelector<HTMLCanvasElement>(
        'canvas[data-bamboo-canvas="game"]',
      );
      if (gameCanvas) {
        return compressCanvasToJpeg(gameCanvas);
      }
    }

    const turtleCanvas = document.querySelector<HTMLCanvasElement>(
      'canvas[data-bamboo-canvas="turtle"]',
    );
    if (turtleCanvas && drawCommands.length > 0) {
      return compressCanvasToJpeg(turtleCanvas);
    }

    if (drawCommands.length > 0) {
      return renderDrawCommandsThumbnail(drawCommands);
    }
  } catch {
    return "";
  }
  return "";
}
