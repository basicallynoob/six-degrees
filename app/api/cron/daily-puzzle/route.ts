import { type NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { handleRouteError, jsonError } from "@/lib/api";
import { puzzleIdFor, shiftPuzzleId } from "@/lib/day";
import { ensurePuzzle } from "@/lib/puzzle";

export const maxDuration = 120;

function authorized(request: NextRequest, secret: string) {
  const header = request.headers.get("authorization") ?? "";
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header);
  return received.length === expected.length && timingSafeEqual(received, expected);
}

/** Vercel Cron calls this nightly to prepare today's and tomorrow's puzzles ahead of time. */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return jsonError(503, "CRON_SECRET is not configured.");
  if (!authorized(request, secret)) return jsonError(401, "Unauthorized.");

  try {
    const today = puzzleIdFor();
    const prepared = [];
    for (const pid of [today, shiftPuzzleId(today, 1)]) {
      const { puzzle, created } = await ensurePuzzle(pid);
      prepared.push({ puzzleId: pid, created, source: puzzle.source });
    }
    return NextResponse.json({ ok: true, prepared });
  } catch (error) {
    return handleRouteError(error);
  }
}
