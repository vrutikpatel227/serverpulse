"use client";

export function BrandLogo({
  size = "md",
  showText = true,
}: {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
}) {
  const boxSize = size === "sm" ? "h-7 w-7" : size === "lg" ? "h-9 w-9" : "h-8 w-8";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`relative flex ${boxSize} items-center justify-center rounded-lg border border-zinc-700/80 bg-gradient-to-b from-zinc-800 to-zinc-950 shadow-inner shadow-white/5`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-4 w-4"
          aria-hidden="true"
        >
          {/* Outer precision telemetry frame */}
          <path
            d="M3 12h3.2l2.1-5.2 3.1 10.4 2.7-7.1 1.7 1.9H21"
            stroke="#fafafa"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="12" r="1.6" fill="#10b981" />
        </svg>
      </span>
      {showText && (
        <span className="text-sm sm:text-[15px] font-semibold tracking-tight text-zinc-50">
          Server<span className="text-zinc-400 font-medium">Pulse</span>
        </span>
      )}
    </span>
  );
}
