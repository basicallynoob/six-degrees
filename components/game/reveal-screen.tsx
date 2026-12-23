"use client";

import { ArrowRight, Check, Clock3, X } from "lucide-react";
import type { PublicRound, RoundResult } from "@/lib/types";
import { BridgeChain } from "./bridge-chain";
import { TIER_STYLES, useCountUp } from "./client";

function RarityPanel({ result }: { result: RoundResult }) {
  const rarity = result.rarity!;
  const rarerThan = useCountUp(Math.max(0, 100 - rarity.percent), 1600, 350);
  const points = useCountUp(result.points, 1400, 650);
  return (
    <div className="grid gap-4 sm:grid-cols-[1.4fr_1fr]">
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="font-display text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Rarity
          </span>
          <span
            className={`rounded-full px-3 py-1 font-display text-sm font-semibold animate-pop ${TIER_STYLES[rarity.tier]}`}
            style={{ animationDelay: "1.4s" }}
          >
            {rarity.tier}
          </span>
        </div>
        <p className="font-display text-5xl font-semibold tabular-nums tracking-tight sm:text-6xl">
          {rarerThan.toFixed(1)}
          <span className="text-2xl text-muted-foreground">%</span>
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          rarer than other valid connections today. {rarity.percent}% of
          connections matched yours.
        </p>
        <p className="text-sm text-foreground">
          {rarity.firstFinder
            ? "You're the first player to find this connection."
            : `${rarity.playerCount} of ${rarity.playerTotal} player${rarity.playerTotal === 1 ? "" : "s"} found this bridge.`}
        </p>
        {rarity.provisional ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            Early in the day: rarity uses a baseline of predicted answers until more
            players finish this round.
          </p>
        ) : null}
      </div>
      <div className="flex flex-col justify-between gap-3 rounded-lg border border-primary/40 bg-primary/5 p-6">
        <span className="font-display text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Points
        </span>
        <p className="font-display text-6xl font-semibold tabular-nums text-primary">
          {Math.round(points)}
        </p>
        <p className="text-xs text-muted-foreground">
          Validity {result.validityScore}/100, weighted by rarity
        </p>
      </div>
    </div>
  );
}

export function RevealScreen({
  round,
  result,
  isLast,
  busy,
  error,
  onNext,
}: {
  round: PublicRound;
  result: RoundResult;
  isLast: boolean;
  busy: boolean;
  error: string | null;
  onNext: () => void;
}) {
  const timeout = result.status === "timeout";
  return (
    <div className="flex flex-col gap-8 pt-4 animate-rise sm:pt-8">
      <div className="flex flex-col gap-2">
        <span className="font-display text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Round {round.index + 1} verdict
        </span>
        <h1 className="flex items-center gap-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {result.valid ? (
            <>
              <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground animate-pop">
                <Check className="size-5" aria-hidden="true" />
              </span>
              Bridge holds
            </>
          ) : timeout ? (
            <>
              <span className="flex size-9 items-center justify-center rounded-full bg-muted text-accent">
                <Clock3 className="size-5" aria-hidden="true" />
              </span>
              Out of time
            </>
          ) : (
            <>
              <span className="flex size-9 items-center justify-center rounded-full bg-destructive text-destructive-foreground animate-pop">
                <X className="size-5" aria-hidden="true" />
              </span>
              Bridge collapsed
            </>
          )}
        </h1>
        {result.feedback ? (
          <p className="text-lg text-muted-foreground text-pretty">{result.feedback}</p>
        ) : null}
      </div>

      <BridgeChain
        start={round.start}
        startHint={round.startHint}
        end={round.end}
        endHint={round.endHint}
        bridge={result.normalizedAnswer || result.answer || "No answer"}
        state={result.valid ? "valid" : "invalid"}
      />

      <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-6">
        <span className="font-display text-xs uppercase tracking-[0.2em] text-muted-foreground">
          The judge says
        </span>
        <p className="leading-relaxed text-pretty">{result.verdict}</p>
        {result.explanation ? (
          <p className="text-sm leading-relaxed text-muted-foreground">
            Your reasoning: {result.explanation}
          </p>
        ) : null}
      </div>

      {result.valid && result.rarity ? <RarityPanel result={result} /> : null}

      <div className="flex flex-col items-center gap-3 sm:items-end">
        <button
          type="button"
          onClick={onNext}
          disabled={busy}
          className="group flex h-12 items-center gap-2 rounded-full bg-primary px-7 font-display font-semibold text-primary-foreground glow-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring disabled:opacity-60"
        >
          {busy ? "Starting..." : isLast ? "See today's results" : `Start round ${round.index + 2}`}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </button>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
