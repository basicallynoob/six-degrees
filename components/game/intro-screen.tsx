"use client";

import { ArrowRight, Clock3, Sparkles, Timer } from "lucide-react";
import type { DailyPuzzleResponse } from "@/lib/types";
import { BridgeChain } from "./bridge-chain";
import { formatDuration, useNow } from "./client";

export function IntroScreen({
  data,
  clockOffset,
  busy,
  error,
  onStart,
  onViewResults,
}: {
  data: DailyPuzzleResponse;
  clockOffset: number;
  busy: boolean;
  error: string | null;
  onStart: () => void;
  onViewResults: () => void;
}) {
  const now = useNow(1000);
  const done = data.results.length;
  const total = data.rounds.length;
  const complete = done >= total;
  const resuming = data.activeRound !== null;
  const untilReset = new Date(data.nextResetAt).getTime() - (now + clockOffset);

  const cta = complete
    ? "View today's results"
    : resuming
      ? `Resume round ${done + 1}`
      : done > 0
        ? `Continue with round ${done + 1}`
        : "Start today's puzzle";

  return (
    <div className="flex flex-col gap-14">
      <section className="flex flex-col items-center gap-6 pt-6 text-center animate-rise sm:pt-12">
        <span className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 font-display text-xs uppercase tracking-[0.18em] text-muted-foreground">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
          Daily puzzle No. {data.number}
        </span>
        <h1 className="max-w-3xl font-display text-5xl font-semibold leading-[1.02] tracking-tight text-balance sm:text-7xl">
          Find the bridge <span className="text-primary">nobody else</span> sees.
        </h1>
        <p className="max-w-xl text-lg leading-relaxed text-muted-foreground text-pretty">
          Two things that seem unrelated. Thirty seconds to connect them. A
          valid link scores, and a rare one scores far more.
        </p>
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={complete ? onViewResults : onStart}
            disabled={busy}
            className="group flex h-14 items-center gap-3 rounded-full bg-primary px-8 font-display text-lg font-semibold text-primary-foreground glow-primary transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring disabled:opacity-60"
          >
            {busy ? "Starting..." : cta}
            <ArrowRight
              className="size-5 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </button>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          {!complete ? (
            <p className="text-sm text-muted-foreground">
              {total} rounds. One shot each. The clock starts when you press start.
            </p>
          ) : null}
        </div>
      </section>

      <section
        aria-label="Today's progress"
        className="mx-auto flex w-full max-w-3xl flex-col gap-4 rounded-lg border border-border bg-card p-5 animate-rise sm:flex-row sm:items-center sm:justify-between"
        style={{ animationDelay: "120ms" }}
      >
        <div className="flex items-center gap-3">
          {data.rounds.map((round, i) => {
            const result = data.results[i];
            const state = result
              ? result.valid
                ? "bg-primary"
                : "bg-destructive"
              : i === done
                ? "border-2 border-primary"
                : "border border-border";
            return (
              <span
                key={round.index}
                className={`size-3.5 rounded-full ${state}`}
                aria-label={`Round ${i + 1}: ${result ? (result.valid ? "valid" : "missed") : "not played"}`}
              />
            );
          })}
          <span className="font-display text-sm tabular-nums text-muted-foreground">
            {done}/{total} played
          </span>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock3 className="size-4" aria-hidden="true" />
          Next puzzle in
          <span className="font-display tabular-nums text-foreground">
            {formatDuration(untilReset)}
          </span>
        </div>
      </section>

      <section
        aria-labelledby="how-to-play"
        className="mx-auto flex w-full max-w-4xl flex-col gap-6 animate-rise"
        style={{ animationDelay: "220ms" }}
      >
        <h2
          id="how-to-play"
          className="font-display text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground"
        >
          How it works
        </h2>
        <BridgeChain
          start="The Eiffel Tower"
          startHint="Landmark"
          end="The Statue of Liberty"
          endHint="Monument"
          bridge="Gustave Eiffel"
          state="valid"
        />
        <p className="text-sm leading-relaxed text-muted-foreground">
          Gustave Eiffel built the tower and also engineered the Statue of
          Liberty&apos;s internal iron frame. That bridge is valid, but it&apos;s
          the one most people find.
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: Timer,
              title: "Thirty seconds",
              body: "Name one person, place, thing or event, and add a line explaining the link.",
            },
            {
              icon: Sparkles,
              title: "AI judge",
              body: "Each answer is checked for a real connection to both ends. Generic answers and coincidences don't count.",
            },
            {
              icon: ArrowRight,
              title: "Rarity is the score",
              body: "Your score depends on how few other players found the same bridge. Common answers score low.",
            },
          ].map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              className="flex flex-col gap-2 rounded-lg border border-border bg-card p-5"
            >
              <Icon className="size-5 text-primary" aria-hidden="true" />
              <h3 className="font-display text-lg font-semibold">{title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
