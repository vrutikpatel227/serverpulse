"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Mail,
  MessageSquare,
  RefreshCw,
  Send,
  Terminal,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { MOCK_CHANNELS, type DeliveryLog, type NotificationChannel } from "@/lib/mock-data";

const SETUP_GUIDES = [
  {
    id: "Resend",
    title: "Resend Email Alerts (Free Tier: 3,000 emails/mo)",
    steps: [
      "1. Sign up free at resend.com and go to API Keys -> Create API Key.",
      "2. Copy your key (starts with re_...) and add it to .env.local.",
      "3. Set ALERT_TO_EMAIL to the email address where you want downtime & SSL alerts.",
      "4. Restart the server and click 'Send Test' above to verify real email delivery.",
    ],
    envSnippet: `RESEND_API_KEY=re_your_key_here\nRESEND_FROM_EMAIL=ServerPulse Alerts <onboarding@resend.dev>\nALERT_TO_EMAIL=your-email@gmail.com`,
  },
  {
    id: "Telegram",
    title: "Telegram Bot Alerts (100% Free & Instant)",
    steps: [
      "1. Open Telegram, search for @BotFather, and send /newbot to get your Bot Token.",
      "2. Start a chat with your new bot (or add it to a group) and send any message like 'hi'.",
      "3. Open https://api.telegram.org/bot<YOUR_TOKEN>/getUpdates in your browser to copy your chat.id.",
      "4. Paste both into .env.local, restart the server, and click 'Send Test' above.",
    ],
    envSnippet: `TELEGRAM_BOT_TOKEN=123456789:ABCdefGHIjklMNOpqrsTUVwxyz\nTELEGRAM_CHAT_ID=123456789`,
  },
  {
    id: "Discord",
    title: "Discord Webhook Alerts (100% Free)",
    steps: [
      "1. Open your Discord Server -> Channel Settings -> Integrations -> Webhooks.",
      "2. Click 'New Webhook', name it ServerPulse, and click 'Copy Webhook URL'.",
      "3. Paste the URL into DISCORD_WEBHOOK_URL in .env.local and restart the server.",
    ],
    envSnippet: `DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/your-id/your-token`,
  },
] as const;

