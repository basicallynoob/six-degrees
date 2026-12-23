import { Ratelimit } from "@upstash/ratelimit";
import type { NextRequest } from "next/server";
import { getRedis } from "./redis";

const limiters = new Map<string, Ratelimit>();

function limiter(name: string, requests: number) {
  let instance = limiters.get(name);
  if (!instance) {
    instance = new Ratelimit({
      redis: getRedis(),
      limiter: Ratelimit.slidingWindow(requests, "1 m"),
      prefix: `sdo:rl:${name}`,
      analytics: false,
    });
    limiters.set(name, instance);
  }
  return instance;
}

export function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return (
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function checkRateLimit(
  request: NextRequest,
  name: "submit" | "start" | "puzzle",
) {
  const budget = { submit: 10, start: 20, puzzle: 60 }[name];
  return limiter(name, budget).limit(clientIp(request));
}
