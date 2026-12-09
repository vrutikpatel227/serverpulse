import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

function maskSecret(val?: string): string {
  if (!val || val.length < 6) return val ? "••••••" : "";
  return `${val.slice(0, 4)}••••••${val.slice(-4)}`;
}

export async function GET() {
  const sql = getDb();
  const user = await getSessionUser();

  const status = {
    Resend: {
      configured: Boolean(process.env.RESEND_API_KEY && process.env.ALERT_TO_EMAIL),
      enabled: true,
      summary: process.env.ALERT_TO_EMAIL || "",
      maskedSecret: maskSecret(process.env.RESEND_API_KEY),
      targetValue: process.env.ALERT_TO_EMAIL || "",
    },
    Telegram: {
      configured: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
      enabled: true,
      summary: process.env.TELEGRAM_CHAT_ID ? `Chat ${process.env.TELEGRAM_CHAT_ID}` : "",
      maskedSecret: maskSecret(process.env.TELEGRAM_BOT_TOKEN),
      targetValue: process.env.TELEGRAM_CHAT_ID || "",
    },
    Discord: {
      configured: Boolean(process.env.DISCORD_WEBHOOK_URL),
      enabled: true,
      summary: process.env.DISCORD_WEBHOOK_URL ? "Webhook configured" : "",
      maskedSecret: maskSecret(process.env.DISCORD_WEBHOOK_URL),
      targetValue: "",
    },
  };

  let logs: Array<{
    id: string;
    timestamp: string;
    provider: string;
    incidentId: string;
    monitorName: string;
    status: string;
    attempts: number;
    latencyMs: number;
  }> = [];

  if (sql && user) {
    const rows = await sql`
      SELECT provider, target_label, enabled
      FROM notification_channels
      WHERE user_id = ${user.id}
    `;
    for (const r of rows) {
      const p = String(r.provider) as "Resend" | "Telegram" | "Discord";
      if (status[p]) {
        status[p].configured = true;
        status[p].enabled = Boolean(r.enabled);
        try {
          const parsed = JSON.parse(String(r.target_label));
          if (p === "Resend") {
            status[p].summary = parsed.toEmail || "";
            status[p].targetValue = parsed.toEmail || "";
            status[p].maskedSecret = maskSecret(parsed.apiKey);
          }
          if (p === "Telegram") {
            status[p].summary = parsed.chatId ? `Chat ${parsed.chatId}` : "";
            status[p].targetValue = parsed.chatId || "";
            status[p].maskedSecret = maskSecret(parsed.botToken);
          }
          if (p === "Discord") {
            status[p].summary = "Webhook saved in Neon";
            status[p].maskedSecret = maskSecret(parsed.webhookUrl);
          }
        } catch {}
      }
    }

    try {
      const logRows = await sql`
        SELECT id, provider, payload, status, attempts, latency_ms, created_at
        FROM notification_queue
        WHERE payload->>'userId' = ${user.id} OR payload->>'userId' IS NULL
        ORDER BY created_at DESC
        LIMIT 25
      `;
      logs = logRows.map((l) => {
        const p = (l.payload || {}) as { monitorName?: string };
        return {
          id: String(l.id),
          timestamp: new Date(String(l.created_at)).toLocaleTimeString("en-GB"),
          provider: String(l.provider),
          incidentId: String(l.id),
          monitorName: String(p.monitorName || "Alert Dispatch"),
          status: String(l.status),
          attempts: Number(l.attempts ?? 1),
          latencyMs: Number(l.latency_ms ?? 0),
        };
      });
    } catch {}
  }

  return NextResponse.json({ ok: true, channels: status, logs });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const provider = String(body.provider || "") as "Resend" | "Telegram" | "Discord";
    if (!["Resend", "Telegram", "Discord"].includes(provider)) {
      return NextResponse.json({ error: "Invalid provider" }, { status: 400 });
    }

    const sql = getDb();
    const user = await getSessionUser();
    if (!sql || !user) {
      return NextResponse.json(
        { error: "Sign in with Neon PostgreSQL enabled to save channel credentials." },
        { status: 401 }
      );
    }

    const configJson = JSON.stringify(body.config || {});
    const existing = await sql`
      SELECT id FROM notification_channels
      WHERE user_id = ${user.id} AND provider = ${provider}
      LIMIT 1
    `;

    if (existing.length > 0) {
      await sql`
        UPDATE notification_channels
        SET target_label = ${configJson}, enabled = ${Boolean(body.enabled ?? true)}
        WHERE id = ${existing[0].id}
      `;
    } else {
      await sql`
        INSERT INTO notification_channels (user_id, provider, name, target_label, enabled)
        VALUES (${user.id}, ${provider}, ${`${provider} Alerts`}, ${configJson}, ${Boolean(body.enabled ?? true)})
      `;
    }

    return NextResponse.json({ ok: true, provider });
  } catch {
    return NextResponse.json({ error: "Failed to save notification configuration." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const sql = getDb();
    const user = await getSessionUser();
    if (!sql || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Delete a single log or clear all logs for this user
    if (body.type === "logs") {
      if (body.logId) {
        await sql`
          DELETE FROM notification_queue
          WHERE id = ${String(body.logId)}
            AND (payload->>'userId' = ${user.id} OR payload->>'userId' IS NULL)
        `;
      } else {
        await sql`
          DELETE FROM notification_queue
          WHERE payload->>'userId' = ${user.id} OR payload->>'userId' IS NULL
        `;
      }
      return NextResponse.json({ ok: true, cleared: "logs" });
    }

    const provider = String(body.provider || "") as "Resend" | "Telegram" | "Discord";
    if (!["Resend", "Telegram", "Discord"].includes(provider)) {
      return NextResponse.json({ error: "Invalid provider" }, { status: 400 });
    }

    await sql`
      DELETE FROM notification_channels
      WHERE user_id = ${user.id} AND provider = ${provider}
    `;

    return NextResponse.json({ ok: true, deleted: provider });
  } catch {
    return NextResponse.json({ error: "Failed to delete." }, { status: 500 });
  }
}
