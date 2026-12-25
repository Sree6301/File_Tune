import type { Metadata } from "next";
import type { ReactNode } from "react";
import { FeedbackProvider } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Owner", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <FeedbackProvider><div className="min-h-dvh bg-mist">{children}</div></FeedbackProvider>;
}
