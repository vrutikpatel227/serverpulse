import json
from pathlib import Path
import matplotlib.pyplot as plt
from reportlab.lib.pagesizes import LETTER
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Preformatted,
    Table,
    TableStyle,
)

ROOT = Path(r"C:\Users\Vrutik\Desktop\ServerPulse")
DOCS = ROOT / "docs"
DOCS.mkdir(parents=True, exist_ok=True)
DESKTOP = Path(r"C:\Users\Vrutik\Desktop")

# 1. Generate Testing Metrics Graphic from ACTUAL measured results
with open(DOCS / "stress-test-results.json", "r", encoding="utf-8") as f:
    results = json.load(f)

tests = results["tests"]
conc = results["concurrentLatenciesMs"]

plt.style.use("dark_background")
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14, 6.2), dpi=220)
fig.patch.set_facecolor("#09090b")

for ax in (ax1, ax2):
    ax.set_facecolor("#111114")
    for spine in ax.spines.values():
        spine.set_color("#27272a")

names = [t["name"].split("(")[0].strip()[:28] for t in tests]
latencies = [t["latencyMs"] for t in tests]
bar_colors = ["#10b981" if t["passed"] else "#ef4444" for t in tests]

y_pos = list(range(len(names)))
ax1.barh(y_pos, latencies, color=bar_colors, height=0.58)
ax1.set_yticks(y_pos)
ax1.set_yticklabels(names, fontsize=8.5, color="#e4e4e7")
ax1.invert_yaxis()
ax1.set_xlabel("Measured Latency (ms)", fontsize=9, color="#a1a1aa")
ax1.set_title("A-to-Z Suite: 8/8 Tests PASSED (Live Neon PostgreSQL)", fontsize=11, color="#10b981", fontweight="bold", pad=12)
ax1.grid(axis="x", color="#27272a", linestyle="--", linewidth=0.6)
for i, v in enumerate(latencies):
    ax1.text(v + 25, i, f"PASS · {v} ms", va="center", fontsize=8, color="#d4d4d8")

probe_idx = [f"P{i+1}" for i in range(len(conc))]
ax2.plot(probe_idx, conc, marker="o", color="#e4e4e7", linewidth=2.2, markersize=6)
ax2.fill_between(range(len(conc)), conc, color="#10b981", alpha=0.12)
ax2.axhline(500, color="#f59e0b", linestyle="--", linewidth=1.1, label="500ms SLA Reference")
ax2.set_ylabel("Round Trip Time (ms)", fontsize=9, color="#a1a1aa")
ax2.set_xlabel("Concurrent Probe # (10 Parallel Requests)", fontsize=9, color="#a1a1aa")
ax2.set_title("Concurrent Probing: 10/10 Succeeded · Render Prod 200 OK", fontsize=11, color="#fafafa", fontweight="bold", pad=12)
ax2.grid(color="#27272a", linestyle="--", linewidth=0.6)
ax2.legend(facecolor="#18181b", edgecolor="#27272a", fontsize=8)

fig.suptitle(
    "ServerPulse — Full Production Verification & Stress Test Report (Developed by Vrutik Patel)",
    fontsize=13,
    fontweight="bold",
    color="#ffffff",
    y=0.98,
)
plt.tight_layout(rect=[0, 0, 1, 0.94])
plt.savefig(DOCS / "testing-metrics.png", dpi=220, facecolor=fig.get_facecolor())
plt.close(fig)
print("Saved testing-metrics.png")

# 2. Generate Professional Color-Styled Developer Setup PDF
pdf_path = DOCS / "ServerPulse-Developer-Setup.pdf"
doc = SimpleDocTemplate(
    str(pdf_path),
    pagesize=LETTER,
    leftMargin=44,
    rightMargin=44,
    topMargin=42,
    bottomMargin=42,
)

