"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FileText,
  Receipt,
  Package,
  Settings,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type NavCounts = {
  clients?: number;
  devis?: number;
  factures?: number;
};

const NAV_ITEMS = [
  { href: "/", label: "Accueil", icon: LayoutDashboard, countKey: undefined },
  { href: "/clients", label: "Clients", icon: Users, countKey: "clients" as const },
  { href: "/devis", label: "Devis", icon: FileText, countKey: "devis" as const },
  { href: "/factures", label: "Factures", icon: Receipt, countKey: "factures" as const },
  { href: "/produits", label: "Produits", icon: Package, countKey: undefined },
  { href: "/parametres", label: "Réglages", icon: Settings, countKey: undefined },
];

const SIDEBAR_EXTRA_ITEMS = [
  { href: "/corbeille", label: "Corbeille", icon: Trash2 },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed bottom-0 inset-x-0 z-50 flex border-t bg-card md:hidden print:hidden">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px]",
              active ? "text-primary" : "text-muted-foreground"
            )}
          >
            <Icon className="size-5" strokeWidth={active ? 2.5 : 2} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Sidebar({ counts = {}, logoUrl }: { counts?: NavCounts; logoUrl?: string | null }) {
  const pathname = usePathname();
  return (
    <aside className="hidden md:flex md:w-60 md:flex-col md:h-screen md:sticky md:top-0 md:shrink-0 md:border-r md:border-sidebar-border md:bg-sidebar print:hidden">
      <div className="px-4 pt-7 pb-5 mx-3 border-b border-sidebar-border">
        <div className="flex items-center gap-2.5">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt=""
              className="size-7 shrink-0 rounded-full border border-primary/40 bg-gold-wash object-contain p-0.5"
            />
          ) : (
            <div className="flex size-7 shrink-0 items-center justify-center rounded-full border border-primary/40 bg-gold-wash font-serif text-sm italic text-gold-dark">
              R
            </div>
          )}
          <div className="font-serif italic text-xl text-sidebar-foreground">Le Registre</div>
        </div>
        <div className="mt-2.5 w-9 border-t border-rule-strong" />
        <div className="mt-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-ink-faint">
          Exercice {new Date().getFullYear()}
        </div>
      </div>
      <nav className="flex flex-col gap-0.5 px-3 mt-4">
        {NAV_ITEMS.map(({ href, label, icon: Icon, countKey }) => {
          const active = isActive(pathname, href);
          const count = countKey ? counts[countKey] : undefined;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "nav-signet flex items-center gap-2.5 rounded-md border border-transparent px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "border-border bg-card text-sidebar-foreground"
                  : "text-sidebar-foreground/65 hover:bg-accent/50 hover:text-sidebar-foreground"
              )}
            >
              <Icon className="size-4 opacity-75 group-data-active:opacity-100" strokeWidth={active ? 2.25 : 1.75} />
              {label}
              {count !== undefined && (
                <span className="ml-auto font-mono text-[0.7rem] text-ink-faint">{count}</span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto mb-3 px-3 pt-3 border-t border-sidebar-border">
        {SIDEBAR_EXTRA_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/50 hover:text-sidebar-foreground/80"
              )}
            >
              <Icon className="size-4" strokeWidth={1.75} />
              {label}
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
