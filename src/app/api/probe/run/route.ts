import { NextResponse } from "next/server";
import { runHttpProbe } from "@/lib/probe-engine";
import { dispatchAllAlerts } from "@/lib/notifications";
import { getMemoryStore } from "@/lib/store";

/**
 * GET /api/probe/run (Vercel Cron trigger)
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && process.env.NODE_ENV === "production") {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }
  return POST(new Request(request.url, { method: "POST", body: "{}" }));
}

/**
 * POST /api/probe/run
 * Executes real HTTP/HTTPS, Keyword, and SSL checks against a target URL or monitorId.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const store = getMemoryStore();

    // Option 1: Probe an ad-hoc URL directly (useful for testing & verification)
    if (body.url && typeof body.url === "string") {
      const result = await runHttpProbe(body.url, body.keyword);
      return NextResponse.json({ ok: true, probe: result });
    }

    // Option 2: Probe a specific monitor by ID, or all active monitors
    const targets = body.monitorId
      ? store.monitors.filter((m) => m.id === body.monitorId)
      : store.monitors.filter((m) => m.status !== "paused");

    const results = [];

    for (const monitor of targets) {
      const prevStatus = monitor.status;
      const probe = await runHttpProbe(monitor.url, monitor.keyword);

      monitor.status = probe.status;
      monitor.statusCode = probe.statusCode;
      monitor.avgLatencyMs = probe.rttMs;
      monitor.keywordMatched = probe.keywordMatched;
      monitor.lastChecked = "Just now";

      if (probe.ssl && probe.ssl.daysRemaining !== null) {
        monitor.sslDaysRemaining = probe.ssl.daysRemaining;
        monitor.sslIssuer = probe.ssl.issuer;
        monitor.sslExpiresAt = probe.ssl.expiresAt;
      }

      const timeLabel = new Date().toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      });
      monitor.latencyHistory = [
        ...monitor.latencyHistory.slice(-11),
        {
          time: timeLabel,
          ms: probe.rttMs,
          status: probe.statusCode,
          spike: probe.rttMs > 500,
        },
      ];

      // Incident creation & recovery tracking
      if (probe.status === "down" && prevStatus !== "down") {
        store.incidents.unshift({
          id: `inc-${Date.now()}`,
          monitorId: monitor.id,
          monitorName: monitor.name,
          monitorUrl: monitor.url,
          severity: "critical",
          status: "ongoing",
          startedAt: new Date().toISOString(),
          resolvedAt: null,
          duration: "Ongoing",
          cause: probe.errorMessage || "Endpoint unreachable",
          httpCode: probe.statusCode,
          notificationsSent: ["Resend", "Telegram", "Discord"],
        });

        await dispatchAllAlerts({
          monitorName: monitor.name,
          monitorUrl: monitor.url,
          severity: "critical",
          message: probe.errorMessage || "Endpoint unreachable",
          httpCode: probe.statusCode,
          rttMs: probe.rttMs,
        });
      } else if (probe.status === "up" && prevStatus === "down") {
        const ongoing = store.incidents.find(
          (i) => i.monitorId === monitor.id && i.status === "ongoing"
        );
        if (ongoing) {
          ongoing.status = "resolved";
          ongoing.resolvedAt = new Date().toISOString();
          ongoing.duration = "Recovered";
        }
        await dispatchAllAlerts({
          monitorName: monitor.name,
          monitorUrl: monitor.url,
          severity: "resolved",
          message: "Service recovered and passed health checks.",
          httpCode: probe.statusCode,
          rttMs: probe.rttMs,
        });
      }

      results.push({ monitorId: monitor.id, name: monitor.name, probe });
    }

    return NextResponse.json({ ok: true, count: results.length, results });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Probe execution failed" },
      { status: 500 }
    );
  }
}
