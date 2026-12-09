import { getDb } from "@/lib/db";

export type AlertProvider = "Resend" | "Telegram" | "Discord";

export interface AlertPayload {
  monitorName: string;
  monitorUrl: string;
  severity: "critical" | "warning" | "resolved";
  message: string;
  httpCode?: number;
  rttMs?: number;
}

export interface DispatchResult {
  provider: AlertProvider;
  ok: boolean;
  configured: boolean;
  latencyMs: number;
  error?: string;
}

/**
 * Computes exponential backoff delay in milliseconds: 30s * 2^attempt (capped at 30m).
 */
export function computeBackoffMs(attempt: number): number {
  const baseMs = 30_000;
  const maxMs = 1_800_000;
  return Math.min(maxMs, baseMs * Math.pow(2, Math.max(0, attempt)));
}

function buildAlertHtml(alert: AlertPayload): string {
  const isDown = alert.severity === "critical";
  const isResolved = alert.severity === "resolved";
  const accent = isDown ? "#ef4444" : isResolved ? "#10b981" : "#f59e0b";
  const bgTint = isDown
    ? "rgba(239,68,68,0.12)"
    : isResolved
      ? "rgba(16,185,129,0.12)"
      : "rgba(245,158,11,0.12)";
  const badgeText = isDown
    ? "CRITICAL · SERVICE DOWN"
    : isResolved
      ? "OPERATIONAL · RECOVERED"
      : "WARNING · ALERT";

  return `
  <div style="background:#09090b;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#fafafa;">
    <div style="max-width:560px;margin:0 auto;background:#111114;border:1px solid #27272a;border-radius:12px;overflow:hidden;">
      <div style="padding:18px 24px;border-bottom:1px solid #27272a;display:flex;align-items:center;justify-content:space-between;">
        <span style="font-size:15px;font-weight:700;color:#fafafa;">ServerPulse</span>
        <span style="font-size:11px;font-family:monospace;padding:4px 10px;border-radius:999px;background:${bgTint};color:${accent};border:1px solid ${accent};">
          ${badgeText}
        </span>
      </div>
      <div style="padding:24px;">
        <div style="border-left:4px solid ${accent};background:${bgTint};padding:14px 16px;border-radius:8px;margin-bottom:20px;">
          <div style="font-size:16px;font-weight:600;color:#ffffff;margin-bottom:4px;">${alert.monitorName}</div>
          <div style="font-size:13px;color:#d4d4d8;">${alert.message}</div>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:13px;color:#a1a1aa;">
          <tr>
            <td style="padding:8px 0;border-bottom:1px solid #27272a;">Endpoint URL</td>
            <td style="padding:8px 0;border-bottom:1px solid #27272a;text-align:right;font-family:monospace;color:#fafafa;">${alert.monitorUrl}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;border-bottom:1px solid #27272a;">HTTP Status</td>
            <td style="padding:8px 0;border-bottom:1px solid #27272a;text-align:right;font-family:monospace;color:${accent};">${alert.httpCode ?? "N/A"}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;">Response Time (RTT)</td>
            <td style="padding:8px 0;text-align:right;font-family:monospace;color:#fafafa;">${alert.rttMs ?? 0} ms</td>
          </tr>
        </table>
      </div>
      <div style="padding:14px 24px;border-top:1px solid #27272a;font-size:11px;color:#71717a;font-family:monospace;">
        ServerPulse Infrastructure Monitor · Developed by Vrutik Patel
      </div>
    </div>
  </div>`;
}

export async function sendResendEmail(
  alert: AlertPayload,
  override?: { apiKey?: string; toEmail?: string; fromEmail?: string }
): Promise<DispatchResult> {
  const apiKey = override?.apiKey || process.env.RESEND_API_KEY;
  const to = override?.toEmail || process.env.ALERT_TO_EMAIL;
  const from =
    override?.fromEmail || process.env.RESEND_FROM_EMAIL || "ServerPulse <onboarding@resend.dev>";

  if (!apiKey || !to) {
    return { provider: "Resend", ok: false, configured: false, latencyMs: 0, error: "Not configured" };
  }

  const start = performance.now();
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: `[ServerPulse ${alert.severity === "resolved" ? "OK" : alert.severity.toUpperCase()}] ${alert.monitorName}`,
        html: buildAlertHtml(alert),
        text: `${alert.monitorName} (${alert.monitorUrl})\nStatus: ${alert.severity.toUpperCase()}\nDetails: ${alert.message}\nHTTP: ${alert.httpCode ?? "N/A"} | RTT: ${alert.rttMs ?? 0}ms`,
      }),
    });

    const latencyMs = Math.round(performance.now() - start);
    if (!res.ok) {
      const errText = await res.text();
      return { provider: "Resend", ok: false, configured: true, latencyMs, error: errText };
    }
    return { provider: "Resend", ok: true, configured: true, latencyMs };
  } catch (err) {
    return {
      provider: "Resend",
      ok: false,
      configured: true,
      latencyMs: Math.round(performance.now() - start),
      error: err instanceof Error ? err.message : "Resend request failed",
    };
  }
}

