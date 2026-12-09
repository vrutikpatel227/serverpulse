"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, Copy, Lock, Shield, Terminal, UserPlus, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import type { AdminUser } from "@/lib/mock-data";

const CLOUDFLARE_CMD = `cloudflared tunnel --url http://localhost:3000`;
const NGROK_CMD = `ngrok http 3000`;

export default function SettingsPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          setUsers([
            {
              id: data.user.id,
              name: data.user.fullName || "Administrator",
              email: data.user.email,
              role: data.user.role === "super_admin" ? "Super Admin" : "Admin",
              status: "active",
              lastLogin: "Current session",
              authMethod: "Email & Password",
            },
          ]);
        }
      })
      .catch(() => {});
  }, []);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"Admin" | "Viewer">("Admin");
  const [tunnelTab, setTunnelTab] = useState<"cloudflare" | "ngrok">("cloudflare");
  const [copied, setCopied] = useState(false);

  function handleInvite(e: FormEvent) {
    e.preventDefault();
    if (!inviteEmail.includes("@")) return;
    const newUser: AdminUser = {
      id: `usr-${Date.now()}`,
      name: inviteEmail.split("@")[0],
      email: inviteEmail.trim(),
      role: inviteRole,
      status: "invited",
      lastLogin: "Pending activation",
      authMethod: "Email & Password",
    };
    setUsers((prev) => [...prev, newUser]);
    setInviteEmail("");
  }

  function handleCopy(cmd: string) {
    navigator.clipboard?.writeText(cmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <AppShell
      title="Users, Security & Tunnels"
      subtitle="Admin access control (Email/Password only) and local tunnel monitoring setup"
    >
      <div className="space-y-6">
        {/* Admin Users Management */}
        <section className="rounded-2xl border border-zinc-800 bg-[#111114] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-zinc-100">
                Administrator Accounts (Supabase Auth + RLS)
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300">
              <Lock className="h-3 w-3" />
              OAuth Disabled by Policy
            </span>
          </div>

          <form onSubmit={handleInvite} className="flex flex-col gap-3 sm:flex-row">
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="Invite team admin by email..."
              aria-label="New admin email"
              className="flex-1 rounded-lg border border-zinc-800 bg-[#09090b] px-3 py-2 text-xs sm:text-sm text-zinc-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as "Admin" | "Viewer")}
              aria-label="Select role"
              className="rounded-lg border border-zinc-800 bg-[#09090b] px-3 py-2 text-xs sm:text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
            >
              <option value="Admin">Admin</option>
              <option value="Viewer">Viewer</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-100 px-4 py-2 text-xs sm:text-sm font-semibold text-zinc-950 hover:bg-white cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              Provision User
            </button>
          </form>

          <div className="divide-y divide-slate-800/80 rounded-xl border border-zinc-800 bg-[#09090b]">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex flex-col gap-2 p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-medium text-zinc-100">{u.name}</p>
                  <p className="font-mono text-xs text-zinc-400">{u.email}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
                  <span className="inline-flex items-center gap-1 rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-cyan-300">
                    <Shield className="h-3 w-3" />
                    {u.role}
                  </span>
                  <span className="text-zinc-400">{u.lastLogin}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Local Tunnel Integration Docs */}
        <section className="rounded-2xl border border-zinc-800 bg-[#111114] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-zinc-100">
                Developer Tunnel Integration (Local Environment Monitoring)
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTunnelTab("cloudflare")}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  tunnelTab === "cloudflare"
                    ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                    : "bg-[#09090b] text-zinc-400 border border-zinc-800"
                }`}
              >
                Cloudflare Tunnel
              </button>
              <button
                type="button"
                onClick={() => setTunnelTab("ngrok")}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  tunnelTab === "ngrok"
                    ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                    : "bg-[#09090b] text-zinc-400 border border-zinc-800"
                }`}
              >
                Ngrok
              </button>
            </div>
          </div>

          <p className="text-xs text-zinc-400">
            Expose a locally running service over HTTPS and paste the generated public tunnel URL
            into ServerPulse&apos;s <span className="text-zinc-200">New Monitor</span> modal. Keep
            tunnel monitors marked private so they remain hidden from the public status page.
          </p>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-[#09090b] p-3.5">
            <code className="overflow-x-auto font-mono text-xs text-emerald-300">
              {tunnelTab === "cloudflare" ? CLOUDFLARE_CMD : NGROK_CMD}
            </code>
            <button
              type="button"
              onClick={() => handleCopy(tunnelTab === "cloudflare" ? CLOUDFLARE_CMD : NGROK_CMD)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
