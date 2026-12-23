import { z } from "zod";
import { generateStructured } from "./ai";
import { ROUNDS_PER_DAY, puzzleNumber } from "./day";
import { canonicalKey } from "./normalize";
import { pickBankRounds } from "./puzzle-bank";
import { DAY_KEY_TTL_SECONDS, getRedis, keys } from "./redis";
import type { PublicRound } from "./types";

export const COMMON_SEED_WEIGHT = 50;
export const MEDIUM_SEED_WEIGHT = 10;
const COMMON_SEED_LIMIT = 30;
const MEDIUM_SEED_LIMIT = 20;

export type StoredRound = {
  start: string;
  startHint: string;
  end: string;
  endHint: string;
  seeds: { common: string[]; medium: string[] };
};

export type StoredPuzzle = {
  id: string;
  number: number;
  source: "ai" | "bank";
  generatedAt: string;
  rounds: StoredRound[];
};

const GeneratedSchema = z.object({
  rounds: z.array(
    z.object({
      start: z.string(),
      startHint: z.string(),
      end: z.string(),
      endHint: z.string(),
      commonAnswers: z.array(z.string()),
      mediumAnswers: z.array(z.string()),
    }),
  ),
});

const GENERATOR_SYSTEM = `You design daily rounds for "Six Degrees of Obscurity". Each round has two endpoints that look unrelated at first glance but can be bridged by many specific, verifiable people, places, things, events or works.
Rules:
- Endpoints are well-known, concrete and unambiguous (a named person, place, object, artwork, event, brand, animal, invention...). No abstract concepts.
- The two endpoints of a round come from different domains and must not be directly, obviously linked.
- Each pair must admit at least five distinct legitimate bridges, including some obscure ones.
- Mix domains across rounds: history, science, pop culture, geography, art, sport, food, technology.
- startHint and endHint are 1-3 word category labels (e.g. "Painter", "City, Japan", "Invention").
- commonAnswers: exactly 30 bridges most players would think of first, ordered most to least common.
- mediumAnswers: exactly 20 valid but less obvious bridges.
- Every listed bridge must genuinely connect both endpoints.`;

function uniqueByKey(values: string[], limit: number, exclude: Set<string>) {
  const out: string[] = [];
  for (const value of values) {
    const label = value.trim().slice(0, 80);
    const key = canonicalKey(label);
    if (!key || exclude.has(key)) continue;
    exclude.add(key);
    out.push(label);
    if (out.length >= limit) break;
  }
  return out;
}

async function generateAiPuzzle(pid: string): Promise<StoredPuzzle> {
  const redis = getRedis();
  const recent = (await redis.lrange<string>(keys.recentEndpoints(), 0, 80)) ?? [];
  const generated = await generateStructured({
    schema: GeneratedSchema,
    system: GENERATOR_SYSTEM,
    prompt: `Create ${ROUNDS_PER_DAY} rounds for the puzzle dated ${pid}.
Avoid reusing any of these recent endpoints: ${recent.length ? recent.join(", ") : "none"}.`,
    temperature: 0.9,
  });
  if (generated.rounds.length < ROUNDS_PER_DAY) {
    throw new Error("Generator returned too few rounds");
  }
  const rounds = generated.rounds.slice(0, ROUNDS_PER_DAY).map((r) => {
    const seen = new Set([canonicalKey(r.start), canonicalKey(r.end)]);
    return {
      start: r.start.trim().slice(0, 60),
      startHint: r.startHint.trim().slice(0, 30),
      end: r.end.trim().slice(0, 60),
      endHint: r.endHint.trim().slice(0, 30),
      seeds: {
        common: uniqueByKey(r.commonAnswers, COMMON_SEED_LIMIT, seen),
        medium: uniqueByKey(r.mediumAnswers, MEDIUM_SEED_LIMIT, seen),
      },
    };
  });
  if (rounds.some((r) => !r.start || !r.end || r.seeds.common.length < 5)) {
    throw new Error("Generator returned an incomplete round");
  }
  return {
    id: pid,
    number: puzzleNumber(pid),
    source: "ai",
    generatedAt: new Date().toISOString(),
    rounds,
  };
}

