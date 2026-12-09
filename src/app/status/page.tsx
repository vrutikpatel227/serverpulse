"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Globe,
  Radio,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { UptimeBars } from "@/components/UptimeBars";
import type { MonitorStatus } from "@/lib/mock-data";

interface PublicMonitor {
  id: string;
  name: string;
  status: MonitorStatus;
  uptime24h?: number;
  uptime30d?: number;
  uptime_30d?: number;
  avgLatencyMs?: number;
  avg_latency_ms?: number;
  heartbeatStrip?: Array<"up" | "degraded" | "down">;
}

interface PublicIncident {
  id: string;
  monitorName?: string;
  monitor_name?: string;
  severity: string;
  status: string;
  startedAt?: string;
  started_at?: string;
  duration?: string;
  cause: string;
}

export default function PublicStatusPage() {
  const [monitors, setMonitors] = useState<PublicMonitor[]>([]);
  const [incidents, setIncidents] = useState<PublicIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<string>("");

  async function loadStatus() {
    setLoading(true);
    try {
      const res = await fetch("/api/status");
      const data = await res.json();
      if (res.ok) {
        setMonitors(Array.isArray(data.monitors) ? data.monitors : []);
        setIncidents(Array.isArray(data.incidents) ? data.incidents : []);
        setUpdatedAt(new Date().toLocaleTimeString("en-GB"));
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStatus();
  }, []);

  const hasDown = monitors.some((m) => m.status === "down");
  const hasDegraded = monitors.some((m) => m.status === "degraded");

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <header className="sticky top-0 z-30 border-b border-zinc-800 bg-[#09090b]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-100">
              <Radio className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-semibold tracking-tight text-white">
                ServerPulse Status
              </h1>
              <p className="font-mono text-[11px] text-zinc-400">
                Public Service Health · Privacy-Safe View
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadStatus}
              aria-label="Refresh status"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-300 hover:border-zinc-700 hover:text-white cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-300">
              <Globe className="h-3.5 w-3.5 text-emerald-400" />
              Public
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-700 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        {/* Global Status Banner */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-xl border p-5 sm:p-6 ${
            hasDown
              ? "border-red-500/40 bg-red-500/10"
              : hasDegraded
                ? "border-amber-500/40 bg-amber-500/10"
                : "border-emerald-500/30 bg-emerald-500/10"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {hasDown || hasDegraded ? (
                <AlertTriangle
                  className={`h-6 w-6 shrink-0 ${hasDown ? "text-red-400" : "text-amber-400"}`}
                />
              ) : (
                <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-400" />
              )}
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-white">
                  {loading
                    ? "Checking public services..."
                    : hasDown
                      ? "Partial Service Disruption"
                      : hasDegraded
                        ? "Degraded Performance Detected"
                        : "All Public Systems Operational"}
                </h2>
                <p className="text-xs text-zinc-300">
                  Showing {monitors.length} publicly visible service{monitors.length === 1 ? "" : "s"} ·
                  Internal monitors &amp; credentials are hidden.
                </p>
              </div>
            </div>
            {updatedAt && (
              <span className="font-mono text-xs text-zinc-400">Updated {updatedAt}</span>
            )}
          </div>
        </motion.section>

        {/* Monitored Public Services */}
        <section aria-labelledby="public-services-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="public-services-heading"
              className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-400"
            >
              Service Components
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Credentials &amp; private endpoints redacted
            </span>
          </div>

          {loading ? (
            <div className="rounded-xl border border-zinc-800 bg-[#111114] p-6 font-mono text-xs text-zinc-500">
              Loading live service telemetry...
            </div>
          ) : monitors.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-800 bg-[#111114] p-8 text-center space-y-2">
              <p className="text-sm font-medium text-zinc-200">
                No public monitors published yet
              </p>
              <p className="text-xs text-zinc-500">
                Administrators can mark monitors as &ldquo;Show on public status page&rdquo; from the
                console.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-800 rounded-xl border border-zinc-800 bg-[#111114]">
              {monitors.map((monitor) => {
                const uptime = monitor.uptime30d ?? monitor.uptime_30d ?? 100;
                const latency = monitor.avgLatencyMs ?? monitor.avg_latency_ms ?? 0;
                const strip =
                  monitor.heartbeatStrip ??
                  Array.from({ length: 30 }, () =>
                    monitor.status === "down" ? "down" : monitor.status === "degraded" ? "degraded" : "up"
                  );

                return (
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
                        30d uptime: <span className="text-zinc-200">{uptime}%</span> · Avg RTT:{" "}
                        <span className="text-zinc-200">
                          {latency > 0 ? `${latency} ms` : "Pending"}
                        </span>
                      </p>
                    </div>

                    <UptimeBars strip={strip} />
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Planned Maintenance */}
        <section className="rounded-xl border border-zinc-800 bg-[#111114] p-5">
          <div className="flex items-start gap-3">
            <CalendarClock className="mt-0.5 h-5 w-5 text-zinc-400 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">
                Planned Maintenance
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                No scheduled maintenance windows at this time. All edge probes operating normally.
              </p>
            </div>
          </div>
        </section>

        {/* Recent Public Incident History */}
        <section aria-labelledby="public-incidents-heading" className="space-y-3">
          <h2
            id="public-incidents-heading"
            className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-400"
          >
            Recent Incident History
          </h2>
          {incidents.length === 0 ? (
            <div className="rounded-xl border border-zinc-800 bg-[#111114] p-5 text-xs text-zinc-500">
              No public incidents recorded.
            </div>
          ) : (
            <div className="space-y-2.5">
              {incidents.map((inc) => (
                <div
                  key={inc.id}
                  className="rounded-xl border border-zinc-800 bg-[#111114] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          inc.status === "ongoing"
                            ? "bg-red-500 animate-pulse"
                            : "bg-emerald-400"
                        }`}
                      />
                      <span className="text-sm font-medium text-zinc-100">
                        {inc.monitorName || inc.monitor_name}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-zinc-400">
                      {inc.startedAt || inc.started_at}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-zinc-400">{inc.cause}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
