import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/site/page-head";
import { CodeBlock } from "@/components/ui/code-block";

export const metadata: Metadata = {
  title: "Prepare your training data",
  description: "Formats, row counts and cleaning for a first fine-tuning run.",
  alternates: { canonical: "/learn/prepare-your-data" },
};

const SAMPLES = [
  ["/samples/shop-questions-14.jsonl", "Shop questions", "14 rows", "A quick first run"],
  ["/samples/shop-items-40.jsonl", "Shop items", "40 rows", "A larger question list"],
  ["/samples/health-education.jsonl", "Health education", "48 rows", "Longer, careful answers"],
] as const;

export default function Page() {
  return (
    <>
      <PageHead title="Prepare your training data"><p>The model, the GPU and the notebook are the same for everyone. Your examples are what make the result yours.</p></PageHead>
      <article className="wrap py-14 lg:py-20">
        <div className="prose [&>h2:first-child]:mt-0">
          <h2>Pick one narrow task</h2>
          <p>Choose something you can show as a question and the answer you would want: replies to customers in your tone, notes explained in a fixed style, or messy requests sorted into categories. One task per model.</p>
          <h2>Use two columns</h2>
          <p>A spreadsheet with a question column and an answer column works. So does a CSV file:</p>
          <CodeBlock label="Copy example" code={`question,answer\nWhat are your timings?,"We are open 9 AM to 9 PM, Monday to Saturday."\nDo you accept UPI?,"Yes. We accept UPI, cards and cash."`} />
          <h2>How many rows</h2>
          <div className="scroll-x">
            <table>
              <thead><tr><th scope="col">What you want</th><th scope="col">Rows to start with</th></tr></thead>
              <tbody>
                <tr><td>To see the whole process work once</td><td>10 to 30</td></tr>
                <tr><td>A narrow set of questions answered well</td><td>50 to 200</td></tr>
                <tr><td>A steady tone across many topics</td><td>200 to 1,000 or more</td></tr>
              </tbody>
            </table>
          </div>
          <p>Fifty correct, consistent rows usually beat five hundred that disagree. With 20 rows or more, some are kept aside to test the model on questions it has not seen.</p>
          <h2>Clean it first</h2>
          <ul>
            <li>Give the same question the same answer everywhere.</li>
            <li>Delete placeholder text such as “test” or “asdf”.</li>
            <li>Keep one tone and one language, unless you want a mix on purpose.</li>
            <li>Remove names, phone numbers and anything you have no right to use.</li>
          </ul>
          <p>Kaveri removes empty and repeated rows and masks Aadhaar, PAN and phone numbers it recognises. It cannot tell whether an answer is correct. That part is yours.</p>
          <h2>Files to practise with</h2>
          <p>These were written for testing. They are not real business records or medical advice.</p>
          <div className="scroll-x">
            <table>
              <thead><tr><th scope="col">File</th><th scope="col">Size</th><th scope="col">Use it for</th></tr></thead>
              <tbody>{SAMPLES.map(([href, name, rows, use]) => <tr key={href}><td><a href={href} download>{name}</a></td><td>{rows}</td><td>{use}</td></tr>)}</tbody>
            </table>
          </div>
          <p>Next: <Link href="/learn/train-without-a-gpu">train a model without a GPU</Link>.</p>
        </div>
      </article>
    </>
  );
}
