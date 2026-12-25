import Link from "next/link";
import { PriceListDemo } from "@/components/site/price-list-demo";
import { Steps } from "@/components/site/steps";

const COMPARISON = [
  ["Good for", "Prices, timings, rules, anything that must be exact", "Tone, format, and one narrow task done your way"],
  ["What it needs", "The files you already have", "At least 10 questions with answers; 50 or more is better"],
  ["Ready in", "Seconds", "Minutes to hours on a free Kaggle GPU"],
  ["When facts change", "Replace the file", "Train again"],
  ["You get", "A website chat and an API", "Model files you own, in your Hugging Face account"],
] as const;

const FAQ = [
  ["What happens when the answer is not in my files?", "The visitor is told so, and the question is kept in your list. Write the answer once and the assistant uses it from then on."],
  ["Can it read scanned documents?", "Not yet. The PDF must contain real text that you can select. Files can be up to 4 MB each."],
  ["Who can see my files?", "Only you, until you publish an assistant. After that, visitors can ask about what is in its files, so publish only what you would tell any customer."],
  ["Which languages does it understand?", "It answers in the language of your files. Questions work best when they are in that language too."],
  ["What does it cost?", "Nothing for the first 1,000 visitor questions a month. Plus is ₹499 and Pro is ₹1,499 for 30 days, and neither renews by itself."],
] as const;

export default function HomePage() {
  return (
    <>
      <section className="on-dark bg-leaf-deep text-white lg:mb-24">
        <div className="wrap grid items-start gap-12 pt-14 pb-16 lg:grid-cols-[10fr_9fr] lg:gap-16 lg:pt-24 lg:pb-0">
          <div className="enter lg:pb-20">
            <h1 className="display text-[clamp(3.3rem,8.2vw,6.7rem)]">Your files already know the answer</h1>
            <p className="mt-7 max-w-[46ch] text-xl text-white/85">
              Upload a price list, brochure or policy. Kaveri answers your customers from it, shows the line it used, and says so when the file has no answer.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Link href="/signup" className="btn btn-light min-h-[52px] px-7 text-lg">Start free</Link>
              <a href="#how" className="font-semibold underline decoration-white/50 underline-offset-8 hover:decoration-white">See how it works</a>
            </div>
          </div>
          <div className="enter [animation-delay:120ms] lg:-mb-20"><PriceListDemo /></div>
        </div>
      </section>

      <section id="how" className="wrap py-20 lg:py-28"><Steps /></section>

      <section className="bg-mist">
        <div className="wrap grid gap-12 py-20 lg:grid-cols-[6fr_5fr] lg:items-center lg:gap-20 lg:py-28">
          <div className="rise">
            <h2 className="title text-[clamp(2.2rem,4.4vw,3.6rem)]">It tells you what your files are missing</h2>
            <p className="mt-5 max-w-[54ch] text-lg text-soft">
              Every question your files could not answer waits in one list. Each one is something a real customer wanted to know. Answer it once, and the next person who asks gets your words.
            </p>
          </div>
          <div className="rise rounded-lg border border-line bg-paper p-6 sm:p-8">
            <p className="sr-only">Example:</p>
            <p className="text-soft">Asked on your website</p>
            <p className="mt-1 text-xl font-semibold">Do you have parking?</p>
            <p className="mt-5 text-soft">Your answer</p>
            <p className="mt-1 rounded-md border border-leaf p-4">Yes, there is free parking behind the clinic. Enter from the side lane.</p>
            <p className="mt-5 font-semibold text-leaf">Saved. The assistant now gives this answer.</p>
          </div>
        </div>
      </section>

      <section className="wrap py-20 lg:py-28">
        <div className="rise max-w-3xl">
          <h2 className="title text-[clamp(2.2rem,4.4vw,3.6rem)]">Need more than answers? Train your own model</h2>
          <p className="mt-5 text-lg text-soft">
            If you build products, you can teach a small open model from your own examples. Training runs on your free Kaggle GPU, and the finished model belongs to you. Most businesses only need a file assistant.
          </p>
        </div>
        <div className="rise mt-12 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead>
              <tr className="border-b-2 border-ink text-xl">
                <td className="w-[22%]" />
                <th scope="col" className="py-3 pr-8 font-semibold">File assistant</th>
                <th scope="col" className="py-3 font-semibold">Trained model</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON.map(([label, files, model]) => (
                <tr key={label} className="border-b border-line align-top">
                  <th scope="row" className="py-4 pr-6 font-semibold">{label}</th>
                  <td className="py-4 pr-8">{files}</td>
                  <td className="py-4 text-soft">{model}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-8"><Link href="/learn/train-without-a-gpu" className="link">How training without a GPU works</Link></p>
      </section>

      <section className="border-t border-line">
        <div className="wrap grid gap-10 py-20 lg:grid-cols-[4fr_7fr] lg:gap-20 lg:py-28">
          <h2 className="title text-[clamp(2.2rem,4.4vw,3.2rem)]">Before you start</h2>
          <div>
            {FAQ.map(([q, a]) => (
              <details key={q} className="group border-b border-line py-5 first:pt-0">
                <summary className="flex list-none items-start justify-between gap-6 text-xl font-semibold [&::-webkit-details-marker]:hidden">
                  {q}
                  <span aria-hidden className="relative mt-2 size-4 shrink-0 before:absolute before:inset-x-0 before:top-[7px] before:h-0.5 before:bg-ink after:absolute after:inset-y-0 after:left-[7px] after:w-0.5 after:bg-ink after:transition-transform group-open:after:rotate-90" />
                </summary>
                <p className="mt-3 max-w-[62ch] text-soft">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="on-dark bg-leaf-deep text-white">
        <div className="wrap flex flex-col items-start gap-8 py-20 lg:flex-row lg:items-end lg:justify-between lg:py-24">
          <h2 className="display max-w-[14ch] text-[clamp(2.8rem,6vw,5rem)]">Try it with one file</h2>
          <div>
            <p className="max-w-[36ch] text-lg text-white/85">You need free Hugging Face and Kaggle accounts. Nothing is public until you publish it.</p>
            <Link href="/signup" className="btn btn-light mt-5 min-h-[52px] px-7 text-lg">Create an account</Link>
          </div>
        </div>
      </section>
    </>
  );
}
