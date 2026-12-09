import tls from "node:tls";
import type { MonitorStatus } from "@/lib/mock-data";

export interface SslInfo {
  daysRemaining: number | null;
  issuer?: string;
  expiresAt?: string;
}

export interface ProbeResult {
  status: MonitorStatus;
  statusCode: number;
  rttMs: number;
  keywordMatched?: boolean;
  errorMessage?: string;
  ssl?: SslInfo;
  checkedAt: string;
}

/**
 * Inspects TLS certificate expiration and issuer for HTTPS endpoints.
 */
export async function inspectSslCertificate(targetUrl: string): Promise<SslInfo> {
  try {
    const parsed = new URL(targetUrl);
    if (parsed.protocol !== "https:") {
      return { daysRemaining: null };
    }

    const host = parsed.hostname;
    const port = parsed.port ? Number(parsed.port) : 443;

    return await new Promise<SslInfo>((resolve) => {
      const socket = tls.connect(
        {
          host,
          port,
          servername: host,
          rejectUnauthorized: false,
          timeout: 5000,
        },
        () => {
          try {
            const cert = socket.getPeerCertificate();
            socket.end();
            if (!cert || !cert.valid_to) {
              resolve({ daysRemaining: null });
              return;
            }
            const expiresDate = new Date(cert.valid_to);
            const diffMs = expiresDate.getTime() - Date.now();
            const daysRemaining = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
            const issuer =
              typeof cert.issuer === "object" && cert.issuer
                ? (cert.issuer.O as string) || (cert.issuer.CN as string) || "Unknown CA"
                : "Unknown CA";

            resolve({
              daysRemaining,
              issuer,
              expiresAt: expiresDate.toISOString().split("T")[0],
            });
          } catch {
            socket.destroy();
            resolve({ daysRemaining: null });
          }
        }
      );

      socket.on("error", () => {
        socket.destroy();
        resolve({ daysRemaining: null });
      });

      socket.on("timeout", () => {
        socket.destroy();
        resolve({ daysRemaining: null });
      });
    });
  } catch {
    return { daysRemaining: null };
  }
}

/**
 * Executes an asynchronous HTTP/HTTPS probe with RTT measurement and keyword verification.
 */
export async function runHttpProbe(
  targetUrl: string,
  expectedKeyword?: string,
  degradedThresholdMs = 800
): Promise<ProbeResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  const start = performance.now();

  try {
    const [response, ssl] = await Promise.all([
      fetch(targetUrl, {
        method: "GET",
        signal: controller.signal,
        headers: {
          "User-Agent": "ServerPulse-Probe/1.0 (+https://serverpulse.dev)",
          "Cache-Control": "no-cache",
        },
        redirect: "follow",
      }),
      inspectSslCertificate(targetUrl),
    ]);

    const rttMs = Math.max(1, Math.round(performance.now() - start));
    clearTimeout(timeout);

    let keywordMatched: boolean | undefined = undefined;
    if (expectedKeyword && expectedKeyword.trim().length > 0) {
      const bodyText = await response.text();
      keywordMatched = bodyText.includes(expectedKeyword.trim());
    }

    const isHttpOk = response.status >= 200 && response.status < 400;
    let status: MonitorStatus = "up";
    let errorMessage: string | undefined = undefined;

    if (!isHttpOk) {
      status = "down";
      errorMessage = `HTTP ${response.status} ${response.statusText}`;
    } else if (keywordMatched === false) {
      status = "down";
      errorMessage = `Expected keyword "${expectedKeyword}" not found in response body`;
    } else if (rttMs > degradedThresholdMs) {
      status = "degraded";
      errorMessage = `High latency detected (${rttMs}ms > ${degradedThresholdMs}ms threshold)`;
    }

    return {
      status,
      statusCode: response.status,
      rttMs,
      keywordMatched,
      errorMessage,
      ssl,
      checkedAt: new Date().toISOString(),
    };
  } catch (err) {
    clearTimeout(timeout);
    const message = err instanceof Error ? err.message : "Network request failed";
    return {
      status: "down",
      statusCode: 0,
      rttMs: 0,
      keywordMatched: expectedKeyword ? false : undefined,
      errorMessage: message,
      checkedAt: new Date().toISOString(),
    };
  }
}
