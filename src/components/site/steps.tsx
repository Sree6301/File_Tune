"use client";

import { CheckIcon, CodeIcon, FilePdfIcon, FileXlsIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

const STEPS: { title: string; text: string; visual: ReactNode }[] = [
  {
    title: "Add your files",
    text: "PDF, Word, Excel, CSV or text, or a page from your own website. Aadhaar, PAN and phone numbers are masked before anything is saved.",
    visual: (
      <ul className="divide-y divide-line">
        {[
          { Icon: FileXlsIcon, name: "Price list.xlsx", note: "Ready" },
          { Icon: FilePdfIcon, name: "Return policy.pdf", note: "Ready, 2 phone numbers masked" },
          { Icon: FilePdfIcon, name: "Opening hours.pdf", note: "Ready" },
        ].map(({ Icon, name, note }) => (
          <li key={name} className="flex items-center gap-4 py-4">
            <Icon aria-hidden size={32} className="shrink-0 text-leaf" />
            <div><p className="font-semibold">{name}</p><p className="text-soft">{note}</p></div>
            <CheckIcon aria-hidden size={20} weight="bold" className="ml-auto shrink-0 text-leaf" />
          </li>
        ))}
      </ul>
    ),
  },
  {
    title: "Check the answers",
    text: "Ask what your customers ask. Each answer shows the line it came from. If one is wrong, write the right answer once and it is used from then on.",
    visual: (
      <div>
        <p className="text-xl font-semibold">Can I return an opened box?</p>
        <p className="mt-3">Opened boxes can be returned within 7 days with the bill.</p>
        <p className="mt-5 text-soft">Return policy.pdf</p>
        <p className="mt-1 leading-8">
          Unopened items are accepted for 30 days. <mark className="bg-mark px-1 text-ink">Opened boxes can be returned within 7 days with the bill.</mark> Sale items are final.
        </p>
      </div>
    ),
  },
  {
    title: "Put it on your website",
    text: "Paste one line of code and a chat button appears on your site. Developers can use the same assistant through an API.",
    visual: (
      <div>
        <p className="flex items-center gap-2 font-semibold"><CodeIcon aria-hidden size={22} className="text-leaf" /> One line before &lt;/body&gt;</p>
        <pre className="mt-4 rounded-md bg-ink p-5 font-mono text-[0.86rem] leading-7 whitespace-pre-wrap text-white [overflow-wrap:anywhere]">
{`<script src="https://kaveriai.in/api/v1/widget.js"
  data-app="your-app-id"
  data-key="your-key"></script>`}
        </pre>
        <p className="mt-4 text-soft">You choose which websites may use it, and you can take it offline at any time.</p>
      </div>
    ),
  },
];

/** The list on the left follows whichever step is in the middle of the screen. */
export function Steps() {
  const [active, setActive] = useState(0);
  const panels = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(panels.current.indexOf(e.target as HTMLLIElement))),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    panels.current.forEach((p) => p && observer.observe(p));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="grid gap-12 lg:grid-cols-[5fr_7fr] lg:gap-20">
      <div className="lg:sticky lg:top-32 lg:self-start">
        <h2 className="title text-[clamp(2.2rem,4.4vw,3.6rem)]">From file to working chat in one sitting</h2>
        <ol aria-hidden className="mt-10 hidden space-y-1 lg:block">
          {STEPS.map(({ title }, i) => (
            <li key={title} className={`border-l-4 py-2 pl-5 text-xl transition-colors duration-300 ${i === active ? "border-mark font-semibold" : "border-line text-soft"}`}>{title}</li>
          ))}
        </ol>
      </div>
      <ol className="space-y-16 lg:space-y-[18vh] lg:pb-[8vh]">
        {STEPS.map(({ title, text, visual }, i) => (
          <li key={title} ref={(el) => { panels.current[i] = el; }}>
            <h3 className="title text-3xl">{title}</h3>
            <p className="mt-3 max-w-[56ch] text-lg text-soft">{text}</p>
            <div className="mt-7 rounded-lg border border-line bg-mist p-6 sm:p-9">
              <p className="sr-only">Example:</p>
              {visual}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
