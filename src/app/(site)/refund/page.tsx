import { LegalPage, legalMetadata } from "@/components/site/legal-page";

export const metadata = legalMetadata("refund");

export default function Page() {
  return <LegalPage page="refund" />;
}
