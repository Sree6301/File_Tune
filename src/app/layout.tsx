import type { Metadata, Viewport } from "next";
import { Anek_Latin } from "next/font/google";
import type { ReactNode } from "react";
import { FeedbackProvider } from "@/components/ui/feedback";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const anek = Anek_Latin({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-anek", display: "swap" });

const description =
  "Upload a price list, brochure or policy. Kaveri AI answers your customers from it, shows the line it used, and says so when the file has no answer.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Kaveri AI: answers from your own files", template: "%s | Kaveri AI" },
  description,
  applicationName: "Kaveri AI",
  openGraph: { type: "website", siteName: "Kaveri AI", locale: "en_IN", description },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0c5c41", colorScheme: "light" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={anek.variable}>
      <body>
        <a href="#main" className="btn btn-main fixed top-3 left-3 z-50 -translate-y-20 focus:translate-y-0">Skip to content</a>
        <FeedbackProvider>{children}</FeedbackProvider>
      </body>
    </html>
  );
}
