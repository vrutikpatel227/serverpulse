"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Radio, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#09090b] bg-hairline-grid px-4 py-10 text-zinc-100">
      <div className="relative z-10 w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-700 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 font-mono text-[11px] text-zinc-300">
            <ShieldCheck className="h-3 w-3 text-zinc-400" />
            Email/Password Only
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="rounded-xl border border-zinc-800 bg-[#111114] p-6 sm:p-8 shadow-2xl shadow-black/60"
        >
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-100">
              <Radio className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-white">{title}</h1>
              <p className="text-xs text-zinc-400">{subtitle}</p>
            </div>
          </div>

          {children}
        </motion.div>

        <p className="mt-6 text-center font-mono text-[11px] text-zinc-600">
          ServerPulse · Open-Source Infrastructure Monitoring · Strictly No OAuth
        </p>
      </div>
    </div>
  );
}
