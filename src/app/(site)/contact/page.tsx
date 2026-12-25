import type { Metadata } from "next";
import { ContactForm } from "@/components/site/contact-form";
import { PageHead } from "@/components/site/page-head";
import { EMAIL, OPERATOR, REGISTRATION } from "@/lib/site";

export const metadata: Metadata = { title: "Contact and grievance", alternates: { canonical: "/contact" } };

const ADDRESSES = [
  ["Help with the product", EMAIL.support],
  ["Privacy requests", EMAIL.privacy],
  ["Grievance Officer", EMAIL.grievance],
  ["Security reports", EMAIL.security],
] as const;

export default function ContactPage() {
  return (
    <>
      <PageHead title="Talk to us"><p>We are a small team and read every message. Privacy requests get an answer within 30 days, as the DPDP Act, 2023 requires.</p></PageHead>
      <div className="wrap grid gap-14 py-14 lg:grid-cols-[7fr_4fr] lg:gap-24 lg:py-20">
        <section aria-label="Contact form"><ContactForm /></section>
        <section>
          <h2 className="title text-2xl">Or write an email</h2>
          <dl className="mt-5 space-y-5">
            {ADDRESSES.map(([label, email]) => <div key={email}><dt className="text-soft">{label}</dt><dd><a className="link" href={`mailto:${email}`}>{email}</a></dd></div>)}
          </dl>
          <h2 className="title mt-12 text-2xl">If we do not resolve it</h2>
          <p className="mt-3 text-soft">You may take a data protection complaint to the Data Protection Board of India, and a service complaint to a consumer forum.</p>
          <p className="mt-8 text-soft">{OPERATOR}, Annamayya District, Andhra Pradesh, India. MSME registration {REGISTRATION}.</p>
        </section>
      </div>
    </>
  );
}
