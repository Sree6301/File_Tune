"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AddContent } from "@/components/app/add-content";
import { PageTitle } from "@/components/app/parts";
import { useNewAssistant } from "@/components/app/use-new-assistant";
import { TextField } from "@/components/ui/field";

export default function NewAssistantScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const { getKb, assistantId } = useNewAssistant(name);
  return (
    <>
      <PageTitle title="New assistant" sub="Add the files it should answer from. You test it next." />
      <div className="max-w-2xl space-y-6">
        <TextField label="Name" hint="Visitors see this at the top of the chat. Leave it empty to use the file name." placeholder="Front desk" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        <AddContent getKb={getKb} onAdded={() => router.push(`/app/assistants/${assistantId()}`)} />
      </div>
    </>
  );
}
