import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "ServerPulse",
    database: "Neon PostgreSQL",
    databaseConfigured: isDatabaseConfigured(),
    providers: {
      resend: Boolean(process.env.RESEND_API_KEY && process.env.ALERT_TO_EMAIL),
      telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
      discord: Boolean(process.env.DISCORD_WEBHOOK_URL),
    },
    timestamp: new Date().toISOString(),
  });
}
