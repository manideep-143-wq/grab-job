import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Grab Job — Flexible Part-Time Jobs & Gigs for Students",
  description:
    "Connect with verified local businesses, startups, and event organizers for flexible hours-long gigs and 1–4 week projects with instant escrow-backed payouts.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#4F46E5",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={plusJakarta.variable}>
      <body className="font-sans min-h-screen bg-[#F8FAFC] text-slate-900">{children}</body>
    </html>
  );
}
