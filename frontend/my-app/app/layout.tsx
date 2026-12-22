import type { Metadata, Viewport } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";
import "@/components/landing/studio.css";
import { SiteFooter } from "@/components/SiteFooter";

const display = Fraunces({ variable: "--font-display", subsets: ["latin"], display: "swap" });
const body = Source_Sans_3({ variable: "--font-body", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Antarवार्ता — practice interviews with AI feedback", template: "%s · Antarवार्ता" },
  description:
    "Generate realistic interview questions for any role, answer at your own pace, and get instant, structured AI feedback.",
};

export const viewport: Viewport = {
  themeColor: "#f5f8ff",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${display.variable} ${body.variable}`}>
      <body className="min-h-screen">
        <Providers>
          {children}
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
