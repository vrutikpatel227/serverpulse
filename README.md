# ServerPulse

**Infrastructure Uptime, Latency & SSL Monitoring Platform**  
Developed by **Vrutik Patel** *(All rights reserved — available for authorized use and evaluation; unauthorized copying or redistribution is prohibited.)*

- **Live Production URL:** https://serverpulse-k0ft.onrender.com
- **GitHub Repository:** https://github.com/vrutikpatel227/serverpulse
- **Developer Setup Guide (PDF):** [ServerPulse-Developer-Setup.pdf](docs/ServerPulse-Developer-Setup.pdf)

---

## System Architecture & End-to-End Workflow

![ServerPulse Architecture and Workflow Diagram](docs/architecture-diagram.png)

---

## Live Verification & Stress Test Results (All Passed)

![ServerPulse Full Test Pass and Metrics](docs/testing-metrics.png)

| Check | Result | Measured Detail |
|-------|--------|-----------------|
| **Neon PostgreSQL Health** | PASS | `databaseConfigured: true` (`204 ms`) |
| **Auth Security (`bcryptjs` + `jose`)** | PASS | Register `201`, Valid Login `200`, Invalid `401` |
| **HTTPS + Keyword + SSL Inspection** | PASS | `HTTP 200`, `keywordMatched: true`, `sslDays: 75` |
| **Keyword Failure Guard** | PASS | Prevents false-positive `200 OK` when keyword missing |
| **Concurrent Monitoring** | PASS | `10 / 10` parallel probes succeeded (`1220 ms` total) |
| **Render Production** | PASS | `HTTP 200` on `/` and `/login`, `db=True` on `/api/health` |

---

## Key Capabilities

- **Precision Probing:** Asynchronous HTTP/HTTPS checks with RTT measurement, status code tracking, and keyword assertions.
- **SSL Certificate Guard:** Automatic TLS inspection with `30d`, `15d`, `7d`, and `1d` expiration alerts.
- **In-Dashboard Alerting (`/notifications`):** Configure & test **Resend** (color-coded Green/Amber/Red HTML emails), **Telegram Bot**, and **Discord Webhooks** directly from the UI.
- **Email/Password Auth:** Secure `bcryptjs` + `jose` HTTP-only JWT sessions (strictly no OAuth) with route protection via `src/proxy.ts`.
- **Local Tunnel Support (`/settings`):** Built-in Cloudflare Tunnel and Ngrok setup for monitoring local development environments.

---

## Quick Setup Guide

1. **Clone & Install:**
   ```bash
   git clone https://github.com/vrutikpatel227/serverpulse.git
   cd serverpulse
   npm install
   ```
2. **Configure `.env.local`:**
   ```bash
   cp .env.example .env.local
   # Add DATABASE_URL (Neon), AUTH_SECRET, and CRON_SECRET
   ```
3. **Initialize Neon PostgreSQL:**
   Run [db/migrations/001_init_neon.sql](db/migrations/001_init_neon.sql) in the Neon SQL Editor.
4. **Start Development Server:**
   ```bash
   npm run dev -- --port 3000
   ```

For the full visual guide, open [docs/ServerPulse-Developer-Setup.pdf](docs/ServerPulse-Developer-Setup.pdf).
