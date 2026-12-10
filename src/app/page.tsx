"use client";

import { useEffect, useState, type FormEvent, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useScroll, useSpring } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Mail,
  Menu,
  Radio,
  ShieldCheck,
  Terminal,
  X,
  Zap,
} from "lucide-react";
import { LatencyChart } from "@/components/LatencyChart";
import { StatusBadge } from "@/components/StatusBadge";
import { SpotlightCard } from "@/components/SpotlightCard";
import { BrandLogo } from "@/components/BrandLogo";
import { MOCK_DELIVERY_LOGS, MOCK_MONITORS } from "@/lib/mock-data";

const FLOW_STAGES = [
  {
    id: "probe",
    step: "01",
    title: "Async HTTP/HTTPS Probe",
    subtitle: "Checks every 20 seconds to 5 minutes (5-min cron on Free Tier)",
    icon: Activity,
    payload: `GET https://api.example.com/v1/health\n→ HTTP 200 OK · RTT 42ms · TLS 1.3`,
  },
  {
    id: "verify",
    step: "02",
    title: "Keyword & SSL Guard",
    subtitle: "Asserts response body tokens & TLS expiry (30d/15d/7d/1d)",
    icon: ShieldCheck,
    payload: `keyword: "\\"status\\":\\"ok\\"" -> MATCHED\nssl_days_remaining: 74 -> HEALTHY`,
  },
  {
    id: "db",
    step: "03",
    title: "Neon Serverless Postgres",
    subtitle: "Persists telemetry, incidents & JWT-scoped user channels",
    icon: Database,
    payload: `INSERT INTO probe_logs (monitor_id, rtt_ms, is_up)\nJWT Session (jose + bcryptjs) -> VERIFIED`,
  },
  {
    id: "alert",
    step: "04",
    title: "Alerting & Delivery Logs",
    subtitle: "Dispatches Resend HTML email, Telegram & Discord alerts",
    icon: Bell,
    payload: `Resend: 200 OK | Telegram: 200 OK | Discord: 204 OK\nlogged_in: notification_queue (Neon PostgreSQL)`,
  },
  {
    id: "status",
    step: "05",
    title: "Live Console & SSL View",
    subtitle: "Updates private user dashboard with RTT & SSL status",
    icon: Globe,
    payload: `GET /api/monitors -> user-scoped monitors\nGET /ssl -> live TLS expiry thresholds`,
  },
];

const ZERO_COST_STACK = [
  { layer: "Frontend & Backend Hosting", service: "Next.js + Render (Free Tier)", cost: "$0 / mo", note: "Kept awake via 5-min external cron" },
  { layer: "Auth & Managed Postgres", service: "Neon Serverless Postgres + JWT", cost: "$0 / mo", note: "512 MB Free Tier · Email/Password Only" },
  { layer: "Automated 24x7 Scheduler", service: "cron-job.org", cost: "$0 / mo", note: "5-min GET /api/probe/run trigger" },
  { layer: "Email Alerting", service: "Resend API", cost: "$0 / mo", note: "3,000 emails / mo free" },
  { layer: "Instant Chat Alerts", service: "Telegram Bot API", cost: "$0 / mo", note: "Free, with rate limits" },
  { layer: "Team Channel Alerts", service: "Discord Webhooks", cost: "$0 / mo", note: "Free, with rate limits" },
];

