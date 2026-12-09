# ServerPulse

**Infrastructure Uptime, Latency & SSL Monitoring Platform**  
Developed by **Vrutik Patel** (All rights reserved — available for authorized use and evaluation; unauthorized copying or redistribution is prohibited.)

- **Live Production URL:** https://serverpulse-k0ft.onrender.com
- **GitHub Repository:** https://github.com/vrutikpatel227/serverpulse
- **Developer Setup Guide (PDF):** [ServerPulse-Developer-Setup.pdf](docs/ServerPulse-Developer-Setup.pdf)

---

## System Architecture & End-to-End Workflow

![ServerPulse Architecture and Workflow Diagram](docs/architecture-diagram.png)

---

## Live Verification & Stress Test Results (All Passed)

![ServerPulse Full Test Pass and Metrics](docs/testing-metrics.png)

- **Neon PostgreSQL Health & Persistence:** Passed (`databaseConfigured: true`)
- **Auth Security (`bcryptjs` + `jose` JWT):** Passed (`Register 201`, `Valid Login 200`, `Invalid Password 401`)
- **HTTPS + Keyword Verification + Node TLS SSL Inspection:** Passed (`HTTP 200`, `keywordMatched: true`, `sslDays: 75`)
- **Concurrent Monitoring Performance:** `10 / 10` parallel probes succeeded in `1220 ms`
- **Live Render Production Check:** `HTTP 200` on `/` and `/login`, `databaseConfigured: true` on `/api/health`

---

## Key Features

- **Precision Probing:** Asynchronous HTTP/HTTPS checks with RTT measurement, status code tracking, and keyword assertions to eliminate false-positive `200 OK` responses.
- **SSL Certificate Guard:** Automatic TLS inspection with `30d`, `15d`, `7d`, and `1d` expiration alerts.
- **In-Dashboard Alerting:** Configure & test **Resend** (color-coded Green/Amber/Red HTML emails), **Telegram Bot**, and **Discord Webhooks** directly from `/notifications`.
- **Email/Password Auth:** Secure `bcryptjs` + `jose` HTTP-only JWT sessions (strictly no OAuth) with route protection via `src/proxy.ts`.
- **Local Tunnel Support:** Built-in Cloudflare Tunnel and Ngrok setup for monitoring local development environments.

---

## Quick Start

```bash
cp .env.example .env.local
# Add your Neon DATABASE_URL, AUTH_SECRET, and CRON_SECRET to .env.local
npm install
npm run dev -- --port 3000
```

Run the database schema in Neon SQL Editor:
```sql
-- See db/migrations/001_init_neon.sql
```
