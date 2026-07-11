import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, Printer, Mail, Copy, FileCheck2, Archive, ArchiveRestore } from "lucide-react";
import { db } from "@/lib/db";
import {
  changerStatutDevis,
  dupliquerDevis,
  transformerEnFacture,
  mettreALaCorbeilleDevis,
  restaurerDevis,
} from "@/lib/actions/devis";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StampBadge } from "@/components/stamp-badge";
import { Money } from "@/components/money";
import { formatEUR, ligneTotal } from "@/lib/money";
import { DEVIS_STATUT_LABEL, DEVIS_STATUT_TONE } from "@/lib/statuts";

export default async function DevisDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const devis = await db.devis.findUnique({
    where: { id },
    include: {
      client: true,
      lignes: { orderBy: { ordre: "asc" } },
      facture: true,
    },
  });

  if (!devis) notFound();

  const total = devis.lignes.reduce(
    (s, l) => s + ligneTotal(Number(l.quantite), Number(l.prixUnitaire), Number(l.remise)),
    0
  );

  const nomClient =
    devis.client.societe || `${devis.client.prenom ?? ""} ${devis.client.nom}`.trim();
  const mailtoHref = devis.client.email
    ? `mailto:${devis.client.email}?subject=${encodeURIComponent(
        `Devis ${devis.numero}`
      )}&body=${encodeURIComponent(
        `Bonjour,\n\nVeuillez trouver le devis ${devis.numero} d'un montant de ${formatEUR(total)} (pensez à joindre le PDF via le bouton « PDF / imprimer » avant l'envoi).\n\nCordialement.`
      )}`
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-3xl">{devis.numero}</h1>
          <p className="text-sm text-muted-foreground">
            <Link href={`/clients/${devis.client.id}`} className="hover:underline">
              {nomClient}
            </Link>
          </p>
        </div>
        <StampBadge tone={DEVIS_STATUT_TONE[devis.statut]} seed={devis.id}>
          {DEVIS_STATUT_LABEL[devis.statut]}
        </StampBadge>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm" variant="outline">
          <Link href={`/devis/${devis.id}/imprimer`} target="_blank">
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
        <Button asChild size="sm" variant="outline">
          <Link href={`/devis/${devis.id}/modifier`}>
            <Pencil className="size-4" />
            Modifier
          </Link>
        </Button>
        <form action={dupliquerDevis.bind(null, devis.id)}>
          <Button size="sm" variant="outline" type="submit">
            <Copy className="size-4" />
            Dupliquer
          </Button>
        </form>
        {!devis.facture && (
          <form action={transformerEnFacture.bind(null, devis.id)}>
            <Button size="sm" type="submit">
              <FileCheck2 className="size-4" />
              Transformer en facture
            </Button>
          </form>
        )}
        <form
          action={
            devis.corbeille
              ? restaurerDevis.bind(null, devis.id)
              : mettreALaCorbeilleDevis.bind(null, devis.id)
          }
        >
          <Button size="sm" variant="outline" type="submit">
            {devis.corbeille ? (
              <ArchiveRestore className="size-4" />
            ) : (
              <Archive className="size-4" />
            )}
            {devis.corbeille ? "Restaurer" : "Mettre à la corbeille"}
          </Button>
        </form>
      </div>

      {devis.corbeille && (
        <p className="text-sm text-muted-foreground">
          Ce devis est dans la corbeille — masqué de la liste.
        </p>
      )}

      {devis.facture && (
        <Link
          href={`/factures/${devis.facture.id}`}
          className="block text-sm text-primary hover:underline"
        >
          → Facture {devis.facture.numero} générée
        </Link>
      )}

      {devis.statut === "BROUILLON" || devis.statut === "ENVOYE" ? (
        <div className="flex flex-wrap gap-2">
          {devis.statut === "BROUILLON" && (
            <form action={changerStatutDevis.bind(null, devis.id, "ENVOYE")}>
              <Button size="sm" variant="secondary" type="submit">
                Marquer envoyé
              </Button>
            </form>
          )}
          <form action={changerStatutDevis.bind(null, devis.id, "ACCEPTE")}>
            <Button size="sm" variant="secondary" type="submit">
              Marquer accepté
            </Button>
          </form>
          <form action={changerStatutDevis.bind(null, devis.id, "REFUSE")}>
            <Button size="sm" variant="secondary" type="submit">
              Marquer refusé
            </Button>
          </form>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-serif">Lignes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {devis.lignes.map((l) => (
            <div
              key={l.id}
              className="flex items-center justify-between text-sm border-b divider-dashed pb-2 last:border-0"
            >
              <div>
                <div>{l.designation}</div>
                <div className="text-xs text-muted-foreground">
                  {Number(l.quantite)} × <Money value={l.prixUnitaire} />
                  {Number(l.remise) > 0 && ` − ${Number(l.remise)}%`}
                </div>
              </div>
              <Money
                value={ligneTotal(Number(l.quantite), Number(l.prixUnitaire), Number(l.remise))}
                className="font-medium"
              />
            </div>
          ))}
          <div className="flex justify-end items-baseline gap-2 pt-2 text-lg">
            <span className="font-serif">Total</span>
            <Money value={total} className="font-semibold text-xl" />
          </div>
        </CardContent>
      </Card>

      {devis.notes && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-serif">Notes</CardTitle>
          </CardHeader>
          <CardContent className="text-sm whitespace-pre-line">
            {devis.notes}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
