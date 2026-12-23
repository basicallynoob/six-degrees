import { BarChart3, Flame } from "lucide-react";

export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`flex items-center ${className}`}>
      <span className="size-2.5 rounded-full border-2 border-foreground" />
      <span className="h-0.5 w-3 bg-primary" />
      <span className="size-2.5 rounded-full bg-primary glow-primary" />
      <span className="h-0.5 w-3 bg-primary" />
      <span className="size-2.5 rounded-full border-2 border-foreground" />
    </span>
  );
}

export function SiteHeader({
  number,
  streak,
  onOpenStats,
}: {
  number?: number;
  streak?: number;
  onOpenStats: () => void;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-border/70 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <a href="/" className="flex items-center gap-3">
          <LogoMark />
          <span className="font-display text-base font-semibold tracking-tight sm:text-lg">
            Six Degrees <span className="text-muted-foreground">of Obscurity</span>
          </span>
        </a>
        <div className="flex items-center gap-2">
          {number ? (
            <span className="hidden rounded-full border border-border px-3 py-1 font-display text-xs text-muted-foreground tabular-nums sm:inline">
              No. {number}
            </span>
          ) : null}
          <span
            className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1 font-display text-sm tabular-nums"
            aria-label={`Current streak: ${streak ?? 0} days`}
          >
            <Flame
              className={`size-4 ${streak ? "text-accent" : "text-muted-foreground"}`}
              aria-hidden="true"
            />
            {streak ?? 0}
          </span>
          <button
            type="button"
            onClick={onOpenStats}
            className="flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <BarChart3 className="size-4" aria-hidden="true" />
            <span className="sr-only">Open stats and history</span>
          </button>
        </div>
      </div>
    </header>
  );
}
