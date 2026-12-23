import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleRouteError, jsonError } from "@/lib/api";
import { ROUND_SECONDS, SUBMIT_GRACE_MS, puzzleIdFor, shiftPuzzleId } from "@/lib/day";
import { judgeConnection } from "@/lib/judge";
import { canonicalKey, cleanText, isGenericAnswer } from "@/lib/normalize";
import {
  completeDay,
  getHistory,
  getResults,
  getStats,
  readPlayerId,
  saveResult,
} from "@/lib/player";
import { getPuzzle } from "@/lib/puzzle";
import { checkRateLimit } from "@/lib/ratelimit";
import { knownAnswers, pointsFor, recordInvalid, recordValid } from "@/lib/rarity";
import { DAY_KEY_TTL_SECONDS, getRedis, keys } from "@/lib/redis";
import type { RoundResult, SubmitResponse } from "@/lib/types";

export const maxDuration = 30;

const MAX_ANSWER = 80;
const MAX_EXPLANATION = 280;

const BodySchema = z.object({
  puzzleId: z.string(),
  round: z.number().int().min(0).max(9),
  answer: z.string().max(400),
  explanation: z.string().max(1200),
  timedOut: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  let lockKey: string | null = null;
  try {
    const limit = await checkRateLimit(request, "submit");
    if (!limit.success) {
      return jsonError(429, "Too many submissions. Wait a moment and try again.");
    }

    const player = readPlayerId(request);
    if (!player) return jsonError(401, "Reload the page to start playing.");

    const parsed = BodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError(400, "Invalid submission.");
    const { puzzleId, round, timedOut } = parsed.data;
    const answer = cleanText(parsed.data.answer, MAX_ANSWER);
    const explanation = cleanText(parsed.data.explanation, MAX_EXPLANATION);

    const today = puzzleIdFor();
    if (puzzleId !== today && puzzleId !== shiftPuzzleId(today, -1)) {
      return jsonError(409, "This puzzle has closed.", { code: "stale_puzzle" });
    }

    const puzzle = await getPuzzle(puzzleId);
    const roundData = puzzle?.rounds[round];
    if (!puzzle || !roundData) return jsonError(404, "Round not found.");

    const redis = getRedis();
    const results = await getResults(puzzleId, player);
    const existing = results.find((r) => r.round === round);
    if (existing) {
      return jsonError(409, "You already answered this round.", {
        code: "done",
        result: existing,
      });
    }
    if (results.length !== round) {
      return jsonError(409, "Finish the previous round first.");
    }

    const startedAt = await redis.get<number>(keys.roundStart(puzzleId, player, round));
    if (!startedAt) return jsonError(409, "Start the round before answering.");

    lockKey = keys.submitLock(puzzleId, player, round);
    const locked = await redis.set(lockKey, 1, { nx: true, ex: 45 });
    if (!locked) {
      lockKey = null;
      return jsonError(409, "Your answer is already being judged.", { code: "pending" });
    }

    const attemptKey = keys.firstAttempt(puzzleId, player, round);
    await redis.set(attemptKey, Date.now(), { nx: true, ex: DAY_KEY_TTL_SECONDS });
    const firstAttempt = Number((await redis.get<number>(attemptKey)) ?? Date.now());
    const overtime =
      firstAttempt - Number(startedAt) > ROUND_SECONDS * 1000 + SUBMIT_GRACE_MS;

    let result: RoundResult;
    const base = {
      round,
      answer,
      explanation,
      submittedAt: new Date().toISOString(),
    };

    if (overtime || (timedOut && !answer)) {
      result = {
        ...base,
        status: "timeout",
        valid: false,
        normalizedAnswer: answer,
        verdict: "Time ran out before a bridge was locked in.",
        feedback: "The clock beat you this time.",
        validityScore: 0,
        points: 0,
        rarity: null,
      };
    } else {
      const answerKey = canonicalKey(answer);
      const releaseAndReject = async (message: string) => {
        await redis.del(lockKey!);
        lockKey = null;
        return jsonError(422, message, { code: "rejected_input" });
      };
      if (!answerKey) return releaseAndReject("Enter a bridge first.");
      if (isGenericAnswer(answer)) {
        return releaseAndReject("Too generic. Name something specific.");
      }
      if (
        answerKey === canonicalKey(roundData.start) ||
        answerKey === canonicalKey(roundData.end)
      ) {
        return releaseAndReject("Your bridge can't be one of the endpoints.");
      }
      if (explanation.length < 8) {
        return releaseAndReject("Add a short explanation of the link.");
      }

      const known = await knownAnswers(puzzleId, round);
      let verdict;
      try {
        verdict = await judgeConnection({
          start: roundData.start,
          end: roundData.end,
          answer,
          explanation,
          knownAnswers: known.labels,
          knownInvalid: known.invalid,
        });
      } catch (error) {
        console.error("Judge failed:", error);
        await redis.del(lockKey);
        lockKey = null;
        return jsonError(503, "The judge is unavailable. Submit again.", {
          code: "judge_unavailable",
        });
      }

      const matchedKey = verdict.matchedKnownAnswer
        ? canonicalKey(verdict.matchedKnownAnswer)
        : "";
      const countKey =
        (matchedKey && known.labelsByKey.has(matchedKey) && matchedKey) ||
        canonicalKey(verdict.normalizedAnswer) ||
        answerKey;
      const displayName =
        (matchedKey && known.labelsByKey.get(matchedKey)) ||
        verdict.normalizedAnswer ||
        answer;

      if (verdict.valid) {
        const rarity = await recordValid(puzzleId, round, countKey, displayName);
        result = {
          ...base,
          status: "judged",
          valid: true,
          normalizedAnswer: displayName,
          verdict: verdict.explanation,
          feedback: verdict.feedback,
          validityScore: verdict.validityScore,
          points: pointsFor(verdict.validityScore, rarity.percent),
          rarity,
        };
      } else {
        await recordInvalid(puzzleId, round, displayName);
        result = {
          ...base,
          status: "judged",
          valid: false,
          normalizedAnswer: displayName,
          verdict: verdict.explanation,
          feedback: verdict.feedback,
          validityScore: verdict.validityScore,
          points: 0,
          rarity: null,
        };
      }
    }

    const saved = await saveResult(puzzleId, player, result);
    if (!saved) {
      const current = await getResults(puzzleId, player);
      const stored = current.find((r) => r.round === round);
      return jsonError(409, "You already answered this round.", {
        code: "done",
        result: stored,
      });
    }

    const allResults = [...results, result];
    const dayComplete = allResults.length === puzzle.rounds.length;
    const stats = dayComplete
      ? await completeDay(puzzleId, player, allResults)
      : await getStats(player, today);
    const history = await getHistory(player);

    const body: SubmitResponse = { result, dayComplete, stats, history };
    return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleRouteError(error);
  } finally {
    if (lockKey) {
      await getRedis()
        .del(lockKey)
        .catch(() => undefined);
    }
  }
}
