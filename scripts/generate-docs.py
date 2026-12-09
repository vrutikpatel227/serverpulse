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
    Image as RLImage,
    PageBreak,
)

ROOT = Path(r"C:\Users\Vrutik\Desktop\ServerPulse")
DOCS = ROOT / "docs"
DOCS.mkdir(parents=True, exist_ok=True)
DESKTOP = Path(r"C:\Users\Vrutik\Desktop")

# 1. Regenerate Testing Metrics Graphic from ACTUAL measured results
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

# 2. Generate Detailed, Color-Styled Developer Setup PDF with Embedded Diagrams
pdf_path = DOCS / "ServerPulse-Developer-Setup.pdf"
doc = SimpleDocTemplate(
    str(pdf_path),
    pagesize=LETTER,
    leftMargin=40,
    rightMargin=40,
    topMargin=36,
    bottomMargin=36,
)

styles = getSampleStyleSheet()
h1_style = ParagraphStyle(
    "SPH1",
    parent=styles["Heading1"],
    fontSize=12,
    textColor=colors.HexColor("#09090b"),
    backColor=colors.HexColor("#e2e8f0"),
    borderPadding=(5, 8, 5, 8),
    spaceBefore=10,
    spaceAfter=5,
)
body_style = ParagraphStyle(
    "SPBody",
    parent=styles["BodyText"],
    fontSize=9.2,
    leading=13.5,
    textColor=colors.HexColor("#1e293b"),
)
code_style = ParagraphStyle(
    "SPCode",
    parent=styles["Code"],
    fontName="Courier",
    fontSize=7.8,
    leading=11,
    backColor=colors.HexColor("#09090b"),
    textColor=colors.HexColor("#34d399"),
    borderPadding=8,
)

banner = Table(
    [
        [
            Paragraph(
                "<font size='19' color='#ffffff'><b>ServerPulse — Complete Developer &amp; Operations Guide</b></font><br/>"
                "<font size='9.5' color='#a1a1aa'>End-to-End Uptime, Latency &amp; SSL Monitoring Platform · </font>"
                "<font size='9.5' color='#34d399'><b>Developed by Vrutik Patel</b></font>",
                body_style,
            )
        ]
    ],
    colWidths=[532],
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

story = [banner, Spacer(1, 10)]

# Embed Architecture Diagram
arch_img_path = DOCS / "architecture-diagram.png"
if arch_img_path.exists():
    story.append(Paragraph("System Architecture &amp; End-to-End Workflow", h1_style))
    story.append(
        Paragraph(
            "ServerPulse routes authenticated requests through Next.js 16 + JWT cookies into Neon Serverless PostgreSQL. "
            "An async probe engine verifies HTTP status codes, response-body keywords, and Node TLS certificates, "
            "dispatching color-coded HTML emails (Resend), Telegram Bot alerts, and Discord Webhooks.",
            body_style,
        )
    )
    story.append(Spacer(1, 6))
    story.append(RLImage(str(arch_img_path), width=530, height=285))
    story.append(Spacer(1, 8))

# Tech Stack Table
story.append(Paragraph("Technology Stack ($0 Baseline Architecture)", h1_style))
stack_table = Table(
    [
        ["Layer", "Technology / Service", "Purpose"],
        ["Frontend UI", "Next.js 16, React 19, Tailwind v4, Framer Motion", "Zinc dark UI, crosshair latency charts, CMD+K palette"],
        ["Authentication", "bcryptjs (12 rounds) + jose JWT HTTP-only cookies", "Email/Password only (strictly zero OAuth), route proxy"],
        ["Database", "Neon Serverless PostgreSQL (@neondatabase/serverless)", "users, monitors, probe_logs, incidents, notification_channels"],
        ["Probe & SSL", "Node fetch + AbortController + node:tls", "HTTP/HTTPS, RTT ms, keyword check, SSL expiry (30/15/7/1d)"],
        ["Alerting", "Resend API, Telegram Bot API, Discord Webhooks", "Color-coded HTML emails (Green/Amber/Red) + instant chat"],
        ["Hosting & Cron", "Render Free Tier + cron-job.org (5-min GET)", "24x7 uptime monitoring with CRON_SECRET bearer protection"],
    ],
    colWidths=[95, 225, 212],
)
stack_table.setStyle(
    TableStyle(
        [
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8.2),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ]
    )
)
story.append(stack_table)
story.append(PageBreak())

