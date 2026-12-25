import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/site/page-head";
import { VramCalculator } from "@/components/site/vram-calculator";

export const metadata: Metadata = {
  title: "GPU memory calculator",
  description: "Estimate the graphics memory needed to fine-tune a 0.5B to 14B model with LoRA or QLoRA.",
  alternates: { canonical: "/learn/vram-calculator" },
};

export default function Page() {
  return (
    <>
      <PageHead title="Will it fit on the GPU?"><p>A training run that needs more memory than the card has stops with an error. Check before you use up free hours.</p></PageHead>
      <div className="wrap py-14 lg:py-20">
        <VramCalculator />
        <p className="mt-14 max-w-[68ch] border-t border-line pt-6 text-soft">This is a planning estimate, not a measurement. Real use depends on the model and its settings, so leave 1.5 GB free. A 16 GB T4 has about 15 GB usable. <Link className="link" href="/learn/train-without-a-gpu">Read the training guide</Link>.</p>
      </div>
    </>
  );
}
