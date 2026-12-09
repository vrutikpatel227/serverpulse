import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import {
  sendDiscordAlert,
  sendResendEmail,
  sendTelegramAlert,
  type AlertProvider,
} from "@/lib/notifications";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const provider = body.provider as AlertProvider | undefined;

  const payload = {
    monitorName: "ServerPulse Test Probe",
    monitorUrl: "https://serverpulse-k0ft.onrender.com",
    severity: "warning" as const,
    message: "Test notification dispatched from your ServerPulse Dashboard.",
    httpCode: 200,
    rttMs: 42,
  };

  let savedConfig: Record<string, string> = {};
  const sql = getDb();
  const user = await getSessionUser();
  if (sql && user && provider) {
    const rows = await sql`
      SELECT target_label FROM notification_channels
      WHERE user_id = ${user.id} AND provider = ${provider}
      LIMIT 1
    `;
    if (rows.length > 0) {
      try {
        savedConfig = JSON.parse(String(rows[0].target_label));
      } catch {}
    }
  }

  let result;
  if (provider === "Resend") {
    result = await sendResendEmail(payload, {
      apiKey: savedConfig.apiKey,
      toEmail: savedConfig.toEmail,
    });
  } else if (provider === "Telegram") {
    result = await sendTelegramAlert(payload, {
      botToken: savedConfig.botToken,
      chatId: savedConfig.chatId,
    });
  } else if (provider === "Discord") {
    result = await sendDiscordAlert(payload, {
      webhookUrl: savedConfig.webhookUrl,
    });
  } else {
    return NextResponse.json({ error: "Invalid provider" }, { status: 400 });
  }

  return NextResponse.json({ ok: true, result });
}
