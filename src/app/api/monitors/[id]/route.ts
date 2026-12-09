import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getMemoryStore } from "@/lib/store";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await request.json();

  const sql = getDb();
  if (sql) {
    const status = body.status ? String(body.status) : null;
    const name = body.name ? String(body.name) : null;

    const updated = await sql`
      UPDATE monitors
      SET
        status = COALESCE(${status}, status),
        name = COALESCE(${name}, name),
        updated_at = now()
      WHERE id = ${id}
      RETURNING *
    `;

    if (updated.length > 0) {
      return NextResponse.json({ ok: true, source: "neon", monitor: updated[0] });
    }
  }

  const store = getMemoryStore();
  const idx = store.monitors.findIndex((m) => m.id === id);

  if (idx === -1) {
    return NextResponse.json({ error: "Monitor not found" }, { status: 404 });
  }

  store.monitors[idx] = { ...store.monitors[idx], ...body };
  return NextResponse.json({ ok: true, source: "memory", monitor: store.monitors[idx] });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const sql = getDb();

  if (sql) {
    await sql`DELETE FROM monitors WHERE id = ${id}`;
    return NextResponse.json({ ok: true, source: "neon" });
  }

  const store = getMemoryStore();
  store.monitors = store.monitors.filter((m) => m.id !== id);
  return NextResponse.json({ ok: true, source: "memory" });
}
