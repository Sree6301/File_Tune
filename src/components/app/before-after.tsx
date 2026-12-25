import type { TrainingSample } from "@/lib/types";

const MAX_CHARS = 600;

export function BeforeAfter({ samples }: { samples: TrainingSample[] }) {
  if (!samples.length) return null;
  return (
    <section className="panel p-6 sm:p-8">
      <h2 className="title text-2xl">Same questions, before and after</h2>
      <p className="mt-1 text-soft">A small model can still get facts wrong. For prices and rules, use an assistant.</p>
      {samples.map((s) => (
        <div key={s.question} className="mt-6 border-t border-line pt-5">
          <h3 className="text-lg [overflow-wrap:anywhere]">{s.question}</h3>
          <dl className={`mt-3 grid gap-5 ${s.expected ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
            {[["Original model", s.before], ["Your model", s.after], ...(s.expected ? [["Answer in your data", s.expected]] : [])].map(([label, text]) => (
              <div key={label}><dt className="font-semibold">{label}</dt><dd className="mt-0.5 whitespace-pre-line text-soft [overflow-wrap:anywhere]">{text ? (text.length > MAX_CHARS ? `${text.slice(0, MAX_CHARS)}...` : text) : "Nothing"}</dd></div>
            ))}
          </dl>
        </div>
      ))}
    </section>
  );
}
