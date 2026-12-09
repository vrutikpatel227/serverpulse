"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Globe,
  Radio,
  ShieldCheck,
} from "lucide-react";
import { MOCK_INCIDENTS, MOCK_MONITORS } from "@/lib/mock-data";
import { StatusBadge } from "@/components/StatusBadge";
import { UptimeBars } from "@/components/UptimeBars";

export default function PublicStatusPage() {
  const publicMonitors = MOCK_MONITORS.filter((m) => m.publicOnStatusPage);
  const hasDown = publicMonitors.some((m) => m.status === "down");
  const hasDegraded = publicMonitors.some((m) => m.status === "degraded");

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <header className="border-b border-zinc-800 bg-[#09090b]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <Radio className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">ServerPulse Status</h1>
              <p className="font-mono text-[11px] text-zinc-400">
                Public Service Health · Privacy-Safe View
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs text-zinc-300">
              <Globe className="h-3.5 w-3.5 text-cyan-400" />
              Public Visibility
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.08]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6">
        {/* Global Status Banner */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-2xl border p-6 ${
            hasDown
              ? "border-rose-500/40 bg-rose-500/10"
              : hasDegraded
                ? "border-amber-500/40 bg-amber-500/10"
                : "border-emerald-500/30 bg-emerald-500/10"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {hasDown || hasDegraded ? (
                <AlertTriangle
                  className={`h-7 w-7 ${hasDown ? "text-rose-400" : "text-amber-400"}`}
                />
              ) : (
                <CheckCircle2 className="h-7 w-7 text-emerald-400" />
              )}
              <div>
                <h2 className="text-lg font-semibold text-zinc-100">
                  {hasDown
                    ? "Partial Service Disruption"
                    : hasDegraded
                      ? "Degraded Performance Detected"
                      : "All Public Systems Operational"}
                </h2>
                <p className="text-xs text-zinc-300">
                  Showing {publicMonitors.length} publicly visible services · Private &amp; local
                  tunnel monitors are hidden.
                </p>
              </div>
            </div>
            <span className="font-mono text-xs text-zinc-300">Updated 8s ago</span>
          </div>
        </motion.section>

        {/* Monitored Public Services */}
        <section aria-labelledby="public-services-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="public-services-heading" className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
              Service Components
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Credentials &amp; internal endpoints redacted
            </span>
          </div>

          <div className="divide-y divide-slate-800/80 rounded-2xl border border-zinc-800 bg-[#111114]">
            {publicMonitors.map((monitor) => (
              <div
                key={monitor.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-semibold text-zinc-100">{monitor.name}</span>
                    <StatusBadge status={monitor.status} />
                  </div>
                  <p className="font-mono text-xs text-zinc-400">
                    30-day uptime: <span className="text-zinc-200">{monitor.uptime30d}%</span> ·
                    Avg RTT:{" "}
                    <span className="text-zinc-200">
                      {monitor.avgLatencyMs > 0 ? `${monitor.avgLatencyMs} ms` : "Timeout"}
                    </span>
                  </p>
                </div>

                <UptimeBars strip={monitor.heartbeatStrip} />
              </div>
            ))}
          </div>
        </section>

        {/* Planned Maintenance */}
        <section className="rounded-2xl border border-indigo-500/25 bg-indigo-500/5 p-5">
          <div className="flex items-start gap-3">
            <CalendarClock className="mt-0.5 h-5 w-5 text-indigo-400 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">
                Planned Maintenance Announcement
              </h2>
              <p className="mt-1 text-xs text-zinc-300">
                <span className="font-mono text-indigo-300">2026-12-12 02:00–02:30 UTC</span> —
                Automated TLS certificate renewal for edge webhook workers. Zero downtime expected
                for Core API Gateway.
              </p>
            </div>
          </div>
        </section>

        {/* Recent Public Incident History */}
        <section aria-labelledby="public-incidents-heading" className="space-y-3">
          <h2 id="public-incidents-heading" className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Recent Incident History
          </h2>
          <div className="space-y-3">
            {MOCK_INCIDENTS.slice(0, 4).map((inc) => (
              <div
                key={inc.id}
                className="rounded-xl border border-zinc-800 bg-[#111114] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        inc.status === "ongoing"
                          ? "bg-rose-500 animate-pulse"
                          : "bg-emerald-400"
                      }`}
                    />
                    <span className="text-sm font-medium text-zinc-100">{inc.monitorName}</span>
                  </div>
                  <span className="font-mono text-xs text-zinc-400">
                    {inc.startedAt} · {inc.duration}
                  </span>
                </div>
                <p className="mt-2 text-xs text-zinc-400">{inc.cause}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
