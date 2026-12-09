import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getMemoryStore } from "@/lib/store";

export async function GET() {
  const sql = getDb();
  if (sql) {
    const rows = await sql`
      SELECT i.id, i.monitor_id, m.name as monitor_name, m.url as monitor_url,
             i.severity, i.status, i.cause, i.http_code, i.started_at, i.resolved_at
      FROM incidents i
      JOIN monitors m ON m.id = i.monitor_id
      ORDER BY i.started_at DESC
      LIMIT 50
    `;
    return NextResponse.json({ ok: true, source: "neon", incidents: rows });
  }

  const store = getMemoryStore();
  return NextResponse.json({ ok: true, source: "memory", incidents: store.incidents });
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => ({}));
  const id = String(body.id || "");
  const nextStatus = body.status === "resolved" ? "resolved" : "ongoing";

  const sql = getDb();
  if (sql) {
    const resolvedAt = nextStatus === "resolved" ? new Date().toISOString() : null;
    const updated = await sql`
      UPDATE incidents
      SET status = ${nextStatus}, resolved_at = ${resolvedAt}
      WHERE id = ${id}
      RETURNING *
    `;
    if (updated.length > 0) {
      return NextResponse.json({ ok: true, source: "neon", incident: updated[0] });
    }
  }

  const store = getMemoryStore();
  const inc = store.incidents.find((i) => i.id === id);

  if (!inc) {
    return NextResponse.json({ error: "Incident not found" }, { status: 404 });
  }

  inc.status = nextStatus;
  inc.resolvedAt = nextStatus === "resolved" ? new Date().toISOString() : null;
  inc.duration = nextStatus === "resolved" ? "Resolved manually" : "Ongoing";

  return NextResponse.json({ ok: true, source: "memory", incident: inc });
}
