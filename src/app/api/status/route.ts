import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getMemoryStore } from "@/lib/store";

/**
 * GET /api/status
 * Privacy-safe public status endpoint.
 * Never exposes internal/private monitors, credentials, or webhook secrets.
 */
export async function GET() {
  const sql = getDb();
  if (sql) {
    const publicMonitors = await sql`
      SELECT id, name, status, uptime_24h, uptime_30d, avg_latency_ms
      FROM monitors
      WHERE public_on_status_page = true
      ORDER BY name ASC
    `;

    const publicIncidents = await sql`
      SELECT i.id, m.name as monitor_name, i.severity, i.status, i.started_at, i.cause
      FROM incidents i
      JOIN monitors m ON m.id = i.monitor_id
      WHERE m.public_on_status_page = true
      ORDER BY i.started_at DESC
      LIMIT 10
    `;

    return NextResponse.json({
      ok: true,
      source: "neon",
      monitors: publicMonitors,
      incidents: publicIncidents,
      updatedAt: new Date().toISOString(),
    });
  }

  const store = getMemoryStore();

  const publicMonitors = store.monitors
    .filter((m) => m.publicOnStatusPage)
    .map((m) => ({
      id: m.id,
      name: m.name,
      status: m.status,
      uptime24h: m.uptime24h,
      uptime30d: m.uptime30d,
      avgLatencyMs: m.avgLatencyMs,
      heartbeatStrip: m.heartbeatStrip,
    }));

  const publicIds = new Set(publicMonitors.map((m) => m.id));
  const publicIncidents = store.incidents
    .filter((i) => publicIds.has(i.monitorId))
    .map((i) => ({
      id: i.id,
      monitorName: i.monitorName,
      severity: i.severity,
      status: i.status,
      startedAt: i.startedAt,
      duration: i.duration,
      cause: i.cause,
    }));

  return NextResponse.json({
    ok: true,
    source: "memory",
    monitors: publicMonitors,
    incidents: publicIncidents,
    updatedAt: new Date().toISOString(),
  });
}
