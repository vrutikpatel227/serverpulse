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
        subject: `[ServerPulse ${alert.severity.toUpperCase()}] ${alert.monitorName}`,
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
 * Dispatches an alert independently to all configured providers in parallel.
 */
export async function dispatchAllAlerts(alert: AlertPayload): Promise<DispatchResult[]> {
  return Promise.all([
    sendResendEmail(alert),
    sendTelegramAlert(alert),
    sendDiscordAlert(alert),
  ]);
}
