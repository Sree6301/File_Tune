import { CheckIcon } from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";
import { features, PLAN_FOR } from "@/lib/plans";
import type { Plan } from "@/lib/types";

/** Three plans in one ruled panel, so the numbers line up for comparing. */
export function PlanCards({ plans, action }: { plans: Plan[]; action: (plan: Plan) => ReactNode }) {
  return (
    <div className="panel grid divide-line max-lg:divide-y lg:grid-cols-3 lg:divide-x">
      {plans.map((p) => (
        <section key={p.id} className="flex flex-col p-6 sm:p-8">
          <h2 className="title text-3xl">{p.name}</h2>
          <p className="mt-1 text-soft">{PLAN_FOR[p.id]}</p>
          <p className="mt-6 flex flex-wrap items-baseline gap-2"><span className="display text-6xl">₹{p.rupees.toLocaleString("en-IN")}</span><span className="whitespace-nowrap text-soft">{p.rupees ? "for 30 days" : "always"}</span></p>
          <ul className="mt-6 mb-8 space-y-3">{features(p).map((f) => <li key={f} className="flex gap-2.5"><CheckIcon aria-hidden size={20} weight="bold" className="mt-0.5 shrink-0 text-leaf" />{f}</li>)}</ul>
          <div className="mt-auto">{action(p)}</div>
        </section>
      ))}
    </div>
  );
}
