import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/site/page-head";
import { GUIDES } from "@/lib/guides";

export const metadata: Metadata = { title: "Guides", description: "Plain guides to training a small AI model on your own data.", alternates: { canonical: "/learn" } };

export default function LearnPage() {
  return (
    <>
      <PageHead title="Guides"><p>For people training a model for the first time. Answering questions from files needs none of this.</p></PageHead>
      <ul className="wrap divide-y divide-line py-8 lg:py-12">
        {GUIDES.map(({ slug, title, summary, kind }) => (
          <li key={slug}>
            <Link href={`/learn/${slug}`} className="group grid items-baseline gap-x-10 gap-y-2 py-9 md:grid-cols-[120px_1fr_1fr_32px]">
              <span className="text-soft">{kind}</span>
              <span className="title text-3xl underline-offset-4 group-hover:underline">{title}</span>
              <span className="text-lg text-soft">{summary}</span>
              <ArrowRightIcon aria-hidden size={26} className="hidden self-center text-leaf transition-transform duration-300 group-hover:translate-x-1.5 md:block" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
