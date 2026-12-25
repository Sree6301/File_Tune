"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main id="main" className="wrap grid min-h-[70dvh] content-center py-16">
      <h1 className="display text-[clamp(2.6rem,6vw,4.5rem)]">This page stopped working</h1>
      <p className="mt-4 max-w-[48ch] text-lg text-soft">Your saved work is not affected. Try again, and write to us if it keeps happening.</p>
      <div className="mt-8"><Button onClick={reset}>Try again</Button></div>
    </main>
  );
}
