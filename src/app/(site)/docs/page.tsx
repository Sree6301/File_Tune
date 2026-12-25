import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/site/page-head";
import { CodeBlock } from "@/components/ui/code-block";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Developers",
  description: "Send a question to your Kaveri assistant from your own app, or add the website chat.",
  alternates: { canonical: "/docs" },
};

const SECTIONS = [["start", "Get a key"], ["chat", "Ask a question"], ["reply", "Read the reply"], ["errors", "Errors"], ["widget", "Website chat"], ["origins", "Protect your key"]] as const;

const ERRORS = [
  ["401", "The key is missing or wrong, or belongs to another assistant."],
  ["403", "The website sending the question is not on the allowed list."],
  ["429", "Too many questions in a minute, or the monthly limit is used up."],
  ["502", "The assistant could not produce an answer. Safe to try again."],
] as const;

const OPTIONS = [
  ["data-app", "Required. The id of your published assistant."],
  ["data-key", "Required. The key of your published assistant."],
  ["data-title", "Name shown at the top of the chat."],
  ["data-color", "Six-digit colour, for example #0C5C41."],
  ["data-welcome", "First message a visitor sees."],
  ["data-questions", "Up to 4 starter questions, separated by |"],
  ["data-whatsapp", "Phone number with country code. Shows a WhatsApp button when there is no answer."],
] as const;

export default function DocsPage() {
  const chat = `curl -X POST "${SITE_URL}/api/v1/chat" \\
  -H "X-API-Key: YOUR_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"message": "How much is teeth cleaning?"}'`;
  const reply = `{
  "ok": true,
  "reply": "The price of Teeth cleaning is Rs 800. [1]",
  "refused": false,
  "citations": [
    { "n": 1, "doc": "Price list.csv", "quote": "Treatment: Teeth cleaning, Price: Rs 800" }
  ],
  "quota": { "used": 41, "limit": 1000, "warning": "" }
}`;
  const widget = `<script src="${SITE_URL}/api/v1/widget.js"
  data-app="YOUR_APP_ID"
  data-key="YOUR_KEY"
  data-title="Front desk"></script>`;

  return (
    <>
      <PageHead title="One endpoint, one script tag"><p>Everything a published assistant can do is available to your own code.</p></PageHead>
      <div className="wrap grid gap-12 py-14 lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-20 lg:py-20">
        <nav aria-label="On this page" className="hidden lg:sticky lg:top-28 lg:block lg:self-start">
          <ul className="space-y-1">{SECTIONS.map(([id, label]) => <li key={id}><a href={`#${id}`} className="block py-1.5 text-soft underline-offset-4 hover:text-ink hover:underline">{label}</a></li>)}</ul>
        </nav>
        <div className="prose min-w-0 max-w-[78ch] [&>h2:first-child]:mt-0">
          <h2 id="start">Get a key</h2>
          <p>Create an assistant, add a file, test it, then press Publish. The key starts with <code>kv_</code>. Save it when you publish; it may not be shown again. <Link href="/signup">Create an account</Link> if you do not have one.</p>

          <h2 id="chat">Ask a question</h2>
          <p>Send a <code>POST</code> request with up to 4,000 characters in <code>message</code>.</p>
          <CodeBlock code={chat} label="Copy request" />

          <h2 id="reply">Read the reply</h2>
          <CodeBlock code={reply} label="Copy reply" />
          <p>When the files do not contain the answer, <code>refused</code> is <code>true</code>, <code>citations</code> is empty and <code>reply</code> says so in plain words. The question is saved in your Questions list.</p>

          <h2 id="errors">Errors</h2>
          <p>Every error has a <code>detail</code> field written for people.</p>
          <div className="scroll-x"><table><thead><tr><th scope="col">Status</th><th scope="col">Meaning</th></tr></thead><tbody>{ERRORS.map(([code, text]) => <tr key={code}><td><code>{code}</code></td><td>{text}</td></tr>)}</tbody></table></div>

          <h2 id="widget">Website chat</h2>
          <p>Paste this before <code>&lt;/body&gt;</code>. The Publish page writes it for you with your own id and key.</p>
          <CodeBlock code={widget} label="Copy code" />
          <div className="scroll-x"><table><thead><tr><th scope="col">Attribute</th><th scope="col">What it does</th></tr></thead><tbody>{OPTIONS.map(([name, text]) => <tr key={name}><td><code>{name}</code></td><td>{text}</td></tr>)}</tbody></table></div>

          <h2 id="origins">Protect your key</h2>
          <p>The key in the website chat is visible to anyone who views your page. On the Publish page, list the websites that may use it. Browsers on other sites are then refused. For a key that must stay private, call the API from your own server.</p>
          <p>A machine-readable description is available at <a href="/api/v1/openapi.json">/api/v1/openapi.json</a>.</p>
        </div>
      </div>
    </>
  );
}