export default function NotificationsPage() {
  const [channels, setChannels] = useState<NotificationChannel[]>(MOCK_CHANNELS);
  const [deliveryLogs, setDeliveryLogs] = useState<DeliveryLog[]>([]);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testFeedback, setTestFeedback] = useState<Record<string, string>>({});
  const [liveStatus, setLiveStatus] = useState<{
    resend: boolean;
    telegram: boolean;
    discord: boolean;
  }>({ resend: false, telegram: false, discord: false });
  const [activeGuide, setActiveGuide] = useState<"Resend" | "Telegram" | "Discord">("Resend");
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then((data) => {
        if (data.providers) {
          setLiveStatus(data.providers);
        }
      })
      .catch(() => {});
  }, []);

  function toggleChannel(id: string) {
    setChannels((prev) =>
      prev.map((ch) => (ch.id === id ? { ...ch, enabled: !ch.enabled } : ch))
    );
  }

  async function handleTest(id: string) {
    const ch = channels.find((c) => c.id === id);
    if (!ch) return;
    setTestingId(id);
    try {
      const res = await fetch("/api/notifications/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: ch.provider }),
      });
      const data = await res.json();
      if (data.result?.ok) {
        setTestFeedback((prev) => ({
          ...prev,
          [id]: `Delivered live (${data.result.latencyMs}ms)`,
        }));
      } else if (data.result && !data.result.configured) {
        setTestFeedback((prev) => ({
          ...prev,
          [id]: "Add keys in .env.local to send live",
        }));
      } else {
        setTestFeedback((prev) => ({
          ...prev,
          [id]: data.result?.error || "Failed",
        }));
      }
      setDeliveryLogs((prev) => [
        {
          id: `del-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString("en-GB"),
          provider: ch.provider,
          incidentId: "manual-test",
          monitorName: "Manual Test Dispatch",
          status: data.result?.ok ? "delivered" : "failed",
          attempts: 1,
          latencyMs: data.result?.latencyMs ?? 0,
        },
        ...prev,
      ]);
    } finally {
      setTestingId(null);
    }
  }

  const currentGuide = SETUP_GUIDES.find((g) => g.id === activeGuide) ?? SETUP_GUIDES[0];

  function copyEnv() {
    navigator.clipboard?.writeText(currentGuide.envSnippet);
    setCopiedSnippet(true);
    setTimeout(() => setCopiedSnippet(false), 1500);
  }

  return (
    <AppShell
      title="Notification Settings"
      subtitle="Resend, Telegram Bot, and Discord Webhook alerting with step-by-step setup"
    >
      <div className="space-y-6">
        {/* Channels */}
        <section
          aria-label="Configured Alert Channels"
          className="grid grid-cols-1 gap-4 lg:grid-cols-3"
        >
          {channels.map((ch) => {
            const Icon =
              ch.provider === "Resend"
                ? Mail
                : ch.provider === "Telegram"
                  ? Send
                  : MessageSquare;

            const isLiveConfigured =
              ch.provider === "Resend"
                ? liveStatus.resend
                : ch.provider === "Telegram"
                  ? liveStatus.telegram
                  : liveStatus.discord;

            return (
              <div
                key={ch.id}
                className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-[#111114] p-5 space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-200">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <h2 className="text-sm font-semibold text-zinc-100">{ch.name}</h2>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-zinc-400">
                            {ch.provider}
                          </span>
                          <span
                            className={`font-mono text-[10px] ${
                              isLiveConfigured ? "text-emerald-400" : "text-amber-400"
                            }`}
                          >
                            · {isLiveConfigured ? "LIVE READY" : "NEEDS .ENV"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={ch.enabled}
                      aria-label={`Toggle ${ch.name}`}
                      onClick={() => toggleChannel(ch.id)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                        ch.enabled ? "bg-emerald-500" : "bg-zinc-700"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                          ch.enabled ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  <p className="rounded-lg border border-zinc-800 bg-[#09090b] px-3 py-2 font-mono text-xs text-zinc-300 truncate">
                    {ch.target}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {ch.events.map((ev) => (
                      <span
                        key={ev}
                        className="rounded border border-zinc-800 bg-zinc-900/70 px-2 py-0.5 text-[11px] text-zinc-300"
                      >
                        {ev}
                      </span>
                    ))}
                  </div>

                  <p className="font-mono text-[11px] text-zinc-400">{ch.retryPolicy}</p>
                </div>

                <div className="space-y-2 border-t border-zinc-800 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-emerald-400">
                      {ch.successRate}% delivery
                    </span>
                    <button
                      type="button"
                      onClick={() => handleTest(ch.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                    >
                      {testingId === ch.id ? (
                        <RefreshCw className="h-3.5 w-3.5 animate-spin text-zinc-300" />
                      ) : testFeedback[ch.id]?.startsWith("Delivered") ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Bell className="h-3.5 w-3.5 text-zinc-400" />
                      )}
                      {testingId === ch.id ? "Sending..." : "Send Test"}
                    </button>
                  </div>
                  {testFeedback[ch.id] && (
                    <p className="font-mono text-[11px] text-zinc-400">{testFeedback[ch.id]}</p>
                  )}
                </div>
              </div>
            );
          })}
        </section>

        {/* Step-by-Step Easy Setup Guide */}
        <section className="rounded-xl border border-zinc-800 bg-[#111114] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-zinc-300" />
              <h2 className="text-sm font-semibold text-zinc-100">
                Step-by-Step Setup Guide (Resend, Telegram &amp; Discord)
              </h2>
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-[#09090b] p-0.5">
              {(["Resend", "Telegram", "Discord"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveGuide(tab)}
                  className={`relative rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    activeGuide === tab ? "text-zinc-950" : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {activeGuide === tab && (
                    <motion.span
                      layoutId="setup-guide-tab"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-zinc-100"
                    />
                  )}
                  <span className="relative z-10">{tab}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="space-y-2 text-xs text-zinc-300 leading-relaxed">
              <p className="font-semibold text-zinc-100">{currentGuide.title}</p>
              {currentGuide.steps.map((step) => (
                <p key={step} className="text-zinc-400">
                  {step}
                </p>
              ))}
            </div>

            <div className="rounded-lg border border-zinc-800 bg-[#09090b] p-4 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between font-mono text-[11px] text-zinc-500">
                <span>.env.local snippet</span>
                <button
                  type="button"
                  onClick={copyEnv}
                  className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-zinc-300 hover:text-white cursor-pointer"
                >
                  {copiedSnippet ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  {copiedSnippet ? "Copied" : "Copy"}
                </button>
              </div>
              <pre className="overflow-x-auto font-mono text-xs leading-5 text-emerald-300">
                {currentGuide.envSnippet}
              </pre>
            </div>
          </div>
        </section>

        {/* Delivery Audit Log */}
        <section className="rounded-xl border border-zinc-800 bg-[#111114] p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-zinc-100">
              Notification Queue &amp; Delivery Logs
            </h2>
            <p className="text-xs text-zinc-400">
              Failed alerts are queued in PostgreSQL with exponential backoff and duplicate
              suppression.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 font-mono text-[11px] text-zinc-400">
                  <th className="py-2.5 pr-4">TIME</th>
                  <th className="py-2.5 pr-4">PROVIDER</th>
                  <th className="py-2.5 pr-4">MONITOR</th>
                  <th className="py-2.5 pr-4">ATTEMPTS</th>
                  <th className="py-2.5 pr-4">LATENCY</th>
                  <th className="py-2.5">STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {deliveryLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-zinc-500">
                      No alert deliveries recorded yet. Click &ldquo;Send Test&rdquo; above to
                      verify a channel.
                    </td>
                  </tr>
                ) : (
                  deliveryLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-zinc-900/40">
                      <td className="py-3 pr-4 font-mono text-zinc-400">{log.timestamp}</td>
                      <td className="py-3 pr-4 font-medium text-zinc-200">{log.provider}</td>
                      <td className="py-3 pr-4 text-zinc-300">{log.monitorName}</td>
                      <td className="py-3 pr-4 font-mono text-zinc-300">{log.attempts}</td>
                      <td className="py-3 pr-4 font-mono text-zinc-400">{log.latencyMs} ms</td>
                      <td className="py-3">
                        <span
                          className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase ${
                            log.status === "delivered"
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                              : "border-red-500/40 bg-red-500/10 text-red-300"
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
