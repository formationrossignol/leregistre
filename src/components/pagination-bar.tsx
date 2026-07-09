import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export const PAGE_SIZE = 10;

export function PaginationBar({
  page,
  totalPages,
  buildHref,
}: {
  page: number;
  totalPages: number;
  buildHref: (page: number) => string;
}) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between text-sm pt-2">
      <Link
        href={buildHref(Math.max(1, page - 1))}
        className={cn(
          "flex items-center gap-1",
          page <= 1 ? "pointer-events-none opacity-40" : "hover:underline"
        )}
      >
        <ChevronLeft className="size-4" />
        Précédent
      </Link>
      <span className="text-muted-foreground">
        Page {page} / {totalPages}
      </span>
      <Link
        href={buildHref(Math.min(totalPages, page + 1))}
        className={cn(
          "flex items-center gap-1",
          page >= totalPages ? "pointer-events-none opacity-40" : "hover:underline"
        )}
      >
        Suivant
        <ChevronRight className="size-4" />
      </Link>
    </div>
  );
}
