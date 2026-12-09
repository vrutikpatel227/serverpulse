export type MonitorStatus = "up" | "degraded" | "down" | "paused";

export interface LatencyPoint {
  time: string;
  ms: number;
  status: number;
  spike?: boolean;
}

export interface Monitor {
  id: string;
  name: string;
  url: string;
  protocol: "HTTPS" | "HTTP";
  status: MonitorStatus;
  uptime24h: number;
  uptime30d: number;
  avgLatencyMs: number;
  lastChecked: string;
  intervalSec: number;
  statusCode: number;
  keyword?: string;
  keywordMatched?: boolean;
  region: string;
  publicOnStatusPage: boolean;
  sslDaysRemaining: number | null;
  sslIssuer?: string;
  sslExpiresAt?: string;
  latencyHistory: LatencyPoint[];
  heartbeatStrip: Array<"up" | "degraded" | "down">;
}

export interface Incident {
  id: string;
  monitorId: string;
  monitorName: string;
  monitorUrl: string;
  severity: "critical" | "warning" | "maintenance";
  status: "ongoing" | "resolved";
  startedAt: string;
  resolvedAt: string | null;
  duration: string;
  cause: string;
  httpCode: number;
  notificationsSent: Array<"Resend" | "Telegram" | "Discord">;
}

export interface SslRecord {
  id: string;
  monitorId: string;
  domain: string;
  issuer: string;
  validFrom: string;
  validTo: string;
  daysRemaining: number;
  autoAlertThresholds: number[];
  status: "healthy" | "warning" | "critical";
  tlsVersion: string;
}

export interface NotificationChannel {
  id: string;
  provider: "Resend" | "Telegram" | "Discord";
  name: string;
  target: string;
  enabled: boolean;
  events: string[];
  retryPolicy: string;
  lastDelivery: string;
  successRate: number;
}

export interface DeliveryLog {
  id: string;
  timestamp: string;
  provider: "Resend" | "Telegram" | "Discord";
  incidentId: string;
  monitorName: string;
  status: "delivered" | "retrying" | "failed";
  attempts: number;
  latencyMs: number;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "Super Admin" | "Admin" | "Viewer";
  status: "active" | "invited";
  lastLogin: string;
  authMethod: "Email & Password";
}

function makeStrip(
  degradedIndices: number[] = [],
  downIndices: number[] = []
): Array<"up" | "degraded" | "down"> {
  return Array.from({ length: 30 }, (_, i) => {
    if (downIndices.includes(i)) return "down";
    if (degradedIndices.includes(i)) return "degraded";
    return "up";
  });
}

