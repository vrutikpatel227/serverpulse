import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { SESSION_COOKIE, signSessionToken, verifyPassword } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email.includes("@") || password.length < 6) {
      return NextResponse.json(
        { error: "Valid email and password (min 6 chars) are required." },
        { status: 400 }
      );
    }

    const sql = getDb();
    let userPayload = {
      id: "demo-admin-1",
      email,
      fullName: "Hrithik Patel",
      role: "super_admin" as const,
    };

    if (sql) {
      const rows = await sql`
        SELECT id, email, full_name, password_hash, role
        FROM users
        WHERE email = ${email}
        LIMIT 1
      `;

      if (rows.length === 0) {
        return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
      }

      const dbUser = rows[0];
      const valid = await verifyPassword(password, String(dbUser.password_hash));
      if (!valid) {
        return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
      }

      userPayload = {
        id: String(dbUser.id),
        email: String(dbUser.email),
        fullName: String(dbUser.full_name || ""),
        role: dbUser.role,
      };
    }

    const token = await signSessionToken(userPayload);
    const response = NextResponse.json({
      ok: true,
      mode: sql ? "neon" : "memory",
      user: userPayload,
    });

    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch {
    return NextResponse.json({ error: "Authentication failed." }, { status: 500 });
  }
}
