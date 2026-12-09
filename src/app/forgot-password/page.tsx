"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Mail, Send } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.includes("@")) return;
    await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => {});
    setSent(true);
  }

  return (
    <AuthShell
      title="Reset Password"
      subtitle="Request a Supabase password recovery link via email"
    >
      {sent ? (
        <div className="space-y-4 text-center py-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-cyan-500/15 text-cyan-400">
            <Send className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold text-slate-100">Recovery Link Sent (Mock)</h2>
          <p className="text-xs text-slate-400">
            If an administrator account exists for{" "}
            <span className="font-mono text-slate-200">{email}</span>, a password reset link has
            been dispatched.
          </p>
          <Link
            href="/login"
            className="inline-flex w-full items-center justify-center rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            Return to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reset-email" className="block text-xs font-medium text-slate-300 mb-1.5">
              Registered Admin Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hrithik@serverpulse.dev"
                className="w-full rounded-lg border border-slate-800 bg-[#090d14] py-2.5 pl-10 pr-3 text-sm text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-white cursor-pointer"
          >
            Send Reset Link
          </button>
        </form>
      )}

      <div className="mt-6 border-t border-slate-800/80 pt-4 text-center text-xs text-slate-400">
        Remembered your credentials?{" "}
        <Link href="/login" className="font-medium text-emerald-400 hover:text-emerald-300">
          Back to Sign In
        </Link>
      </div>
    </AuthShell>
  );
}
