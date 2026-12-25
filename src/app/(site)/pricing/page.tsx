import type { Metadata } from "next";
import Link from "next/link";
import { PlanCards } from "@/components/plan-cards";
import { PageHead } from "@/components/site/page-head";
import { PLANS } from "@/lib/plans";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Kaveri AI is free for 1,000 visitor questions a month. Plus is ₹499 and Pro is ₹1,499 for 30 days, without automatic renewal.",
  alternates: { canonical: "/pricing" },
};

const OTHERS = [
  ["Kaggle", "Free GPU hours every week. Kaggle asks you to verify your phone number."],
  ["Hugging Face", "A free account keeps your models. It includes a small monthly credit for language models, and more can be bought there."],
  ["Anthropic or OpenAI", "Only if you connect your own key instead of Hugging Face. They bill you directly."],
] as const;

const RULES = [
  ["What happens after 30 days?", "The plan ends and your account goes back to Free. Nothing is charged again unless you pay again. Everything you made stays."],
  ["What if I reach a limit?", "Visitors get no answers until the 1st of the next month, or until you choose a larger plan. Testing inside Kaveri does not count."],
  ["Can I change from Plus to Pro?", "Yes, at any time. The value of your unused Plus days is added to your Pro time."],
] as const;

export default function PricingPage() {
  return (
    <>
      <PageHead title="Start free, pay when it is busy">
        <p>Every plan has the same features: answers from your files with their source, website chat, agents and training. The larger plans raise the limits.</p>
      </PageHead>
      <div className="wrap py-16 lg:py-24">
        <PlanCards plans={PLANS} action={(p) => <Link href={p.rupees ? "/signup?next=/app/plan" : "/signup"} className={`btn w-full ${p.id === "plus" ? "btn-main" : "btn-line"}`}>{p.rupees ? `Choose ${p.name}` : "Start free"}</Link>} />
        <p className="mt-5 text-soft">You pay with UPI, card or net banking through Razorpay. See the <Link className="link" href="/refund">refund policy</Link>.</p>
        <div className="mt-20 grid gap-14 lg:grid-cols-2 lg:gap-20">
          <section><h2 className="title text-3xl">Good to know</h2><dl className="mt-6 divide-y divide-line border-y border-line">{RULES.map(([q, a]) => <div key={q} className="py-4"><dt className="font-semibold">{q}</dt><dd className="mt-1 text-soft">{a}</dd></div>)}</dl></section>
          <section><h2 className="title text-3xl">What others may charge</h2><dl className="mt-6 divide-y divide-line border-y border-line">{OTHERS.map(([q, a]) => <div key={q} className="py-4"><dt className="font-semibold">{q}</dt><dd className="mt-1 text-soft">{a}</dd></div>)}</dl></section>
        </div>
      </div>
    </>
  );
}
