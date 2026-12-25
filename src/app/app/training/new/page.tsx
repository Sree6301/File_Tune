"use client";

import { useRouter } from "next/navigation";
import { ModelPicker } from "@/components/app/model-picker";
import { PageTitle } from "@/components/app/parts";
import { Stages } from "@/components/app/training-parts";

export default function ChooseModelScreen() {
  const router = useRouter();
  return (
    <>
      <PageTitle title="Choose a base model" sub="It already knows language. You teach it your answers. Every model in this list fits a free GPU, and smaller ones train faster." />
      <Stages at={1} />
      <ModelPicker onChoose={(m) => router.push(`/app/training/new/data?model=${encodeURIComponent(m.id)}`)} />
    </>
  );
}
