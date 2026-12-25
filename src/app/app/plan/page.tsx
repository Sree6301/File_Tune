"use client";

import { useState } from "react";
import { Loaded, PageTitle } from "@/components/app/parts";
import { useAccount } from "@/components/app/shell";
import { PlanCards } from "@/components/plan-cards";
import { Button } from "@/components/ui/button";
import { useFeedback } from "@/components/ui/feedback";
import { Notice, Tag } from "@/components/ui/notice";
import { api, errorText } from "@/lib/api";
import { day } from "@/lib/format";
import { pay } from "@/lib/razorpay";
import type { MyPlan, Plan } from "@/lib/types";
import { useResource } from "@/lib/use-resource";

const load = async () => {
  const [mine, list] = await Promise.all([api<MyPlan>("/api/billing/me"), api<{ plans: Plan[] }>("/api/billing/plans")]);
  return { mine, plans: list.plans };
};
const USED = [["questions", "Questions this month"], ["assistants", "Assistants"], ["agents", "Agents"], ["trainings", "Trainings this month"]] as const;
const RANK = { free: 0, plus: 1, pro: 2 };

export default function PlanScreen() {
  const resource = useResource(load, []);
  return (
    <>
      <PageTitle title="Your plan" />
      <Loaded resource={resource}>{(data) => <Content {...data} reload={resource.reload} />}</Loaded>
    </>
  );
}

function Content({ mine, plans, reload }: { mine: MyPlan; plans: Plan[]; reload: () => Promise<void> }) {
  const { user, refresh } = useAccount();
  const { toast } = useFeedback();
  const [error, setError] = useState("");
  const { plan } = mine;

  async function buy(p: Plan) {
    setError("");
    try {
      if (!(await pay(p.id, p.name, user?.email ?? ""))) return;
      toast(`Your ${p.name} plan is active.`);
      refresh();
    } catch (e) {
      setError(errorText(e));
    }
    await reload();
  }

  return (
    <div className="space-y-10">
      <section className="panel p-6 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3"><h2 className="title text-3xl">{plan.name}</h2><p className="text-soft">{mine.until ? `Active until ${day(mine.until)}. It is not renewed by itself.` : "Free, with no end date."}</p></div>
        <dl className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {USED.map(([key, label]) => {
            const limit = plan[key];
            return (
              <div key={key}>
                <div className="mb-2 flex justify-between gap-3 tabular-nums"><dt>{label}</dt><dd className="text-soft">{mine.used[key].toLocaleString("en-IN")} {limit ? `of ${limit.toLocaleString("en-IN")}` : "used, no limit"}</dd></div>
                {limit > 0 && <progress aria-label={label} max={limit} value={mine.used[key]} />}
              </div>
            );
          })}
        </dl>
      </section>

      {error && <Notice kind="bad" title="The payment was not completed">{error}</Notice>}
      {!mine.can_pay && <Notice kind="info" title="Paid plans open soon">You can use everything in the Free plan until then.</Notice>}
      <PlanCards plans={plans} action={(p) => p.id === plan.id && !p.rupees ? <Tag kind="good">Your plan</Tag> : RANK[p.id] < RANK[plan.id] ? <p className="text-soft">Included in your plan</p> : (
        <Button className="w-full" look={p.id === plan.id ? "line" : "main"} disabled={!mine.can_pay} onClick={() => buy(p)}>{p.id === plan.id ? "Add 30 more days" : `Get ${p.name}`}</Button>
      )} />
      <p className="max-w-[70ch] text-soft">Payments are handled by Razorpay. Kaveri never sees your card or bank details. One payment covers 30 days and nothing is charged again. When you move from Plus to Pro, the value of your unused days is added.</p>

      {mine.payments.length > 0 && (
        <section>
          <h2 className="title mb-4 text-2xl">Payments</h2>
          <ul className="panel divide-y divide-line">
            {mine.payments.map((p) => <li key={p.payment_id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-4 tabular-nums"><span><strong className="capitalize">{p.plan}</strong>, {day(p.created_at)}</span><span className="font-mono text-sm text-soft">{p.payment_id}</span><span>₹{(p.amount / 100).toLocaleString("en-IN")}{p.status === "refunded" && ", refunded"}</span></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
