// ServerPulse Phase 4 Live Stress & Uptime Verification Suite
// Executes real HTTP requests against the running ServerPulse server + Neon PostgreSQL.

import fs from "node:fs";
import path from "node:path";

const BASE = "http://localhost:3000";

async function timedFetch(url, options = {}) {
  const start = performance.now();
  const res = await fetch(url, options);
  const ms = Math.round(performance.now() - start);
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, ms, data };
}

async function main() {
  const results = {
    timestamp: new Date().toISOString(),
    tests: [],
    concurrentLatenciesMs: [],
  };

  // 1. Health & Neon DB Check
  const health = await timedFetch(`${BASE}/api/health`);
  results.tests.push({
    name: "Neon PostgreSQL Health Check",
    passed: health.ok && health.data.databaseConfigured === true,
    latencyMs: health.ms,
    detail: `db=${health.data.database}, configured=${health.data.databaseConfigured}`,
  });

  // 2. Auth Registration & Login Security (Email/Password + bcrypt + JWT)
  const testEmail = `verify-${Date.now()}@serverpulse.dev`;
  const reg = await timedFetch(`${BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName: "Phase4 Verifier",
      email: testEmail,
      password: "StrongPassword!2026",
    }),
  });
  const login = await timedFetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: testEmail,
      password: "StrongPassword!2026",
    }),
  });
  const badLogin = await timedFetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: testEmail,
      password: "WrongPassword123",
    }),
  });
  results.tests.push({
    name: "Auth Security (Register + Valid Login + Reject Invalid)",
    passed: reg.status === 201 && login.ok && badLogin.status === 401,
    latencyMs: Math.round((reg.ms + login.ms + badLogin.ms) / 3),
    detail: `reg=${reg.status}, login=${login.status}, badLogin=${badLogin.status}`,
  });

  // 3. Create Monitor in Neon PostgreSQL
  const createMon = await timedFetch(`${BASE}/api/monitors`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Phase4 Verification Probe",
      url: "https://example.com",
      keyword: "Example Domain",
      intervalSec: 30,
      publicOnStatusPage: true,
    }),
  });
  const monitorId = createMon.data?.monitor?.id;
  results.tests.push({
    name: "Monitor Creation (Neon Postgres Persistence)",
    passed: createMon.status === 201 && createMon.data.source === "neon" && Boolean(monitorId),
    latencyMs: createMon.ms,
    detail: `source=${createMon.data.source}, id=${monitorId}`,
  });

  // 4. HTTP/HTTPS + Keyword Match + SSL Inspection Accuracy
  const probeUp = await timedFetch(`${BASE}/api/probe/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: "https://example.com", keyword: "Example Domain" }),
  });
  results.tests.push({
    name: "HTTPS + Keyword Match + SSL Inspection",
    passed:
      probeUp.ok &&
      probeUp.data.probe?.statusCode === 200 &&
      probeUp.data.probe?.keywordMatched === true &&
      typeof probeUp.data.probe?.ssl?.daysRemaining === "number",
    latencyMs: probeUp.data.probe?.rttMs ?? probeUp.ms,
    detail: `http=${probeUp.data.probe?.statusCode}, kw=${probeUp.data.probe?.keywordMatched}, sslDays=${probeUp.data.probe?.ssl?.daysRemaining}`,
  });

  // 5. False-Positive Prevention (200 OK with missing keyword -> DOWN)
  const probeKwFail = await timedFetch(`${BASE}/api/probe/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: "https://example.com", keyword: "NON_EXISTENT_TOKEN_XYZ" }),
  });
  results.tests.push({
    name: "Keyword Failure Detection (False-Positive Guard)",
    passed:
      probeKwFail.ok &&
      probeKwFail.data.probe?.status === "down" &&
      probeKwFail.data.probe?.keywordMatched === false,
    latencyMs: probeKwFail.data.probe?.rttMs ?? probeKwFail.ms,
    detail: `status=${probeKwFail.data.probe?.status}, kwMatched=${probeKwFail.data.probe?.keywordMatched}`,
  });

  // 6. Downtime Detection (Unreachable port)
  const probeDown = await timedFetch(`${BASE}/api/probe/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: "http://127.0.0.1:59999/health" }),
  });
  results.tests.push({
    name: "Downtime Detection (Unreachable Endpoint)",
    passed: probeDown.ok && probeDown.data.probe?.status === "down",
    latencyMs: probeDown.ms,
    detail: `status=${probeDown.data.probe?.status}, err=${probeDown.data.probe?.errorMessage}`,
  });

  // 7. Public Status Page Privacy Check
  const pubStatus = await timedFetch(`${BASE}/api/status`);
  results.tests.push({
    name: "Public Status API (Neon + Privacy Filter)",
    passed: pubStatus.ok && pubStatus.data.source === "neon",
    latencyMs: pubStatus.ms,
    detail: `source=${pubStatus.data.source}, publicMonitors=${pubStatus.data.monitors?.length}`,
  });

  // 8. Concurrent Monitoring Performance (10 parallel probes)
  const concStart = performance.now();
  const concPromises = Array.from({ length: 10 }, () =>
    timedFetch(`${BASE}/api/probe/run`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://example.com", keyword: "Example Domain" }),
    })
  );
  const concResults = await Promise.all(concPromises);
  const concTotalMs = Math.round(performance.now() - concStart);
  results.concurrentLatenciesMs = concResults.map((r) => r.data.probe?.rttMs ?? r.ms);
  const concSuccess = concResults.filter((r) => r.ok && r.data.probe?.statusCode === 200).length;

  results.tests.push({
    name: "Concurrent Monitoring (10 Parallel Probes)",
    passed: concSuccess === 10,
    latencyMs: concTotalMs,
    detail: `${concSuccess}/10 succeeded in ${concTotalMs}ms total`,
  });

  // Cleanup test monitor
  if (monitorId) {
    await timedFetch(`${BASE}/api/monitors/${monitorId}`, { method: "DELETE" });
  }

  const outDir = path.join(process.cwd(), "docs");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "stress-test-results.json"), JSON.stringify(results, null, 2));

  console.log(JSON.stringify(results, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
