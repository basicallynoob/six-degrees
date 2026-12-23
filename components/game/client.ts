"use client";

import { useEffect, useRef, useState } from "react";
import type { RarityTier, RoundResult } from "@/lib/types";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public body: Record<string, unknown>,
  ) {
    super(message);
  }
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(body.error ?? "Request failed", response.status, body);
  }
  return body as T;
}

export function useNow(intervalMs = 250) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function useCountUp(target: number, durationMs = 1400, delayMs = 0) {
  const [value, setValue] = useState(0);
  const frame = useRef<number | null>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    let start: number | null = null;
    const tick = (t: number) => {
      start ??= t + delayMs;
      const progress = Math.min(1, Math.max(0, (t - start) / durationMs));
      setValue(target * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [target, durationMs, delayMs]);
  return value;
}

export function formatDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

export const TIER_STYLES: Record<RarityTier, string> = {
  Legendary: "text-accent-foreground bg-accent glow-accent",
  Epic: "text-accent border border-accent/60 bg-accent/10",
  Rare: "text-primary-foreground bg-primary glow-primary",
  Uncommon: "text-primary border border-primary/50 bg-primary/10",
  Common: "text-muted-foreground border border-border bg-muted",
};

const TIER_GLYPH: Record<RarityTier, string> = {
  Legendary: "L",
  Epic: "E",
  Rare: "R",
  Uncommon: "U",
  Common: "C",
};

export function buildShareText(opts: {
  number: number;
  results: RoundResult[];
  maxScore: number;
  streak: number;
  url: string;
}) {
  const score = opts.results.reduce((s, r) => s + r.points, 0);
  const row = opts.results
    .map((r) => (r.valid && r.rarity ? `[${TIER_GLYPH[r.rarity.tier]}]` : "[x]"))
    .join(" ");
  const tiers = opts.results
    .map((r) => (r.valid && r.rarity ? r.rarity.tier : r.status === "timeout" ? "Timeout" : "Miss"))
    .join(" / ");
  return [
    `Six Degrees of Obscurity #${opts.number}`,
    `${row}  ${score}/${opts.maxScore}`,
    tiers,
    opts.streak > 0 ? `Streak: ${opts.streak} day${opts.streak === 1 ? "" : "s"}` : null,
    opts.url,
  ]
    .filter(Boolean)
    .join("\n");
}
