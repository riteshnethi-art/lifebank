import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { SessionProvider } from "@/components/session-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = { title: { default: "LifeBank — Donors within reach", template: "%s · LifeBank" }, description: "Privacy-first blood donor registration, compatibility search, and emergency donor coordination." };
export const viewport: Viewport = { themeColor: "#241719", colorScheme: "light" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body className="antialiased"><a href="#main-content" className="fixed left-3 top-3 z-[100] -translate-y-24 rounded bg-white p-3 text-black focus:translate-y-0">Skip to content</a><SessionProvider><SiteHeader/><div id="main-content">{children}</div><SiteFooter/></SessionProvider></body></html>;
}
