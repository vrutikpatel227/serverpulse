import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { MotionProvider } from "@/components/MotionProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ServerPulse — Uptime, Latency & SSL Monitoring Platform",
  description:
    "Developer-centric, dark-first infrastructure monitoring, latency telemetry, SSL tracking, and instant incident alerting. Developed by Vrutik Patel.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#06090f] text-slate-100 selection:bg-emerald-500/30 selection:text-emerald-200">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