export const MOCK_MONITORS: Monitor[] = [
  {
    id: "mon-api-prod",
    name: "Core API Gateway",
    url: "https://api.serverpulse.dev/v1/health",
    protocol: "HTTPS",
    status: "up",
    uptime24h: 100.0,
    uptime30d: 99.98,
    avgLatencyMs: 42,
    lastChecked: "8s ago",
    intervalSec: 30,
    statusCode: 200,
    keyword: '"status":"ok"',
    keywordMatched: true,
    region: "ap-south-1 / us-east-1",
    publicOnStatusPage: true,
    sslDaysRemaining: 74,
    sslIssuer: "Let's Encrypt R11",
    sslExpiresAt: "2027-02-21",
    heartbeatStrip: makeStrip([14]),
    latencyHistory: [
      { time: "20:00", ms: 39, status: 200 },
      { time: "20:05", ms: 41, status: 200 },
      { time: "20:10", ms: 44, status: 200 },
      { time: "20:15", ms: 38, status: 200 },
      { time: "20:20", ms: 46, status: 200 },
      { time: "20:25", ms: 40, status: 200 },
      { time: "20:30", ms: 43, status: 200 },
      { time: "20:35", ms: 45, status: 200 },
      { time: "20:40", ms: 41, status: 200 },
      { time: "20:45", ms: 39, status: 200 },
      { time: "20:50", ms: 44, status: 200 },
      { time: "20:55", ms: 42, status: 200 },
    ],
  },
  {
    id: "mon-web-app",
    name: "Production Web App",
    url: "https://app.serverpulse.dev",
    protocol: "HTTPS",
    status: "up",
    uptime24h: 100.0,
    uptime30d: 99.95,
    avgLatencyMs: 118,
    lastChecked: "14s ago",
    intervalSec: 30,
    statusCode: 200,
    keyword: "ServerPulse",
    keywordMatched: true,
    region: "us-east-1",
    publicOnStatusPage: true,
    sslDaysRemaining: 28,
    sslIssuer: "Cloudflare Inc ECC CA-3",
    sslExpiresAt: "2027-01-06",
    heartbeatStrip: makeStrip([8, 9]),
    latencyHistory: [
      { time: "20:00", ms: 112, status: 200 },
      { time: "20:05", ms: 119, status: 200 },
      { time: "20:10", ms: 124, status: 200 },
      { time: "20:15", ms: 115, status: 200 },
      { time: "20:20", ms: 132, status: 200 },
      { time: "20:25", ms: 110, status: 200 },
      { time: "20:30", ms: 118, status: 200 },
      { time: "20:35", ms: 121, status: 200 },
      { time: "20:40", ms: 116, status: 200 },
      { time: "20:45", ms: 114, status: 200 },
      { time: "20:50", ms: 120, status: 200 },
      { time: "20:55", ms: 118, status: 200 },
    ],
  },
  {
    id: "mon-auth-edge",
    name: "Supabase Auth Proxy",
    url: "https://auth.serverpulse.dev/health",
    protocol: "HTTPS",
    status: "degraded",
    uptime24h: 98.4,
    uptime30d: 99.42,
    avgLatencyMs: 684,
    lastChecked: "5s ago",
    intervalSec: 20,
    statusCode: 200,
    keyword: "healthy",
    keywordMatched: true,
    region: "eu-central-1",
    publicOnStatusPage: true,
    sslDaysRemaining: 12,
    sslIssuer: "Let's Encrypt R11",
    sslExpiresAt: "2026-12-21",
    heartbeatStrip: makeStrip([27, 28, 29]),
    latencyHistory: [
      { time: "20:00", ms: 145, status: 200 },
      { time: "20:05", ms: 152, status: 200 },
      { time: "20:10", ms: 168, status: 200 },
      { time: "20:15", ms: 340, status: 200 },
      { time: "20:20", ms: 612, status: 200, spike: true },
      { time: "20:25", ms: 790, status: 200, spike: true },
      { time: "20:30", ms: 720, status: 200, spike: true },
      { time: "20:35", ms: 645, status: 200, spike: true },
      { time: "20:40", ms: 690, status: 200, spike: true },
      { time: "20:45", ms: 710, status: 200, spike: true },
      { time: "20:50", ms: 675, status: 200, spike: true },
      { time: "20:55", ms: 684, status: 200, spike: true },
    ],
  },
  {
    id: "mon-billing-worker",
    name: "Webhook Ingestion Worker",
    url: "https://hooks.serverpulse.dev/ready",
    protocol: "HTTPS",
    status: "down",
    uptime24h: 91.2,
    uptime30d: 97.85,
    avgLatencyMs: 0,
    lastChecked: "2s ago",
    intervalSec: 20,
    statusCode: 502,
    keyword: "ready",
    keywordMatched: false,
    region: "us-west-2",
    publicOnStatusPage: true,
    sslDaysRemaining: 6,
    sslIssuer: "ZeroSSL RSA Domain Secure",
    sslExpiresAt: "2026-12-15",
    heartbeatStrip: makeStrip([21], [28, 29]),
    latencyHistory: [
      { time: "20:00", ms: 88, status: 200 },
      { time: "20:05", ms: 92, status: 200 },
      { time: "20:10", ms: 95, status: 200 },
      { time: "20:15", ms: 105, status: 200 },
      { time: "20:20", ms: 420, status: 200, spike: true },
      { time: "20:25", ms: 890, status: 504, spike: true },
      { time: "20:30", ms: 0, status: 502 },
      { time: "20:35", ms: 0, status: 502 },
      { time: "20:40", ms: 0, status: 502 },
      { time: "20:45", ms: 0, status: 502 },
      { time: "20:50", ms: 0, status: 502 },
      { time: "20:55", ms: 0, status: 502 },
    ],
  },
  {
    id: "mon-local-tunnel",
    name: "Local Staging (Cloudflare Tunnel)",
    url: "https://dev-tunnel.serverpulse.dev/ping",
    protocol: "HTTPS",
    status: "up",
    uptime24h: 99.6,
    uptime30d: 98.9,
    avgLatencyMs: 164,
    lastChecked: "19s ago",
    intervalSec: 60,
    statusCode: 200,
    keyword: "pong",
    keywordMatched: true,
    region: "Cloudflare Edge",
    publicOnStatusPage: false,
    sslDaysRemaining: 89,
    sslIssuer: "Cloudflare Inc ECC CA-3",
    sslExpiresAt: "2027-03-08",
    heartbeatStrip: makeStrip([11, 18]),
    latencyHistory: [
      { time: "20:00", ms: 158, status: 200 },
      { time: "20:05", ms: 162, status: 200 },
      { time: "20:10", ms: 171, status: 200 },
      { time: "20:15", ms: 160, status: 200 },
      { time: "20:20", ms: 166, status: 200 },
      { time: "20:25", ms: 155, status: 200 },
      { time: "20:30", ms: 174, status: 200 },
      { time: "20:35", ms: 168, status: 200 },
      { time: "20:40", ms: 161, status: 200 },
      { time: "20:45", ms: 159, status: 200 },
      { time: "20:50", ms: 165, status: 200 },
      { time: "20:55", ms: 164, status: 200 },
    ],
  },
  {
    id: "mon-docs-cdn",
    name: "Developer Docs & Status CDN",
    url: "https://docs.serverpulse.dev",
    protocol: "HTTPS",
    status: "paused",
    uptime24h: 100.0,
    uptime30d: 100.0,
    avgLatencyMs: 27,
    lastChecked: "Paused 12m ago",
    intervalSec: 60,
    statusCode: 200,
    region: "Global Edge",
    publicOnStatusPage: true,
    sslDaysRemaining: 142,
    sslIssuer: "DigiCert Global G2",
    sslExpiresAt: "2027-04-30",
    heartbeatStrip: makeStrip(),
    latencyHistory: [
      { time: "20:00", ms: 26, status: 200 },
      { time: "20:05", ms: 28, status: 200 },
      { time: "20:10", ms: 27, status: 200 },
      { time: "20:15", ms: 25, status: 200 },
      { time: "20:20", ms: 29, status: 200 },
      { time: "20:25", ms: 26, status: 200 },
      { time: "20:30", ms: 27, status: 200 },
      { time: "20:35", ms: 28, status: 200 },
      { time: "20:40", ms: 27, status: 200 },
      { time: "20:45", ms: 26, status: 200 },
      { time: "20:50", ms: 27, status: 200 },
      { time: "20:55", ms: 27, status: 200 },
    ],
  },
];

