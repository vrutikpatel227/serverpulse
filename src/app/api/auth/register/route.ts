import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { hashPassword, SESSION_COOKIE, signSessionToken } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (fullName.length < 2 || !email.includes("@") || password.length < 8) {
      return NextResponse.json(
        { error: "Name, valid email, and strong password (min 8 chars) are required." },
        { status: 400 }
      );
    }

    const sql = getDb();
    let userPayload = {
      id: `usr-${Date.now()}`,
      email,
      fullName,
      role: "admin" as const,
    };

    if (sql) {
      const existing = await sql`SELECT id FROM users WHERE email = ${email} LIMIT 1`;
      if (existing.length > 0) {
        return NextResponse.json(
          { error: "An administrator with this email already exists." },
          { status: 409 }
        );
      }

      const passwordHash = await hashPassword(password);
      const inserted = await sql`
        INSERT INTO users (email, full_name, password_hash, role)
        VALUES (${email}, ${fullName}, ${passwordHash}, 'admin')
        RETURNING id, email, full_name, role
      `;

      userPayload = {
        id: String(inserted[0].id),
        email: String(inserted[0].email),
        fullName: String(inserted[0].full_name),
        role: inserted[0].role,
      };
    }

    const token = await signSessionToken(userPayload);
    const response = NextResponse.json(
      { ok: true, mode: sql ? "neon" : "memory", user: userPayload },
      { status: 201 }
    );

    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch {
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
