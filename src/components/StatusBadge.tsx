"use client";

import type { MonitorStatus } from "@/lib/mock-data";

const STATUS_CONFIG: Record<
  MonitorStatus,
  { label: string; dot: string; text: string }
> = {
  up: {
    label: "Operational",
    dot: "bg-emerald-500",
    text: "text-emerald-400",
  },
  degraded: {
    label: "Degraded",
    dot: "bg-amber-500",
    text: "text-amber-400",
  },
  down: {
    label: "Down",
    dot: "bg-red-500",
    text: "text-red-400",
  },
  paused: {
    label: "Paused",
    dot: "bg-zinc-500",
    text: "text-zinc-400",
  },
};

export function StatusBadge({ status }: { status: MonitorStatus }) {
  const cfg = STATUS_CONFIG[status];

  return (
    <span className="inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900/90 px-2 py-0.5 text-xs font-medium">
      <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
        {status !== "paused" && (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${cfg.dot}`}
          />
        )}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      </span>
      <span className={cfg.text}>{cfg.label}</span>
    </span>
  );
}
