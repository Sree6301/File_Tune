import type { ReactNode } from "react";

export function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border-b border-line bg-mist">
      <div className="wrap enter py-14 lg:py-20">
        <h1 className="display max-w-[18ch] text-[clamp(2.7rem,6vw,4.8rem)]">{title}</h1>
        {children && <div className="mt-5 max-w-[60ch] text-lg text-soft">{children}</div>}
      </div>
    </div>
  );
}
