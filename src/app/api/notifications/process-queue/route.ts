import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  computeBackoffMs,
  sendDiscordAlert,
  sendResendEmail,
  sendTelegramAlert,
  type AlertPayload,
} from "@/lib/notifications";

/**
 * POST /api/notifications/process-queue
 * Retries failed/pending notifications in Neon PostgreSQL using exponential backoff.
 */
export async function POST() {
  const sql = getDb();
  if (!sql) {
    return NextResponse.json({
      ok: true,
      mode: "memory",
      processed: 0,
      message: "Neon DATABASE_URL not configured; queue retries skipped in local memory mode.",
    });
  }

  const items = await sql`
    SELECT id, provider, payload, attempts, max_attempts
    FROM notification_queue
    WHERE status IN ('pending', 'retrying')
      AND next_retry_at <= now()
    ORDER BY next_retry_at ASC
    LIMIT 20
  `;

  let delivered = 0;
  let rescheduled = 0;
  let failed = 0;

  for (const item of items) {
    const payload = item.payload as AlertPayload;
    const res =
      item.provider === "Resend"
        ? await sendResendEmail(payload)
        : item.provider === "Telegram"
          ? await sendTelegramAlert(payload)
          : await sendDiscordAlert(payload);

    const attempts = Number(item.attempts ?? 0) + 1;
    const maxAttempts = Number(item.max_attempts ?? 5);

    if (res.ok) {
      delivered++;
      await sql`
        UPDATE notification_queue
        SET status = 'delivered', attempts = ${attempts}, latency_ms = ${res.latencyMs}, updated_at = now()
        WHERE id = ${item.id}
      `;
    } else if (attempts >= maxAttempts) {
      failed++;
      await sql`
        UPDATE notification_queue
        SET status = 'failed', attempts = ${attempts}, last_error = ${res.error ?? "Max retries exceeded"}, updated_at = now()
        WHERE id = ${item.id}
      `;
    } else {
      rescheduled++;
      const nextRetryAt = new Date(Date.now() + computeBackoffMs(attempts)).toISOString();
      await sql`
        UPDATE notification_queue
        SET status = 'retrying', attempts = ${attempts}, next_retry_at = ${nextRetryAt}, last_error = ${res.error ?? "Delivery failed"}, updated_at = now()
        WHERE id = ${item.id}
      `;
    }
  }

  return NextResponse.json({
    ok: true,
    processed: items.length,
    delivered,
    rescheduled,
    failed,
  });
}
