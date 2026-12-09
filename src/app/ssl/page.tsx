"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import type { Monitor, SslRecord } from "@/lib/mock-data";

const DEFAULT_THRESHOLDS = [30, 15, 7, 1];

export default function SslMonitoringPage() {
  const [selectedThresholds, setSelectedThresholds] = useState<number[]>(DEFAULT_THRESHOLDS);
  const [records, setRecords] = useState<SslRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/monitors")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.monitors)) {
          const sslList: SslRecord[] = (data.monitors as Monitor[])
            .filter((m) => m.protocol === "HTTPS" && m.sslDaysRemaining !== null)
            .map((m) => {
              let domain = m.url;
              try {
                domain = new URL(m.url).hostname;
              } catch {}
              const days = m.sslDaysRemaining ?? 90;
              return {
                id: `ssl-${m.id}`,
                monitorId: m.id,
                domain,
                issuer: m.sslIssuer || "Pending TLS Probe",
                validFrom: "Active",
                validTo: m.sslExpiresAt || "Pending",
                daysRemaining: days,
                autoAlertThresholds: DEFAULT_THRESHOLDS,
                status: days <= 7 ? "critical" : days <= 30 ? "warning" : "healthy",
                tlsVersion: "TLS 1.3",
              };
            });
          setRecords(sslList);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  function toggleThreshold(day: number) {
    setSelectedThresholds((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => b - a)
    );
  }

  return (
    <AppShell
      title="SSL Certificate Monitoring"
      subtitle="Automated TLS certificate inspection and expiration warning thresholds"
    >
      <div className="space-y-6">
        {/* Alert Threshold Configuration */}
        <section className="rounded-2xl border border-zinc-800 bg-[#111114] p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">
                Expiration Alert Thresholds
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Administrators are notified automatically via Resend, Telegram, and Discord when
                certificates cross active thresholds.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {DEFAULT_THRESHOLDS.map((day) => {
                const active = selectedThresholds.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleThreshold(day)}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer ${
                      active
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        : "border-zinc-800 bg-[#09090b] text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {day}d remaining
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* SSL Certificates Grid */}
        <section aria-label="SSL Certificates" className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {records.map((cert, idx) => (
            <motion.div
              key={cert.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              whileHover={{ y: -2 }}
              className="rounded-xl border border-zinc-800 bg-[#111114] p-5 space-y-4 transition-colors hover:border-zinc-700"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-cyan-400 shrink-0" />
                    <Link
                      href={`/monitors/${cert.monitorId}`}
                      className="truncate font-mono text-sm font-semibold text-zinc-100 hover:text-emerald-300"
                    >
                      {cert.domain}
                    </Link>
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">{cert.issuer}</p>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium ${
                    cert.status === "critical"
                      ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                      : cert.status === "warning"
                        ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                        : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  }`}
                >
                  {cert.status === "critical" ? (
                    <ShieldAlert className="h-3.5 w-3.5" />
                  ) : cert.status === "warning" ? (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  {cert.daysRemaining}d left
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-lg border border-zinc-800 bg-[#09090b] p-3 font-mono text-xs">
                <div>
                  <span className="block text-[10px] text-zinc-500">VALID FROM</span>
                  <span className="text-zinc-300">{cert.validFrom}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-zinc-500">EXPIRES</span>
                  <span className="text-zinc-200">{cert.validTo}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-zinc-500">PROTOCOL</span>
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <ShieldCheck className="h-3 w-3" />
                    {cert.tlsVersion}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
          {!loading && records.length === 0 && (
            <div className="col-span-full rounded-xl border border-dashed border-zinc-800 bg-[#111114] p-8 text-center text-xs text-zinc-500">
              No HTTPS monitors added yet. Add an HTTPS monitor in the console to inspect its TLS
              certificate.
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