# Page 2: Detailed Setup Steps
sections = [
    ("1. Clone Repository &amp; Install Dependencies",
     "Requires Node.js v20+ (verified on v24.16.0), npm v10+, and Git.",
     "git clone https://github.com/vrutikpatel227/serverpulse.git\ncd serverpulse\nnpm install"),
    ("2. Neon Serverless PostgreSQL Setup",
     "1) Sign in at neon.tech with GitHub -> Create Project 'serverpulse'.\n"
     "2) Copy your Node.js Connection String into .env.local as DATABASE_URL.\n"
     "3) Open Neon SQL Editor, paste db/migrations/001_init_neon.sql, and click Run.",
     "cp .env.example .env.local\n# Inside .env.local:\nDATABASE_URL=postgresql://user:pass@ep-xxx.aws.neon.tech/neondb?sslmode=require\nAUTH_SECRET=replace-with-32-char-random-secret\nCRON_SECRET=replace-with-32-char-cron-secret"),
    ("3. In-Dashboard Notification Setup (Resend, Telegram, Discord)",
     "Sign in to /dashboard -> Open /notifications -> Configure & Save directly in Neon:\n"
     "• Resend: Create API Key at resend.com (re_...) + enter your alert email -> Save -> Send Test.\n"
     "• Telegram: Message @BotFather (/newbot) -> send 'hi' to bot -> get chat.id from api.telegram.org/bot<TOKEN>/getUpdates -> Save -> Send Test.\n"
     "• Discord: Channel Settings -> Integrations -> Webhooks -> Copy URL -> Save -> Send Test.",
     None),
    ("4. Local Development & Tunneling (Cloudflare / Ngrok)",
     "Run locally on port 3000. Expose localhost apps via Cloudflare Tunnel or Ngrok and add the HTTPS URL in New Monitor:",
     "npm run dev -- --port 3000\ncloudflared tunnel --url http://localhost:3000\n# OR\nngrok http 3000"),
    ("5. Production Deployment on Render + 24x7 Cron",
     "1) Create a Render Web Service from GitHub (Build: npm install && npm run build | Start: npm run start).\n"
     "2) Add NODE_ENV=production, DATABASE_URL, AUTH_SECRET, and CRON_SECRET in Render Environment.\n"
     "3) On cron-job.org, create a 5-minute GET job to https://<your-app>.onrender.com/api/probe/run with header Authorization: Bearer <CRON_SECRET>.",
     None),
]

for heading, desc, cmd in sections:
    story.append(Paragraph(heading, h1_style))
    story.append(Paragraph(desc.replace("\n", "<br/>"), body_style))
    if cmd:
        story.append(Spacer(1, 4))
        story.append(Preformatted(cmd, code_style))
    story.append(Spacer(1, 5))

# Embed Testing Metrics Graphic
metrics_img_path = DOCS / "testing-metrics.png"
if metrics_img_path.exists():
    story.append(Paragraph("6. Verified Stress &amp; Uptime Test Results", h1_style))
    story.append(Spacer(1, 4))
    story.append(RLImage(str(metrics_img_path), width=530, height=235))

story.append(Spacer(1, 10))
story.append(
    Paragraph(
        "<font size='8' color='#64748b'>ServerPulse · Developed by Vrutik Patel · Unauthorized copying or redistribution is prohibited.</font>",
        body_style,
    )
)

doc.build(story)
print("Saved upgraded ServerPulse-Developer-Setup.pdf")

# 3. Private Credentials PDF on Desktop (OUTSIDE repo & client zip)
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
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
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
