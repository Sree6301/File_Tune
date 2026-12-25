import Link from "next/link";
import { Logo } from "@/components/ui/logo";

export default function NotFound() {
  return (
    <main id="main" className="wrap flex min-h-dvh flex-col py-7">
      <Logo />
      <div className="enter my-auto py-16">
        <h1 className="display max-w-[14ch] text-[clamp(3rem,8vw,6rem)]">This page is not here</h1>
        <p className="mt-5 max-w-[44ch] text-lg text-soft">The address may be mistyped, or the page has moved.</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link href="/" className="btn btn-main">Go to the home page</Link><Link href="/app" className="btn btn-line">Open dashboard</Link></div>
      </div>
    </main>
  );
}
