"use client";

import { useEffect, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import {
  Bell,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Mail,
  MessageSquare,
  RefreshCw,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import type { DeliveryLog } from "@/lib/mock-data";

type ProviderName = "Resend" | "Telegram" | "Discord";

const PROVIDER_STEPS: Record<
  ProviderName,
  {
    title: string;
    badge: string;
    linkLabel: string;
    linkHref: string;
    steps: Array<{ step: string; title: string; desc: string }>;
    note: string;
  }
> = {
  Resend: {
    title: "How to Connect Resend Email",
    badge: "3,000 free emails / mo",
    linkLabel: "Open resend.com",
    linkHref: "https://resend.com",
    steps: [
      {
        step: "01",
        title: "Generate API Key",
        desc: "Sign up at resend.com → API Keys → Create API Key (Sending access) and copy the key starting with re_...",
      },
      {
        step: "02",
        title: "Paste & Save Above",
        desc: "Paste the re_... key and your alert email address into the Resend Email card above, then click Save.",
      },
      {
        step: "03",
        title: "Send Test Alert",
        desc: "Click Send Test to dispatch a real email and verify it arrives in your inbox.",
      },
    ],
    note: "Free tier tip: Without a custom verified domain, Resend delivers test emails only to the email address used to create your Resend account.",
  },
  Telegram: {
    title: "How to Connect Telegram Bot",
    badge: "100% free & instant",
    linkLabel: "Open @BotFather",
    linkHref: "https://t.me/BotFather",
    steps: [
      {
        step: "01",
        title: "Create Bot Token",
        desc: "Message @BotFather on Telegram with /newbot, pick a name, and copy the Bot Token (123456:ABC...).",
      },
      {
        step: "02",
        title: "Get Your Chat ID",
        desc: "Send 'hi' to your new bot, then open api.telegram.org/bot<TOKEN>/getUpdates in your browser and copy the numeric chat.id.",
      },
      {
        step: "03",
        title: "Save & Test",
        desc: "Paste both values into the Telegram Bot card above, click Save, and hit Send Test for an instant Telegram ping.",
      },
    ],
    note: "Tip: For team alerts, add your bot to a Telegram group, send a message in the group, and use the negative group chat.id (e.g. -100...).",
  },
  Discord: {
    title: "How to Connect Discord Webhook",
    badge: "100% free",
    linkLabel: "Discord Webhook Docs",
    linkHref: "https://support.discord.com/hc/en-us/articles/228383668",
    steps: [
      {
        step: "01",
        title: "Create Channel Webhook",
        desc: "Open Discord → Channel Settings (gear icon) → Integrations → Webhooks → New Webhook.",
      },
      {
        step: "02",
        title: "Copy & Save URL",
        desc: "Click Copy Webhook URL, paste it into the Discord Webhook card above, and click Save.",
      },
      {
        step: "03",
        title: "Verify Embed Card",
        desc: "Click Send Test to post a formatted ServerPulse alert embed directly into your Discord channel.",
      },
    ],
    note: "Security: Webhook URLs are stored server-side in Neon PostgreSQL and never exposed publicly.",
  },
};

interface ChannelState {
  configured: boolean;
  summary: string;
  maskedSecret?: string;
  targetValue?: string;
}

export default function NotificationsPage() {
  const [channelStatus, setChannelStatus] = useState<Record<ProviderName, ChannelState>>({
    Resend: { configured: false, summary: "" },
    Telegram: { configured: false, summary: "" },
    Discord: { configured: false, summary: "" },
  });

  // Form states
  const [resendKey, setResendKey] = useState("");
  const [resendEmail, setResendEmail] = useState("");
  const [tgToken, setTgToken] = useState("");
  const [tgChatId, setTgChatId] = useState("");
  const [discordUrl, setDiscordUrl] = useState("");

  const [saving, setSaving] = useState<ProviderName | null>(null);
  const [savedFlag, setSavedFlag] = useState<Partial<Record<ProviderName, boolean>>>({});
  const [testing, setTesting] = useState<ProviderName | null>(null);
  const [feedback, setFeedback] = useState<Partial<Record<ProviderName, string>>>({});
  const [deliveryLogs, setDeliveryLogs] = useState<DeliveryLog[]>([]);
  const [guideTab, setGuideTab] = useState<ProviderName>("Resend");
  const [testSeverity, setTestSeverity] = useState<"resolved" | "warning" | "critical">("warning");

  async function loadChannels() {
    try {
      const res = await fetch("/api/notifications");
      const data = await res.json();
      if (data.channels) {
        setChannelStatus(data.channels);
      }
      if (Array.isArray(data.logs)) {
        setDeliveryLogs(data.logs);
      }
    } catch {}
  }

  async function handleDelete(provider: ProviderName) {
    const res = await fetch("/api/notifications", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider }),
    });
    if (res.ok) {
      if (provider === "Resend") {
        setResendKey("");
        setResendEmail("");
      } else if (provider === "Telegram") {
        setTgToken("");
        setTgChatId("");
      } else {
        setDiscordUrl("");
      }
      setSavedFlag((prev) => ({ ...prev, [provider]: false }));
      setFeedback((prev) => ({ ...prev, [provider]: "Deleted" }));
      await loadChannels();
    }
  }

  async function handleDeleteLog(logId?: string) {
    if (logId) {
      setDeliveryLogs((prev) => prev.filter((l) => l.id !== logId));
    } else {
      setDeliveryLogs([]);
    }
    await fetch("/api/notifications", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "logs", logId }),
    }).catch(() => {});
  }

  useEffect(() => {
    loadChannels();
  }, []);

  async function handleSave(e: FormEvent, provider: ProviderName) {
    e.preventDefault();
    setSaving(provider);
    setFeedback((prev) => ({ ...prev, [provider]: "" }));

    const config =
      provider === "Resend"
        ? { apiKey: resendKey.trim(), toEmail: resendEmail.trim() }
        : provider === "Telegram"
          ? { botToken: tgToken.trim(), chatId: tgChatId.trim() }
          : { webhookUrl: discordUrl.trim() };

    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, config, enabled: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback((prev) => ({ ...prev, [provider]: data.error || "Failed to save" }));
      } else {
        setSavedFlag((prev) => ({ ...prev, [provider]: true }));
        setFeedback((prev) => ({ ...prev, [provider]: "Saved ✓" }));
        await loadChannels();
      }
    } finally {
      setSaving(null);
    }
  }

  async function handleTest(provider: ProviderName) {
    setTesting(provider);
    try {
      const res = await fetch("/api/notifications/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, severity: testSeverity }),
      });
      const data = await res.json();
      const ok = Boolean(data.result?.ok);
      setFeedback((prev) => ({
        ...prev,
        [provider]: ok
          ? `Test alert delivered (${data.result.latencyMs}ms)`
          : data.result?.error || "Save credentials first, then test",
      }));

      await loadChannels();
    } finally {
      setTesting(null);
    }
  }

  return (
    <AppShell
      title="Notification Settings"
      subtitle="Configure and test Resend, Telegram Bot, and Discord alerts directly from your dashboard"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-[#111114] px-4 py-3">
          <span className="text-xs text-zinc-400">
            Test Alert Mode (applies when clicking <strong className="text-zinc-200">Send Test</strong>):
          </span>
          <div className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-[#09090b] p-0.5">
            {(
              [
                { id: "resolved", label: "Healthy (Green)" },
                { id: "warning", label: "Site Low (Amber)" },
                { id: "critical", label: "Site Down (Red)" },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setTestSeverity(mode.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  testSeverity === mode.id
                    ? "bg-zinc-100 text-zinc-950"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* RESEND */}
          <form
            onSubmit={(e) => handleSave(e, "Resend")}
            className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-[#111114] p-5 space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-200">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-100">Resend Email</h2>
                    <span
                      className={`inline-flex items-center gap-1.5 font-mono text-[10px] ${
                        channelStatus.Resend.configured ? "text-emerald-400" : "text-amber-400"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          channelStatus.Resend.configured ? "bg-emerald-400" : "bg-amber-400"
                        }`}
                      />
                      {channelStatus.Resend.configured ? "SAVED · READY" : "NOT CONFIGURED"}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-zinc-400">
                Get a free API key from resend.com (3,000 emails/mo) and paste it below.
              </p>

              {channelStatus.Resend.configured && (
                <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3 py-2 font-mono text-[11px] text-emerald-300 space-y-0.5">
                  <div className="truncate">Key: {channelStatus.Resend.maskedSecret || "Saved"}</div>
                  <div className="truncate">To: {channelStatus.Resend.summary}</div>
                </div>
              )}

              <div className="space-y-2.5">
                <input
                  type="password"
                  required
                  value={resendKey}
                  onChange={(e) => setResendKey(e.target.value)}
                  placeholder="Resend API Key (re_...)"
                  className="w-full rounded-lg border border-zinc-800 bg-[#09090b] px-3 py-2 font-mono text-xs text-zinc-100 placeholder-zinc-500 focus:border-zinc-600 focus:outline-none"
                />
                <input
                  type="email"
                  required
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  placeholder="Alert Email (e.g. admin@example.com)"
                  className="w-full rounded-lg border border-zinc-800 bg-[#09090b] px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-zinc-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2 border-t border-zinc-800 pt-3">
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={saving === "Resend"}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-white cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving === "Resend" ? "Saving..." : "Save"}
                </button>
                <button
                  type="button"
                  onClick={() => handleTest("Resend")}
                  disabled={testing === "Resend"}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                >
                  {testing === "Resend" ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Bell className="h-3.5 w-3.5" />
                  )}
                  Send Test
                </button>
                {channelStatus.Resend.configured && (
                  <button
                    type="button"
                    onClick={() => handleDelete("Resend")}
                    title="Delete Resend configuration"
                    aria-label="Delete Resend configuration"
                    className="inline-flex items-center justify-center rounded-lg border border-red-500/30 bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              {feedback.Resend && (
                <p
                  className={`inline-flex items-center gap-1.5 font-mono text-[11px] ${
                    savedFlag.Resend || feedback.Resend.includes("delivered")
                      ? "text-emerald-400"
                      : "text-zinc-300"
                  }`}
                >
                  {(savedFlag.Resend || feedback.Resend.includes("delivered")) && (
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  )}
                  {feedback.Resend}
                </p>
              )}
            </div>
          </form>

          {/* TELEGRAM */}
          <form
            onSubmit={(e) => handleSave(e, "Telegram")}
            className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-[#111114] p-5 space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-200">
                    <Send className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-100">Telegram Bot</h2>
                    <span
                      className={`inline-flex items-center gap-1.5 font-mono text-[10px] ${
                        channelStatus.Telegram.configured ? "text-emerald-400" : "text-amber-400"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          channelStatus.Telegram.configured ? "bg-emerald-400" : "bg-amber-400"
                        }`}
                      />
                      {channelStatus.Telegram.configured ? "SAVED · READY" : "NOT CONFIGURED"}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-zinc-400">
                Create a bot via @BotFather on Telegram, send &ldquo;hi&rdquo; to it, and enter
                your token &amp; chat ID.
              </p>

              {channelStatus.Telegram.configured && (
                <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3 py-2 font-mono text-[11px] text-emerald-300 space-y-0.5">
                  <div className="truncate">Token: {channelStatus.Telegram.maskedSecret || "Saved"}</div>
                  <div className="truncate">{channelStatus.Telegram.summary}</div>
                </div>
              )}

              <div className="space-y-2.5">
                <input
                  type="password"
                  required
                  value={tgToken}
                  onChange={(e) => setTgToken(e.target.value)}
                  placeholder="Bot Token (123456:ABC...)"
                  className="w-full rounded-lg border border-zinc-800 bg-[#09090b] px-3 py-2 font-mono text-xs text-zinc-100 placeholder-zinc-500 focus:border-zinc-600 focus:outline-none"
                />
                <input
                  type="text"
                  required
                  value={tgChatId}
                  onChange={(e) => setTgChatId(e.target.value)}
                  placeholder="Chat ID (e.g. 123456789)"
                  className="w-full rounded-lg border border-zinc-800 bg-[#09090b] px-3 py-2 font-mono text-xs text-zinc-100 placeholder-zinc-500 focus:border-zinc-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2 border-t border-zinc-800 pt-3">
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={saving === "Telegram"}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-white cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving === "Telegram" ? "Saving..." : "Save"}
                </button>
                <button
                  type="button"
                  onClick={() => handleTest("Telegram")}
                  disabled={testing === "Telegram"}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                >
                  {testing === "Telegram" ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Bell className="h-3.5 w-3.5" />
                  )}
                  Send Test
                </button>
                {channelStatus.Telegram.configured && (
                  <button
                    type="button"
                    onClick={() => handleDelete("Telegram")}
                    title="Delete Telegram configuration"
                    aria-label="Delete Telegram configuration"
                    className="inline-flex items-center justify-center rounded-lg border border-red-500/30 bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              {feedback.Telegram && (
                <p
                  className={`inline-flex items-center gap-1.5 font-mono text-[11px] ${
                    savedFlag.Telegram || feedback.Telegram.includes("delivered")
                      ? "text-emerald-400"
                      : "text-zinc-300"
                  }`}
                >
                  {(savedFlag.Telegram || feedback.Telegram.includes("delivered")) && (
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  )}
                  {feedback.Telegram}
                </p>
              )}
            </div>
          </form>

          {/* DISCORD */}
          <form
            onSubmit={(e) => handleSave(e, "Discord")}
            className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-[#111114] p-5 space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-200">
                    <MessageSquare className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-100">Discord Webhook</h2>
                    <span
                      className={`inline-flex items-center gap-1.5 font-mono text-[10px] ${
                        channelStatus.Discord.configured ? "text-emerald-400" : "text-amber-400"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          channelStatus.Discord.configured ? "bg-emerald-400" : "bg-amber-400"
                        }`}
                      />
                      {channelStatus.Discord.configured ? "SAVED · READY" : "NOT CONFIGURED"}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-zinc-400">
                Channel Settings → Integrations → Webhooks → Copy Webhook URL and paste below.
              </p>

              {channelStatus.Discord.configured && (
                <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3 py-2 font-mono text-[11px] text-emerald-300 truncate">
                  Webhook: {channelStatus.Discord.maskedSecret || "Saved"}
                </div>
              )}

              <div className="space-y-2.5">
                <input
                  type="url"
                  required
                  value={discordUrl}
                  onChange={(e) => setDiscordUrl(e.target.value)}
                  placeholder="https://discord.com/api/webhooks/..."
                  className="w-full rounded-lg border border-zinc-800 bg-[#09090b] px-3 py-2 font-mono text-xs text-zinc-100 placeholder-zinc-500 focus:border-zinc-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2 border-t border-zinc-800 pt-3">
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={saving === "Discord"}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-white cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving === "Discord" ? "Saving..." : "Save"}
                </button>
                <button
                  type="button"
                  onClick={() => handleTest("Discord")}
                  disabled={testing === "Discord"}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                >
                  {testing === "Discord" ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Bell className="h-3.5 w-3.5" />
                  )}
                  Send Test
                </button>
                {channelStatus.Discord.configured && (
                  <button
                    type="button"
                    onClick={() => handleDelete("Discord")}
                    title="Delete Discord configuration"
                    aria-label="Delete Discord configuration"
                    className="inline-flex items-center justify-center rounded-lg border border-red-500/30 bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              {feedback.Discord && (
                <p
                  className={`inline-flex items-center gap-1.5 font-mono text-[11px] ${
                    savedFlag.Discord || feedback.Discord.includes("delivered")
                      ? "text-emerald-400"
                      : "text-zinc-300"
                  }`}
                >
                  {(savedFlag.Discord || feedback.Discord.includes("delivered")) && (
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  )}
                  {feedback.Discord}
                </p>
              )}
            </div>
          </form>
        </div>

        {/* Interactive Step-by-Step Setup Guide */}
        <section className="rounded-xl border border-zinc-800 bg-[#111114] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-zinc-300" />
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">
                  Step-by-Step Connection Guide
                </h2>
                <p className="text-xs text-zinc-400">
                  Follow these 3 steps to generate credentials and test live alerts.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-[#09090b] p-0.5">
              {(["Resend", "Telegram", "Discord"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setGuideTab(tab)}
                  className={`relative rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    guideTab === tab ? "text-zinc-950" : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {guideTab === tab && (
                    <motion.span
                      layoutId="notif-guide-tab"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-zinc-100"
                    />
                  )}
                  <span className="relative z-10">{tab}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-[#09090b] px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="font-semibold text-zinc-100">{PROVIDER_STEPS[guideTab].title}</span>
              <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-400">
                {PROVIDER_STEPS[guideTab].badge}
              </span>
            </div>
            <a
              href={PROVIDER_STEPS[guideTab].linkHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-zinc-300 hover:text-white"
            >
              {PROVIDER_STEPS[guideTab].linkLabel}
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {PROVIDER_STEPS[guideTab].steps.map((s) => (
              <div
                key={s.step}
                className="rounded-lg border border-zinc-800 bg-[#09090b] p-4 space-y-1.5"
              >
                <span className="font-mono text-[11px] text-emerald-400">STEP {s.step}</span>
                <h3 className="text-xs sm:text-sm font-semibold text-zinc-100">{s.title}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>

          <p className="font-mono text-[11px] text-zinc-400">{PROVIDER_STEPS[guideTab].note}</p>
        </section>

        {/* Delivery Audit Log */}
        <section className="rounded-xl border border-zinc-800 bg-[#111114] p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">
                Notification Delivery Logs
              </h2>
              <p className="text-xs text-zinc-400">
                Real-time test and incident alert dispatch results.
              </p>
            </div>
            {deliveryLogs.length > 0 ? (
              <button
                type="button"
                onClick={() => handleDeleteLog()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All Logs
              </button>
            ) : (
              <CheckCircle2 className="h-4 w-4 text-zinc-500" />
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 font-mono text-[11px] text-zinc-400">
                  <th className="py-2.5 pr-4">TIME</th>
                  <th className="py-2.5 pr-4">PROVIDER</th>
                  <th className="py-2.5 pr-4">EVENT</th>
                  <th className="py-2.5 pr-4">ATTEMPTS</th>
                  <th className="py-2.5 pr-4">LATENCY</th>
                  <th className="py-2.5 pr-4">STATUS</th>
                  <th className="py-2.5 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {deliveryLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-zinc-500">
                      No alert deliveries recorded yet. Save a channel and click &ldquo;Send
                      Test&rdquo; above.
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
                      <td className="py-3 pr-4">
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
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteLog(log.id)}
                          title="Delete log"
                          aria-label="Delete log"
                          className="rounded border border-zinc-800 bg-zinc-900 p-1 text-zinc-400 hover:border-red-500/40 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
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