export default function LandingPage() {
  const router = useRouter();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 220, damping: 30, restDelta: 0.001 });

  const [simState, setSimState] = useState<"healthy" | "spike" | "down">("healthy");
  const [activeFlow, setActiveFlow] = useState(0);
  const [flowPaused, setFlowPaused] = useState(false);
  const [tunnelMode, setTunnelMode] = useState<"cloudflare" | "ngrok">("cloudflare");
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroCursor, setHeroCursor] = useState({ x: 50, y: 20 });

  function handleHeroMouseMove(e: MouseEvent<HTMLElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setHeroCursor({ x, y });
  }

  // Inbuilt Login Modal state
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  async function handleModalLogin(e: FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Sign in failed.");
        setLoginLoading(false);
        return;
      }
      setLoginOpen(false);
      window.location.href = "/dashboard";
    } catch {
      setLoginError("Network error while signing in.");
      setLoginLoading(false);
    }
  }

  // Auto-advance the live workflow showcase smoothly
  useEffect(() => {
    if (flowPaused) return;
    const timer = setInterval(() => {
      setActiveFlow((prev) => (prev + 1) % FLOW_STAGES.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [flowPaused]);

  const simData =
    simState === "healthy"
      ? MOCK_MONITORS[0].latencyHistory
      : simState === "spike"
        ? MOCK_MONITORS[2].latencyHistory
        : MOCK_MONITORS[3].latencyHistory;

  const simAccent =
    simState === "healthy" ? "#e4e4e7" : simState === "spike" ? "#f59e0b" : "#ef4444";

  const tunnelCmd =
    tunnelMode === "cloudflare"
      ? "cloudflared tunnel --url http://localhost:3000"
      : "ngrok http 3000";

  function scrollToSection(sectionId: string) {
    setMobileMenuOpen(false);
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 120);
  }

  function copyTunnel() {
    navigator.clipboard?.writeText(tunnelCmd);
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 1500);
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-50 selection:bg-zinc-700 selection:text-white">
      {/* Precision Scroll Progress Bar */}
      <motion.div
        style={{ scaleX }}
        className="fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-gradient-to-r from-zinc-500 via-zinc-100 to-emerald-400"
      />
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#09090b]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center">
            <BrandLogo size="md" />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-zinc-400">
            <a href="#flow" className="hover:text-zinc-100 transition-colors">
              How It Works
            </a>
            <a href="#probing" className="hover:text-zinc-100 transition-colors">
              Probing
            </a>
            <a href="#alerting" className="hover:text-zinc-100 transition-colors">
              Alerting
            </a>
            <a href="#tunnels" className="hover:text-zinc-100 transition-colors">
              SSL &amp; Tunnels
            </a>
            <a href="#architecture" className="hover:text-zinc-100 transition-colors">
              $0 Architecture
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-700 hover:text-white transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-white transition-colors"
            >
              Open Console
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close mobile menu" : "Open mobile menu"}
              className="inline-flex md:hidden items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 hover:text-white cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className="border-t border-zinc-800 bg-[#09090b] md:hidden"
            >
              <nav className="flex flex-col space-y-1 px-4 py-3 text-sm font-medium text-zinc-300">
                <button
                  type="button"
                  onClick={() => scrollToSection("flow")}
                  className="w-full text-left rounded-lg px-3 py-2.5 hover:bg-zinc-900 active:bg-zinc-800 cursor-pointer"
                >
                  How It Works
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("probing")}
                  className="w-full text-left rounded-lg px-3 py-2.5 hover:bg-zinc-900 active:bg-zinc-800 cursor-pointer"
                >
                  Probing &amp; Keyword Guard
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("alerting")}
                  className="w-full text-left rounded-lg px-3 py-2.5 hover:bg-zinc-900 active:bg-zinc-800 cursor-pointer"
                >
                  Resend, Telegram &amp; Discord
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("tunnels")}
                  className="w-full text-left rounded-lg px-3 py-2.5 hover:bg-zinc-900 active:bg-zinc-800 cursor-pointer"
                >
                  SSL &amp; Tunnels
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("architecture")}
                  className="w-full text-left rounded-lg px-3 py-2.5 hover:bg-zinc-900 active:bg-zinc-800 cursor-pointer"
                >
                  $0 Architecture
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    router.push("/login");
                  }}
                  className="w-full text-left rounded-lg px-3 py-2.5 text-zinc-100 hover:bg-zinc-900 active:bg-zinc-800 cursor-pointer"
                >
                  Admin Sign In
                </button>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main>
        {/* HERO SECTION */}
        <section
          onMouseMove={handleHeroMouseMove}
          className="relative bg-hairline-grid border-b border-zinc-800/80 overflow-hidden"
        >
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              background: `radial-gradient(650px circle at ${heroCursor.x}% ${heroCursor.y}%, rgba(255,255,255,0.065), transparent 60%)`,
            }}
          />

          <div className="relative mx-auto max-w-6xl px-4 pt-8 pb-12 sm:px-6 lg:pt-10 lg:pb-14">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="mx-auto max-w-3xl text-center"
            >
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/90 px-3 py-1 font-mono text-[11px] text-zinc-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Uptime Monitoring Platform · $0 Baseline
              </div>

              <h1 className="text-3xl font-semibold tracking-tight text-zinc-50 sm:text-5xl leading-[1.08]">
                Precision uptime monitoring for engineering teams.
              </h1>

              <p className="mt-3 text-xs sm:text-sm text-zinc-400 max-w-2xl mx-auto leading-relaxed">
                Asynchronous HTTP/HTTPS probing, response keyword assertions, SSL expiration
                alerts, and resilient Resend, Telegram, and Discord notifications—backed by
                Neon Serverless PostgreSQL and JWT Auth.
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setLoginOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-zinc-100 px-5 py-2.5 text-xs sm:text-sm font-semibold text-zinc-950 hover:bg-white transition-colors cursor-pointer"
                >
                  <Lock className="h-4 w-4" />
                  Admin Sign In
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </motion.div>

            {/* Framed Live Product Console Preview */}
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.12 }}
              className="mt-7 overflow-hidden rounded-xl border border-zinc-800 bg-[#111114] shadow-2xl shadow-black/60"
            >
              {/* Console Top Bar with Red / Yellow / Green Window Dots */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 px-4 py-3 bg-[#09090b]">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-500 shadow-sm shadow-red-500/40" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-sm shadow-amber-400/40" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/40" />
                  </div>
                  <span className="font-mono text-xs text-zinc-400">
                    serverpulse.dev/dashboard
                  </span>
                  <span className="rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                    Demo data
                  </span>
                  <div className="hidden sm:flex items-end gap-0.5 h-3" aria-hidden="true">
                    {[0.4, 0.9, 0.6, 1, 0.5, 0.8].map((scale, idx) => (
                      <motion.span
                        key={idx}
                        animate={{ scaleY: [scale, 0.3, 1, scale] }}
                        transition={{
                          duration: 1.4,
                          repeat: Infinity,
                          delay: idx * 0.15,
                          ease: "easeInOut",
                        }}
                        className="w-0.5 h-full origin-bottom rounded-full bg-emerald-500/80"
                      />
                    ))}
                  </div>
                </div>

                <div
                  className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 p-0.5"
                  role="group"
                  aria-label="Simulate telemetry state"
                >
                  {(
                    [
                      { id: "healthy", label: "Nominal" },
                      { id: "spike", label: "Latency Spike" },
                      { id: "down", label: "502 Outage" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSimState(tab.id)}
                      className={`relative rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        simState === tab.id ? "text-zinc-950" : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {simState === tab.id && (
                        <motion.span
                          layoutId="hero-sim-tab"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-md bg-zinc-100"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Connected 4-Column Hairline KPI Strip */}
              <div className="grid grid-cols-2 divide-x divide-y sm:divide-y-0 divide-zinc-800 border-b border-zinc-800 sm:grid-cols-4">
                <div className="p-4">
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500">Fleet Status</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-zinc-100">
                    {simState === "healthy" ? "6 / 6 Up" : simState === "spike" ? "5 / 6 Up" : "4 / 6 Up"}
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500">Avg RTT</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-zinc-100">
                    {simState === "healthy" ? "42 ms" : simState === "spike" ? "684 ms" : "Timeout"}
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500">Keyword Check</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-zinc-100">
                    {simState === "down" ? "Failed" : "Matched"}
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500">Alert Queue</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-zinc-100">
                    {simState === "healthy" ? "Idle" : "Dispatched"}
                  </p>
                </div>
              </div>

              {/* Chart + Compact Endpoint Preview */}
              <div className="grid grid-cols-1 divide-y lg:divide-y-0 lg:divide-x divide-zinc-800 lg:grid-cols-3">
                <div className="p-4 lg:col-span-2">
                  <LatencyChart data={simData} height={135} accent={simAccent} />
                </div>

                <div className="p-5 flex flex-col justify-between bg-[#09090b]/40">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] text-zinc-500">INCIDENT FEED</span>
                      <StatusBadge
                        status={
                          simState === "healthy"
                            ? "up"
                            : simState === "spike"
                              ? "degraded"
                              : "down"
                        }
                      />
                    </div>

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={simState}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16 }}
                        className="rounded-lg border border-zinc-800 bg-[#09090b] p-3.5 text-xs space-y-2"
                      >
                        <p className="font-medium text-zinc-200">
                          {simState === "healthy"
                            ? "HTTP 200 OK · Keyword Verified"
                            : simState === "spike"
                              ? "Warning: RTT > 800ms SLA"
                              : "Critical: HTTP 502 Bad Gateway"}
                        </p>
                        <p className="text-zinc-400 leading-relaxed">
                          {simState === "healthy"
                            ? "All demo endpoints responding within SLA. TLS 1.3 valid for 74 days."
                            : simState === "spike"
                              ? "Probes exceeded 800ms threshold. Telegram & Discord notified."
                              : "Expected keyword missing. Resend, Telegram & Discord alerts logged."}
                        </p>
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  <Link
                    href="/dashboard"
                    className="mt-4 inline-flex w-full items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:border-zinc-700 hover:bg-zinc-800 transition-colors"
                  >
                    <span>Open full monitor table</span>
                    <ArrowRight className="h-3.5 w-3.5 text-zinc-400" />
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ANIMATED END-TO-END WORKFLOW SECTION */}
        <section id="flow" className="border-b border-zinc-800/80 py-20 bg-[#0b0b0e]">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              className="mb-10 flex flex-wrap items-end justify-between gap-4"
            >
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
                  Live Execution Flow
                </p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                  How ServerPulse monitors &amp; alerts in real time.
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-2 font-mono text-xs text-zinc-400">
                  <Zap className="h-3.5 w-3.5 text-emerald-400" />
                  {flowPaused ? "Paused" : "Auto-stepping"} · Click any stage
                </span>
                <button
                  type="button"
                  onClick={() => setFlowPaused((p) => !p)}
                  className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-mono text-[11px] text-zinc-300 hover:border-zinc-700 hover:text-white cursor-pointer"
                >
                  {flowPaused ? "Resume" : "Pause"}
                </button>
              </div>
            </motion.div>

            {/* 5-Stage Interactive Stepper with Animated Data-Packet Beam */}
            <div className="relative">
              {/* Traveling pulse beam on desktop */}
              <div
                className="pointer-events-none absolute left-8 right-8 top-1/2 hidden h-px -translate-y-1/2 bg-zinc-800 lg:block"
                aria-hidden="true"
              >
                <motion.div
                  animate={{ x: ["0%", "100%"] }}
                  transition={{ duration: 3.2, repeat: Infinity, ease: "linear" }}
                  className="h-0.5 w-24 rounded-full bg-gradient-to-r from-transparent via-emerald-400 to-transparent"
                />
              </div>

              <div className="relative z-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {FLOW_STAGES.map((stage, idx) => {
                  const Icon = stage.icon;
                  const isActive = activeFlow === idx;
                  return (
                    <motion.button
                      key={stage.id}
                      type="button"
                      onClick={() => setActiveFlow(idx)}
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.98 }}
                      className={`relative text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                        isActive
                          ? "border-zinc-500 bg-[#18181b] shadow-lg shadow-black/50"
                          : "border-zinc-800/90 bg-[#111114] hover:border-zinc-700"
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="flow-active-bar"
                          transition={{ type: "spring", stiffness: 380, damping: 32 }}
                          className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-emerald-400"
                        />
                      )}
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] text-zinc-500">{stage.step}</span>
                        <div className="flex items-center gap-1.5">
                          {isActive && (
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                          )}
                          <Icon
                            className={`h-4 w-4 ${isActive ? "text-emerald-400" : "text-zinc-500"}`}
                          />
                        </div>
                      </div>
                      <h3 className="mt-3 text-xs sm:text-sm font-semibold text-zinc-100">
                        {stage.title}
                      </h3>
                      <p className="mt-1 text-[11px] text-zinc-400 leading-relaxed">
                        {stage.subtitle}
                      </p>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Branching Decision Path Visual */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="flex items-center justify-between rounded-xl border border-zinc-800 bg-[#111114] px-4 py-3 text-xs"
              >
                <span className="flex items-center gap-2 text-zinc-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  HTTP 200 + Keyword Matched + RTT &lt; 800ms
                </span>
                <span className="font-mono text-emerald-400">→ Log RTT &amp; Stay Operational</span>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="flex items-center justify-between rounded-xl border border-zinc-800 bg-[#111114] px-4 py-3 text-xs"
              >
                <span className="flex items-center gap-2 text-zinc-300">
                  <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                  Timeout / 5xx / Keyword Missing
                </span>
                <span className="font-mono text-red-400">→ Open Incident + Dispatch Alerts</span>
              </motion.div>
            </div>

            {/* Live Stage Trace Output */}
            <div className="mt-4 overflow-hidden rounded-xl border border-zinc-800 bg-[#09090b] p-4 sm:p-5">
              <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-zinc-500">
                <span>STAGE {FLOW_STAGES[activeFlow].step} TRACE</span>
                <span className="text-emerald-400">ACTIVE</span>
              </div>
              <AnimatePresence mode="wait">
                <motion.pre
                  key={FLOW_STAGES[activeFlow].id}
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-x-auto font-mono text-xs leading-6 text-zinc-200"
                >
                  {FLOW_STAGES[activeFlow].payload}
                </motion.pre>
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* SECTION 1: PROBING & KEYWORD ASSERTIONS */}
        <section id="probing" className="border-b border-zinc-800/80 py-20">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
            >
              <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
                01 / Probing &amp; Keyword Verification
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                Catch broken apps that still return HTTP 200.
              </h2>
              <p className="mt-4 text-sm text-zinc-400 leading-relaxed">
                Standard uptime checkers stop at status codes. ServerPulse inspects the response
                payload for expected keywords, tracks Round Trip Time (RTT), and flags silent
                application failures before your users notice.
              </p>
              <ul className="mt-6 space-y-2.5 text-xs sm:text-sm text-zinc-300">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  Asynchronous HTTP &amp; HTTPS probes (20 seconds to 5 minutes)
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  Response-body keyword matching to prevent false-positive uptime
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  Automated incident creation and recovery duration tracking
                </li>
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              className="rounded-xl border border-zinc-800 bg-[#111114] overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2.5 bg-[#09090b] font-mono text-xs text-zinc-400">
                <span>probe-assertion.json</span>
                <span className="text-emerald-400">200 OK · 42ms</span>
              </div>
              <pre className="p-5 font-mono text-xs leading-6 text-zinc-300 overflow-x-auto">
{`{
  "monitor": "Core API Gateway",
  "url": "https://api.example.com/v1/health",
  "status_code": 200,
  "rtt_ms": 42,
  "keyword_assertion": {
    "expected": "\\"status\\":\\"ok\\"",
    "matched": true
  },
  "tls_days_remaining": 74
}`}
              </pre>
            </motion.div>
          </div>
        </section>

        {/* SECTION 2: MULTI-CHANNEL ALERTING & RETRY QUEUE */}
        <section id="alerting" className="border-b border-zinc-800/80 py-20 bg-[#0b0b0e]">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              className="order-2 lg:order-1 rounded-xl border border-zinc-800 bg-[#111114] overflow-hidden"
            >
              <div className="border-b border-zinc-800 px-4 py-2.5 bg-[#09090b] font-mono text-xs text-zinc-400">
                notification_delivery_logs (PostgreSQL)
              </div>
              <div className="divide-y divide-zinc-800/80">
                {MOCK_DELIVERY_LOGS.slice(0, 4).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between px-4 py-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-zinc-500">{log.timestamp}</span>
                      <span className="font-medium text-zinc-200">{log.provider}</span>
                    </div>
                    <div className="flex items-center gap-3 font-mono">
                      <span className="text-zinc-500">{log.latencyMs}ms</span>
                      <span className="rounded border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] uppercase text-emerald-400">
                        {log.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              className="order-1 lg:order-2"
            >
              <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
                02 / Resilient Alert Pipeline
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                Isolated channels with exponential backoff.
              </h2>
              <p className="mt-4 text-sm text-zinc-400 leading-relaxed">
                Resend email, Telegram Bot, and Discord Webhook dispatchers run independently. If a
                provider rate-limits or times out, failed alerts are persisted in PostgreSQL and
                retried with exponential backoff and duplicate suppression.
              </p>
              <div className="mt-6">
                <Link
                  href="/notifications"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200 hover:text-white"
                >
                  Configure notification channels
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

        {/* SECTION 3: SSL, LOCAL TUNNELS & HOSTED STATUS PAGE */}
        <section id="tunnels" className="border-b border-zinc-800/80 py-20">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-2">
            <SpotlightCard
              spotlightColor="rgba(255, 255, 255, 0.06)"
              className="rounded-xl border-zinc-800 bg-[#111114] p-6"
            >
              <div className="flex items-center gap-2 font-mono text-xs text-zinc-400">
                <ShieldCheck className="h-4 w-4 text-zinc-300" />
                SSL CERTIFICATE GUARD
              </div>
              <h3 className="mt-3 text-lg font-semibold text-white">
                Zero surprise certificate expirations.
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-zinc-400 leading-relaxed">
                Every HTTPS monitor automatically inspects TLS validity and dispatches warnings at
                30, 15, 7, and 1 day remaining.
              </p>
              <div className="mt-5 grid grid-cols-4 gap-2 font-mono text-xs">
                {["30d", "15d", "7d", "1d"].map((d) => (
                  <div
                    key={d}
                    className="rounded-lg border border-zinc-800 bg-[#09090b] py-2.5 text-center text-zinc-200"
                  >
                    {d}
                  </div>
                ))}
              </div>
            </SpotlightCard>

            <SpotlightCard
              spotlightColor="rgba(255, 255, 255, 0.06)"
              className="rounded-xl border-zinc-800 bg-[#111114] p-6"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-mono text-xs text-zinc-400">
                  <Terminal className="h-4 w-4 text-zinc-300" />
                  LOCAL TUNNEL MONITORING
                </span>
                <div className="flex gap-1 rounded-md border border-zinc-800 bg-[#09090b] p-0.5">
                  {(["cloudflare", "ngrok"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTunnelMode(m)}
                      className={`rounded px-2 py-1 text-[11px] font-medium capitalize cursor-pointer ${
                        tunnelMode === m ? "bg-zinc-800 text-white" : "text-zinc-500"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <h3 className="mt-3 text-lg font-semibold text-white">
                Monitor localhost via Cloudflare Tunnel &amp; Ngrok.
              </h3>
              <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-[#09090b] p-3">
                <code className="overflow-x-auto font-mono text-xs text-zinc-200">
                  {tunnelCmd}
                </code>
                <button
                  type="button"
                  onClick={copyTunnel}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300 hover:text-white cursor-pointer"
                >
                  {copiedCmd ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedCmd ? "Copied" : "Copy"}
                </button>
              </div>
            </SpotlightCard>
          </div>
        </section>

        {/* SECTION 4: $0 BASELINE ARCHITECTURE */}
        <section id="architecture" className="py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
                  04 / Zero-Dollar Baseline
                </p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                  Built to run at $0.00/month.
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 px-3 py-1 font-mono text-xs text-zinc-300">
                <Lock className="h-3.5 w-3.5 text-zinc-400" />
                Neon + JWT Auth · Email/Password Only
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-[#111114]">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 bg-[#09090b] font-mono text-[11px] uppercase text-zinc-500">
                    <th className="px-4 py-3">Layer</th>
                    <th className="px-4 py-3">Provider</th>
                    <th className="px-4 py-3">Notes</th>
                    <th className="px-4 py-3 text-right">Baseline Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {ZERO_COST_STACK.map((row) => (
                    <tr key={row.layer} className="hover:bg-zinc-900/40">
                      <td className="px-4 py-3.5 font-medium text-zinc-200">{row.layer}</td>
                      <td className="px-4 py-3.5 font-mono text-xs text-zinc-300">{row.service}</td>
                      <td className="px-4 py-3.5 text-zinc-400">{row.note}</td>
                      <td className="px-4 py-3.5 text-right font-mono text-emerald-400">
                        {row.cost}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-zinc-500">
              Free tiers have limits. Hosting on free plans may sleep after inactivity.
            </p>
          </div>
        </section>

        {/* TRUST & FAQ SECTION */}
        <section id="trust" className="border-t border-zinc-800/80 py-16 bg-[#0b0b0e]">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-zinc-800 bg-[#111114] p-5 space-y-2">
                <h3 className="text-sm font-semibold text-white">How often do we check?</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Monitors support configurable intervals from 20 seconds to 5 minutes, with a
                  5-minute automated cron schedule on the Render Free Tier.
                </p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-[#111114] p-5 space-y-2">
                <h3 className="text-sm font-semibold text-white">Where is your data stored?</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  All monitors, probe logs, and encrypted credentials are stored in Neon Serverless
                  PostgreSQL with bcryptjs password hashing and HTTP-only JWT cookies.
                </p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-[#111114] p-5 space-y-2">
                <h3 className="text-sm font-semibold text-white">What happens if an alert fails?</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Delivery attempts and errors are recorded in Neon&apos;s notification queue so
                  failed dispatches can be inspected and retried without losing incident context.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-800/80 py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <Activity className="h-3.5 w-3.5 shrink-0" />
            <span>
              ServerPulse · Developed by <strong className="text-zinc-300 font-medium">Vrutik Patel</strong> · All rights reserved
            </span>
          </div>
          <div className="flex flex-wrap gap-5 text-xs text-zinc-400">
            <a
              href="https://github.com/vrutikpatel227/serverpulse"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white"
            >
              GitHub
            </a>
            <a href="#trust" className="hover:text-white">Privacy Policy</a>
            <a href="#trust" className="hover:text-white">Terms</a>
            <a href="mailto:rutik2302@gmail.com" className="hover:text-white">Contact</a>
          </div>
        </div>
      </footer>

      {/* Inbuilt Animated Admin Login Modal */}
      <AnimatePresence>
        {loginOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLoginOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-login-title"
              className="relative z-10 w-full max-w-md rounded-xl border border-zinc-800 bg-[#111114] p-6 shadow-2xl"
            >
              <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-100">
                    <Radio className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 id="modal-login-title" className="text-base font-semibold text-white">
                      Admin Sign In
                    </h2>
                    <p className="text-[11px] text-zinc-400">Email &amp; Password · Strictly No OAuth</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLoginOpen(false)}
                  aria-label="Close login modal"
                  className="rounded-md p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleModalLogin} className="space-y-4">
                {loginError && (
                  <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    {loginError}
                  </div>
                )}

                <div>
                  <label htmlFor="m-email" className="block text-xs font-medium text-zinc-300 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      id="m-email"
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="w-full rounded-lg border border-zinc-800 bg-[#09090b] py-2 pl-9 pr-3 text-sm text-zinc-100 placeholder-zinc-500 focus:border-zinc-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label htmlFor="m-pass" className="block text-xs font-medium text-zinc-300">
                      Password
                    </label>
                    <Link
                      href="/forgot-password"
                      className="text-xs text-zinc-400 hover:text-white"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      id="m-pass"
                      type={showPassword ? "text" : "password"}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full rounded-lg border border-zinc-800 bg-[#09090b] py-2 pl-9 pr-9 text-sm text-zinc-100 focus:border-zinc-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label="Toggle password visibility"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full rounded-lg bg-zinc-100 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-white transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {loginLoading ? "Authenticating..." : "Sign In to Console"}
                </button>
              </form>

              <div className="mt-4 border-t border-zinc-800 pt-3 flex items-center justify-between text-xs text-zinc-400">
                <span>New administrator?</span>
                <Link href="/register" className="font-medium text-zinc-100 hover:underline">
                  Create Admin Account →
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
