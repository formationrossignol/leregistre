import Link from "next/link";
import { notFound } from "next/navigation";
import { Printer, Mail, Ban, Archive, ArchiveRestore } from "lucide-react";
import { db } from "@/lib/db";
import {
  annulerFacture,
  mettreALaCorbeilleFacture,
  restaurerFacture,
} from "@/lib/actions/factures";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StampBadge } from "@/components/stamp-badge";
import { Money } from "@/components/money";
import { formatEUR, ligneTotal, ligneTva } from "@/lib/money";
import { FACTURE_STATUT_LABEL, FACTURE_STATUT_TONE } from "@/lib/statuts";
import { PaiementForm } from "./paiement-form";
import { AvoirForm } from "./avoir-form";

const MODE_LABEL: Record<string, string> = {
  VIREMENT: "Virement",
  CARTE: "Carte bancaire",
  CHEQUE: "Chèque",
  ESPECES: "Espèces",
  PRELEVEMENT: "Prélèvement",
  AUTRE: "Autre",
};

export default async function FactureDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const facture = await db.facture.findUnique({
    where: { id },
    include: {
      client: true,
      lignes: { orderBy: { ordre: "asc" } },
      paiements: { orderBy: { date: "desc" } },
      avoirs: { orderBy: { date: "desc" } },
    },
  });

  if (!facture) notFound();

  const totalHT = facture.lignes.reduce(
    (s, l) => s + ligneTotal(Number(l.quantite), Number(l.prixUnitaire), Number(l.remise)),
    0
  );
  const totalTVA = facture.lignes.reduce(
    (s, l) =>
      s +
      ligneTva(Number(l.quantite), Number(l.prixUnitaire), Number(l.remise), Number(l.tauxTva)),
    0
  );
  const totalTTC = totalHT + totalTVA;
  const totalPaye = facture.paiements.reduce((s, p) => s + Number(p.montant), 0);
  const totalAvoirs = facture.avoirs.reduce((s, a) => s + Number(a.montant), 0);
  const restant = totalTTC - totalAvoirs - totalPaye;

  const nomClient =
    facture.client.societe || `${facture.client.prenom ?? ""} ${facture.client.nom}`.trim();
  const mailtoHref = facture.client.email
    ? `mailto:${facture.client.email}?subject=${encodeURIComponent(
        `Facture ${facture.numero}`
      )}&body=${encodeURIComponent(
        `Bonjour,\n\nVeuillez trouver la facture ${facture.numero} d'un montant de ${formatEUR(totalTTC)} (pensez à joindre le PDF via le bouton « PDF / imprimer » avant l'envoi).\n\nCordialement.`
      )}`
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-serif">
            {facture.numero}
            {facture.importee && (
              <span className="ml-2 align-middle text-[0.65rem] font-sans font-semibold uppercase tracking-wider text-ink-faint">
                Importée
              </span>
            )}
          </h1>
          <p className="text-sm text-muted-foreground">
            <Link href={`/clients/${facture.client.id}`} className="hover:underline">
              {nomClient}
            </Link>
          </p>
        </div>
        {facture.annulee ? (
          <StampBadge tone="encre" seed={facture.id}>
            Annulée
          </StampBadge>
        ) : (
          <StampBadge tone={FACTURE_STATUT_TONE[facture.statut]} seed={facture.id}>
            {FACTURE_STATUT_LABEL[facture.statut]}
          </StampBadge>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm" variant="outline">
          <Link href={`/factures/${facture.id}/imprimer`} target="_blank">
            <Printer className="size-4" />
            PDF / imprimer
          </Link>
        </Button>
        {mailtoHref && (
          <Button asChild size="sm" variant="outline">
            <a href={mailtoHref}>
              <Mail className="size-4" />
              Email
            </a>
          </Button>
        )}
        {!facture.annulee && restant > 0.005 && (
          <PaiementForm factureId={facture.id} />
        )}
        {!facture.annulee && <AvoirForm factureId={facture.id} totalRestant={restant} />}
        {!facture.annulee && (
          <form action={annulerFacture.bind(null, facture.id)}>
            <Button size="sm" variant="destructive" type="submit">
              <Ban className="size-4" />
              Annuler
            </Button>
          </form>
        )}
        <form
          action={
            facture.corbeille
              ? restaurerFacture.bind(null, facture.id)
              : mettreALaCorbeilleFacture.bind(null, facture.id)
          }
        >
          <Button size="sm" variant="outline" type="submit">
            {facture.corbeille ? (
              <ArchiveRestore className="size-4" />
            ) : (
              <Archive className="size-4" />
            )}
            {facture.corbeille ? "Restaurer" : "Mettre à la corbeille"}
          </Button>
        </form>
      </div>

      {facture.corbeille && (
        <p className="text-sm text-muted-foreground">
          Cette facture est dans la corbeille — masquée des listes, données conservées.
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-serif">Lignes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {facture.lignes.map((l) => (
            <div
              key={l.id}
              className="flex items-center justify-between text-sm border-b divider-dashed pb-2 last:border-0"
            >
              <div>
                <div>{l.designation}</div>
                <div className="text-xs text-muted-foreground">
                  {Number(l.quantite)} × <Money value={l.prixUnitaire} />
                  {Number(l.remise) > 0 && ` − ${Number(l.remise)}%`}
                  {Number(l.tauxTva) > 0 && ` · TVA ${Number(l.tauxTva)}%`}
                </div>
              </div>
              <Money
                value={ligneTotal(Number(l.quantite), Number(l.prixUnitaire), Number(l.remise))}
                className="font-medium"
              />
            </div>
          ))}
          <div className="space-y-1 pt-2 text-sm">
            <div className="flex justify-end gap-4">
              <span className="text-muted-foreground">Total HT</span>
              <Money value={totalHT} />
            </div>
            {totalTVA > 0 && (
              <div className="flex justify-end gap-4">
                <span className="text-muted-foreground">TVA</span>
                <Money value={totalTVA} />
              </div>
            )}
            <div className="flex justify-end items-baseline gap-4 text-lg">
              <span className="font-serif">Total TTC</span>
              <Money value={totalTTC} className="font-semibold text-xl" />
            </div>
            {(totalPaye > 0 || totalAvoirs > 0) && (
              <div className="flex justify-end gap-4 text-muted-foreground">
                <span>Restant dû</span>
                <Money value={restant} />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-serif">
            Paiements ({facture.paiements.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {facture.paiements.length === 0 && (
            <p className="text-sm text-muted-foreground">Aucun paiement enregistré.</p>
          )}
          {facture.paiements.map((p) => (
            <div key={p.id} className="flex items-center justify-between text-sm border-b divider-dashed pb-2 last:border-0 last:pb-0">
              <span>
                {p.date.toLocaleDateString("fr-FR")} · {MODE_LABEL[p.mode]}
                {p.reference && ` · ${p.reference}`}
              </span>
              <Money value={p.montant} className="font-medium" />
            </div>
          ))}
        </CardContent>
      </Card>

      {facture.avoirs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-serif">Avoirs ({facture.avoirs.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {facture.avoirs.map((a) => (
              <div key={a.id} className="flex items-center justify-between text-sm border-b divider-dashed pb-2 last:border-0 last:pb-0">
                <span>
                  {a.numero} · {a.date.toLocaleDateString("fr-FR")}
                  {a.motif && ` · ${a.motif}`}
                </span>
                <Money value={a.montant} className="font-medium" />
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
