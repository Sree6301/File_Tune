import legal from "@/content/legal.json";
import { PageHead } from "./page-head";

export type LegalKey = keyof typeof legal;

export const legalMetadata = (key: LegalKey) => ({ title: legal[key].title, alternates: { canonical: `/${key}` } });

export function LegalPage({ page }: { page: LegalKey }) {
  const { title, intro, html } = legal[page];
  return (
    <>
      <PageHead title={title}><p>{intro}</p></PageHead>
      {/* Our own published text from content/legal.json; no user input reaches this. */}
      <article className="wrap py-14 lg:py-20"><div className="prose" dangerouslySetInnerHTML={{ __html: html }} /></article>
    </>
  );
}