export const MOCK_INCIDENTS: Incident[] = [
  {
    id: "inc-2026-104",
    monitorId: "mon-billing-worker",
    monitorName: "Webhook Ingestion Worker",
    monitorUrl: "https://hooks.serverpulse.dev/ready",
    severity: "critical",
    status: "ongoing",
    startedAt: "2026-12-09 20:30 IST",
    resolvedAt: null,
    duration: "34m ongoing",
    cause: "HTTP 502 Bad Gateway — upstream container failed health check & keyword 'ready' missing.",
    httpCode: 502,
    notificationsSent: ["Resend", "Telegram", "Discord"],
  },
  {
    id: "inc-2026-103",
    monitorId: "mon-auth-edge",
    monitorName: "Supabase Auth Proxy",
    monitorUrl: "https://auth.serverpulse.dev/health",
    severity: "warning",
    status: "ongoing",
    startedAt: "2026-12-09 20:20 IST",
    resolvedAt: null,
    duration: "44m ongoing",
    cause: "Latency threshold exceeded (> 500ms RTT sustained for 3 consecutive probes).",
    httpCode: 200,
    notificationsSent: ["Telegram", "Discord"],
  },
  {
    id: "inc-2026-102",
    monitorId: "mon-local-tunnel",
    monitorName: "Local Staging (Cloudflare Tunnel)",
    monitorUrl: "https://dev-tunnel.serverpulse.dev/ping",
    severity: "critical",
    status: "resolved",
    startedAt: "2026-12-08 17:12 IST",
    resolvedAt: "2026-12-08 17:18 IST",
    duration: "6m 14s",
    cause: "Cloudflared tunnel daemon disconnected during local workstation sleep.",
    httpCode: 530,
    notificationsSent: ["Telegram"],
  },
  {
    id: "inc-2026-101",
    monitorId: "mon-api-prod",
    monitorName: "Core API Gateway",
    monitorUrl: "https://api.serverpulse.dev/v1/health",
    severity: "critical",
    status: "resolved",
    startedAt: "2026-12-04 03:41 IST",
    resolvedAt: "2026-12-04 03:44 IST",
    duration: "2m 50s",
    cause: "Keyword verification failed: expected '\"status\":\"ok\"', received maintenance HTML.",
    httpCode: 200,
    notificationsSent: ["Resend", "Telegram", "Discord"],
  },
  {
    id: "inc-2026-100",
    monitorId: "mon-docs-cdn",
    monitorName: "Developer Docs & Status CDN",
    monitorUrl: "https://docs.serverpulse.dev",
    severity: "maintenance",
    status: "resolved",
    startedAt: "2026-12-01 01:00 IST",
    resolvedAt: "2026-12-01 01:15 IST",
    duration: "15m 00s",
    cause: "Scheduled DNS & SSL edge certificate rotation.",
    httpCode: 200,
    notificationsSent: ["Discord"],
  },
];

