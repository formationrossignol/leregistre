"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { List, LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ViewMode } from "@/lib/view";

export function ViewToggle({ defaultView = "bloc" }: { defaultView?: ViewMode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = (searchParams.get("view") as ViewMode) || defaultView;

  function setView(view: ViewMode) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("view", view);
    router.replace(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="inline-flex rounded-lg border p-0.5">
      <button
        type="button"
        onClick={() => setView("bloc")}
        aria-pressed={current === "bloc"}
        className={cn(
          "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm",
          current === "bloc"
            ? "bg-accent text-accent-foreground"
            : "text-muted-foreground"
        )}
      >
        <LayoutGrid className="size-4" />
      </button>
      <button
        type="button"
        onClick={() => setView("liste")}
        aria-pressed={current === "liste"}
        className={cn(
          "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm",
          current === "liste"
            ? "bg-accent text-accent-foreground"
            : "text-muted-foreground"
        )}
      >
        <List className="size-4" />
      </button>
    </div>
  );
}
