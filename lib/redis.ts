import { Redis } from "@upstash/redis";

export class StorageNotConfiguredError extends Error {
  constructor() {
    super(
      "Upstash Redis is not configured. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (or KV_REST_API_URL and KV_REST_API_TOKEN).",
    );
    this.name = "StorageNotConfiguredError";
  }
}

let client: Redis | null = null;

export function getRedis(): Redis {
  if (client) return client;
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw new StorageNotConfiguredError();
  client = new Redis({ url, token });
  return client;
}

const NS = "sdo";

export const keys = {
  puzzle: (pid: string) => `${NS}:puzzle:${pid}`,
  genLock: (pid: string) => `${NS}:genlock:${pid}`,
  recentEndpoints: () => `${NS}:recent-endpoints`,
  seedCounts: (pid: string, r: number) => `${NS}:seed:${pid}:${r}`,
  seedTotal: (pid: string, r: number) => `${NS}:seedtotal:${pid}:${r}`,
  realCounts: (pid: string, r: number) => `${NS}:real:${pid}:${r}`,
  realTotal: (pid: string, r: number) => `${NS}:realtotal:${pid}:${r}`,
  labels: (pid: string, r: number) => `${NS}:labels:${pid}:${r}`,
  invalid: (pid: string, r: number) => `${NS}:invalid:${pid}:${r}`,
  results: (pid: string, player: string) => `${NS}:results:${pid}:${player}`,
  roundStart: (pid: string, player: string, r: number) =>
    `${NS}:start:${pid}:${player}:${r}`,
  firstAttempt: (pid: string, player: string, r: number) =>
    `${NS}:attempt:${pid}:${player}:${r}`,
  submitLock: (pid: string, player: string, r: number) =>
    `${NS}:lock:${pid}:${player}:${r}`,
  stats: (player: string) => `${NS}:stats:${player}`,
  history: (player: string) => `${NS}:history:${player}`,
};

export const DAY_KEY_TTL_SECONDS = 60 * 60 * 24 * 8;
