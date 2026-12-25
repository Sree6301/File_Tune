"use client";

import { AnimatePresence, motion } from "motion/react";
import { createContext, use, useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Button } from "./button";

type Question = { title: string; text: string; action: string };
type Feedback = {
  toast: (text: string) => void;
  /** Resolves to true only when the person presses the action button. */
  confirm: (question: Question) => Promise<boolean>;
};

const TOAST_MS = 4000;
const FeedbackContext = createContext<Feedback | null>(null);

export function useFeedback(): Feedback {
  const value = use(FeedbackContext);
  if (!value) throw new Error("useFeedback must be used inside FeedbackProvider");
  return value;
}

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<{ id: number; text: string } | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const answer = useRef<(yes: boolean) => void>(() => {});
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const toast = useCallback((text: string) => setMessage({ id: Date.now(), text }), []);
  const confirm = useCallback((next: Question) => {
    setQuestion(next);
    return new Promise<boolean>((resolve) => {
      answer.current = resolve;
    });
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    if (question) dialog.current?.showModal();
  }, [question]);

  const settle = (yes: boolean) => {
    dialog.current?.close();
    answer.current(yes);
    setQuestion(null);
  };

  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);
  return (
    <FeedbackContext value={value}>
      {children}
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onCancel={(e) => { e.preventDefault(); settle(false); }}
        className="m-auto w-[min(440px,calc(100vw-32px))] rounded-lg bg-paper p-7 text-ink shadow-lift backdrop:bg-ink/45 open:enter"
      >
        {question && (
          <>
            <h2 id={titleId} className="title text-2xl">{question.title}</h2>
            <p className="mt-3 text-soft">{question.text}</p>
            <div className="mt-7 flex flex-wrap justify-end gap-3">
              <Button look="line" autoFocus onClick={() => settle(false)}>Cancel</Button>
              <Button look="stop" onClick={() => settle(true)}>{question.action}</Button>
            </div>
          </>
        )}
      </dialog>
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-5">
        <AnimatePresence mode="wait">
          {message && (
            <motion.p
              key={message.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.22 }}
              className="max-w-lg rounded-md bg-ink px-5 py-3 text-white shadow-lift"
            >
              {message.text}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </FeedbackContext>
  );
}