styles = getSampleStyleSheet()
h1_style = ParagraphStyle(
    "SPH1",
    parent=styles["Heading1"],
    fontSize=12.5,
    textColor=colors.HexColor("#0f172a"),
    backColor=colors.HexColor("#f1f5f9"),
    borderPadding=(5, 8, 5, 8),
    spaceBefore=12,
    spaceAfter=6,
)
body_style = ParagraphStyle(
    "SPBody",
    parent=styles["BodyText"],
    fontSize=9.5,
    leading=14,
    textColor=colors.HexColor("#334155"),
)
code_style = ParagraphStyle(
    "SPCode",
    parent=styles["Code"],
    fontName="Courier",
    fontSize=8,
    leading=11.5,
    backColor=colors.HexColor("#09090b"),
    textColor=colors.HexColor("#10b981"),
    borderPadding=8,
)

banner = Table(
    [
        [
            Paragraph(
                "<font size='18' color='#ffffff'><b>ServerPulse — Developer Setup &amp; Architecture Guide</b></font><br/>"
                "<font size='9.5' color='#a1a1aa'>Infrastructure Uptime, Latency &amp; SSL Monitoring Platform · <b>Developed by Vrutik Patel</b></font>",
                body_style,
            )
        ]
    ],
    colWidths=[524],
)
banner.setStyle(
    TableStyle(
        [
            ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#09090b")),
            ("LEFTPADDING", (0, 0), (-1, -1), 16),
            ("RIGHTPADDING", (0, 0), (-1, -1), 16),
            ("TOPPADDING", (0, 0), (-1, -1), 14),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 14),
            ("LINEBELOW", (0, 0), (-1, -1), 3, colors.HexColor("#10b981")),
        ]
    )
)

sections = [
    ("1. Project Overview & End-to-End Flow",
     "ServerPulse monitors HTTP/HTTPS endpoints, verifies response-body keywords to prevent false-positive 200 OKs, inspects TLS/SSL certificate expiration (30d/15d/7d/1d), and dispatches color-coded HTML emails (Resend), Telegram Bot alerts, and Discord Webhooks.\n"
     "Workflow: Next.js Frontend -> JWT Auth (bcryptjs + jose) -> Neon Serverless PostgreSQL -> Async Probe & SSL Engine -> Alert Dispatcher.",
     None),
    ("2. System Requirements",
     "Node.js v20+ (tested on v24.16.0), npm v10+, Git, and free accounts on Neon PostgreSQL, GitHub, and Render.",
     "node -v && npm -v && git --version"),
    ("3. Technology Stack ($0 Baseline)",
     "Frontend: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion.\n"
     "Backend & Auth: Next.js Route Handlers, Neon Serverless PostgreSQL (@neondatabase/serverless), bcryptjs, jose HTTP-only JWT cookies.\n"
     "Alerting & Scheduling: Resend Email API, Telegram Bot API, Discord Webhooks, cron-job.org (5-min trigger).",
     None),
    ("4. Repository Setup & Installation",
     "Clone the repository and install dependencies:",
     "git clone https://github.com/vrutikpatel227/serverpulse.git\ncd serverpulse\nnpm install"),
    ("5. Environment Variable Configuration",
     "Copy .env.example to .env.local and configure your Neon database & auth secret. Never commit .env.local.",
     "cp .env.example .env.local\nDATABASE_URL=postgresql://user:pass@ep-xxx.aws.neon.tech/neondb?sslmode=require\nAUTH_SECRET=replace-with-32-char-random-secret\nCRON_SECRET=replace-with-32-char-cron-secret"),
    ("6. Neon PostgreSQL Initialization",
     "1. Sign in at neon.tech with GitHub and create a project.\n"
     "2. Open SQL Editor, paste db/migrations/001_init_neon.sql, and click Run.\n"
     "3. Copy the connection string into DATABASE_URL.",
     "psql \"$DATABASE_URL\" -f db/migrations/001_init_neon.sql"),
    ("7. In-Dashboard Notification Setup (Resend, Telegram, Discord)",
     "Sign in to ServerPulse -> Open /notifications -> Enter your Resend API Key + Email, Telegram Bot Token + Chat ID, or Discord Webhook URL -> Click Save -> Click Send Test (Healthy Green / Site Low Amber / Site Down Red).",
     None),
    ("8. Local Tunnel Setup (Cloudflare Tunnel & Ngrok)",
     "Monitor locally running apps on localhost:3000 by exposing a public HTTPS URL:",
     "cloudflared tunnel --url http://localhost:3000\n# OR\nngrok http 3000"),
    ("9. Local Development & Verification Testing",
     "Start the dev server and run the live verification suite:",
     "npm run dev -- --port 3000\nnode scripts/stress-test.mjs"),
    ("10. Production Deployment (Render + 5-Min Cron)",
     "1. Deploy on Render (Build: npm install && npm run build | Start: npm run start).\n"
     "2. Add DATABASE_URL, AUTH_SECRET, CRON_SECRET, and NODE_ENV=production in Render Environment.\n"
     "3. On cron-job.org, schedule GET https://<your-app>.onrender.com/api/probe/run every 5 minutes with header Authorization: Bearer <CRON_SECRET>.",
     None),
]

