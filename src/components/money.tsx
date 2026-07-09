import type { Decimal } from "@/generated/prisma/internal/prismaNamespace";
import { formatEUR } from "@/lib/money";
import { cn } from "@/lib/utils";

export function Money({
  value,
  className,
}: {
  value: Decimal | number | string | null | undefined;
  className?: string;
}) {
  return (
    <span className={cn("font-mono tabular-nums", className)}>
      {formatEUR(value)}
    </span>
  );
}
