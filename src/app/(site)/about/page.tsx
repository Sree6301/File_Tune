import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/site/page-head";
import { EMAIL, OPERATOR, REGISTRATION } from "@/lib/site";

export const metadata: Metadata = { title: "About", alternates: { canonical: "/about" } };

const PRINCIPLES = [
  ["Show the source", "An answer without its line in the file is just a claim. Every reply points at the words it came from."],
  ["Say when you do not know", "A wrong price costs a business more than no price. If the file does not say it, neither does Kaveri."],
  ["The owner decides", "Nothing is public until you publish it. Delete a file and assistants stop using it at once."],
  ["Your accounts, your models", "Training runs on your own Kaggle account and the finished model is stored in your own Hugging Face account."],
] as const;

export default function AboutPage() {
  return (
    <>
      <PageHead title="Built for the business that answers its own phone">
        <p>Clinics, shops, schools and small offices answer the same questions all day. The answers are already written down, in a price list or a PDF nobody opens. Kaveri AI puts those files to work.</p>
      </PageHead>
      <div className="wrap py-16 lg:py-24">
        <dl className="grid gap-x-16 gap-y-12 md:grid-cols-2">
          {PRINCIPLES.map(([title, text]) => (
            <div key={title} className="rise border-t-2 border-ink pt-5">
              <dt className="title text-3xl">{title}</dt>
              <dd className="mt-3 max-w-[46ch] text-lg text-soft">{text}</dd>
            </div>
          ))}
        </dl>
        <div className="prose mt-20">
          <h2>Where we are</h2>
          <p>Kaveri AI is a young product. Scanned PDFs are not supported yet, and questions that compare rows, such as “Which treatment is the cheapest?”, are often refused. Please do not upload confidential files or other people’s personal data.</p>
          <h2>Who runs it</h2>
          <p>{OPERATOR} (MSME registration {REGISTRATION}), Annamayya District, Andhra Pradesh, India. Write to <a href={`mailto:${EMAIL.support}`}>{EMAIL.support}</a> or use the <Link href="/contact">contact form</Link>.</p>
        </div>
      </div>
    </>
  );
}
