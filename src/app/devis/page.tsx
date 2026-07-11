import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { dupliquerDevis, mettreALaCorbeilleDevis } from "@/lib/actions/devis";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StampBadge } from "@/components/stamp-badge";
import { Money } from "@/components/money";
import { SearchBar } from "@/components/search-bar";
import { FilterChips } from "@/components/filter-chips";
import { PaginationBar, PAGE_SIZE } from "@/components/pagination-bar";
import { RowMenu } from "@/components/row-menu";
import { ViewToggle } from "@/components/view-toggle";
import { getView } from "@/lib/view";
import { SortMenu } from "@/components/sort-menu";
import { parseSort } from "@/lib/sort";
import { ligneTotal, formatEUR } from "@/lib/money";
import { DEVIS_STATUT_LABEL, DEVIS_STATUT_TONE } from "@/lib/statuts";

const SORT_OPTIONS = [
  { value: "recent", label: "Plus récents" },
  { value: "ancien", label: "Plus anciens" },
  { value: "numero", label: "Numéro" },
] as const;
const SORT_VALUES = SORT_OPTIONS.map((o) => o.value);

const ORDER_BY: Record<(typeof SORT_VALUES)[number], { date?: "asc" | "desc"; numero?: "desc" }> = {
  recent: { date: "desc" },
  ancien: { date: "asc" },
  numero: { numero: "desc" },
};

const STATUT_FILTRES = [
  { value: "tous", label: "Tous" },
  { value: "ENVOYE", label: "Envoyés" },
  { value: "ACCEPTE", label: "Acceptés" },
  { value: "EXPIRE", label: "Expirés" },
];

export default async function DevisPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; view?: string; sort?: string; statut?: string }>;
}) {
  const { q, page: pageParam, view: viewParam, sort: sortParam, statut } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const view = getView(viewParam, "liste");
  const sort = parseSort(sortParam, SORT_VALUES, "recent");

  const statutValide = STATUT_FILTRES.some((f) => f.value === statut) ? statut : undefined;

  const where = {
    corbeille: false,
    ...(statutValide ? { statut: statutValide as "ENVOYE" | "ACCEPTE" | "EXPIRE" } : {}),
    ...(q
      ? {
          OR: [
            { numero: { contains: q, mode: "insensitive" as const } },
            { client: { nom: { contains: q, mode: "insensitive" as const } } },
            { client: { prenom: { contains: q, mode: "insensitive" as const } } },
            { client: { societe: { contains: q, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  const [total, devis] = await Promise.all([
    db.devis.count({ where }),
    db.devis.findMany({
      where,
      orderBy: ORDER_BY[sort],
      include: { client: true, lignes: true },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function buildHref(p: number) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (viewParam) params.set("view", viewParam);
    if (sortParam) params.set("sort", sortParam);
    if (statut) params.set("statut", statut);
    params.set("page", String(p));
    return `/devis?${params.toString()}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 border-b border-border pb-5">
        <div>
          <div className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">
            {total} devis
          </div>
          <h1 className="text-3xl">Devis</h1>
        </div>
        <Button asChild>
          <Link href="/devis/nouveau">
            <Plus className="size-4" />
            Nouveau
          </Link>
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex-1 min-w-48">
          <SearchBar placeholder="Rechercher un devis, un client…" />
        </div>
        <FilterChips options={STATUT_FILTRES} />
        <SortMenu options={SORT_OPTIONS as unknown as { value: string; label: string }[]} defaultSort="recent" />
        <ViewToggle defaultView="liste" />
      </div>

      {devis.length === 0 ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">
          Aucun devis pour l&apos;instant.
        </Card>
      ) : view === "bloc" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {devis.map((d) => {
            const total = d.lignes.reduce(
              (s, l) => s + ligneTotal(Number(l.quantite), Number(l.prixUnitaire), Number(l.remise)),
              0
            );
            return (
              <Card key={d.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/devis/${d.id}`} className="min-w-0 flex-1">
                    <div className="font-medium">{d.numero}</div>
                    <div className="text-sm text-muted-foreground truncate">
                      {d.client.societe || `${d.client.prenom ?? ""} ${d.client.nom}`.trim()}
                    </div>
                  </Link>
                  <RowMenu
                    onDuplicate={dupliquerDevis.bind(null, d.id)}
                    onTrash={mettreALaCorbeilleDevis.bind(null, d.id)}
                  />
                </div>
                <div className="flex items-center justify-between mt-3">
                  <Money value={total} className="font-medium" />
                  <StampBadge tone={DEVIS_STATUT_TONE[d.statut]} seed={d.id}>
                    {DEVIS_STATUT_LABEL[d.statut]}
                  </StampBadge>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="ruled py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">N°</TableHead>
                <TableHead>Client</TableHead>
                <TableHead className="hidden sm:table-cell">Émis le</TableHead>
                <TableHead className="text-right">Montant</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="pr-6 text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {devis.map((d) => {
                const total = d.lignes.reduce(
                  (s, l) => s + ligneTotal(Number(l.quantite), Number(l.prixUnitaire), Number(l.remise)),
                  0
                );
                return (
                  <TableRow key={d.id}>
                    <TableCell className="pl-6 font-mono text-ink-soft">
                      <Link href={`/devis/${d.id}`}>{d.numero}</Link>
                    </TableCell>
                    <TableCell className="font-medium">
                      <Link href={`/devis/${d.id}`}>
                        {d.client.societe || `${d.client.prenom ?? ""} ${d.client.nom}`.trim()}
                      </Link>
                    </TableCell>
                    <TableCell className="hidden text-xs tracking-wide text-ink-soft uppercase sm:table-cell">
                      {d.date.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                    </TableCell>
                    <TableCell className="text-right font-mono">{formatEUR(total)}</TableCell>
                    <TableCell>
                      <StampBadge tone={DEVIS_STATUT_TONE[d.statut]} seed={d.id}>
                        {DEVIS_STATUT_LABEL[d.statut]}
                      </StampBadge>
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <RowMenu
                        onDuplicate={dupliquerDevis.bind(null, d.id)}
                        onTrash={mettreALaCorbeilleDevis.bind(null, d.id)}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={3} className="pl-6 text-ink-soft">
                  Total de la page
                </TableCell>
                <TableCell className="text-right font-mono text-foreground">
                  {formatEUR(
                    devis.reduce(
                      (sum, d) =>
                        sum +
                        d.lignes.reduce(
                          (s, l) => s + ligneTotal(Number(l.quantite), Number(l.prixUnitaire), Number(l.remise)),
                          0
                        ),
                      0
                    )
                  )}
                </TableCell>
                <TableCell colSpan={2} className="pr-6" />
              </TableRow>
            </TableFooter>
          </Table>
        </Card>
      )}

      <PaginationBar page={page} totalPages={totalPages} buildHref={buildHref} />
    </div>
  );
}
