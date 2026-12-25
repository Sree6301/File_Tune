export const plural = (n: number, one: string, many = `${one}s`): string => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;

export function when(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((startOf(new Date()) - startOf(d)) / 86_400_000);
  const time = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });
  if (days === 0) return `Today, ${time}`;
  if (days === 1) return `Yesterday, ${time}`;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
}

export const minutes = (seconds: number): string => (seconds < 60 ? "less than a minute" : plural(Math.round(seconds / 60), "minute"));

/** Answers carry [1] style markers for the source list; people read them without. */
export const cleanAnswer = (text = ""): string => text.replace(/\s*\[\d+\]/g, "");

export function nameFromFile(file: string): string {
  const name = file.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim().slice(0, 80);
  return name ? name[0]!.toUpperCase() + name.slice(1) : "My assistant";
}

export const shortModel = (id: string): string => id.split("/").pop() ?? id;

/** 1,234,567 becomes 1.2M: the exact number of downloads changes every hour anyway. */
export const compact = (n: number): string => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);

export const fileSize = (bytes: number): string => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : bytes >= 1e6 ? `${Math.round(bytes / 1e6)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} KB`);

export const duration = (seconds: number): string => (seconds < 3600 ? minutes(seconds) : `${(seconds / 3600).toFixed(1).replace(/\.0$/, "")} hours`);

/** For the large figures in tiles, where "4 minutes" would break into two lines. */
export const shortTime = (seconds: number): string => (seconds < 60 ? "<1 min" : seconds < 3600 ? `${Math.round(seconds / 60)} min` : `${(seconds / 3600).toFixed(1).replace(/\.0$/, "")} h`);

export const day = (seconds: number): string => new Date(seconds * 1000).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
