import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleRouteError, jsonError } from "@/lib/api";
import { ROUND_SECONDS, puzzleIdFor } from "@/lib/day";
import { getResults, readPlayerId } from "@/lib/player";
import { getPuzzle } from "@/lib/puzzle";
import { checkRateLimit } from "@/lib/ratelimit";
import { DAY_KEY_TTL_SECONDS, getRedis, keys } from "@/lib/redis";
import type { RoundStartResponse } from "@/lib/types";

const BodySchema = z.object({
  puzzleId: z.string(),
  round: z.number().int().min(0).max(9),
});

export async function POST(request: NextRequest) {
  try {
    const limit = await checkRateLimit(request, "start");
    if (!limit.success) return jsonError(429, "Too many requests. Slow down.");

    const player = readPlayerId(request);
    if (!player) return jsonError(401, "Reload the page to start playing.");

    const parsed = BodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError(400, "Invalid request.");
    const { puzzleId, round } = parsed.data;

    if (puzzleId !== puzzleIdFor()) {
      return jsonError(409, "A new daily puzzle is live. Reload to play it.", {
        code: "stale_puzzle",
      });
    }
    const puzzle = await getPuzzle(puzzleId);
    if (!puzzle || round >= puzzle.rounds.length) {
      return jsonError(404, "Round not found.");
    }

    const results = await getResults(puzzleId, player);
    if (results.some((r) => r.round === round)) {
      return jsonError(409, "You already played this round.", { code: "done" });
    }
    if (results.length !== round) {
      return jsonError(409, "Finish the previous round first.");
    }

    const redis = getRedis();
    const key = keys.roundStart(puzzleId, player, round);
    const now = Date.now();
    await redis.set(key, now, { nx: true, ex: DAY_KEY_TTL_SECONDS });
    const startedAt = Number((await redis.get<number>(key)) ?? now);

    const body: RoundStartResponse = {
      activeRound: {
        round,
        startedAt,
        deadline: startedAt + ROUND_SECONDS * 1000,
      },
      serverNow: Date.now(),
    };
    return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleRouteError(error);
  }
}
