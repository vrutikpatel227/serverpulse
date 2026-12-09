import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getMemoryStore } from "@/lib/store";
import { getSessionUser } from "@/lib/auth";
import { runHttpProbe } from "@/lib/probe-engine";
import type { Monitor } from "@/lib/mock-data";

export async function GET() {
  const sql = getDb();
  if (sql) {
    const user = await getSessionUser();
    const rows = user
      ? await sql`
          SELECT id, name, url, protocol, status, uptime_24h, uptime_30d, avg_latency_ms,
                 last_status_code, last_checked_at, interval_sec, expected_keyword,
                 keyword_matched, region, public_on_status_page, ssl_days_remaining,
                 ssl_issuer, ssl_expires_at
          FROM monitors
          WHERE user_id = ${user.id} OR user_id IS NULL
          ORDER BY created_at DESC
        `
      : await sql`
          SELECT id, name, url, protocol, status, uptime_24h, uptime_30d, avg_latency_ms,
                 last_status_code, last_checked_at, interval_sec, expected_keyword,
                 keyword_matched, region, public_on_status_page, ssl_days_remaining,
                 ssl_issuer, ssl_expires_at
          FROM monitors
          ORDER BY created_at DESC
        `;

    const monitors: Monitor[] = rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      url: String(r.url),
      protocol: r.protocol as "HTTP" | "HTTPS",
      status: r.status as Monitor["status"],
      uptime24h: Number(r.uptime_24h ?? 100),
      uptime30d: Number(r.uptime_30d ?? 100),
      avgLatencyMs: Number(r.avg_latency_ms ?? 0),
      lastChecked: r.last_checked_at
        ? new Date(String(r.last_checked_at)).toLocaleTimeString("en-GB")
        : "Pending",
      intervalSec: Number(r.interval_sec ?? 30),
      statusCode: Number(r.last_status_code ?? 200),
      keyword: r.expected_keyword ? String(r.expected_keyword) : undefined,
      keywordMatched: r.keyword_matched ?? undefined,
      region: String(r.region ?? "ap-south-1"),
      publicOnStatusPage: Boolean(r.public_on_status_page),
      sslDaysRemaining: r.ssl_days_remaining !== null ? Number(r.ssl_days_remaining) : null,
      sslIssuer: r.ssl_issuer ? String(r.ssl_issuer) : undefined,
      sslExpiresAt: r.ssl_expires_at ? String(r.ssl_expires_at).split("T")[0] : undefined,
      heartbeatStrip: Array.from({ length: 30 }, () =>
        r.status === "down" ? "down" : r.status === "degraded" ? "degraded" : "up"
      ),
      latencyHistory: [],
    }));

    return NextResponse.json({ source: "neon", monitors });
  }

  const store = getMemoryStore();
  return NextResponse.json({ source: "memory", monitors: store.monitors });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const url = String(body.url || "").trim();
    const intervalSec = Math.min(3600, Math.max(15, Number(body.intervalSec || 30)));
    const keyword = body.keyword ? String(body.keyword).trim() : null;
    const publicOnStatusPage = Boolean(body.publicOnStatusPage ?? true);
    const protocol = url.startsWith("https") ? "HTTPS" : "HTTP";

    if (!name || !url.startsWith("http")) {
      return NextResponse.json(
        { error: "Valid monitor name and HTTP/HTTPS URL are required." },
        { status: 400 }
      );
    }

    // Immediately run the first HTTP/HTTPS + Keyword + SSL probe so SSL & RTT show up right away
    const initialProbe = await runHttpProbe(url, keyword ?? undefined);

    const sql = getDb();
    if (sql) {
      const user = await getSessionUser();
      const sslDays = initialProbe.ssl?.daysRemaining ?? null;
      const sslIssuer = initialProbe.ssl?.issuer ?? null;
      const sslExpiresAt = initialProbe.ssl?.expiresAt
        ? new Date(initialProbe.ssl.expiresAt).toISOString()
        : null;

      const inserted = await sql`
        INSERT INTO monitors (
          user_id, name, url, protocol, interval_sec, expected_keyword, keyword_matched,
          public_on_status_page, status, avg_latency_ms, last_status_code, last_checked_at,
          ssl_days_remaining, ssl_issuer, ssl_expires_at
        )
        VALUES (
          ${user?.id ?? null}, ${name}, ${url}, ${protocol}, ${intervalSec}, ${keyword},
          ${initialProbe.keywordMatched ?? null}, ${publicOnStatusPage}, ${initialProbe.status},
          ${initialProbe.rttMs}, ${initialProbe.statusCode}, ${initialProbe.checkedAt},
          ${sslDays}, ${sslIssuer}, ${sslExpiresAt}
        )
        RETURNING *
      `;

      const row = inserted[0];
      return NextResponse.json(
        {
          ok: true,
          source: "neon",
          monitor: {
            id: String(row.id),
            name: String(row.name),
            url: String(row.url),
            protocol: row.protocol,
            status: row.status,
            uptime24h: Number(row.uptime_24h ?? 100),
            uptime30d: Number(row.uptime_30d ?? 100),
            avgLatencyMs: Number(row.avg_latency_ms ?? 0),
            lastChecked: "Just now",
            intervalSec: Number(row.interval_sec),
            statusCode: Number(row.last_status_code ?? 200),
            keyword: keyword ?? undefined,
            keywordMatched: initialProbe.keywordMatched,
            region: String(row.region ?? "ap-south-1"),
            publicOnStatusPage: Boolean(row.public_on_status_page),
            sslDaysRemaining: sslDays,
            sslIssuer: sslIssuer ?? undefined,
            sslExpiresAt: initialProbe.ssl?.expiresAt,
            heartbeatStrip: Array.from({ length: 30 }, () =>
              row.status === "down" ? "down" : row.status === "degraded" ? "degraded" : "up"
            ),
            latencyHistory: [
              {
                time: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
                ms: initialProbe.rttMs,
                status: initialProbe.statusCode,
              },
            ],
          },
        },
        { status: 201 }
      );
    }

    const newMonitor: Monitor = {
      id: `mon-${Date.now()}`,
      name,
      url,
      protocol,
      status: initialProbe.status,
      uptime24h: 100.0,
      uptime30d: 100.0,
      avgLatencyMs: initialProbe.rttMs,
      lastChecked: "Just now",
      intervalSec,
      statusCode: initialProbe.statusCode,
      keyword: keyword ?? undefined,
      keywordMatched: initialProbe.keywordMatched,
      region: "ap-south-1",
      publicOnStatusPage,
      sslDaysRemaining: initialProbe.ssl?.daysRemaining ?? null,
      sslIssuer: initialProbe.ssl?.issuer,
      sslExpiresAt: initialProbe.ssl?.expiresAt,
      heartbeatStrip: Array.from({ length: 30 }, () => "up"),
      latencyHistory: [],
    };

    const store = getMemoryStore();
    store.monitors.unshift(newMonitor);

    return NextResponse.json({ ok: true, source: "memory", monitor: newMonitor }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
