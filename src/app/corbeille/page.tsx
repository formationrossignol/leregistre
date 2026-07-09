import Link from "next/link";
import { ArchiveRestore } from "lucide-react";
import { db } from "@/lib/db";
import { unarchiveClient } from "@/lib/actions/clients";
import { unarchiveProduit } from "@/lib/actions/produits";
import { restaurerDevis } from "@/lib/actions/devis";
import { restaurerFacture } from "@/lib/actions/factures";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Money } from "@/components/money";
import { ligneTotal } from "@/lib/money";

export default async function CorbeillePage() {
  const [clients, produits, devis, factures] = await Promise.all([
    db.client.findMany({ where: { archive: true }, orderBy: { updatedAt: "desc" } }),
    db.produit.findMany({ where: { archive: true }, orderBy: { updatedAt: "desc" } }),
    db.devis.findMany({
      where: { corbeille: true },
      orderBy: { updatedAt: "desc" },
      include: { client: true, lignes: true },
    }),
    db.facture.findMany({
      where: { corbeille: true },
      orderBy: { updatedAt: "desc" },
      include: { client: true, lignes: true },
    }),
  ]);

  const total =
    clients.length + produits.length + devis.length + factures.length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Corbeille</h1>
        <p className="text-sm text-muted-foreground">
          {total} élément{total > 1 ? "s" : ""} — rien n&apos;est supprimé, tout est
          restaurable.
        </p>
      </div>

      {total === 0 && (
        <Card className="p-8 text-center text-sm text-muted-foreground">
          La corbeille est vide.
        </Card>
      )}

      {clients.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-serif">
              Clients ({clients.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {clients.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between text-sm border-b divider-dashed pb-2 last:border-0 last:pb-0"
              >
                <Link href={`/clients/${c.id}`} className="hover:underline">
                  {c.societe || `${c.prenom ?? ""} ${c.nom}`.trim()}
                </Link>
                <form action={unarchiveClient.bind(null, c.id)}>
                  <Button size="sm" variant="outline" type="submit">
                    <ArchiveRestore className="size-3.5" />
                    Restaurer
                  </Button>
                </form>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {produits.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-serif">
              Produits ({produits.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {produits.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between text-sm border-b divider-dashed pb-2 last:border-0 last:pb-0"
              >
                <span>{p.nom}</span>
                <form action={unarchiveProduit.bind(null, p.id)}>
                  <Button size="sm" variant="outline" type="submit">
                    <ArchiveRestore className="size-3.5" />
                    Restaurer
                  </Button>
                </form>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {devis.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-serif">
              Devis ({devis.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {devis.map((d) => {
              const t = d.lignes.reduce(
                (s, l) => s + ligneTotal(Number(l.quantite), Number(l.prixUnitaire), Number(l.remise)),
                0
              );
              return (
                <div
                  key={d.id}
                  className="flex items-center justify-between text-sm border-b divider-dashed pb-2 last:border-0 last:pb-0"
                >
                  <Link href={`/devis/${d.id}`} className="hover:underline">
                    {d.numero} · {d.client.societe || d.client.nom}
                  </Link>
                  <div className="flex items-center gap-3">
                    <Money value={t} className="text-muted-foreground" />
                    <form action={restaurerDevis.bind(null, d.id)}>
                      <Button size="sm" variant="outline" type="submit">
                        <ArchiveRestore className="size-3.5" />
                        Restaurer
                      </Button>
                    </form>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {factures.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-serif">
              Factures ({factures.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {factures.map((f) => {
              const t = f.lignes.reduce(
                (s, l) => s + ligneTotal(Number(l.quantite), Number(l.prixUnitaire), Number(l.remise)),
                0
              );
              return (
                <div
                  key={f.id}
                  className="flex items-center justify-between text-sm border-b divider-dashed pb-2 last:border-0 last:pb-0"
                >
                  <Link href={`/factures/${f.id}`} className="hover:underline">
                    {f.numero} · {f.client.societe || f.client.nom}
                  </Link>
                  <div className="flex items-center gap-3">
                    <Money value={t} className="text-muted-foreground" />
                    <form action={restaurerFacture.bind(null, f.id)}>
                      <Button size="sm" variant="outline" type="submit">
                        <ArchiveRestore className="size-3.5" />
                        Restaurer
                      </Button>
                    </form>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
