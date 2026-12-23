"use client";

import { Loader2, RotateCcw } from "lucide-react";
import { useCallback, useState } from "react";
import useSWR from "swr";
import type {
  DailyPuzzleResponse,
  RoundResult,
  RoundStartResponse,
  SubmitResponse,
} from "@/lib/types";
import { ApiError, api } from "./client";
import { IntroScreen } from "./intro-screen";
import { RevealScreen } from "./reveal-screen";
import { RoundScreen, type SubmitPayload } from "./round-screen";
import { SiteHeader } from "./site-header";
import { StatsDialog } from "./stats-dialog";
import { SummaryScreen } from "./summary-screen";

type View =
  | { name: "intro" }
  | { name: "play"; round: number; deadline: number }
  | { name: "reveal"; result: RoundResult }
  | { name: "summary" };

const fetchPuzzle = (url: string) => api<DailyPuzzleResponse>(url);

export function Game() {
  const { data, error, isLoading, mutate } = useSWR("/api/daily-puzzle", fetchPuzzle, {
    revalidateOnFocus: false,
    revalidateIfStale: false,
  });
  const [view, setView] = useState<View>({ name: "intro" });
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [statsOpen, setStatsOpen] = useState(false);

  const clockOffset = data ? data.serverNow - Date.now() : 0;

  const beginRound = useCallback(async () => {
    if (!data) return;
    const round = data.results.length;
    if (round >= data.rounds.length) {
      setView({ name: "summary" });
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      const res = await api<RoundStartResponse>("/api/round-start", {
        method: "POST",
        body: JSON.stringify({ puzzleId: data.puzzleId, round }),
      });
      const offset = res.serverNow - Date.now();
      await mutate({ ...data, activeRound: res.activeRound }, { revalidate: false });
      setShakeKey(0);
      setView({ name: "play", round, deadline: res.activeRound.deadline - offset });
    } catch (err) {
      if (err instanceof ApiError && err.body.code === "stale_puzzle") {
        await mutate();
        setView({ name: "intro" });
      }
      setActionError(err instanceof Error ? err.message : "Couldn't start the round.");
    } finally {
      setBusy(false);
    }
  }, [data, mutate]);

  const submit = useCallback(
    async (payload: SubmitPayload) => {
      if (!data || view.name !== "play") return;
      setBusy(true);
      setActionError(null);
      try {
        const res = await api<SubmitResponse>("/api/submit-bridge", {
          method: "POST",
          body: JSON.stringify({ puzzleId: data.puzzleId, round: view.round, ...payload }),
        });
        await mutate(
          {
            ...data,
            results: [...data.results, res.result],
            activeRound: null,
            stats: res.stats,
            history: res.history,
          },
          { revalidate: false },
        );
        setView({ name: "reveal", result: res.result });
      } catch (err) {
        if (err instanceof ApiError && err.body.code === "done" && err.body.result) {
          await mutate();
          setView({ name: "reveal", result: err.body.result as RoundResult });
        } else {
          setShakeKey((k) => k + 1);
          setActionError(err instanceof Error ? err.message : "Submission failed. Try again.");
        }
      } finally {
        setBusy(false);
      }
    },
    [data, mutate, view],
  );

  const next = () => {
    if (!data) return;
    if (data.results.length >= data.rounds.length) setView({ name: "summary" });
    else void beginRound();
  };

  const resumeOrStart = () => {
    if (!data) return;
    if (data.activeRound) {
      setActionError(null);
      setView({
        name: "play",
        round: data.activeRound.round,
        deadline: data.activeRound.deadline - clockOffset,
      });
    } else {
      void beginRound();
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col">
      <div className="grid-backdrop pointer-events-none absolute inset-x-0 top-0 h-[520px]" aria-hidden="true" />
      <SiteHeader
        number={data?.number}
        streak={data?.stats.currentStreak}
        onOpenStats={() => setStatsOpen(true)}
      />
      <main className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pb-16 sm:px-6">
        {isLoading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-32 text-muted-foreground" role="status">
            <Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" />
            <p>Preparing today&apos;s puzzle...</p>
          </div>
        ) : error || !data ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 py-32 text-center">
            <p className="font-display text-2xl font-semibold">The bridge is out.</p>
            <p className="max-w-sm text-muted-foreground">
              {error instanceof Error ? error.message : "We couldn't load today's puzzle."}
            </p>
            <button
              type="button"
              onClick={() => mutate()}
              className="flex h-11 items-center gap-2 rounded-full border border-border px-5 hover:border-primary"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : view.name === "play" && data.rounds[view.round] ? (
          <RoundScreen
            key={view.round}
            round={data.rounds[view.round]}
            totalRounds={data.rounds.length}
            deadline={view.deadline}
            totalMs={data.roundSeconds * 1000}
            judging={busy}
            error={actionError}
            shakeKey={shakeKey}
            onSubmit={submit}
          />
        ) : view.name === "reveal" ? (
          <RevealScreen
            round={data.rounds[view.result.round]}
            result={view.result}
            isLast={view.result.round >= data.rounds.length - 1}
            busy={busy}
            error={actionError}
            onNext={next}
          />
        ) : view.name === "summary" && data.results.length >= data.rounds.length ? (
          <SummaryScreen data={data} clockOffset={clockOffset} />
        ) : (
          <IntroScreen
            data={data}
            clockOffset={clockOffset}
            busy={busy}
            error={actionError}
            onStart={resumeOrStart}
            onViewResults={() => setView({ name: "summary" })}
          />
        )}
      </main>
      <footer className="relative border-t border-border/70 py-6 text-center text-xs text-muted-foreground">
        A new puzzle every day at 00:00 UTC. Connections judged by AI.
      </footer>
      <StatsDialog
        open={statsOpen}
        onClose={() => setStatsOpen(false)}
        stats={data?.stats}
        history={data?.history}
      />
    </div>
  );
}
