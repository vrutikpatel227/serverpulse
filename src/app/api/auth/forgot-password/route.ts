import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();

    if (!email.includes("@")) {
      return NextResponse.json({ error: "Valid email is required." }, { status: 400 });
    }

    const sql = getDb();
    if (sql) {
      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

      await sql`
        UPDATE users
        SET reset_token = ${token}, reset_token_expires_at = ${expiresAt}
        WHERE email = ${email}
      `;
    }

    return NextResponse.json({
      ok: true,
      message: "If an account exists for that email, a recovery link has been queued.",
    });
  } catch {
    return NextResponse.json({ error: "Failed to process reset request." }, { status: 500 });
  }
}
