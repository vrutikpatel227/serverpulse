import json
import os
from pathlib import Path
import matplotlib.pyplot as plt
from PIL import Image
from reportlab.lib.pagesizes import LETTER
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Preformatted, PageBreak

ROOT = Path(r"C:\Users\Vrutik\Desktop\ServerPulse")
DOCS = ROOT / "docs"
DOCS.mkdir(parents=True, exist_ok=True)

# 1. Convert generated architecture diagram JPG -> PNG
src_arch = Path(r"C:\Users\Vrutik\.gemini\antigravity-cli\brain\318546e3-ecd1-49a7-82f1-b978a54a9a2b\architecture_diagram_1796834550280.jpg")
if src_arch.exists():
    img = Image.open(src_arch)
    img.save(DOCS / "architecture-diagram.png", "PNG")
    print("Saved architecture-diagram.png")

# 2. Generate Testing Metrics Graphic from ACTUAL measured results
with open(DOCS / "stress-test-results.json", "r", encoding="utf-8") as f:
    results = json.load(f)

tests = results["tests"]
conc = results["concurrentLatenciesMs"]

plt.style.use("dark_background")
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14, 6), dpi=200)
fig.patch.set_facecolor("#09090b")

for ax in (ax1, ax2):
    ax.set_facecolor("#111114")
    for spine in ax.spines.values():
        spine.set_color("#27272a")

# Left chart: Test Suite Latencies (Measured)
names = [t["name"].split("(")[0].strip()[:26] for t in tests]
latencies = [t["latencyMs"] for t in tests]
bar_colors = ["#10b981" if t["passed"] else "#ef4444" for t in tests]

y_pos = range(len(names))
ax1.barh(list(y_pos), latencies, color=bar_colors, height=0.6)
ax1.set_yticks(list(y_pos))
ax1.set_yticklabels(names, fontsize=8, color="#e4e4e7")
ax1.invert_yaxis()
ax1.set_xlabel("Measured Latency (ms)", fontsize=9, color="#a1a1aa")
ax1.set_title("Live Verification Suite (8/8 Passed — Actual Measured)", fontsize=11, color="#fafafa", pad=12)
ax1.grid(axis="x", color="#27272a", linestyle="--", linewidth=0.6)
for i, v in enumerate(latencies):
    ax1.text(v + 20, i, f"{v} ms", va="center", fontsize=8, color="#d4d4d8")

# Right chart: 10 Concurrent Probes RTT Distribution (Measured)
probe_idx = [f"P{i+1}" for i in range(len(conc))]
ax2.plot(probe_idx, conc, marker="o", color="#e4e4e7", linewidth=2, markersize=6)
ax2.fill_between(range(len(conc)), conc, color="#e4e4e7", alpha=0.1)
ax2.axhline(500, color="#f59e0b", linestyle="--", linewidth=1, label="500ms SLA Reference")
ax2.set_ylabel("Round Trip Time (ms)", fontsize=9, color="#a1a1aa")
ax2.set_xlabel("Concurrent Probe # (10 Parallel Requests)", fontsize=9, color="#a1a1aa")
ax2.set_title("Concurrent Probe RTT Distribution (10/10 Succeeded)", fontsize=11, color="#fafafa", pad=12)
ax2.grid(color="#27272a", linestyle="--", linewidth=0.6)
ax2.legend(facecolor="#18181b", edgecolor="#27272a", fontsize=8)

fig.suptitle(
    "ServerPulse — Phase 4 Measured Verification & Stress Test Metrics (Live Neon PostgreSQL)",
    fontsize=13,
    fontweight="bold",
    color="#ffffff",
    y=0.98,
)
plt.tight_layout(rect=[0, 0, 1, 0.94])
plt.savefig(DOCS / "testing-metrics.png", dpi=200, facecolor=fig.get_facecolor())
plt.close(fig)
print("Saved testing-metrics.png")

# 3. Generate Comprehensive 17-Section Developer Setup PDF
pdf_path = DOCS / "ServerPulse-Developer-Setup.pdf"
doc = SimpleDocTemplate(
    str(pdf_path),
    pagesize=LETTER,
    leftMargin=48,
    rightMargin=48,
    topMargin=48,
    bottomMargin=48,
)

styles = getSampleStyleSheet()
title_style = ParagraphStyle(
    "SPTitle", parent=styles["Title"], fontSize=20, textColor=colors.HexColor("#09090b"), spaceAfter=8
)
h1_style = ParagraphStyle(
    "SPH1", parent=styles["Heading1"], fontSize=13, textColor=colors.HexColor("#18181b"), spaceBefore=12, spaceAfter=4
)
body_style = ParagraphStyle(
    "SPBody", parent=styles["BodyText"], fontSize=9.5, leading=13.5, textColor=colors.HexColor("#27272a")
)
code_style = ParagraphStyle(
    "SPCode",
    parent=styles["Code"],
    fontName="Courier",
    fontSize=8,
    leading=11,
    backColor=colors.HexColor("#f4f4f5"),
    borderColor=colors.HexColor("#d4d4d8"),
    borderWidth=0.5,
    borderPadding=6,
    textColor=colors.HexColor("#09090b"),
)