export const MOCK_SSL_RECORDS: SslRecord[] = [
  {
    id: "ssl-1",
    monitorId: "mon-billing-worker",
    domain: "hooks.serverpulse.dev",
    issuer: "ZeroSSL RSA Domain Secure",
    validFrom: "2026-09-16",
    validTo: "2026-12-15",
    daysRemaining: 6,
    autoAlertThresholds: [30, 15, 7, 1],
    status: "critical",
    tlsVersion: "TLS 1.3",
  },
  {
    id: "ssl-2",
    monitorId: "mon-auth-edge",
    domain: "auth.serverpulse.dev",
    issuer: "Let's Encrypt R11",
    validFrom: "2026-09-22",
    validTo: "2026-12-21",
    daysRemaining: 12,
    autoAlertThresholds: [30, 15, 7, 1],
    status: "warning",
    tlsVersion: "TLS 1.3",
  },
  {
    id: "ssl-3",
    monitorId: "mon-web-app",
    domain: "app.serverpulse.dev",
    issuer: "Cloudflare Inc ECC CA-3",
    validFrom: "2026-10-08",
    validTo: "2027-01-06",
    daysRemaining: 28,
    autoAlertThresholds: [30, 15, 7, 1],
    status: "warning",
    tlsVersion: "TLS 1.3",
  },
  {
    id: "ssl-4",
    monitorId: "mon-api-prod",
    domain: "api.serverpulse.dev",
    issuer: "Let's Encrypt R11",
    validFrom: "2026-11-23",
    validTo: "2027-02-21",
    daysRemaining: 74,
    autoAlertThresholds: [30, 15, 7, 1],
    status: "healthy",
    tlsVersion: "TLS 1.3",
  },
  {
    id: "ssl-5",
    monitorId: "mon-local-tunnel",
    domain: "dev-tunnel.serverpulse.dev",
    issuer: "Cloudflare Inc ECC CA-3",
    validFrom: "2026-12-08",
    validTo: "2027-03-08",
    daysRemaining: 89,
    autoAlertThresholds: [30, 15, 7, 1],
    status: "healthy",
    tlsVersion: "TLS 1.3",
  },
  {
    id: "ssl-6",
    monitorId: "mon-docs-cdn",
    domain: "docs.serverpulse.dev",
    issuer: "DigiCert Global G2",
    validFrom: "2026-04-30",
    validTo: "2027-04-30",
    daysRemaining: 142,
    autoAlertThresholds: [30, 15, 7, 1],
    status: "healthy",
    tlsVersion: "TLS 1.3",
  },
];

