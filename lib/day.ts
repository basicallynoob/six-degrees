export const ROUNDS_PER_DAY = 4;
export const ROUND_SECONDS = 30;
export const SUBMIT_GRACE_MS = 4_000;
export const MAX_POINTS_PER_ROUND = 100;

const EPOCH = Date.UTC(2026, 11, 1);

/** Puzzles roll over at 00:00 UTC so every player worldwide shares the same day. */
export function puzzleIdFor(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function isPuzzleId(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function shiftPuzzleId(pid: string, days: number): string {
  const d = new Date(`${pid}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return puzzleIdFor(d);
}

export function puzzleNumber(pid: string): number {
  const t = new Date(`${pid}T00:00:00Z`).getTime();
  return Math.max(1, Math.floor((t - EPOCH) / 86_400_000) + 1);
}

export function nextResetAt(now: Date = new Date()): string {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1),
  ).toISOString();
}
