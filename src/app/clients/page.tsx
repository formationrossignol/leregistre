import Link from "next/link";
import { Plus, Building2 } from "lucide-react";
import { db } from "@/lib/db";
import { archiveClient, dupliquerClient, renommerClient } from "@/lib/actions/clients";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SearchBar } from "@/components/search-bar";
import { PaginationBar, PAGE_SIZE } from "@/components/pagination-bar";
import { RowMenu } from "@/components/row-menu";
import { ViewToggle } from "@/components/view-toggle";
import { getView } from "@/lib/view";
import { SortMenu } from "@/components/sort-menu";
import { parseSort } from "@/lib/sort";

const SORT_OPTIONS = [
  { value: "recent", label: "Plus récents" },
  { value: "ancien", label: "Plus anciens" },
  { value: "nom", label: "Nom (A→Z)" },
] as const;
const SORT_VALUES = SORT_OPTIONS.map((o) => o.value);

const ORDER_BY: Record<(typeof SORT_VALUES)[number], { createdAt?: "asc" | "desc"; nom?: "asc" }> = {
  recent: { createdAt: "desc" },
  ancien: { createdAt: "asc" },
  nom: { nom: "asc" },
};

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; view?: string; sort?: string }>;
}) {
  const { q, page: pageParam, view: viewParam, sort: sortParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const view = getView(viewParam);
  const sort = parseSort(sortParam, SORT_VALUES, "recent");

  const where = {
    archive: false,
    ...(q
      ? {
          OR: [
            { nom: { contains: q, mode: "insensitive" as const } },
            { prenom: { contains: q, mode: "insensitive" as const } },
            { societe: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [total, clients] = await Promise.all([
    db.client.count({ where }),
    db.client.findMany({
      where,
      orderBy: ORDER_BY[sort],
      include: { _count: { select: { devis: true, factures: true } } },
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
    params.set("page", String(p));
    return `/clients?${params.toString()}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 border-b border-border pb-5">
        <div>
          <div className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">
            {total} client{total > 1 ? "s" : ""}
          </div>
          <h1 className="text-3xl">Clients</h1>
        </div>
        <Button asChild>
          <Link href="/clients/nouveau">
            <Plus className="size-4" />
            Nouveau
          </Link>
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex-1 min-w-48">
          <SearchBar placeholder="Rechercher un client…" />
        </div>
        <SortMenu options={SORT_OPTIONS as unknown as { value: string; label: string }[]} defaultSort="recent" />
        <ViewToggle defaultView="bloc" />
      </div>

      {clients.length === 0 ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">
          Aucun client pour l&apos;instant.
        </Card>
      ) : view === "liste" ? (
        <div className="space-y-2">
          {clients.map((client) => (
            <Card key={client.id} className="p-4 flex items-center justify-between">
              <Link href={`/clients/${client.id}`} className="min-w-0 flex-1">
                <div className="font-medium truncate">
                  {client.societe || `${client.prenom ?? ""} ${client.nom}`.trim()}
                </div>
                <div className="text-sm text-muted-foreground truncate">
                  {client.societe && `${client.prenom ?? ""} ${client.nom}`.trim() + " · "}
                  {client.email}
                </div>
              </Link>
              <div className="flex items-center gap-3 shrink-0">
                <Badge variant="secondary">{client._count.devis} devis</Badge>
                <Badge variant="secondary">{client._count.factures} factures</Badge>
                <RowMenu
                  onDuplicate={dupliquerClient.bind(null, client.id)}
                  onTrash={archiveClient.bind(null, client.id)}
                  onRename={renommerClient.bind(null, client.id)}
                  renameCurrentValue={client.societe || client.nom}
                />
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {clients.map((client) => (
            <Card key={client.id} className="fiche p-4">
              <div className="flex items-start justify-between gap-2">
                <Link href={`/clients/${client.id}`} className="min-w-0 flex-1">
                  <div className="font-serif text-lg truncate">
                    {client.societe || `${client.prenom ?? ""} ${client.nom}`.trim()}
                  </div>
                  {client.societe && (
                    <div className="text-sm text-muted-foreground truncate">
                      {client.prenom} {client.nom}
                    </div>
                  )}
                  {client.email && (
                    <div className="font-mono text-xs text-ink-faint truncate mt-1.5">
                      {client.email}
                    </div>
                  )}
                </Link>
                <div className="flex items-center gap-1 shrink-0">
                  {client.societe && (
                    <Building2 className="size-4 text-muted-foreground" />
                  )}
                  <RowMenu
                    onDuplicate={dupliquerClient.bind(null, client.id)}
                    onTrash={archiveClient.bind(null, client.id)}
                    onRename={renommerClient.bind(null, client.id)}
                    renameCurrentValue={client.societe || client.nom}
                  />
                </div>
              </div>
              <div className="flex gap-2 mt-3">
                <Badge variant="secondary">{client._count.devis} devis</Badge>
                <Badge variant="secondary">
                  {client._count.factures} facture
                  {client._count.factures > 1 ? "s" : ""}
                </Badge>
              </div>
            </Card>
          ))}
        </div>
      )}

      <PaginationBar page={page} totalPages={totalPages} buildHref={buildHref} />
    </div>
  );
}