sections = [
    ("1. Project Overview",
     "ServerPulse is an open-source, developer-centric uptime monitoring platform built by Hrithik Patel. "
     "It delivers asynchronous HTTP/HTTPS probing, response-body keyword verification, real-time RTT latency telemetry, "
     "SSL certificate expiration alerts (30d, 15d, 7d, 1d), and resilient Resend, Telegram, and Discord alerting on a $0 baseline.",
     None),
    ("2. System Requirements",
     "Node.js v20+ (tested on v24.16.0), npm v10+, Git, a free Neon PostgreSQL account, and optional Vercel, Resend, Telegram, and Discord accounts.",
     "node -v && npm -v && git --version"),
    ("3. Technology Stack",
     "Frontend: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide React.\n"
     "Backend & Database: Next.js Route Handlers, Neon Serverless PostgreSQL (@neondatabase/serverless), bcryptjs, jose (JWT HTTP-only cookies).\n"
     "Alerting: Resend Email API, Telegram Bot API, Discord Webhooks.",
     None),
    ("4. Installation Instructions",
     "Install project dependencies from the repository root:",
     "cd ServerPulse\nnpm install"),
    ("5. Repository Setup",
     "Clone the unified GitHub repository and inspect the workspace structure:",
     "git clone https://github.com/<your-username>/serverpulse.git\ncd serverpulse\nnpm install"),
    ("6. Environment Variable Configuration",
     "Copy .env.example to .env.local and fill in your secrets. Never commit .env.local to GitHub.",
     "cp .env.example .env.local\n# Required:\nDATABASE_URL=postgresql://user:pass@ep-xxx.aws.neon.tech/neondb?sslmode=require\nAUTH_SECRET=replace-with-32-char-random-secret"),
    ("7. Neon PostgreSQL Project Configuration",
     "1. Sign up at neon.tech with GitHub.\n"
     "2. Create a new project named 'serverpulse' (Postgres 17, Free Tier).\n"
     "3. Click 'Connect' and copy the Node.js Connection String into DATABASE_URL in .env.local.",
     None),
    ("8. Database Initialization and Migrations",
     "Open the Neon SQL Editor, paste the contents of db/migrations/001_init_neon.sql, and click Run. "
     "This creates users, monitors, probe_logs, incidents, notification_channels, and notification_queue tables.",
     "psql \"$DATABASE_URL\" -f db/migrations/001_init_neon.sql"),
    ("9. Resend Configuration",
     "Create a free Resend account at resend.com, generate an API key, and set these server-side variables:",
     "RESEND_API_KEY=re_xxxxxxxxxxxxx\nRESEND_FROM_EMAIL=ServerPulse Alerts <onboarding@resend.dev>\nALERT_TO_EMAIL=admin@yourdomain.com"),
    ("10. Telegram Bot Configuration",
     "Message @BotFather on Telegram with /newbot to get a token, add the bot to your ops group, and set:",
     "TELEGRAM_BOT_TOKEN=123456789:ABCdef...\nTELEGRAM_CHAT_ID=-1001234567890"),
    ("11. Discord Webhook Configuration",
     "In Discord Server Settings -> Integrations -> Webhooks -> New Webhook -> Copy Webhook URL:",
     "DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/xxx/yyy"),
    ("12. Ngrok Setup (Local Dev Monitoring)",
     "Expose a local service on port 3000 via Ngrok and add the generated HTTPS URL as a private monitor:",
     "ngrok http 3000"),
    ("13. Cloudflare Tunnel Setup (Local Dev Monitoring)",
     "Expose a local service securely via cloudflared without opening router ports:",
     "cloudflared tunnel --url http://localhost:3000"),
    ("14. Local Development Instructions",
     "Start the Next.js development server and open http://localhost:3000 (landing) or http://localhost:3000/dashboard:",
     "npm run dev -- --port 3000"),
    ("15. Production Deployment Instructions",
     "Push to GitHub, import the repo in Vercel, add all .env.example variables in Vercel Project Settings, and deploy. "
     "vercel.json automatically configures the 1-minute /api/probe/run cron job.",
     "npm run build\nnpm start"),
    ("16. Troubleshooting Guide",
     "- databaseConfigured: false -> Ensure DATABASE_URL in .env.local starts with postgresql:// and restart the server.\n"
     "- 401 on /api/probe/run -> Set CRON_SECRET or pass Authorization: Bearer <CRON_SECRET> in production.\n"
     "- SSL daysRemaining: null -> Only HTTPS endpoints inspect TLS certificates.",
     None),
    ("17. Testing Instructions",
     "Run the live verification & stress test suite against the running server:",
     "node scripts/stress-test.mjs\ncurl http://localhost:3000/api/health"),
]

story = [
    Paragraph("ServerPulse — Developer Setup & Operations Guide", title_style),
    Paragraph("Open-Source Uptime Monitoring Platform · Lead Developer: Hrithik Patel", body_style),
    Spacer(1, 12),
]

for heading, desc, cmd in sections:
    story.append(Paragraph(heading, h1_style))
    story.append(Paragraph(desc.replace("\n", "<br/>"), body_style))
    if cmd:
        story.append(Spacer(1, 4))
        story.append(Preformatted(cmd, code_style))
    story.append(Spacer(1, 6))

doc.build(story)
print("Saved ServerPulse-Developer-Setup.pdf")
