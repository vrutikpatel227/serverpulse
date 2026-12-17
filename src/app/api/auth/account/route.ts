import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser, SESSION_COOKIE } from "@/lib/auth";

/**
 * DELETE /api/auth/account
 * Permanently deletes the authenticated user's account and all associated data
 * (notification_queue logs, notification_channels, monitors -> probe_logs & incidents, and users row).
 */
export async function DELETE() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const sql = getDb();
    if (sql) {
      // 1. Delete user's notification delivery logs
      await sql`
        DELETE FROM notification_queue
        WHERE payload->>'userId' = ${user.id}
      `;

      // 2. Delete user's saved notification channels
      await sql`
        DELETE FROM notification_channels
        WHERE user_id = ${user.id}
      `;

      // 3. Delete user's monitors (cascades to probe_logs and incidents)
      await sql`
        DELETE FROM monitors
        WHERE user_id = ${user.id}
      `;

      // 4. Delete the user account itself
      await sql`
        DELETE FROM users
        WHERE id = ${user.id}
      `;
    }

    const response = NextResponse.json({ ok: true, deletedUserId: user.id });
    response.cookies.delete(SESSION_COOKIE);
    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete account." },
      { status: 500 }
    );
  }
}
