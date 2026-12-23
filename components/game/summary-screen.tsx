"use client";

import { Check, Clock3, Copy, Flame, Share2, X } from "lucide-react";
import { useState } from "react";
import type { DailyPuzzleResponse } from "@/lib/types";
import { TIER_STYLES, buildShareText, formatDuration, useCountUp, useNow } from "./client";

export function SummaryScreen({
  data,
  clockOffset,
}: {
  data: DailyPuzzleResponse;
  clockOffset: number;
}) {
  const now = useNow(1000);
  const maxScore = data.rounds.length * data.maxPointsPerRound;
  const score = data.results.reduce((sum, r) => sum + r.points, 0);
  const animatedScore = useCountUp(score, 1800, 200);
  const [shareState, setShareState] = useState<"idle" | "copied" | "failed">("idle");
  const untilReset = new Date(data.nextResetAt).getTime() - (now + clockOffset);

  const share = async () => {
    const text = buildShareText({
      number: data.number,
      results: data.results,
      maxScore,
      streak: data.stats.currentStreak,
      url: window.location.origin,
    });
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setShareState("copied");
    } catch (error) {
      if ((error as Error).name !== "AbortError") setShareState("failed");
    }
    setTimeout(() => setShareState("idle"), 2500);
  };

  return (
    <div className="flex flex-col gap-10 pt-4 animate-rise sm:pt-8">
      <section className="flex flex-col items-center gap-4 text-center">
        <span className="font-display text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Puzzle No. {data.number} complete
        </span>
        <p className="font-display text-7xl font-semibold tabular-nums tracking-tight sm:text-8xl">
          {Math.round(animatedScore)}
          <span className="text-3xl text-muted-foreground">/{maxScore}</span>
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-sm">
            <Flame className="size-4 text-accent" aria-hidden="true" />
            {data.stats.currentStreak} day streak
          </span>
          <span className="rounded-full border border-border px-3 py-1 text-sm text-muted-foreground">
            Best {data.stats.bestScore}
          </span>
        </div>
        <div className="flex flex-col items-center gap-2 pt-2">
          <button
            type="button"
            onClick={share}
            className="flex h-12 items-center gap-2 rounded-full bg-primary px-7 font-display font-semibold text-primary-foreground glow-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            {shareState === "copied" ? (
              <Copy className="size-4" aria-hidden="true" />
            ) : (
              <Share2 className="size-4" aria-hidden="true" />
            )}
            {shareState === "copied" ? "Copied to clipboard" : "Share result"}
          </button>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {shareState === "failed"
              ? "Couldn't access the clipboard."
              : "Share your rarity, not the answers."}
          </p>
        </div>
      </section>

      <section aria-labelledby="round-breakdown" className="flex flex-col gap-3">
        <h2
          id="round-breakdown"
          className="font-display text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground"
        >
          Your bridges
        </h2>
        <ul className="flex flex-col gap-3">
          {data.results.map((result) => {
            const round = data.rounds[result.round];
            return (
              <li
                key={result.round}
                className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full ${
                      result.valid
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {result.valid ? (
                      <Check className="size-4" aria-hidden="true" />
                    ) : result.status === "timeout" ? (
                      <Clock3 className="size-4" aria-hidden="true" />
                    ) : (
                      <X className="size-4" aria-hidden="true" />
                    )}
                    <span className="sr-only">{result.valid ? "Valid" : "Missed"}</span>
                  </span>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="text-sm text-muted-foreground">
                      {round?.start} to {round?.end}
                    </p>
                    <p className="font-display text-lg font-semibold break-words">
                      {result.normalizedAnswer || result.answer || "No answer"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 sm:shrink-0">
                  {result.valid && result.rarity ? (
                    <span
                      className={`rounded-full px-3 py-1 font-display text-xs font-semibold ${TIER_STYLES[result.rarity.tier]}`}
                    >
                      {result.rarity.tier}
                    </span>
                  ) : null}
                  <span className="font-display text-xl font-semibold tabular-nums">
                    {result.points}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="flex flex-col items-center gap-1 rounded-lg border border-border bg-card p-6 text-center">
        <span className="font-display text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Next puzzle in
        </span>
        <p className="font-display text-4xl font-semibold tabular-nums">
          {formatDuration(untilReset)}
        </p>
        <p className="text-xs text-muted-foreground">Puzzles reset at 00:00 UTC</p>
      </section>
    </div>
  );
}
