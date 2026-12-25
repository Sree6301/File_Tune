import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/site/page-head";

export const metadata: Metadata = {
  title: "Train a model without a GPU",
  description: "Fine-tune a small open model on your own examples with the free Kaggle GPU.",
  alternates: { canonical: "/learn/train-without-a-gpu" },
};

export default function Page() {
  return (
    <>
      <PageHead title="Train a model without a GPU"><p>A free Kaggle account, a small open model and a clean list of questions and answers are enough for a first useful result.</p></PageHead>
      <article className="wrap py-14 lg:py-20">
        <div className="prose [&>h2:first-child]:mt-0">
          <h2>What training changes</h2>
          <p>An open model such as Qwen2.5 0.5B already knows general language. Training shows it many examples of one task, in your words, until it copies the pattern. It is good at learning tone, format and vocabulary. It is a poor place to keep facts that change, such as prices. For those, <Link href="/signup">make a file assistant</Link> instead.</p>
          <h2>What you need</h2>
          <ul>
            <li>A <a href="https://www.kaggle.com/settings">Kaggle account</a> with a verified phone number. Without that, Kaggle does not give you a GPU.</li>
            <li>A <a href="https://huggingface.co/settings/tokens">Hugging Face token</a> with write access. Your finished model is stored there.</li>
            <li>At least 10 questions with answers. <Link href="/learn/prepare-your-data">How to prepare them</Link>.</li>
          </ul>
          <h2>The steps</h2>
          <ol>
            <li>Create an account and paste your Hugging Face and Kaggle keys. Both are checked, then stored encrypted.</li>
            <li>Choose a model from Hugging Face, or paste the link of one. Qwen2.5 0.5B is the quickest first run.</li>
            <li>Add your data as a spreadsheet, document or data file. Kaveri removes empty and repeated rows and masks personal details.</li>
            <li>Check the settings and the name. The memory and time it needs are shown before you start.</li>
            <li>Start it on Kaggle, or download the notebook and run it on Google Colab or your own computer.</li>
            <li>When it finishes, the model is in your Hugging Face account. Compare it with the original on questions that were not in your data.</li>
          </ol>
          <h2>What happens inside</h2>
          <p>The model is loaded in a compressed 4-bit form, and only a small set of added weights is trained. This method is called QLoRA. It is why a run that would need an expensive card fits in the 16 GB of a Kaggle T4. Afterwards the added weights are merged into the model, so you can use it anywhere.</p>
          <h2>Limits to expect</h2>
          <ul>
            <li>Kaggle limits free GPU hours each week and the length of a session. Check your Kaggle account for the current numbers.</li>
            <li>A small model copies style well and facts badly. Always test it with questions it has not seen.</li>
            <li>Wrong or conflicting answers in your data come out as wrong answers from the model.</li>
            <li>Every base model has a licence. Read it before you publish or sell what you trained.</li>
          </ul>
          <p>Not sure a bigger model will fit? <Link href="/learn/vram-calculator">Estimate the memory first</Link>.</p>
        </div>
      </article>
    </>
  );
}
