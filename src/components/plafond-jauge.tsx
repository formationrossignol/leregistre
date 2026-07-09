import { formatEUR } from "@/lib/money";
import { cn } from "@/lib/utils";

function fillTone(taux: number) {
  if (taux >= 90) return "bg-destructive";
  if (taux >= 70) return "bg-primary";
  return "bg-secondary";
}

export function PlafondJauge({
  taux,
  realise,
  max,
  compact = false,
  className,
}: {
  taux: number;
  realise: number;
  max: number;
  compact?: boolean;
  className?: string;
}) {
  const pct = Math.min(taux, 100);
  const ticks = Array.from({ length: 21 }, (_, i) => i * 5);

  return (
    <div className={cn("w-full", className)}>
      <div
        className={cn(
          "relative overflow-hidden rounded-sm border border-border bg-muted",
          compact ? "h-1.5" : "h-3"
        )}
        role="progressbar"
        aria-valuenow={Math.round(taux)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${Math.round(taux)} % du plafond atteint`}
      >
        <div
          className={cn("h-full border-r border-foreground/70 transition-all", fillTone(taux))}
          style={{ width: `${pct}%` }}
        />
      </div>
      {!compact && (
        <div className="mt-1 flex justify-between" aria-hidden="true">
          {ticks.map((t) => (
            <span
              key={t}
              className={cn(
                "w-px bg-rule-strong",
                t % 25 === 0 ? "h-2" : "h-1.5"
              )}
            />
          ))}
        </div>
      )}
      <div className={cn("mt-1.5 flex justify-between font-mono text-ink-soft", compact ? "text-[0.7rem]" : "text-xs")}>
        <span>{formatEUR(realise)} réalisés</span>
        <span className="text-ink-faint">plafond {formatEUR(max)}</span>
      </div>
    </div>
  );
}