export const MOCK_CHANNELS: NotificationChannel[] = [
  {
    id: "ch-resend",
    provider: "Resend",
    name: "Engineering On-Call Email",
    target: "alerts@serverpulse.dev",
    enabled: true,
    events: ["Monitor Down", "Monitor Recovered", "SSL <= 7 Days"],
    retryPolicy: "3 retries · exponential backoff (30s, 2m, 10m)",
    lastDelivery: "34m ago",
    successRate: 99.8,
  },
  {
    id: "ch-telegram",
    provider: "Telegram",
    name: "ServerPulse Ops Bot",
    target: "Chat ID: -100294817291",
    enabled: true,
    events: ["Monitor Down", "Degraded Latency", "Monitor Recovered", "SSL <= 15 Days"],
    retryPolicy: "5 retries · exponential backoff (10s, 30s, 2m, 5m, 15m)",
    lastDelivery: "34m ago",
    successRate: 100.0,
  },
  {
    id: "ch-discord",
    provider: "Discord",
    name: "#infra-alerts Webhook",
    target: "discord.com/api/webhooks/1294...8a9f",
    enabled: true,
    events: ["Monitor Down", "Degraded Latency", "Monitor Recovered", "Maintenance"],
    retryPolicy: "4 retries · exponential backoff (15s, 1m, 5m, 15m)",
    lastDelivery: "34m ago",
    successRate: 99.4,
  },
];

export const MOCK_DELIVERY_LOGS: DeliveryLog[] = [
  {
    id: "del-1",
    timestamp: "20:30:12 IST",
    provider: "Telegram",
    incidentId: "inc-2026-104",
    monitorName: "Webhook Ingestion Worker",
    status: "delivered",
    attempts: 1,
    latencyMs: 142,
  },
  {
    id: "del-2",
    timestamp: "20:30:13 IST",
    provider: "Discord",
    incidentId: "inc-2026-104",
    monitorName: "Webhook Ingestion Worker",
    status: "delivered",
    attempts: 1,
    latencyMs: 210,
  },
  {
    id: "del-3",
    timestamp: "20:30:15 IST",
    provider: "Resend",
    incidentId: "inc-2026-104",
    monitorName: "Webhook Ingestion Worker",
    status: "delivered",
    attempts: 2,
    latencyMs: 495,
  },
  {
    id: "del-4",
    timestamp: "20:20:04 IST",
    provider: "Telegram",
    incidentId: "inc-2026-103",
    monitorName: "Supabase Auth Proxy",
    status: "delivered",
    attempts: 1,
    latencyMs: 128,
  },
  {
    id: "del-5",
    timestamp: "20:20:06 IST",
    provider: "Discord",
    incidentId: "inc-2026-103",
    monitorName: "Supabase Auth Proxy",
    status: "retrying",
    attempts: 2,
    latencyMs: 890,
  },
];

export const MOCK_USERS: AdminUser[] = [
  {
    id: "usr-1",
    name: "Hrithik Patel",
    email: "hrithik@serverpulse.dev",
    role: "Super Admin",
    status: "active",
    lastLogin: "Today, 20:48 IST",
    authMethod: "Email & Password",
  },
  {
    id: "usr-2",
    name: "Aarav Mehta",
    email: "aarav.ops@serverpulse.dev",
    role: "Admin",
    status: "active",
    lastLogin: "Yesterday, 19:12 IST",
    authMethod: "Email & Password",
  },
  {
    id: "usr-3",
    name: "Neha Sharma",
    email: "neha.qa@serverpulse.dev",
    role: "Viewer",
    status: "invited",
    lastLogin: "Pending activation",
    authMethod: "Email & Password",
  },
];
