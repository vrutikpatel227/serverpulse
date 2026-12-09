"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  Bell,
  Globe,
  Home,
  Lock,
  Search,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { MOCK_MONITORS } from "@/lib/mock-data";

const COMMANDS = [
  { label: "Product Overview (Home)", href: "/", icon: Home, group: "Pages" },
  { label: "Monitors Console", href: "/dashboard", icon: Activity, group: "Pages" },
  { label: "Incident History", href: "/incidents", icon: AlertTriangle, group: "Pages" },
  { label: "SSL Certificates", href: "/ssl", icon: ShieldCheck, group: "Pages" },
  { label: "Notifications", href: "/notifications", icon: Bell, group: "Pages" },
  { label: "Public Status Page", href: "/status", icon: Globe, group: "Pages" },
  { label: "Settings & Tunnels", href: "/settings", icon: Settings, group: "Pages" },
  { label: "Admin Login", href: "/login", icon: Lock, group: "Auth" },
];

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === "Escape" && open) {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const monitorItems = MOCK_MONITORS.map((m) => ({
    label: `${m.name} — ${m.url}`,
    href: `/monitors/${m.id}`,
    icon: Activity,
    group: "Monitors",
  }));

  const allItems = [...COMMANDS, ...monitorItems].filter((item) =>
    item.label.toLowerCase().includes(query.toLowerCase())
  );

  function navigate(href: string) {
    setQuery("");
    onClose();
    router.push(href);
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6 }}
            transition={{ duration: 0.14 }}
            role="dialog"
            aria-modal="true"
            aria-label="Quick navigation command palette"
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-xl border border-zinc-800 bg-[#111114] shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-zinc-800 px-3.5 py-3">
              <Search className="h-4 w-4 text-zinc-500" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a command or search monitors..."
                className="w-full bg-transparent text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none"
              />
              <kbd className="rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                ESC
              </kbd>
            </div>

            <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5">
              {allItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.href + item.label}
                    type="button"
                    onClick={() => navigate(item.href)}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs sm:text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 shrink-0 ml-2">
                      {item.group}
                    </span>
                  </button>
                );
              })}
              {allItems.length === 0 && (
                <p className="py-6 text-center text-xs text-zinc-500">No results found.</p>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
