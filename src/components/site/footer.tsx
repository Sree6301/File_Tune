import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { EMAIL, OPERATOR, REGISTRATION } from "@/lib/site";

const GROUPS = [
  { title: "Product", links: [["/#how", "How it works"], ["/pricing", "Pricing"], ["/docs", "Developers"], ["/learn", "Guides"]] },
  { title: "Company", links: [["/about", "About"], ["/contact", "Contact and grievance"]] },
  { title: "Legal", links: [["/privacy", "Privacy"], ["/terms", "Terms"], ["/refund", "Refunds"], ["/cookies", "Cookies"]] },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-mist">
      <div className="wrap grid gap-12 py-14 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-[34ch] text-soft">Made in Andhra Pradesh, India. Write to us at <a className="link" href={`mailto:${EMAIL.support}`}>{EMAIL.support}</a>.</p>
        </div>
        {GROUPS.map(({ title, links }) => (
          <nav key={title} aria-label={title}>
            <h2 className="text-base">{title}</h2>
            <ul className="mt-3 space-y-1">
              {links.map(([href, label]) => (
                <li key={href}><Link href={href} className="inline-block py-1 text-soft hover:text-ink hover:underline underline-offset-4">{label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <p className="wrap border-t border-line py-5 text-[0.94rem] text-soft">© {new Date().getFullYear()} {OPERATOR}. MSME registration {REGISTRATION}.</p>
    </footer>
  );
}
