"use client";

import { api } from "./api";
import type { MyPlan } from "./types";

type Paid = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type Order = { order_id: string; amount: number; currency: string; key_id: string };
type Checkout = { open: () => void };
declare global {
  interface Window { Razorpay?: new (options: object) => Checkout }
}

const SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

const loadScript = () => new Promise<void>((resolve, reject) => {
  if (window.Razorpay) return resolve();
  const script = document.createElement("script");
  script.src = SCRIPT;
  script.onload = () => resolve();
  script.onerror = () => { script.remove(); reject(new Error("The payment window did not load. Check your connection, or turn off your ad blocker for this page.")); };
  document.head.append(script);
});

/** Opens Razorpay's own window. Resolves with the new plan, or null if the customer closed it without paying. */
export async function pay(plan: string, planName: string, email: string): Promise<MyPlan | null> {
  const [order] = await Promise.all([api<Order>("/api/billing/order", "POST", { plan }), loadScript()]);
  return new Promise((resolve, reject) => {
    new window.Razorpay!({
      key: order.key_id, order_id: order.order_id, amount: order.amount, currency: order.currency,
      name: "Kaveri AI", description: `${planName}, 30 days`, prefill: { email }, theme: { color: "#0c5c41" },
      handler: (r: Paid) => {
        api<MyPlan>("/api/billing/verify", "POST", { order_id: r.razorpay_order_id, payment_id: r.razorpay_payment_id, signature: r.razorpay_signature }).then(resolve, reject);
      },
      modal: { ondismiss: () => resolve(null) },
    }).open();
  });
}
