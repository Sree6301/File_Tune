import type { Metadata } from "next";
import { PageHead } from "@/components/site/page-head";
import { UnsubscribeForm } from "@/components/site/unsubscribe-form";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

export default function UnsubscribePage() {
  return (
    <>
      <PageHead title="Stop email updates"><p>Enter the address that receives our emails.</p></PageHead>
      <div className="wrap py-14"><div className="max-w-md"><UnsubscribeForm /></div></div>
    </>
  );
}
