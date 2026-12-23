import { type NextRequest, NextResponse } from "next/server";
import { handleRouteError, jsonError } from "@/lib/api";
import {
  MAX_POINTS_PER_ROUND,
  ROUND_SECONDS,
  nextResetAt,
  puzzleIdFor,
} from "@/lib/day";
import {
  getHistory,
  getResults,
  getStats,
  readPlayerId,
  setPlayerCookie,
} from "@/lib/player";
import { ensurePuzzle, toPublicRounds } from "@/lib/puzzle";
import { checkRateLimit } from "@/lib/ratelimit";
import { getRedis, keys } from "@/lib/redis";
import type { ActiveRound, DailyPuzzleResponse } from "@/lib/types";

export const maxDuration = 60;

export async function GET(request: NextRequest) {
  try {
    const limit = await checkRateLimit(request, "puzzle");
    if (!limit.success) return jsonError(429, "Too many requests. Slow down.");

    const existingId = readPlayerId(request);
    const player = existingId ?? crypto.randomUUID();
    const pid = puzzleIdFor();
    const { puzzle } = await ensurePuzzle(pid);

    const [results, stats, history] = existingId
      ? await Promise.all([
          getResults(pid, player),
          getStats(player, pid),
          getHistory(player),
        ])
      : [[], await getStats(player, pid), []];

    let activeRound: ActiveRound | null = null;
    const nextRound = results.length;
    if (existingId && nextRound < puzzle.rounds.length) {
      const startedAt = await getRedis().get<number>(
        keys.roundStart(pid, player, nextRound),
      );
      if (startedAt) {
        activeRound = {
          round: nextRound,
          startedAt: Number(startedAt),
          deadline: Number(startedAt) + ROUND_SECONDS * 1000,
        };
      }
    }

    const body: DailyPuzzleResponse = {
      puzzleId: pid,
      number: puzzle.number,
      rounds: toPublicRounds(puzzle),
      roundSeconds: ROUND_SECONDS,
      maxPointsPerRound: MAX_POINTS_PER_ROUND,
      nextResetAt: nextResetAt(),
      serverNow: Date.now(),
      results,
      activeRound,
      stats,
      history,
    };
    const response = NextResponse.json(body, {
      headers: { "Cache-Control": "no-store" },
    });
    if (!existingId) setPlayerCookie(response, player);
    return response;
  } catch (error) {
    return handleRouteError(error);
  }
}
