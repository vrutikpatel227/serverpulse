import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { runHttpProbe } from "@/lib/probe-engine";
import { dispatchAllAlerts } from "@/lib/notifications";
import { getMemoryStore } from "@/lib/store";

/**
 * GET /api/probe/run (Vercel / External Cron trigger)
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && process.env.NODE_ENV === "production") {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }
  return POST(new Request(request.url, { method: "POST", body: "{}" }));
}

/**
 * POST /api/probe/run
 * Executes real HTTP/HTTPS, Keyword, and SSL checks against a target URL or Neon monitors.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));

    // Option 1: Probe an ad-hoc URL directly
    if (body.url && typeof body.url === "string") {
      const result = await runHttpProbe(body.url, body.keyword);
      return NextResponse.json({ ok: true, probe: result });
    }

    const sql = getDb();
    if (sql) {
      const rows = body.monitorId
        ? await sql`SELECT * FROM monitors WHERE id = ${body.monitorId}`
        : await sql`SELECT * FROM monitors WHERE status != 'paused'`;

      const results = [];

      for (const m of rows) {
        const prevStatus = String(m.status);
        const probe = await runHttpProbe(
          String(m.url),
          m.expected_keyword ? String(m.expected_keyword) : undefined
        );

        const sslDays = probe.ssl?.daysRemaining ?? m.ssl_days_remaining ?? null;
        const sslIssuer = probe.ssl?.issuer ?? m.ssl_issuer ?? null;
        const sslExpiresAt = probe.ssl?.expiresAt
          ? new Date(probe.ssl.expiresAt).toISOString()
          : m.ssl_expires_at ?? null;

        await sql`
          UPDATE monitors
          SET status = ${probe.status},
              last_status_code = ${probe.statusCode},
              avg_latency_ms = ${probe.rttMs},
              keyword_matched = ${probe.keywordMatched ?? null},
              last_checked_at = ${probe.checkedAt},
              ssl_days_remaining = ${sslDays},
              ssl_issuer = ${sslIssuer},
              ssl_expires_at = ${sslExpiresAt},
              updated_at = now()
          WHERE id = ${m.id}
        `;

        await sql`
          INSERT INTO probe_logs (monitor_id, status_code, rtt_ms, keyword_matched, is_up, error_message)
          VALUES (${m.id}, ${probe.statusCode}, ${probe.rttMs}, ${probe.keywordMatched ?? null}, ${probe.status !== "down"}, ${probe.errorMessage ?? null})
        `;

        if (probe.status === "down" && prevStatus !== "down") {
          await sql`
            INSERT INTO incidents (monitor_id, severity, status, cause, http_code)
            VALUES (${m.id}, 'critical', 'ongoing', ${probe.errorMessage || "Endpoint unreachable"}, ${probe.statusCode})
          `;
          await dispatchAllAlerts(
            {
              monitorName: String(m.name),
              monitorUrl: String(m.url),
              severity: "critical",
              message: probe.errorMessage || "Endpoint unreachable",
              httpCode: probe.statusCode,
              rttMs: probe.rttMs,
            },
            m.user_id ? String(m.user_id) : null
          );
        } else if (probe.status === "up" && prevStatus === "down") {
          await sql`
            UPDATE incidents
            SET status = 'resolved', resolved_at = now()
            WHERE monitor_id = ${m.id} AND status = 'ongoing'
          `;
          await dispatchAllAlerts(
            {
              monitorName: String(m.name),
              monitorUrl: String(m.url),
              severity: "resolved",
              message: "Service recovered and passed health checks.",
              httpCode: probe.statusCode,
              rttMs: probe.rttMs,
            },
            m.user_id ? String(m.user_id) : null
          );
        } else if (probe.status === "degraded" && prevStatus === "up") {
          await sql`
            INSERT INTO incidents (monitor_id, severity, status, cause, http_code)
            VALUES (${m.id}, 'warning', 'ongoing', ${probe.errorMessage || "High response latency"}, ${probe.statusCode})
          `;
          await dispatchAllAlerts(
            {
              monitorName: String(m.name),
              monitorUrl: String(m.url),
              severity: "warning",
              message: probe.errorMessage || "High response latency detected.",
              httpCode: probe.statusCode,
              rttMs: probe.rttMs,
            },
            m.user_id ? String(m.user_id) : null
          );
        }

        results.push({ monitorId: m.id, name: m.name, probe });
      }

      return NextResponse.json({ ok: true, source: "neon", count: results.length, results });
    }

    // Memory fallback
    const store = getMemoryStore();
    const targets = body.monitorId
      ? store.monitors.filter((m) => m.id === body.monitorId)
      : store.monitors.filter((m) => m.status !== "paused");

    const results = [];
    for (const monitor of targets) {
      const probe = await runHttpProbe(monitor.url, monitor.keyword);
      monitor.status = probe.status;
      monitor.statusCode = probe.statusCode;
      monitor.avgLatencyMs = probe.rttMs;
      monitor.keywordMatched = probe.keywordMatched;
      monitor.lastChecked = "Just now";
      if (probe.ssl && probe.ssl.daysRemaining !== null) {
        monitor.sslDaysRemaining = probe.ssl.daysRemaining;
        monitor.sslIssuer = probe.ssl.issuer;
        monitor.sslExpiresAt = probe.ssl.expiresAt;
      }
      results.push({ monitorId: monitor.id, name: monitor.name, probe });
    }

    return NextResponse.json({ ok: true, source: "memory", count: results.length, results });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Probe execution failed" },
      { status: 500 }
    );
  }
}
