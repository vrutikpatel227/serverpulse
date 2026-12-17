"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  Check,
  Copy,
  Lock,
  Shield,
  ShieldCheck,
  Terminal,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import type { AdminUser } from "@/lib/mock-data";

const CLOUDFLARE_CMD = `cloudflared tunnel --url http://localhost:3000`;
const NGROK_CMD = `ngrok http 3000`;

export default function SettingsPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [tunnelTab, setTunnelTab] = useState<"cloudflare" | "ngrok">("cloudflare");
  const [copied, setCopied] = useState(false);

  // Delete Account modal state
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  async function handleDeleteAccount() {
    if (confirmText.trim() !== "DELETE") return;
    setDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch("/api/auth/account", { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDeleteError(data.error || "Failed to delete account.");
        setDeleting(false);
        return;
      }
      window.location.href = "/";
    } catch {
      setDeleteError("Network error while deleting account.");
      setDeleting(false);
    }
  }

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

  function handleCopy(cmd: string) {
    navigator.clipboard?.writeText(cmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <AppShell
      title="Users, Roles & Local Tunnels"
      subtitle="Understand admin permissions and monitor localhost apps via Cloudflare Tunnel or Ngrok"
    >
      <div className="space-y-6">
        {/* Admin Users & Roles */}
        <section className="rounded-xl border border-zinc-800 bg-[#111114] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-zinc-100">
                Administrator Accounts &amp; Permissions
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 font-mono text-[11px] text-zinc-300">
                <Lock className="h-3 w-3 text-emerald-400" />
                Email &amp; Password Only
              </span>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-white"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Register New Admin
              </Link>
            </div>
          </div>

          {/* Role Explanation Cards */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-zinc-800 bg-[#09090b] p-4 space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-zinc-100">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Super Admin / Admin
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Full control: create, pause, or delete monitors, configure Resend/Telegram/Discord
                alert keys, resolve incidents, and manage SSL thresholds.
              </p>
            </div>
            <div className="rounded-lg border border-zinc-800 bg-[#09090b] p-4 space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-zinc-100">
                <Shield className="h-4 w-4 text-zinc-400" />
                Viewer (Read-Only)
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Read-only observability: can view uptime status, latency charts, SSL expiry, and
                incident history without modifying monitors or alert credentials.
              </p>
            </div>
          </div>

          {/* Active Logged-in User */}
          <div className="divide-y divide-zinc-800 rounded-xl border border-zinc-800 bg-[#09090b]">
            {users.length === 0 ? (
              <div className="p-4 text-xs text-zinc-500">Loading active session...</div>
            ) : (
              users.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-medium text-zinc-100">{u.name}</p>
                    <p className="font-mono text-xs text-zinc-400">{u.email}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
                    <span className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-300">
                      <Shield className="h-3 w-3" />
                      {u.role}
                    </span>
                    <span className="text-zinc-400">{u.lastLogin}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmText("");
                        setDeleteError("");
                        setDeleteOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-1 font-sans text-xs font-semibold text-red-200 hover:bg-red-500/25 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete Account
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Local Tunnel Integration Docs */}
        <section className="rounded-xl border border-zinc-800 bg-[#111114] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-emerald-400" />
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">
                  Local Terminal Tunnel Setup (Monitor Localhost Apps)
                </h2>
                <p className="text-xs text-zinc-400">
                  Test ServerPulse against an app running on your laptop before deploying it live.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-[#09090b] p-0.5">
              {(["cloudflare", "ngrok"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setTunnelTab(tab)}
                  className={`relative rounded-md px-3 py-1 text-xs font-medium capitalize cursor-pointer ${
                    tunnelTab === tab ? "text-zinc-950" : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {tunnelTab === tab && (
                    <motion.span
                      layoutId="settings-tunnel-tab"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-zinc-100"
                    />
                  )}
                  <span className="relative z-10">
                    {tab === "cloudflare" ? "Cloudflare Tunnel" : "Ngrok"}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-lg border border-zinc-800 bg-[#09090b] p-4 space-y-1.5">
              <span className="font-mono text-[11px] text-emerald-400">STEP 01</span>
              <h3 className="text-xs sm:text-sm font-semibold text-zinc-100">Run Local App</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Start your local backend or website on your computer (for example, on{" "}
                <code className="font-mono text-zinc-200">localhost:3000</code>).
              </p>
            </div>
            <div className="rounded-lg border border-zinc-800 bg-[#09090b] p-4 space-y-1.5">
              <span className="font-mono text-[11px] text-emerald-400">STEP 02</span>
              <h3 className="text-xs sm:text-sm font-semibold text-zinc-100">Start Tunnel</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Run the command below in your local terminal to generate a secure public{" "}
                <code className="font-mono text-zinc-200">https://</code> URL.
              </p>
            </div>
            <div className="rounded-lg border border-zinc-800 bg-[#09090b] p-4 space-y-1.5">
              <span className="font-mono text-[11px] text-emerald-400">STEP 03</span>
              <h3 className="text-xs sm:text-sm font-semibold text-zinc-100">Add to Monitors</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Copy that HTTPS tunnel URL into{" "}
                <Link href="/dashboard" className="text-zinc-200 underline">
                  Monitors → New Monitor
                </Link>{" "}
                to test live probing &amp; alerts.
              </p>
            </div>
          </div>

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

        {/* Danger Zone: Permanent Account Deletion */}
        <section className="rounded-xl border border-red-500/30 bg-red-500/5 p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-red-300">
                <AlertTriangle className="h-4 w-4 text-red-400" />
                Danger Zone — Delete Account
              </div>
              <p className="text-xs text-zinc-400 max-w-2xl leading-relaxed">
                Permanently delete your ServerPulse account and all associated data from Neon
                PostgreSQL, including all monitors, probe logs, incidents, and saved notification
                channels. This action cannot be undone.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setConfirmText("");
                setDeleteError("");
                setDeleteOpen(true);
              }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/15 px-4 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/25 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Account
            </button>
          </div>
        </section>
      </div>

      {/* Delete Account Confirmation Modal */}
      <AnimatePresence>
        {deleteOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !deleting && setDeleteOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-account-title"
              className="relative z-10 w-full max-w-md rounded-xl border border-red-500/30 bg-[#111114] p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-red-300">
                  <AlertTriangle className="h-5 w-5 text-red-400" />
                  <h2 id="delete-account-title" className="text-base font-semibold text-white">
                    Confirm Account Deletion
                  </h2>
                </div>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteOpen(false)}
                  aria-label="Close modal"
                  className="rounded-md p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-4">
                <p className="text-xs text-zinc-300 leading-relaxed">
                  This will permanently delete your account (
                  <span className="font-mono text-zinc-100">{users[0]?.email || "current user"}</span>
                  ) and wipe all monitors, probe history, incidents, and notification credentials
                  from Neon PostgreSQL.
                </p>

                {deleteError && (
                  <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    {deleteError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="confirm-delete-input"
                    className="block text-xs font-medium text-zinc-300 mb-1.5"
                  >
                    Type <span className="font-mono text-red-300">DELETE</span> to confirm
                  </label>
                  <input
                    id="confirm-delete-input"
                    type="text"
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    placeholder="DELETE"
                    className="w-full rounded-lg border border-zinc-800 bg-[#09090b] px-3 py-2 font-mono text-sm text-zinc-100 placeholder-zinc-600 focus:border-red-500/50 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setDeleteOpen(false)}
                    className="rounded-lg border border-zinc-800 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-900"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={confirmText.trim() !== "DELETE" || deleting}
                    onClick={handleDeleteAccount}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-40 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {deleting ? "Deleting..." : "Permanently Delete"}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
