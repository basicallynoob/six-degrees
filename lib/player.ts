import type { NextRequest, NextResponse } from "next/server";
import {
  MAX_POINTS_PER_ROUND,
  ROUNDS_PER_DAY,
  puzzleNumber,
  shiftPuzzleId,
} from "./day";
import { DAY_KEY_TTL_SECONDS, getRedis, keys } from "./redis";
import type { HistoryEntry, PlayerStats, RoundResult } from "./types";

export const PLAYER_COOKIE = "sdo_player";
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function readPlayerId(request: NextRequest): string | null {
  const value = request.cookies.get(PLAYER_COOKIE)?.value;
  return value && UUID_RE.test(value) ? value : null;
}

/** Anonymous identity for now; swap for an account id once profiles exist. */
export function setPlayerCookie(response: NextResponse, id: string) {
  response.cookies.set(PLAYER_COOKIE, id, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });
}

export async function getResults(pid: string, player: string) {
  const raw = await getRedis().hgetall<Record<string, RoundResult>>(
    keys.results(pid, player),
  );
  return Object.values(raw ?? {}).sort((a, b) => a.round - b.round);
}

export async function saveResult(pid: string, player: string, result: RoundResult) {
  const redis = getRedis();
  const key = keys.results(pid, player);
  const written = await redis.hsetnx(key, String(result.round), JSON.stringify(result));
  await redis.expire(key, DAY_KEY_TTL_SECONDS);
  return written === 1;
}

const EMPTY_STATS: PlayerStats = {
  currentStreak: 0,
  bestStreak: 0,
  gamesPlayed: 0,
  totalScore: 0,
  bestScore: 0,
  lastCompleted: null,
};

export async function getStats(player: string, todayId: string): Promise<PlayerStats> {
  const raw = await getRedis().hgetall<Record<string, string | number>>(
    keys.stats(player),
  );
  if (!raw) return { ...EMPTY_STATS };
  const lastCompleted = raw.lastCompleted ? String(raw.lastCompleted) : null;
  const alive =
    lastCompleted === todayId || lastCompleted === shiftPuzzleId(todayId, -1);
  return {
    currentStreak: alive ? Number(raw.currentStreak ?? 0) : 0,
    bestStreak: Number(raw.bestStreak ?? 0),
    gamesPlayed: Number(raw.gamesPlayed ?? 0),
    totalScore: Number(raw.totalScore ?? 0),
    bestScore: Number(raw.bestScore ?? 0),
    lastCompleted,
  };
}

export async function getHistory(player: string): Promise<HistoryEntry[]> {
  return (
    (await getRedis().lrange<HistoryEntry>(keys.history(player), 0, 29)) ?? []
  );
}

export async function completeDay(
  pid: string,
  player: string,
  results: RoundResult[],
): Promise<PlayerStats> {
  const redis = getRedis();
  const current = await getStats(player, pid);
  if (current.lastCompleted === pid) return current;

  const score = results.reduce((sum, r) => sum + r.points, 0);
  const continues = current.lastCompleted === shiftPuzzleId(pid, -1);
  const currentStreak = continues ? current.currentStreak + 1 : 1;
  const next: PlayerStats = {
    currentStreak,
    bestStreak: Math.max(current.bestStreak, currentStreak),
    gamesPlayed: current.gamesPlayed + 1,
    totalScore: current.totalScore + score,
    bestScore: Math.max(current.bestScore, score),
    lastCompleted: pid,
  };
  const entry: HistoryEntry = {
    puzzleId: pid,
    number: puzzleNumber(pid),
    score,
    maxScore: ROUNDS_PER_DAY * MAX_POINTS_PER_ROUND,
    tiers: results.map((r) => (r.valid && r.rarity ? r.rarity.tier : null)),
  };
  const pipe = redis.pipeline();
  pipe.hset(keys.stats(player), {
    ...next,
    lastCompleted: pid,
  });
  pipe.lpush(keys.history(player), JSON.stringify(entry));
  pipe.ltrim(keys.history(player), 0, 59);
  await pipe.exec();
  return next;
}
