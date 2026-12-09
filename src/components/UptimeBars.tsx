"use client";

export function UptimeBars({
  strip,
  compact = false,
}: {
  strip: Array<"up" | "degraded" | "down">;
  compact?: boolean;
}) {
  return (
    <div
      className="flex items-center gap-[3px]"
      role="img"
      aria-label={`30-day uptime history: ${strip.filter((s) => s === "up").length} operational days`}
    >
      {strip.map((state, idx) => {
        const color =
          state === "up"
            ? "bg-emerald-500/80 hover:bg-emerald-400"
            : state === "degraded"
              ? "bg-amber-400/90 hover:bg-amber-300"
              : "bg-rose-500 hover:bg-rose-400";

        return (
          <span
            key={idx}
            title={`Day -${strip.length - idx}: ${state.toUpperCase()}`}
            className={`${compact ? "h-4 w-1" : "h-6 w-1.5"} rounded-sm transition-transform hover:scale-y-125 ${color}`}
          />
        );
      })}
    </div>
  );
}
