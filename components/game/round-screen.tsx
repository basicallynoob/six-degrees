"use client";

import { Loader2, Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { PublicRound } from "@/lib/types";
import { BridgeChain } from "./bridge-chain";
import { useNow } from "./client";

export type SubmitPayload = { answer: string; explanation: string; timedOut: boolean };

function TimerRing({ remainingMs, totalMs }: { remainingMs: number; totalMs: number }) {
  const fraction = Math.max(0, Math.min(1, remainingMs / totalMs));
  const seconds = Math.ceil(remainingMs / 1000);
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const urgent = seconds <= 10;
  return (
    <div
      className="relative flex size-16 items-center justify-center"
      role="timer"
      aria-live="off"
      aria-label={`${seconds} seconds remaining`}
    >
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r={radius} fill="none" strokeWidth="4" className="stroke-border" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - fraction)}
          className={`transition-[stroke-dashoffset] duration-200 ease-linear ${urgent ? "stroke-accent" : "stroke-primary"}`}
        />
      </svg>
      <span
        className={`font-display text-xl font-semibold tabular-nums ${urgent ? "text-accent" : ""}`}
      >
        {seconds}
      </span>
    </div>
  );
}

export function RoundScreen({
  round,
  totalRounds,
  deadline,
  totalMs,
  judging,
  error,
  shakeKey,
  onSubmit,
}: {
  round: PublicRound;
  totalRounds: number;
  deadline: number;
  totalMs: number;
  judging: boolean;
  error: string | null;
  shakeKey: number;
  onSubmit: (payload: SubmitPayload) => void;
}) {
  const now = useNow(200);
  const remaining = Math.max(0, deadline - now);
  const [answer, setAnswer] = useState("");
  const [explanation, setExplanation] = useState("");
  const answerRef = useRef<HTMLInputElement>(null);
  const autoSubmitted = useRef(false);

  useEffect(() => {
    answerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (remaining > 0 || autoSubmitted.current || judging) return;
    autoSubmitted.current = true;
    onSubmit({
      answer,
      explanation,
      timedOut: !answer.trim() || explanation.trim().length < 8,
    });
  }, [remaining, judging, answer, explanation, onSubmit]);

  const canSubmit =
    !judging && remaining > 0 && answer.trim().length > 0 && explanation.trim().length >= 8;

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (canSubmit) onSubmit({ answer, explanation, timedOut: false });
  };

  const onExplanationKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className="flex flex-col gap-8 pt-4 animate-rise sm:pt-8">
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="font-display text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Round {round.index + 1} of {totalRounds}
          </span>
          <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            Build the bridge
          </h1>
        </div>
        <TimerRing remainingMs={remaining} totalMs={totalMs} />
      </div>

      <BridgeChain
        start={round.start}
        startHint={round.startHint}
        end={round.end}
        endHint={round.endHint}
        bridge={
          answer.trim() ? (
            answer
          ) : (
            <span className="text-muted-foreground/60">?</span>
          )
        }
        state={judging ? "judging" : "playing"}
      />

      <form
        onSubmit={submit}
        key={shakeKey}
        className={`flex flex-col gap-4 rounded-lg border border-border bg-card p-5 sm:p-6 ${shakeKey ? "animate-shake" : ""}`}
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="bridge-answer" className="font-display text-sm font-medium">
            Your bridge
          </label>
          <input
            id="bridge-answer"
            ref={answerRef}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            maxLength={80}
            autoComplete="off"
            disabled={judging}
            placeholder="A person, place, thing or event"
            className="h-12 rounded-md border border-border bg-input px-4 text-base outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary disabled:opacity-60"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="bridge-explanation" className="font-display text-sm font-medium">
            Why it connects
          </label>
          <textarea
            id="bridge-explanation"
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            onKeyDown={onExplanationKey}
            maxLength={280}
            rows={2}
            disabled={judging}
            placeholder={`How it links to ${round.start} and to ${round.end}`}
            className="resize-none rounded-md border border-border bg-input px-4 py-3 text-base leading-relaxed outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary disabled:opacity-60"
          />
        </div>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            Press Enter to submit. One answer per round.
          </p>
          <button
            type="submit"
            disabled={!canSubmit}
            className="flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-display font-semibold text-primary-foreground transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring disabled:opacity-40"
          >
            {judging ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Judging...
              </>
            ) : (
              <>
                <Send className="size-4" aria-hidden="true" />
                Lock it in
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
