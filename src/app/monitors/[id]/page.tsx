"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Globe,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Terminal,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { LatencyChart } from "@/components/LatencyChart";
import { UptimeBars } from "@/components/UptimeBars";
import type { Monitor, MonitorStatus } from "@/lib/mock-data";

function MonitorDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [monitor, setMonitor] = useState<Monitor | null>(null);
  const [status, setStatus] = useState<MonitorStatus>("up");
  const [probing, setProbing] = useState(false);

  useEffect(() => {
    fetch("/api/monitors")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.monitors)) {
          const found = data.monitors.find((m: Monitor) => m.id === params.id);
          if (found) {
            setMonitor(found);
            setStatus(found.status);
          }
        }
      })
      .catch(() => {});
  }, [params.id]);

  async function handleProbeNow() {
    if (!monitor) return;
    setProbing(true);
    try {
      await fetch("/api/probe/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ monitorId: monitor.id }),
      });
      const res = await fetch("/api/monitors");
      const data = await res.json();
      const found = data.monitors?.find((m: Monitor) => m.id === monitor.id);
      if (found) {
        setMonitor(found);
        setStatus(found.status);
      }
    } finally {
      setProbing(false);
    }
  }

  async function togglePause() {
    if (!monitor) return;
    const next = status === "paused" ? "up" : "paused";
    setStatus(next);
    await fetch(`/api/monitors/${monitor.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    }).catch(() => {});
  }

  async function handleDelete() {
    if (!monitor) return;
    await fetch(`/api/monitors/${monitor.id}`, { method: "DELETE" }).catch(() => {});
    router.push("/dashboard");
  }

  if (!monitor) {
    return (
      <AppShell title="Monitor Telemetry" subtitle="Loading endpoint details...">
        <div className="rounded-xl border border-zinc-800 bg-[#111114] p-8 text-center text-xs text-zinc-400">
          Loading monitor from Neon PostgreSQL...{" "}
          <Link href="/dashboard" className="text-zinc-100 underline">
            Back to Monitors
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={monitor.name}
      subtitle={monitor.url}
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePause}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
          >
            {status === "paused" ? (
              <>
                <Play className="h-3.5 w-3.5 text-emerald-400" />
                Resume
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5 text-amber-400" />
                Pause
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleProbeNow}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-white cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${probing ? "animate-spin" : ""}`} />
            {probing ? "Probing..." : "Run Probe"}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-500/20 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to all monitors
          </Link>
          <div className="flex items-center gap-2.5">
            <StatusBadge status={status} />
            <span className="font-mono text-xs text-zinc-400">
              Region: {monitor.region} · Interval: {monitor.intervalSec}s
            </span>
          </div>
        </div>

        {/* Summary Telemetry Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-zinc-800 bg-[#111114] p-4">
            <p className="text-xs text-zinc-400">24h Uptime</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-emerald-400">
              {monitor.uptime24h}%
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-[#111114] p-4">
            <p className="text-xs text-zinc-400">30d Uptime</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-zinc-100">
              {monitor.uptime30d}%
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-[#111114] p-4">
            <p className="text-xs text-zinc-400">Avg Response Time</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-cyan-400">
              {monitor.avgLatencyMs > 0 ? `${monitor.avgLatencyMs} ms` : "Timeout"}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-[#111114] p-4">
            <p className="text-xs text-zinc-400">Last HTTP Status</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-zinc-100">
              HTTP {monitor.statusCode}
            </p>
          </div>
        </div>

        {/* Latency Chart */}
        <section className="rounded-2xl border border-zinc-800 bg-[#111114] p-5">
          <h2 className="mb-3 text-sm font-semibold text-zinc-100">
            Response Time &amp; RTT Telemetry
          </h2>
          <LatencyChart
            data={monitor.latencyHistory}
            height={190}
            accent={
              status === "down" ? "#ef4444" : status === "degraded" ? "#f59e0b" : "#10b981"
            }
          />
        </section>

        {/* Keyword + SSL + 30-day Strip */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-zinc-800 bg-[#111114] p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
              <Terminal className="h-4 w-4 text-cyan-400" />
              Keyword Verification
            </div>
            {monitor.keyword ? (
              <div className="space-y-2 text-xs">
                <p className="text-zinc-400">
                  Expected response substring:{" "}
                  <code className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-cyan-300">
                    {monitor.keyword}
                  </code>
                </p>
                <div className="flex items-center gap-2">
                  <CheckCircle2
                    className={`h-4 w-4 ${
                      monitor.keywordMatched ? "text-emerald-400" : "text-rose-400"
                    }`}
                  />
                  <span className={monitor.keywordMatched ? "text-emerald-300" : "text-rose-300"}>
                    {monitor.keywordMatched
                      ? "Keyword present in latest HTTP response body"
                      : "Keyword missing — false-positive 200 OK prevented"}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-zinc-400">No keyword assertion configured for this probe.</p>
            )}

            <div className="pt-2 border-t border-zinc-800">
              <p className="mb-2 text-xs text-zinc-400">30-Day Heartbeat Strip</p>
              <UptimeBars strip={monitor.heartbeatStrip} />
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-[#111114] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                SSL / TLS Certificate
              </div>
              <span className="inline-flex items-center gap-1 text-xs text-zinc-400">
                <Globe className="h-3.5 w-3.5" />
                {monitor.publicOnStatusPage ? "Public on Status Page" : "Private Monitor"}
              </span>
            </div>

            {monitor.sslDaysRemaining !== null ? (
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-zinc-400">Days Remaining</dt>
                  <dd className="mt-0.5 font-mono text-base font-semibold text-zinc-100">
                    {monitor.sslDaysRemaining} days
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-400">Expires At</dt>
                  <dd className="mt-0.5 font-mono text-zinc-200">{monitor.sslExpiresAt}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-zinc-400">Certificate Issuer</dt>
                  <dd className="mt-0.5 font-mono text-zinc-200">{monitor.sslIssuer}</dd>
                </div>
              </dl>
            ) : (
              <p className="text-xs text-zinc-400">HTTP endpoint — SSL inspection disabled.</p>
            )}
          </div>
        </div>

        {/* Related Incidents */}
        <section className="rounded-xl border border-zinc-800 bg-[#111114] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-zinc-100">Recent Monitor Incidents</h2>
          <p className="text-xs text-zinc-400">
            Visit the{" "}
            <Link href="/incidents" className="text-zinc-200 underline">
              Incidents
            </Link>{" "}
            page for full downtime and recovery logs.
          </p>
        </section>
      </div>
    </AppShell>
  );
}

export default function MonitorDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#09090b] p-8 font-mono text-xs text-zinc-400">
          Loading monitor telemetry...
        </div>
      }
    >
      <MonitorDetailsContent />
    </Suspense>
  );
}
