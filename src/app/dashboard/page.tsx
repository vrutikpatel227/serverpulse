"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { UptimeBars } from "@/components/UptimeBars";
import { LatencyChart } from "@/components/LatencyChart";
import type { Monitor, MonitorStatus } from "@/lib/mock-data";

export default function DashboardPage() {
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | MonitorStatus>("all");
  const [timeRange, setTimeRange] = useState<"1H" | "24H" | "7D" | "30D">("1H");
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Add Monitor modal state
  const [newName, setNewName] = useState("");
  const [newUrl, setNewUrl] = useState("https://");
  const [newKeyword, setNewKeyword] = useState("");
  const [newInterval, setNewInterval] = useState(30);
  const [newPublic, setNewPublic] = useState(true);

  useEffect(() => {
    fetch("/api/monitors")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.monitors)) {
          setMonitors(data.monitors);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = monitors.filter((m) => {
    const matchesStatus = filter === "all" || m.status === filter;
    const matchesQuery =
      m.name.toLowerCase().includes(query.toLowerCase()) ||
      m.url.toLowerCase().includes(query.toLowerCase());
    return matchesStatus && matchesQuery;
  });

  const upCount = monitors.filter((m) => m.status === "up").length;
  const downCount = monitors.filter((m) => m.status === "down").length;
  const degradedCount = monitors.filter((m) => m.status === "degraded").length;
  const sslWarnings = monitors.filter(
    (m) => m.sslDaysRemaining !== null && m.sslDaysRemaining <= 30
  ).length;
  const avgRtt = Math.round(
    monitors.filter((m) => m.avgLatencyMs > 0).reduce((acc, m) => acc + m.avgLatencyMs, 0) /
      Math.max(monitors.filter((m) => m.avgLatencyMs > 0).length, 1)
  );

  async function handleLiveProbeTick() {
    setRefreshing(true);
    try {
      await fetch("/api/probe/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const res = await fetch("/api/monitors");
      const data = await res.json();
      if (Array.isArray(data.monitors)) {
        setMonitors(data.monitors);
      }
    } finally {
      setRefreshing(false);
    }
  }

  async function toggleRowPause(id: string) {
    const target = monitors.find((m) => m.id === id);
    if (!target) return;
    const nextStatus = target.status === "paused" ? "up" : "paused";
    setMonitors((prev) =>
      prev.map((m) => (m.id === id ? { ...m, status: nextStatus } : m))
    );
    await fetch(`/api/monitors/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    }).catch(() => {});
  }

  async function handleDeleteMonitor(id: string) {
    setMonitors((prev) => prev.filter((m) => m.id !== id));
    await fetch(`/api/monitors/${id}`, { method: "DELETE" }).catch(() => {});
  }

  async function handleAddMonitor(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newUrl.startsWith("http")) return;

    const res = await fetch("/api/monitors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName.trim(),
        url: newUrl.trim(),
        keyword: newKeyword.trim() || undefined,
        intervalSec: newInterval,
        publicOnStatusPage: newPublic,
      }),
    });
    const data = await res.json();
    if (res.ok && data.monitor) {
      setMonitors((prev) => [data.monitor, ...prev]);
    }
    setNewName("");
    setNewUrl("https://");
    setNewKeyword("");
    setModalOpen(false);
  }

  return (
    <AppShell
      title="Monitors"
      subtitle="Real-time HTTP/HTTPS probes, keyword health, and latency telemetry"
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleLiveProbeTick}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-700 hover:text-white cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Monitor
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* ZONE 1: Global Status Bar */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-[#111114] px-4 py-3">
          <div className="flex items-center gap-3">
            {downCount > 0 || degradedCount > 0 ? (
              <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
            )}
            <p className="text-xs sm:text-sm font-medium text-zinc-100">
              {downCount > 0 || degradedCount > 0
                ? `Partial Disruption — ${downCount} down, ${degradedCount} degraded`
                : "All Systems Operational"}
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-[#09090b] p-0.5">
            {(["1H", "24H", "7D", "30D"] as const).map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => setTimeRange(range)}
                className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                  timeRange === range
                    ? "bg-zinc-800 text-zinc-100"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {range}
              </button>
            ))}
          </div>
        </section>

        {/* ZONE 2: Connected 4-Column Hairline KPI Strip */}
        <section
          aria-label="Key Metrics"
          className="grid grid-cols-2 divide-x divide-y sm:divide-y-0 divide-zinc-800 overflow-hidden rounded-xl border border-zinc-800 bg-[#111114] sm:grid-cols-4"
        >
          <div className="p-4">
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Operational</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-zinc-50">
              {upCount} <span className="text-sm font-normal text-zinc-500">/ {monitors.length}</span>
            </p>
          </div>

          <div className="p-4">
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Avg Latency ({timeRange})</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-zinc-50">{avgRtt} ms</p>
          </div>

          <div className="p-4">
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Active Incidents</p>
            <div className="mt-1.5 flex items-baseline justify-between">
              <p className="font-mono text-2xl font-semibold text-red-400">
                {downCount + degradedCount}
              </p>
              <Link href="/incidents" className="text-xs text-zinc-400 hover:text-white">
                View →
              </Link>
            </div>
          </div>

          <div className="p-4">
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">SSL Expiring (&le;30d)</p>
            <div className="mt-1.5 flex items-baseline justify-between">
              <p className="font-mono text-2xl font-semibold text-amber-400">{sslWarnings}</p>
              <Link href="/ssl" className="text-xs text-zinc-400 hover:text-white">
                Inspect →
              </Link>
            </div>
          </div>
        </section>

        {/* ZONE 3: Time-Series Latency Chart */}
        {monitors.length > 0 && monitors[0].latencyHistory?.length > 0 && (
          <section className="rounded-xl border border-zinc-800 bg-[#111114] p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-zinc-200">
                {monitors[0].name} — Response Latency ({timeRange})
              </h2>
              <Link
                href={`/monitors/${monitors[0].id}`}
                className="text-xs text-zinc-400 hover:text-white"
              >
                Open telemetry →
              </Link>
            </div>
            <LatencyChart data={monitors[0].latencyHistory} height={165} accent="#e4e4e7" />
          </section>
        )}

        {/* ZONE 4: Filter + High-Density Endpoint Table */}
        <section className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div
              className="flex flex-wrap items-center gap-1 rounded-lg border border-zinc-800 bg-[#111114] p-0.5"
              role="group"
              aria-label="Filter monitors by status"
            >
              {(["all", "up", "degraded", "down", "paused"] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setFilter(status)}
                  className={`relative rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                    filter === status ? "text-zinc-950" : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {filter === status && (
                    <motion.span
                      layoutId="monitor-filter-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-zinc-100"
                    />
                  )}
                  <span className="relative z-10">{status}</span>
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by name or URL..."
                aria-label="Search monitors"
                className="w-full rounded-lg border border-zinc-800 bg-[#111114] py-1.5 pl-9 pr-3 text-xs sm:text-sm text-zinc-100 placeholder-zinc-500 focus:border-zinc-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-[#111114]">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 bg-[#09090b] font-mono text-[11px] uppercase text-zinc-500">
                  <th className="px-4 py-3">Monitor</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 hidden md:table-cell">30d History</th>
                  <th className="px-4 py-3 text-right">Uptime</th>
                  <th className="px-4 py-3 text-right">RTT</th>
                  <th className="px-4 py-3 text-right hidden sm:table-cell">SSL</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {filtered.map((monitor) => (
                  <tr key={monitor.id} className="group hover:bg-zinc-900/50 transition-colors">
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/monitors/${monitor.id}`}
                        className="font-medium text-sm text-zinc-100 hover:text-white inline-flex items-center gap-1"
                      >
                        {monitor.name}
                        <ArrowUpRight className="h-3.5 w-3.5 text-zinc-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </Link>
                      <p className="font-mono text-[11px] text-zinc-500 truncate max-w-[220px] sm:max-w-xs">
                        {monitor.url}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge status={monitor.status} />
                    </td>
                    <td className="px-4 py-3.5 hidden md:table-cell">
                      <UptimeBars strip={monitor.heartbeatStrip} compact />
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-zinc-200 whitespace-nowrap">
                      {monitor.uptime30d}%
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono whitespace-nowrap">
                      <span
                        className={
                          monitor.avgLatencyMs === 0
                            ? "text-red-400"
                            : monitor.avgLatencyMs > 500
                              ? "text-amber-400"
                              : "text-zinc-200"
                        }
                      >
                        {monitor.avgLatencyMs === 0 ? "TIMEOUT" : `${monitor.avgLatencyMs} ms`}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono hidden sm:table-cell whitespace-nowrap">
                      {monitor.sslDaysRemaining !== null ? (
                        <span
                          className={
                            monitor.sslDaysRemaining <= 7
                              ? "text-red-400"
                              : monitor.sslDaysRemaining <= 30
                                ? "text-amber-400"
                                : "text-zinc-400"
                          }
                        >
                          {monitor.sslDaysRemaining}d
                        </span>
                      ) : (
                        <span className="text-zinc-600">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleRowPause(monitor.id)}
                          title={monitor.status === "paused" ? "Resume monitor" : "Pause monitor"}
                          aria-label={monitor.status === "paused" ? "Resume monitor" : "Pause monitor"}
                          className="rounded border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:border-zinc-700 hover:text-white cursor-pointer"
                        >
                          {monitor.status === "paused" ? (
                            <Play className="h-3 w-3" />
                          ) : (
                            <Pause className="h-3 w-3" />
                          )}
                        </button>
                        <Link
                          href={`/monitors/${monitor.id}`}
                          className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:border-zinc-700 hover:text-white"
                        >
                          Inspect
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteMonitor(monitor.id)}
                          title="Delete monitor"
                          aria-label={`Delete ${monitor.name}`}
                          className="rounded border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:border-red-500/40 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {loading ? (
              <div className="p-8 text-center font-mono text-xs text-zinc-500">
                Loading monitors from Neon PostgreSQL...
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-medium text-zinc-200">
                  {monitors.length === 0 ? "No monitors added yet" : "No monitors match your filter"}
                </p>
                <p className="text-xs text-zinc-500">
                  {monitors.length === 0
                    ? "Click 'New Monitor' to start tracking your websites or APIs."
                    : "Try clearing the search query or switching status filter."}
                </p>
              </div>
            ) : null}
          </div>
        </section>
      </div>

      {/* Add Monitor Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="new-monitor-title"
              className="relative z-10 w-full max-w-lg rounded-xl border border-zinc-800 bg-[#111114] p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 id="new-monitor-title" className="text-base font-semibold text-white">
                  New HTTP/HTTPS Monitor
                </h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close modal"
                  className="rounded-md p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleAddMonitor} className="space-y-4">
                <div>
                  <label htmlFor="mon-name" className="block text-xs font-medium text-zinc-300 mb-1">
                    Friendly Name
                  </label>
                  <input
                    id="mon-name"
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Payment API"
                    className="w-full rounded-lg border border-zinc-800 bg-[#09090b] px-3 py-2 text-sm text-zinc-100 focus:border-zinc-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="mon-url" className="block text-xs font-medium text-zinc-300 mb-1">
                    Endpoint URL (or Cloudflare/Ngrok Tunnel URL)
                  </label>
                  <input
                    id="mon-url"
                    type="url"
                    required
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    placeholder="https://api.example.com/health"
                    className="w-full rounded-lg border border-zinc-800 bg-[#09090b] px-3 py-2 font-mono text-sm text-zinc-100 focus:border-zinc-600 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="mon-kw" className="block text-xs font-medium text-zinc-300 mb-1">
                      Expected Keyword (optional)
                    </label>
                    <input
                      id="mon-kw"
                      type="text"
                      value={newKeyword}
                      onChange={(e) => setNewKeyword(e.target.value)}
                      placeholder='"status":"ok"'
                      className="w-full rounded-lg border border-zinc-800 bg-[#09090b] px-3 py-2 font-mono text-sm text-zinc-100 focus:border-zinc-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="mon-int" className="block text-xs font-medium text-zinc-300 mb-1">
                      Probe Interval
                    </label>
                    <select
                      id="mon-int"
                      value={newInterval}
                      onChange={(e) => setNewInterval(Number(e.target.value))}
                      className="w-full rounded-lg border border-zinc-800 bg-[#09090b] px-3 py-2 text-sm text-zinc-100 focus:border-zinc-600 focus:outline-none"
                    >
                      <option value={20}>Every 20 seconds</option>
                      <option value={30}>Every 30 seconds</option>
                      <option value={60}>Every 60 seconds</option>
                      <option value={300}>Every 5 minutes</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2.5 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newPublic}
                    onChange={(e) => setNewPublic(e.target.checked)}
                    className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-zinc-100"
                  />
                  Show on public status page
                </label>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded-lg border border-zinc-800 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-900"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-white cursor-pointer"
                  >
                    Create Monitor
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
