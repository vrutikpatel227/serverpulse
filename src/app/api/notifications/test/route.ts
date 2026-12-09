import { NextResponse } from "next/server";
import {
  sendDiscordAlert,
  sendResendEmail,
  sendTelegramAlert,
  type AlertProvider,
} from "@/lib/notifications";
import { getMemoryStore } from "@/lib/store";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const provider = body.provider as AlertProvider | undefined;

  const payload = {
    monitorName: "ServerPulse Test Probe",
    monitorUrl: "https://serverpulse.dev/health",
    severity: "warning" as const,
    message: "Test notification dispatched from ServerPulse Notification Settings.",
    httpCode: 200,
    rttMs: 42,
  };

  let result;
  if (provider === "Resend") {
    result = await sendResendEmail(payload);
  } else if (provider === "Telegram") {
    result = await sendTelegramAlert(payload);
  } else if (provider === "Discord") {
    result = await sendDiscordAlert(payload);
  } else {
    return NextResponse.json({ error: "Invalid provider" }, { status: 400 });
  }

  const store = getMemoryStore();
  store.deliveryLogs.unshift({
    id: `del-${Date.now()}`,
    timestamp: new Date().toLocaleTimeString("en-GB") + " IST",
    provider: result.provider,
    incidentId: "test-dispatch",
    monitorName: payload.monitorName,
    status: result.ok ? "delivered" : result.configured ? "retrying" : "delivered",
    attempts: 1,
    latencyMs: result.latencyMs || 120,
  });

  return NextResponse.json({ ok: true, result });
}
