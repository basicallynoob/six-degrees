import { DAY_KEY_TTL_SECONDS, getRedis, keys } from "./redis";
import type { Rarity, RarityTier } from "./types";

const PROVISIONAL_BELOW = 25;

export function tierFor(percent: number): RarityTier {
  if (percent < 0.1) return "Legendary";
  if (percent < 0.3) return "Epic";
  if (percent < 0.8) return "Rare";
  if (percent < 2) return "Uncommon";
  return "Common";
}

export function pointsFor(validityScore: number, percent: number): number {
  const rarityPoints = Math.max(0, 100 - Math.min(100, percent * 8));
  return Math.round(validityScore * 0.3 + rarityPoints * 0.7);
}

/** Labels for every connection already counted, so the judge can merge equivalents. */
export async function knownAnswers(pid: string, round: number, limit = 150) {
  const redis = getRedis();
  const [labels, invalid] = await Promise.all([
    redis.hgetall<Record<string, string>>(keys.labels(pid, round)),
    redis.srandmember<string[]>(keys.invalid(pid, round), 40),
  ]);
  const entries = Object.entries(labels ?? {}).slice(0, limit);
  return {
    labelsByKey: new Map(entries),
    labels: entries.map(([, label]) => String(label)),
    invalid: (invalid ?? []).map(String),
  };
}

export async function recordInvalid(pid: string, round: number, label: string) {
  const redis = getRedis();
  const key = keys.invalid(pid, round);
  await redis.sadd(key, label.slice(0, 80));
  await redis.expire(key, DAY_KEY_TTL_SECONDS);
}

export async function recordValid(
  pid: string,
  round: number,
  answerKey: string,
  label: string,
): Promise<Rarity> {
  const redis = getRedis();
  const pipe = redis.pipeline();
  pipe.hincrby(keys.realCounts(pid, round), answerKey, 1);
  pipe.incr(keys.realTotal(pid, round));
  pipe.hsetnx(keys.labels(pid, round), answerKey, label);
  pipe.hget(keys.seedCounts(pid, round), answerKey);
  pipe.get(keys.seedTotal(pid, round));
  pipe.expire(keys.realCounts(pid, round), DAY_KEY_TTL_SECONDS);
  pipe.expire(keys.realTotal(pid, round), DAY_KEY_TTL_SECONDS);
  const [realCount, realTotal, , seedCount, seedTotal] = (await pipe.exec()) as [
    number,
    number,
    number,
    number | string | null,
    number | string | null,
  ];

  const seed = Number(seedCount ?? 0);
  const total = Number(seedTotal ?? 0) + Number(realTotal);
  const count = seed + Number(realCount);
  const percent = total > 0 ? (count / total) * 100 : 100;

  return {
    percent: Math.round(percent * 100) / 100,
    tier: tierFor(percent),
    playerCount: Number(realCount),
    playerTotal: Number(realTotal),
    seeded: seed > 0,
    provisional: Number(realTotal) < PROVISIONAL_BELOW,
    firstFinder: seed === 0 && Number(realCount) === 1,
  };
}
