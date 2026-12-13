import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "PaySplit — your salary, already divided", template: "%s · PaySplit" },
  description:
    "Set rules once. Every time your salary lands, PaySplit sends money to savings and to the people you support, and records every movement.",
  // Search Console "HTML tag" ownership check (needed for Google brand verification).
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
};

export const viewport: Viewport = {
  themeColor: "#05080c",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