export async function sendTelegramAlert(
  alert: AlertPayload,
  override?: { botToken?: string; chatId?: string }
): Promise<DispatchResult> {
  const token = override?.botToken || process.env.TELEGRAM_BOT_TOKEN;
  const chatId = override?.chatId || process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return { provider: "Telegram", ok: false, configured: false, latencyMs: 0, error: "Not configured" };
  }

  const start = performance.now();
  const icon = alert.severity === "resolved" ? "✅" : alert.severity === "warning" ? "⚠️" : "🚨";
  const text = `${icon} *ServerPulse ${alert.severity.toUpperCase()}*\n*Monitor:* ${alert.monitorName}\n*URL:* ${alert.monitorUrl}\n*Details:* ${alert.message}`;

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "Markdown",
      }),
    });

    const latencyMs = Math.round(performance.now() - start);
    if (!res.ok) {
      const errText = await res.text();
      return { provider: "Telegram", ok: false, configured: true, latencyMs, error: errText };
    }
    return { provider: "Telegram", ok: true, configured: true, latencyMs };
  } catch (err) {
    return {
      provider: "Telegram",
      ok: false,
      configured: true,
      latencyMs: Math.round(performance.now() - start),
      error: err instanceof Error ? err.message : "Telegram request failed",
    };
  }
}

export async function sendDiscordAlert(
  alert: AlertPayload,
  override?: { webhookUrl?: string }
): Promise<DispatchResult> {
  const webhookUrl = override?.webhookUrl || process.env.DISCORD_WEBHOOK_URL;
  if (!webhookUrl) {
    return { provider: "Discord", ok: false, configured: false, latencyMs: 0, error: "Not configured" };
  }

  const start = performance.now();
  const color =
    alert.severity === "resolved" ? 0x10b981 : alert.severity === "warning" ? 0xf59e0b : 0xef4444;

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        embeds: [
          {
            title: `ServerPulse ${alert.severity.toUpperCase()}: ${alert.monitorName}`,
            description: alert.message,
            color,
            fields: [
              { name: "Endpoint", value: alert.monitorUrl, inline: false },
              { name: "HTTP Status", value: String(alert.httpCode ?? "N/A"), inline: true },
              { name: "RTT", value: `${alert.rttMs ?? 0} ms`, inline: true },
            ],
            timestamp: new Date().toISOString(),
          },
        ],
      }),
    });

    const latencyMs = Math.round(performance.now() - start);
    if (!res.ok) {
      const errText = await res.text();
      return { provider: "Discord", ok: false, configured: true, latencyMs, error: errText };
    }
    return { provider: "Discord", ok: true, configured: true, latencyMs };
  } catch (err) {
    return {
      provider: "Discord",
      ok: false,
      configured: true,
      latencyMs: Math.round(performance.now() - start),
      error: err instanceof Error ? err.message : "Discord request failed",
    };
  }
}

/**
 * Dispatches an alert independently to all configured providers in parallel,
 * loading user-saved credentials from Neon PostgreSQL when userId is provided.
 */
export async function dispatchAllAlerts(
  alert: AlertPayload,
  userId?: string | null
): Promise<DispatchResult[]> {
  let resendCfg: { apiKey?: string; toEmail?: string } = {};
  let tgCfg: { botToken?: string; chatId?: string } = {};
  let discordCfg: { webhookUrl?: string } = {};

  const sql = getDb();
  if (sql && userId) {
    try {
      const rows = await sql`
        SELECT provider, target_label, enabled
        FROM notification_channels
        WHERE user_id = ${userId} AND enabled = true
      `;
      for (const r of rows) {
        const parsed = JSON.parse(String(r.target_label));
        if (r.provider === "Resend") resendCfg = parsed;
        if (r.provider === "Telegram") tgCfg = parsed;
        if (r.provider === "Discord") discordCfg = parsed;
      }
    } catch {}
  }

  const results = await Promise.all([
    sendResendEmail(alert, resendCfg),
    sendTelegramAlert(alert, tgCfg),
    sendDiscordAlert(alert, discordCfg),
  ]);

  if (sql) {
    for (const r of results) {
      if (!r.configured) continue;
      try {
        const logPayload = JSON.stringify({
          monitorName: alert.monitorName,
          monitorUrl: alert.monitorUrl,
          userId: userId ?? null,
        });
        await sql`
          INSERT INTO notification_queue (provider, payload, status, attempts, latency_ms, last_error)
          VALUES (${r.provider}, ${logPayload}::jsonb, ${r.ok ? "delivered" : "retrying"}, 1, ${r.latencyMs ?? 0}, ${r.error ?? null})
        `;
      } catch {}
    }
  }

  return results;
}
