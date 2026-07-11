import Link from "next/link";
import { Plus, Pencil } from "lucide-react";
import { db } from "@/lib/db";
import {
  archiveProduit,
  unarchiveProduit,
  dupliquerProduit,
  renommerProduit,
} from "@/lib/actions/produits";
import { getEntreprise } from "@/lib/actions/entreprise";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Money } from "@/components/money";
import { SearchBar } from "@/components/search-bar";
import { PaginationBar, PAGE_SIZE } from "@/components/pagination-bar";
import { RowMenu } from "@/components/row-menu";
import { ViewToggle } from "@/components/view-toggle";
import { getView } from "@/lib/view";
import { SortMenu } from "@/components/sort-menu";
import { parseSort } from "@/lib/sort";

const SORT_OPTIONS = [
  { value: "recent", label: "Plus récents" },
  { value: "nom", label: "Nom (A→Z)" },
  { value: "prix-asc", label: "Prix croissant" },
  { value: "prix-desc", label: "Prix décroissant" },
] as const;
const SORT_VALUES = SORT_OPTIONS.map((o) => o.value);

const ORDER_BY: Record<
  (typeof SORT_VALUES)[number],
  { createdAt?: "desc"; nom?: "asc"; prix?: "asc" | "desc" }
> = {
  recent: { createdAt: "desc" },
  nom: { nom: "asc" },
  "prix-asc": { prix: "asc" },
  "prix-desc": { prix: "desc" },
};

export default async function ProduitsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; view?: string; sort?: string }>;
}) {
  const { q, page: pageParam, view: viewParam, sort: sortParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const view = getView(viewParam);
  const sort = parseSort(sortParam, SORT_VALUES, "recent");

  const where = q
    ? {
        OR: [
          { nom: { contains: q, mode: "insensitive" as const } },
          { reference: { contains: q, mode: "insensitive" as const } },
          { categorie: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [total, produits, entreprise] = await Promise.all([
    db.produit.count({ where }),
    db.produit.findMany({
      where,
      orderBy: ORDER_BY[sort],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    getEntreprise(),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function buildHref(p: number) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (viewParam) params.set("view", viewParam);
    if (sortParam) params.set("sort", sortParam);
    params.set("page", String(p));
    return `/produits?${params.toString()}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 border-b border-border pb-5">
        <div className="flex items-center gap-3">
          {entreprise.logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={entreprise.logoUrl}
              alt=""
              className="h-9 w-9 shrink-0 rounded-md border border-border bg-card object-contain p-1"
            />
          )}
          <div>
            <div className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">
              {total} article{total > 1 ? "s" : ""}
            </div>
            <h1 className="text-3xl">Produits & prestations</h1>
          </div>
        </div>
        <Button asChild>
          <Link href="/produits/nouveau">
            <Plus className="size-4" />
            Nouveau
          </Link>
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex-1 min-w-48">
          <SearchBar placeholder="Rechercher un produit, une référence…" />
        </div>
        <SortMenu options={SORT_OPTIONS as unknown as { value: string; label: string }[]} defaultSort="recent" />
        <ViewToggle defaultView="bloc" />
      </div>

      {produits.length === 0 ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">
          Aucun produit pour l&apos;instant.
        </Card>
      ) : view === "liste" ? (
        <div className="space-y-2">
          {produits.map((p) => (
            <Card key={p.id} className={`p-4 flex items-center justify-between ${p.archive ? "opacity-60" : ""}`}>
              <Link href={`/produits/${p.id}/modifier`} className="min-w-0 flex-1">
                <div className="font-medium truncate">{p.nom}</div>
                <div className="text-xs text-muted-foreground truncate">
                  {p.reference && `Réf. ${p.reference}`}
                  {p.categorie && ` · ${p.categorie}`}
                </div>
              </Link>
              <div className="flex items-center gap-3 shrink-0">
                <Money value={p.prix} className="font-medium" />
                <RowMenu
                  onDuplicate={dupliquerProduit.bind(null, p.id)}
                  onTrash={
                    p.archive
                      ? unarchiveProduit.bind(null, p.id)
                      : archiveProduit.bind(null, p.id)
                  }
                  trashLabel={p.archive ? "Restaurer" : "Mettre à la corbeille"}
                  trashDestructive={!p.archive}
                  onRename={renommerProduit.bind(null, p.id)}
                  renameCurrentValue={p.nom}
                />
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {produits.map((p) => (
            <Card key={p.id} className={`p-4 ${p.archive ? "opacity-60" : ""}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-medium truncate">{p.nom}</div>
                  {p.reference && (
                    <div className="text-xs text-muted-foreground">
                      Réf. {p.reference}
                    </div>
                  )}
                  {p.categorie && (
                    <Badge variant="secondary" className="mt-1">
                      {p.categorie}
                    </Badge>
                  )}
                </div>
                <div className="flex items-start gap-1 shrink-0">
                  <div className="text-right">
                    <Money value={p.prix} className="font-medium" />
                    {p.unite && (
                      <div className="text-xs text-muted-foreground">/ {p.unite}</div>
                    )}
                  </div>
                  <RowMenu
                    onDuplicate={dupliquerProduit.bind(null, p.id)}
                    onTrash={
                      p.archive
                        ? unarchiveProduit.bind(null, p.id)
                        : archiveProduit.bind(null, p.id)
                    }
                    trashLabel={p.archive ? "Restaurer" : "Mettre à la corbeille"}
                    trashDestructive={!p.archive}
                    onRename={renommerProduit.bind(null, p.id)}
                    renameCurrentValue={p.nom}
                  />
                </div>
              </div>
              {p.description && (
                <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                  {p.description}
                </p>
              )}
              <div className="mt-3">
                <Button asChild size="sm" variant="outline">
                  <Link href={`/produits/${p.id}/modifier`}>
                    <Pencil className="size-3.5" />
                    Modifier
                  </Link>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <PaginationBar page={page} totalPages={totalPages} buildHref={buildHref} />
    </div>
  );
}
