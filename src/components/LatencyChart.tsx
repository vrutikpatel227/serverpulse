"use client";

import { useState } from "react";
import type { LatencyPoint } from "@/lib/mock-data";

export function LatencyChart({
  data,
  height = 180,
  accent = "#e4e4e7",
  showThresholds = true,
}: {
  data: LatencyPoint[];
  height?: number;
  accent?: string;
  showThresholds?: boolean;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) return null;

  const width = 720;
  const padX = 24;
  const padY = 20;
  const maxMs = Math.max(...data.map((d) => d.ms), 650) * 1.12;

  const points = data.map((d, idx) => {
    const x = padX + (idx / Math.max(data.length - 1, 1)) * (width - padX * 2);
    const y = height - padY - (d.ms / maxMs) * (height - padY * 2);
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${
    height - padY
  } L ${points[0].x.toFixed(1)} ${height - padY} Z`;

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];
  const warnY = height - padY - (500 / maxMs) * (height - padY * 2);

  return (
    <div className="relative w-full">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
        <div className="flex items-center gap-2.5 font-mono">
          <span className="text-zinc-200">{activePoint.time}</span>
          <span className="text-zinc-600">/</span>
          <span
            className={
              activePoint.ms === 0
                ? "text-red-400 font-medium"
                : activePoint.spike
                  ? "text-amber-400 font-medium"
                  : "text-emerald-400 font-medium"
            }
          >
            {activePoint.ms === 0 ? "TIMEOUT" : `${activePoint.ms} ms`}
          </span>
          <span className="text-zinc-600">/</span>
          <span>HTTP {activePoint.status}</span>
        </div>
        <div className="flex items-center gap-4 font-mono text-[11px] text-zinc-500">
          {showThresholds && (
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-px w-3 border-t border-dashed border-amber-500/70" />
              500ms SLA
            </span>
          )}
          <span>Peak {Math.max(...data.map((d) => d.ms))} ms</span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible rounded-lg border border-zinc-800 bg-[#09090b]"
        role="img"
        aria-label="Response latency telemetry chart"
      >
        <defs>
          <linearGradient id={`zinc-grad-${accent.replace("#", "")}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.16" />
            <stop offset="100%" stopColor={accent} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75].map((ratio) => {
          const gy = padY + ratio * (height - padY * 2);
          return (
            <line
              key={ratio}
              x1={padX}
              x2={width - padX}
              y1={gy}
              y2={gy}
              stroke="#18181b"
              strokeWidth="1"
            />
          );
        })}

        {showThresholds && warnY > padY && warnY < height - padY && (
          <line
            x1={padX}
            x2={width - padX}
            y1={warnY}
            y2={warnY}
            stroke="rgba(245, 158, 11, 0.45)"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
        )}

        {/* Vertical Crosshair */}
        {hoveredIdx !== null && (
          <line
            x1={activePoint.x}
            x2={activePoint.x}
            y1={padY / 2}
            y2={height - padY / 2}
            stroke="#3f3f46"
            strokeWidth="1"
          />
        )}

        <path d={areaPath} fill={`url(#zinc-grad-${accent.replace("#", "")})`} />
        <path
          d={linePath}
          fill="none"
          stroke={accent}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((p, idx) => (
          <g key={p.time}>
            <circle
              cx={p.x}
              cy={p.y}
              r={hoveredIdx === idx ? 4.5 : p.spike ? 3.5 : 2}
              fill={p.ms === 0 ? "#ef4444" : p.spike ? "#f59e0b" : accent}
              stroke="#09090b"
              strokeWidth="1.5"
            />
            <rect
              x={p.x - 20}
              y={0}
              width={40}
              height={height}
              fill="transparent"
              className="cursor-crosshair"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
