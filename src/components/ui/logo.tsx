import Link from "next/link";

/** The K is drawn as two riverbanks meeting; the marigold bar is the highlighted line. */
export function Mark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <rect width="32" height="32" rx="6" fill="#0C5C41" />
      <path d="M9 6.5v19" stroke="#fff" strokeWidth="4" />
      <path d="M23.5 6.5C22 13 17.5 16 11 16c6.500 0 11 3 12.500 9.500" stroke="#fff" strokeWidth="4" fill="none" />
      <path d="M11 16h14.500" stroke="#FFC936" strokeWidth="4" />
    </svg>
  );
}

export function Logo({ href = "/", className = "" }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={`inline-flex items-center gap-2.5 text-[1.32rem] font-bold tracking-tight ${className}`}>
      <Mark />
      <span className="pt-0.5 whitespace-nowrap">Kaveri AI</span>
    </Link>
  );
}
