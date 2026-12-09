# Phase 4: Verification, Diagramming & Documentation Report — ServerPulse

**Date:** December 9, 2026  
**Environment:** Local Next.js 16.5.1 + Live Neon Serverless PostgreSQL (`soft-unit-94426812`)  

---

## 1. Live Stress & Uptime Test Results (Actual Measured)

Executed via `node scripts/stress-test.mjs` against `http://localhost:3000` connected to live **Neon PostgreSQL**:

| # | Test Case | Result | Measured Latency | Observed Details |
|---|-----------|--------|------------------|------------------|
| 1 | Neon PostgreSQL Health Check | **PASS** | 55 ms | `db=Neon PostgreSQL, databaseConfigured=true` |
| 2 | Auth Security (Register + Login + Reject Invalid) | **PASS** | 977 ms (avg) | `reg=201, login=200, badLogin=401` |
| 3 | Monitor Creation (Neon Postgres Persistence) | **PASS** | 271 ms | `source=neon` |
| 4 | HTTPS + Keyword Match + SSL Inspection | **PASS** | 455 ms | `http=200, keywordMatched=true, sslDays=75` |
| 5 | Keyword Failure Detection (False-Positive Guard) | **PASS** | 917 ms | `status=down, keywordMatched=false` |
| 6 | Downtime Detection (Unreachable Endpoint) | **PASS** | 17 ms | `status=down, err=fetch failed` |
| 7 | Public Status API (Neon + Privacy Filter) | **PASS** | 1351 ms | `source=neon, publicMonitors=1` |
| 8 | Concurrent Monitoring (10 Parallel Probes) | **PASS** | 1772 ms total | `10/10 succeeded` (individual RTTs: 325–1675 ms) |

> **Note on External Alert Providers:** `RESEND_API_KEY`, `TELEGRAM_BOT_TOKEN`, and `DISCORD_WEBHOOK_URL` are intentionally left blank in `.env.local` for local verification; therefore live external alert delivery was not invoked during this run and will be exercised once production secrets are added in Phase 5.

---

## 2. Documented Failures & Resolutions

1. **Next.js 16 Prerender Error on `/monitors/[id]`:**
   - *Failure:* `useParams()` in a Client Component outside `<Suspense>` blocked static prerendering during `npm run build`.
   - *Resolution:* Wrapped `MonitorDetailsContent` in `<Suspense>` inside [src/app/monitors/[id]/page.tsx](file:///C:/Users/Vrutik/Desktop/ServerPulse/src/app/monitors/%5Bid%5D/page.tsx).
2. **PowerShell 5.1 File Encoding & Syntax:**
   - *Failure:* `Get-Content -Raw` / `Set-Content -NoNewline` failed under Windows PowerShell 5.1 constraints.
   - *Resolution:* Switched to `[System.IO.File]::ReadAllText` / `WriteAllText`.
3. **Database Migration from Supabase to Neon PostgreSQL:**
   - *Resolution:* Replaced Supabase SSR middleware & auth with standalone Neon `@neondatabase/serverless` + `bcryptjs` + `jose` HTTP-only JWT cookies and applied [db/migrations/001_init_neon.sql](file:///C:/Users/Vrutik/Desktop/ServerPulse/db/migrations/001_init_neon.sql) to Neon.

---

## 3. Generated Deliverables

- **Architecture Diagram:** `docs/architecture-diagram.png`
- **Testing Metrics Visualization:** `docs/testing-metrics.png`
- **Developer Setup PDF (17 Sections):** `docs/ServerPulse-Developer-Setup.pdf`
- **Raw Measured Test JSON:** `docs/stress-test-results.json`
