import Link from "next/link";
import { db } from "@/lib/db";
import {
  unarchiveClient,
  supprimerDefinitivementClient,
} from "@/lib/actions/clients";
import {
  unarchiveProduit,
  supprimerDefinitivementProduit,
} from "@/lib/actions/produits";
import { restaurerDevis, supprimerDefinitivementDevis } from "@/lib/actions/devis";
import { restaurerFacture, supprimerDefinitivementFacture } from "@/lib/actions/factures";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RowMenu } from "@/components/row-menu";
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
      <div className="border-b border-border pb-5">
        <div className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">
          Documents supprimés
        </div>
        <h1 className="text-3xl">Corbeille</h1>
      </div>

      {total === 0 && (
        <Card>
          <CardContent className="py-13 text-center">
            <div className="mx-auto mb-6 max-w-sm space-y-0">
              <div className="h-8 border-b border-dotted border-rule-strong" />
              <div className="h-8 border-b border-dotted border-rule-strong" />
              <div className="h-8 border-b border-dotted border-rule-strong" />
            </div>
            <p className="font-serif italic text-lg text-ink-soft">
              La corbeille est vide.
            </p>
            <p className="mt-2 text-sm text-ink-faint">
              Les documents supprimés y sont conservés jusqu&apos;à suppression
              définitive.
            </p>
          </CardContent>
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
            {clients.map((c) => {
              const nom = c.societe || `${c.prenom ?? ""} ${c.nom}`.trim();
              return (
                <div
                  key={c.id}
                  className="flex items-center justify-between text-sm border-b divider-dashed pb-2 last:border-0 last:pb-0"
                >
                  <Link href={`/clients/${c.id}`} className="hover:underline">
                    {nom}
                  </Link>
                  <RowMenu
                    onRestore={unarchiveClient.bind(null, c.id)}
                    onDeleteForever={supprimerDefinitivementClient.bind(null, c.id)}
                    deleteForeverLabel={`Le client « ${nom} »`}
                  />
                </div>
              );
            })}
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
                <RowMenu
                  onRestore={unarchiveProduit.bind(null, p.id)}
                  onDeleteForever={supprimerDefinitivementProduit.bind(null, p.id)}
                  deleteForeverLabel={`Le produit « ${p.nom} »`}
                />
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
                    <RowMenu
                      onRestore={restaurerDevis.bind(null, d.id)}
                      onDeleteForever={supprimerDefinitivementDevis.bind(null, d.id)}
                      deleteForeverLabel={`Le devis ${d.numero}`}
                    />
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
                    <RowMenu
                      onRestore={restaurerFacture.bind(null, f.id)}
                      onDeleteForever={supprimerDefinitivementFacture.bind(null, f.id)}
                      deleteForeverLabel={`La facture ${f.numero}`}
                    />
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
