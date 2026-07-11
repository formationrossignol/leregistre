import Link from "next/link";
import { Plus, Upload } from "lucide-react";
import { db } from "@/lib/db";
import {
  dupliquerFacture,
  mettreALaCorbeilleFacture,
} from "@/lib/actions/factures";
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
import { FACTURE_STATUT_LABEL, FACTURE_STATUT_TONE } from "@/lib/statuts";

const SORT_OPTIONS = [
  { value: "recent", label: "Plus récentes" },
  { value: "ancien", label: "Plus anciennes" },
  { value: "numero", label: "Numéro" },
] as const;
const SORT_VALUES = SORT_OPTIONS.map((o) => o.value);

const ORDER_BY: Record<(typeof SORT_VALUES)[number], { date?: "asc" | "desc"; numero?: "desc" }> = {
  recent: { date: "desc" },
  ancien: { date: "asc" },
  numero: { numero: "desc" },
};

const STATUT_FILTRES = [
  { value: "tous", label: "Toutes" },
  { value: "PAYE", label: "Payées" },
  { value: "EN_ATTENTE", label: "En attente" },
  { value: "EN_RETARD", label: "En retard" },
];

export default async function FacturesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; view?: string; sort?: string; statut?: string }>;
}) {
  const { q, page: pageParam, view: viewParam, sort: sortParam, statut } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const view = getView(viewParam, "liste");
  const sort = parseSort(sortParam, SORT_VALUES, "recent");

  const statutWhere =
    statut === "PAYE"
      ? { statut: "PAYE" as const }
      : statut === "EN_RETARD"
        ? { statut: "EN_RETARD" as const }
        : statut === "EN_ATTENTE"
          ? { statut: { in: ["NON_PAYE", "PARTIELLEMENT_PAYE"] as ("NON_PAYE" | "PARTIELLEMENT_PAYE")[] } }
          : {};

  const where = {
    corbeille: false,
    ...statutWhere,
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

  const [total, factures] = await Promise.all([
    db.facture.count({ where }),
    db.facture.findMany({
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
    return `/factures?${params.toString()}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 border-b border-border pb-5">
        <div>
          <div className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">
            {total} facture{total > 1 ? "s" : ""}
          </div>
          <h1 className="text-3xl">Factures</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline">
            <Link href="/factures/importer">
              <Upload className="size-4" />
              Importer
            </Link>
          </Button>
          <Button asChild>
            <Link href="/factures/nouveau">
              <Plus className="size-4" />
              Nouvelle
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex-1 min-w-48">
          <SearchBar placeholder="Rechercher une facture, un client…" />
        </div>
        <FilterChips options={STATUT_FILTRES} />
        <SortMenu options={SORT_OPTIONS as unknown as { value: string; label: string }[]} defaultSort="recent" />
        <ViewToggle defaultView="liste" />
      </div>

      {factures.length === 0 ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">
          Aucune facture pour l&apos;instant.
        </Card>
      ) : view === "bloc" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {factures.map((f) => {
            const total = f.lignes.reduce(
              (s, l) => s + ligneTotal(Number(l.quantite), Number(l.prixUnitaire), Number(l.remise)),
              0
            );
            return (
              <Card key={f.id} className={`p-4 ${f.annulee ? "opacity-60" : ""}`}>
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/factures/${f.id}`} className="min-w-0 flex-1">
                    <div className="font-medium">{f.numero}</div>
                    <div className="text-sm text-muted-foreground truncate">
                      {f.client.societe || `${f.client.prenom ?? ""} ${f.client.nom}`.trim()}
                    </div>
                  </Link>
                  <RowMenu
                    onDuplicate={dupliquerFacture.bind(null, f.id)}
                    onTrash={mettreALaCorbeilleFacture.bind(null, f.id)}
                  />
                </div>
                <div className="flex items-center justify-between mt-3">
                  <Money value={total} className="font-medium" />
                  {f.annulee ? (
                    <StampBadge tone="encre" seed={f.id}>
                      Annulée
                    </StampBadge>
                  ) : (
                    <StampBadge tone={FACTURE_STATUT_TONE[f.statut]} seed={f.id}>
                      {FACTURE_STATUT_LABEL[f.statut]}
                    </StampBadge>
                  )}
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
                <TableHead className="hidden sm:table-cell">Émise le</TableHead>
                <TableHead className="text-right">Montant</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="pr-6 text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {factures.map((f) => {
                const total = f.lignes.reduce(
                  (s, l) => s + ligneTotal(Number(l.quantite), Number(l.prixUnitaire), Number(l.remise)),
                  0
                );
                return (
                  <TableRow key={f.id} className={f.annulee ? "opacity-60" : ""}>
                    <TableCell className="pl-6 font-mono text-ink-soft">
                      <Link href={`/factures/${f.id}`}>{f.numero}</Link>
                      {f.importee && (
                        <span className="ml-1.5 text-[0.6rem] font-sans uppercase tracking-wider text-ink-faint">
                          Importée
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">
                      <Link href={`/factures/${f.id}`}>
                        {f.client.societe || `${f.client.prenom ?? ""} ${f.client.nom}`.trim()}
                      </Link>
                    </TableCell>
                    <TableCell className="hidden text-xs tracking-wide text-ink-soft uppercase sm:table-cell">
                      {f.date.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                    </TableCell>
                    <TableCell className="text-right font-mono">{formatEUR(total)}</TableCell>
                    <TableCell>
                      {f.annulee ? (
                        <StampBadge tone="encre" seed={f.id}>
                          Annulée
                        </StampBadge>
                      ) : (
                        <StampBadge tone={FACTURE_STATUT_TONE[f.statut]} seed={f.id}>
                          {FACTURE_STATUT_LABEL[f.statut]}
                        </StampBadge>
                      )}
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <RowMenu
                        onDuplicate={dupliquerFacture.bind(null, f.id)}
                        onTrash={mettreALaCorbeilleFacture.bind(null, f.id)}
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
                    factures.reduce(
                      (sum, f) =>
                        sum +
                        f.lignes.reduce(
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
