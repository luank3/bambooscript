import { BarChart3 } from "lucide-react";
import type { ChartSpec } from "../types/bamboo";

interface ChartRendererProps {
  charts: ChartSpec[];
}

const PALETTE = [
  "#059669",
  "#2563eb",
  "#f59e0b",
  "#e11d48",
  "#7c3aed",
  "#0891b2",
  "#ea580c",
  "#db2777",
];

function BarChartSvg({ chart }: { chart: ChartSpec }) {
  const w = 520;
  const h = 280;
  const padL = 48;
  const padR = 20;
  const padT = 24;
  const padB = 44;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const maxVal = Math.max(1, ...chart.values.map((v) => Math.max(0, v)));
  const count = Math.max(1, chart.values.length);
  const slotW = plotW / count;
  const barW = Math.min(48, slotW * 0.62);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet" className="w-full max-w-full h-auto">
      {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
        const y = padT + plotH * (1 - ratio);
        const tick = (maxVal * ratio).toFixed(maxVal >= 10 ? 0 : 1);
        return (
          <g key={idx}>
            <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
            <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#64748b">
              {tick}
            </text>
          </g>
        );
      })}
      <line x1={padL} y1={padT + plotH} x2={w - padR} y2={padT + plotH} stroke="#94a3b8" />

      {chart.values.map((val, i) => {
        const barH = (Math.max(0, val) / maxVal) * plotH;
        const x = padL + i * slotW + (slotW - barW) / 2;
        const y = padT + plotH - barH;
        const label = chart.labels[i] ?? `${i + 1}`;
        return (
          <g key={i}>
            <rect
              x={x}
              y={y}
              width={barW}
              height={barH}
              rx={4}
              fill={PALETTE[i % PALETTE.length]}
            />
            <text
              x={x + barW / 2}
              y={y - 5}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill="#334155"
            >
              {val}
            </text>
            <text
              x={x + barW / 2}
              y={padT + plotH + 18}
              textAnchor="middle"
              fontSize="11"
              fill="#475569"
            >
              {label.length > 10 ? `${label.slice(0, 9)}…` : label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function LineOrFunctionChartSvg({ chart }: { chart: ChartSpec }) {
  const w = 520;
  const h = 280;
  const padL = 48;
  const padR = 20;
  const padT = 24;
  const padB = 40;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const minVal = Math.min(...chart.values, 0);
  const maxVal = Math.max(...chart.values, 1);
  const spanY = Math.max(1e-6, maxVal - minVal);
  const n = chart.values.length;

  const points = chart.values.map((v, i) => {
    const x = padL + (n > 1 ? (i / (n - 1)) * plotW : plotW / 2);
    const y = padT + plotH - ((v - minVal) / spanY) * plotH;
    return { x, y, v };
  });

  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const zeroY = padT + plotH - ((0 - minVal) / spanY) * plotH;
  const isFunction = chart.kind === "function";

  // Chọn tối đa 6 nhãn trục X cho gọn
  const stepLabel = Math.max(1, Math.floor(n / 6));

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet" className="w-full max-w-full h-auto">
      {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
        const y = padT + plotH * (1 - ratio);
        const tick = (minVal + spanY * ratio).toFixed(1);
        return (
          <g key={idx}>
            <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
            <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#64748b">
              {tick}
            </text>
          </g>
        );
      })}
      {minVal <= 0 && maxVal >= 0 && (
        <line x1={padL} y1={zeroY} x2={w - padR} y2={zeroY} stroke="#94a3b8" strokeWidth="1.2" />
      )}
      <polyline
        fill="none"
        stroke={isFunction ? "#2563eb" : "#059669"}
        strokeWidth="2.5"
        strokeLinejoin="round"
        points={polyline}
      />
      {!isFunction &&
        points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="3.5" fill="#059669" stroke="#ffffff" strokeWidth="1.2" />
        ))}
      {points.map((p, i) => {
        if (i % stepLabel !== 0 && i !== n - 1) return null;
        const lbl = chart.labels[i] ?? `${i}`;
        return (
          <text key={i} x={p.x} y={padT + plotH + 18} textAnchor="middle" fontSize="10.5" fill="#475569">
            {lbl}
          </text>
        );
      })}
    </svg>
  );
}

function PieChartSvg({ chart }: { chart: ChartSpec }) {
  const total = chart.values.reduce((acc, v) => acc + Math.max(0, v), 0);
  if (total <= 0) {
    return <p className="text-xs text-slate-400">Không có dữ liệu dương để vẽ biểu đồ tròn.</p>;
  }

  const cx = 130;
  const cy = 120;
  const r = 92;
  let angle = -Math.PI / 2;

  return (
    <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
      <svg viewBox="0 0 260 240" preserveAspectRatio="xMidYMid meet" className="w-full max-w-[224px] h-auto shrink-0">
        {chart.values.map((val, i) => {
          const v = Math.max(0, val);
          const sliceAngle = (v / total) * Math.PI * 2;
          const x1 = cx + r * Math.cos(angle);
          const y1 = cy + r * Math.sin(angle);
          angle += sliceAngle;
          const x2 = cx + r * Math.cos(angle);
          const y2 = cy + r * Math.sin(angle);
          const largeArc = sliceAngle > Math.PI ? 1 : 0;
          const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
          return (
            <path
              key={i}
              d={d}
              fill={PALETTE[i % PALETTE.length]}
              stroke="#ffffff"
              strokeWidth="2"
            />
          );
        })}
      </svg>
      <div className="space-y-1.5 text-xs">
        {chart.values.map((val, i) => {
          const pct = ((Math.max(0, val) / total) * 100).toFixed(1);
          return (
            <div key={i} className="flex items-center gap-2">
              <span
                className="inline-block h-3 w-3 rounded-sm"
                style={{ backgroundColor: PALETTE[i % PALETTE.length] }}
              />
              <span className="font-medium text-slate-700">{chart.labels[i] ?? `Mục ${i + 1}`}</span>
              <span className="text-slate-500">
                ({val} — {pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ChartRenderer({ charts }: ChartRendererProps) {
  if (charts.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-slate-400 text-xs">
        <BarChart3 className="h-8 w-8 text-slate-300" />
        <span>
          Chưa có biểu đồ. Hãy dùng <code className="text-emerald-700">sử_dụng BiểuĐồ</code> để vẽ cột, đường, tròn hoặc hàm số!
        </span>
      </div>
    );
  }

  return (
    <div className="h-full min-w-0 max-w-full overflow-y-auto p-3 sm:p-4 space-y-4">
      {charts.map((chart, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          {chart.title && (
            <h3 className="mb-3 text-center text-sm font-semibold text-slate-800">
              {chart.title}
            </h3>
          )}
          {chart.kind === "bar" && <BarChartSvg chart={chart} />}
          {(chart.kind === "line" || chart.kind === "function") && (
            <LineOrFunctionChartSvg chart={chart} />
          )}
          {chart.kind === "pie" && <PieChartSvg chart={chart} />}
        </div>
      ))}
    </div>
  );
}