function bankPuzzle(pid: string): StoredPuzzle {
  return {
    id: pid,
    number: puzzleNumber(pid),
    source: "bank",
    generatedAt: new Date().toISOString(),
    rounds: pickBankRounds(pid, ROUNDS_PER_DAY).map((r) => ({
      start: r.start,
      startHint: r.startHint,
      end: r.end,
      endHint: r.endHint,
      seeds: { common: r.common, medium: r.medium },
    })),
  };
}

async function seedRarity(puzzle: StoredPuzzle) {
  const redis = getRedis();
  const pipe = redis.pipeline();
  puzzle.rounds.forEach((round, r) => {
    const counts: Record<string, number> = {};
    const labels: Record<string, string> = {};
    let total = 0;
    const add = (label: string, weight: number) => {
      const key = canonicalKey(label);
      if (!key || counts[key]) return;
      counts[key] = weight;
      labels[key] = label;
      total += weight;
    };
    round.seeds.common.forEach((a) => add(a, COMMON_SEED_WEIGHT));
    round.seeds.medium.forEach((a) => add(a, MEDIUM_SEED_WEIGHT));
    if (total > 0) {
      pipe.hset(keys.seedCounts(puzzle.id, r), counts);
      pipe.hset(keys.labels(puzzle.id, r), labels);
    }
    pipe.set(keys.seedTotal(puzzle.id, r), total);
    for (const key of [
      keys.seedCounts(puzzle.id, r),
      keys.labels(puzzle.id, r),
      keys.seedTotal(puzzle.id, r),
    ]) {
      pipe.expire(key, DAY_KEY_TTL_SECONDS);
    }
  });
  const endpoints = puzzle.rounds.flatMap((r) => [r.start, r.end]);
  pipe.lpush(keys.recentEndpoints(), ...endpoints);
  pipe.ltrim(keys.recentEndpoints(), 0, 119);
  await pipe.exec();
}

export async function getPuzzle(pid: string) {
  return getRedis().get<StoredPuzzle>(keys.puzzle(pid));
}

/** The first writer wins, so every player sees the same puzzle for a date. */
async function savePuzzle(puzzle: StoredPuzzle): Promise<StoredPuzzle> {
  const redis = getRedis();
  const written = await redis.set(keys.puzzle(puzzle.id), puzzle, {
    nx: true,
    ex: DAY_KEY_TTL_SECONDS * 4,
  });
  if (!written) {
    const existing = await getPuzzle(puzzle.id);
    if (existing) return existing;
  }
  await seedRarity(puzzle);
  return puzzle;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function ensurePuzzle(
  pid: string,
): Promise<{ puzzle: StoredPuzzle; created: boolean }> {
  const existing = await getPuzzle(pid);
  if (existing) return { puzzle: existing, created: false };

  const redis = getRedis();
  const gotLock = await redis.set(keys.genLock(pid), Date.now(), {
    nx: true,
    ex: 90,
  });

  if (gotLock) {
    let puzzle: StoredPuzzle;
    try {
      puzzle = await generateAiPuzzle(pid);
    } catch (error) {
      console.error("Puzzle generation failed, using curated bank:", error);
      puzzle = bankPuzzle(pid);
    }
    return { puzzle: await savePuzzle(puzzle), created: true };
  }

  for (let i = 0; i < 30; i++) {
    await sleep(800);
    const ready = await getPuzzle(pid);
    if (ready) return { puzzle: ready, created: false };
  }
  return { puzzle: await savePuzzle(bankPuzzle(pid)), created: true };
}

export function toPublicRounds(puzzle: StoredPuzzle): PublicRound[] {
  return puzzle.rounds.map((r, index) => ({
    index,
    start: r.start,
    startHint: r.startHint,
    end: r.end,
    endHint: r.endHint,
  }));
}
