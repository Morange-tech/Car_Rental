import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { getSessionUser, countUnreadNotifications } from "@/lib/auth";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  axes: ["opsz", "SOFT", "WONK"],
  display: "swap",
});
const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Aurelia Motors | Premium Car Rental in London — Supercars, Grand Tourers & Chauffeur",
    template: "%s | Aurelia Motors",
  },
  description:
    "Aurelia Motors is London's premier luxury car rental house: supercars, grand tourers, ultra-luxury saloons and Range Rovers, delivered with a concierge, white-glove service. Mayfair flagship.",
  keywords: ["luxury car rental London", "supercar hire Mayfair", "chauffeur service", "premium car hire"],
  openGraph: {
    type: "website",
    siteName: "Aurelia Motors",
    title: "Aurelia Motors | Drive the Extraordinary",
    description: "Supercars, grand tourers and ultra-luxury saloons — delivered with white-glove concierge service across London.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#101114" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  let user = null;
  let unread = 0;
  try {
    user = await getSessionUser();
    if (user) unread = await countUnreadNotifications(user.id);
  } catch {
    // Database unavailable (e.g. during static build) — render anonymous chrome.
  }

  return (
    <html lang="en-GB" className={`${display.variable} ${sans.variable}`}>
      <body className="bg-obsidian font-sans text-alabaster antialiased">
        <Navbar
          user={user ? { name: user.firstName, role: user.role } : null}
          unread={unread}
        />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
