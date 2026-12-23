"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { HistoryEntry, PlayerStats } from "@/lib/types";
import { TIER_STYLES } from "./client";

export function StatsDialog({
  open,
  onClose,
  stats,
  history,
}: {
  open: boolean;
  onClose: () => void;
  stats?: PlayerStats;
  history?: HistoryEntry[];
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const average =
    stats && stats.gamesPlayed > 0 ? Math.round(stats.totalScore / stats.gamesPlayed) : 0;
  const tiles = [
    { label: "Played", value: stats?.gamesPlayed ?? 0 },
    { label: "Streak", value: stats?.currentStreak ?? 0 },
    { label: "Best streak", value: stats?.bestStreak ?? 0 },
    { label: "Avg score", value: average },
  ];

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="stats-title"
      className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-lg border border-border bg-card p-0 text-card-foreground backdrop:bg-background/80 backdrop:backdrop-blur-sm"
    >
      <div className="flex flex-col gap-6 p-6">
        <div className="flex items-center justify-between">
          <h2 id="stats-title" className="font-display text-xl font-semibold">
            Your stats
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
            <span className="sr-only">Close</span>
          </button>
        </div>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {tiles.map((tile) => (
            <div
              key={tile.label}
              className="flex flex-col gap-1 rounded-md border border-border bg-muted p-3"
            >
              <dt className="text-xs text-muted-foreground">{tile.label}</dt>
              <dd className="font-display text-2xl font-semibold tabular-nums">{tile.value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-3">
          <h3 className="font-display text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Recent puzzles
          </h3>
          {history && history.length > 0 ? (
            <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
              {history.map((entry) => (
                <li
                  key={entry.puzzleId}
                  className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2"
                >
                  <div className="flex flex-col">
                    <span className="font-display text-sm font-semibold">No. {entry.number}</span>
                    <span className="text-xs text-muted-foreground">{entry.puzzleId}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {entry.tiers.map((tier, i) => (
                      <span
                        key={i}
                        title={tier ?? "Missed"}
                        className={`size-3 rounded-full ${tier ? TIER_STYLES[tier].replace(/glow-\w+/, "") : "bg-destructive/40"}`}
                      />
                    ))}
                    <span className="ml-2 font-display text-sm tabular-nums">
                      {entry.score}
                      <span className="text-muted-foreground">/{entry.maxScore}</span>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Finish your first daily puzzle to start your history.
            </p>
          )}
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Progress is saved to this browser anonymously. Accounts are coming later.
        </p>
      </div>
    </dialog>
  );
}
