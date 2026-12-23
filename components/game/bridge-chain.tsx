import type { ReactNode } from "react";

type NodeTone = "endpoint" | "bridge" | "valid" | "invalid" | "pending";

function ChainNode({
  label,
  title,
  hint,
  tone,
}: {
  label: string;
  title: ReactNode;
  hint?: string;
  tone: NodeTone;
}) {
  const toneClass = {
    endpoint: "border-border bg-card",
    bridge: "border-dashed border-primary/50 bg-primary/5",
    pending: "border-primary/60 bg-primary/5",
    valid: "border-primary bg-primary/10 glow-primary",
    invalid: "border-destructive/70 bg-destructive/10",
  }[tone];
  return (
    <div
      className={`flex min-w-0 flex-1 flex-col gap-1 rounded-lg border px-4 py-4 sm:px-5 sm:py-5 ${toneClass}`}
    >
      <span className="font-display text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </span>
      <span className="font-display text-xl font-semibold leading-tight text-balance break-words sm:text-2xl">
        {title}
      </span>
      {hint ? <span className="text-sm text-muted-foreground">{hint}</span> : null}
    </div>
  );
}

function Link({ state }: { state: "idle" | "live" | "broken" }) {
  return (
    <div
      aria-hidden="true"
      className="flex h-8 w-full items-center justify-center sm:h-auto sm:w-10"
    >
      <span
        className={`block h-full w-0.5 sm:h-0.5 sm:w-full ${
          state === "live"
            ? "bridge-line animate-current"
            : state === "broken"
              ? "bg-destructive/60"
              : "bg-border"
        }`}
      />
    </div>
  );
}

export function BridgeChain({
  start,
  startHint,
  end,
  endHint,
  bridge,
  state,
}: {
  start: string;
  startHint: string;
  end: string;
  endHint: string;
  bridge: ReactNode;
  state: "playing" | "judging" | "valid" | "invalid";
}) {
  const link =
    state === "valid" || state === "judging"
      ? "live"
      : state === "invalid"
        ? "broken"
        : "idle";
  const tone: NodeTone =
    state === "valid"
      ? "valid"
      : state === "invalid"
        ? "invalid"
        : state === "judging"
          ? "pending"
          : "bridge";
  return (
    <div className="flex flex-col items-stretch sm:flex-row sm:items-center">
      <ChainNode label="Start" title={start} hint={startHint} tone="endpoint" />
      <Link state={link} />
      <ChainNode label="Your bridge" title={bridge} tone={tone} />
      <Link state={link} />
      <ChainNode label="Destination" title={end} hint={endHint} tone="endpoint" />
    </div>
  );
}
