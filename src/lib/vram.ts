export type Method = "qlora" | "lora" | "dora" | "full";
export type VramInput = { billions: number; method: Method; context: number; batch: number; rank: number };
export type VramEstimate = { weights: number; training: number; activations: number; overhead: number; total: number };

/** Planning estimate in GB, assuming gradient checkpointing. Carried over from the earlier Kaveri calculator. */
export function estimateVram({ billions: b, method, context, batch, rank }: VramInput): VramEstimate {
  const weights = method === "qlora" ? b * 0.58 : method === "full" ? b * 4 : b * 2;
  const dora = method === "dora";
  const trainable = Math.min(0.06, 0.008 * (rank / 16) * (dora ? 1.18 : 1));
  const training = method === "full" ? b * 12 : b * trainable * 16 + b * (dora ? 0.08 : 0.04);
  const base = method === "full" ? 2.4 : method === "qlora" ? 1.15 : 1;
  const activations = base * b ** 0.62 * (context / 1024) * batch * 0.85;
  const overhead = method === "qlora" ? 1.25 : 1.1;
  return { weights, training, activations, overhead, total: weights + training + activations + overhead };
}

const HEADROOM_GB = 1.5;
export type Fit = "fits" | "tight" | "no";
export const fitOn = (totalGb: number, cardGb: number): Fit => (totalGb <= cardGb - HEADROOM_GB ? "fits" : totalGb <= cardGb ? "tight" : "no");
