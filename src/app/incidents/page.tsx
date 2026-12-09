"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Clock, Wrench } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import type { Incident } from "@/lib/mock-data";

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "ongoing" | "resolved">("all");

  useEffect(() => {
    fetch("/api/incidents")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.incidents)) {
          setIncidents(data.incidents);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = incidents.filter((inc) => filter === "all" || inc.status === filter);

  function toggleResolve(id: string) {
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === id
          ? {
              ...inc,
              status: inc.status === "ongoing" ? "resolved" : "ongoing",
              resolvedAt: inc.status === "ongoing" ? "Just now" : null,
              duration: inc.status === "ongoing" ? "Resolved manually" : "Ongoing",
            }
          : inc
      )
    );
  }

  return (
    <AppShell
      title="Incident History"
      subtitle="Automated downtime detection, recovery tracking, and alert dispatch audit"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" role="group" aria-label="Filter incidents">
            {(["all", "ongoing", "resolved"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                  filter === tab
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                    : "bg-[#111114] text-zinc-400 border border-zinc-800 hover:text-zinc-200"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <span className="font-mono text-xs text-zinc-400">
            Showing {filtered.length} of {incidents.length} incidents
          </span>
        </div>

        <div className="space-y-3">
          {filtered.map((inc, idx) => (
            <motion.article
              key={inc.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              whileHover={{ y: -1 }}
              className="rounded-xl border border-zinc-800 bg-[#111114] p-5 transition-colors hover:border-zinc-700"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {inc.severity === "critical" ? (
                      <AlertTriangle className="h-4 w-4 text-rose-400" />
                    ) : inc.severity === "warning" ? (
                      <Clock className="h-4 w-4 text-amber-400" />
                    ) : (
                      <Wrench className="h-4 w-4 text-indigo-400" />
                    )}

                    <Link
                      href={`/monitors/${inc.monitorId}`}
                      className="text-sm sm:text-base font-semibold text-zinc-100 hover:text-emerald-300"
                    >
                      {inc.monitorName}
                    </Link>

                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] uppercase ${
                        inc.status === "ongoing"
                          ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                          : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      }`}
                    >
                      {inc.status}
                    </span>

                    <span className="font-mono text-xs text-zinc-500">HTTP {inc.httpCode}</span>
                  </div>

                  <p className="text-xs sm:text-sm text-zinc-300">{inc.cause}</p>

                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-zinc-400">
                    <span className="font-mono">Started: {inc.startedAt}</span>
                    <span>·</span>
                    <span className="font-mono">Duration: {inc.duration}</span>
                    <span>·</span>
                    <span>Notified:</span>
                    {inc.notificationsSent.map((ch) => (
                      <span
                        key={ch}
                        className="rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 font-mono text-[10px] text-zinc-300"
                      >
                        {ch}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleResolve(inc.id)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  {inc.status === "ongoing" ? "Mark Resolved" : "Reopen"}
                </button>
              </div>
            </motion.article>
          ))}
          {!loading && filtered.length === 0 && (
            <div className="rounded-xl border border-dashed border-zinc-800 bg-[#111114] p-8 text-center text-xs text-zinc-500">
              No incidents recorded. All monitored endpoints are healthy.
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
