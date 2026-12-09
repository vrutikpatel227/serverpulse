# ServerPulse

**Open-Source, Developer-Centric Uptime Monitoring Platform**  
Lead Developer: Hrithik Patel

ServerPulse provides asynchronous HTTP/HTTPS monitoring, response-body keyword verification, real-time RTT latency telemetry, SSL certificate expiration tracking (`30d`, `15d`, `7d`, `1d`), and resilient alerting via Resend, Telegram Bot API, and Discord Webhooks—backed by **Neon Serverless PostgreSQL** on a **$0 baseline budget**.

---

## Key Features

- **Precision Probing:** Asynchronous HTTP/HTTPS checks with RTT measurement, status code tracking, and keyword assertions to eliminate false-positive `200 OK` responses.
- **SSL Certificate Guard:** Automatic TLS inspection with configurable `30d`, `15d`, `7d`, and `1d` expiration alerts.
- **Resilient Alerting:** Independent Resend, Telegram, and Discord dispatchers with PostgreSQL retry queues and exponential backoff.
- **Email/Password Auth:** Secure `bcryptjs` + `jose` HTTP-only JWT sessions (strictly no OAuth).
- **Hosted Status Page:** Privacy-safe `/status` page exposing only public monitors with internal credentials redacted.
- **Local Tunnel Support:** First-class Cloudflare Tunnel and Ngrok setup for monitoring local development environments.

---

## Documentation & Deliverables

- **Architecture Diagram:** [architecture-diagram.png](docs/architecture-diagram.png)
- **Measured Testing Metrics:** [testing-metrics.png](docs/testing-metrics.png)
- **Developer Setup Guide (PDF):** [ServerPulse-Developer-Setup.pdf](docs/ServerPulse-Developer-Setup.pdf)
- **Verification Report:** [PHASE4_VERIFICATION_REPORT.md](docs/PHASE4_VERIFICATION_REPORT.md)

---

## Quick Start

```bash
cp .env.example .env.local
# Add your Neon DATABASE_URL and AUTH_SECRET to .env.local
npm install
npm run dev -- --port 3000
```

Run the database schema in Neon SQL Editor:
```sql
-- See db/migrations/001_init_neon.sql
```