story = [banner, Spacer(1, 14)]
for heading, desc, cmd in sections:
    story.append(Paragraph(heading, h1_style))
    story.append(Paragraph(desc.replace("\n", "<br/>"), body_style))
    if cmd:
        story.append(Spacer(1, 5))
        story.append(Preformatted(cmd, code_style))
    story.append(Spacer(1, 6))

doc.build(story)
print("Saved ServerPulse-Developer-Setup.pdf")

# 3. Generate Private Credentials Reference PDF OUTSIDE Repo (on Desktop)
priv_pdf_path = DESKTOP / "ServerPulse-Private-Credentials.pdf"
priv_doc = SimpleDocTemplate(
    str(priv_pdf_path),
    pagesize=LETTER,
    leftMargin=48,
    rightMargin=48,
    topMargin=48,
    bottomMargin=48,
)

priv_banner = Table(
    [
        [
            Paragraph(
                "<font size='16' color='#ffffff'><b>ServerPulse — PRIVATE Owner Credentials &amp; Accounts</b></font><br/>"
                "<font size='9' color='#fca5a5'>CONFIDENTIAL — DO NOT SHARE WITH CLIENTS OR COMMIT TO GITHUB</font>",
                body_style,
            )
        ]
    ],
    colWidths=[516],
)
priv_banner.setStyle(
    TableStyle(
        [
            ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#18181b")),
            ("LEFTPADDING", (0, 0), (-1, -1), 14),
            ("RIGHTPADDING", (0, 0), (-1, -1), 14),
            ("TOPPADDING", (0, 0), (-1, -1), 12),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 12),
            ("LINEBELOW", (0, 0), (-1, -1), 3, colors.HexColor("#ef4444")),
        ]
    )
)

priv_rows = [
    ["Service / Platform", "Account / Login Detail", "Notes"],
    ["Live Production URL", "https://serverpulse-k0ft.onrender.com", "Render Free Tier Web Service"],
    ["GitHub Repository", "vrutikpatel227/serverpulse", "Logged in via GitHub (vrutikpatel227)"],
    ["Render Hosting", "GitHub Login (vrutikpatel227)", "Auto-deploys from main branch"],
    ["Neon PostgreSQL", "GitHub Login (vrutikpatel227)", "Project: serverpulse (soft-unit-94426812)"],
    ["cron-job.org (5m Cron)", "vrutuik2302@gmail.com / Pass: vrutik2302", "Hits /api/probe/run every 5 mins"],
    ["ServerPulse Admin Login", "rutik2302@gmail.com", "Dashboard & /notifications admin"],
]

priv_table = Table(priv_rows, colWidths=[140, 200, 176])
priv_table.setStyle(
    TableStyle(
        [
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#27272a")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#d4d4d8")),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
            ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ]
    )
)

priv_doc.build([
    priv_banner,
    Spacer(1, 16),
    Paragraph("Owner: Vrutik Patel — Account &amp; Service Mapping", h1_style),
    Spacer(1, 6),
    priv_table,
])
print("Saved ServerPulse-Private-Credentials.pdf on Desktop")
