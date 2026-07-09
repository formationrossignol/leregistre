import Link from "next/link";
import { notFound } from "next/navigation";
import { Phone, Mail, Pencil, Archive, ArchiveRestore, Plus } from "lucide-react";
import { db } from "@/lib/db";
import { archiveClient, unarchiveClient } from "@/lib/actions/clients";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StampBadge } from "@/components/stamp-badge";
import { Money } from "@/components/money";
import {
  DEVIS_STATUT_LABEL,
  DEVIS_STATUT_TONE,
  FACTURE_STATUT_LABEL,
  FACTURE_STATUT_TONE,
} from "@/lib/statuts";

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const client = await db.client.findUnique({
    where: { id },
    include: {
      devis: { where: { corbeille: false }, orderBy: { date: "desc" } },
      factures: {
        where: { corbeille: false },
        orderBy: { date: "desc" },
        include: { paiements: true },
      },
    },
  });

  if (!client) notFound();

  const nomComplet = `${client.prenom ?? ""} ${client.nom}`.trim();

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-3xl">
            {client.societe || nomComplet}
          </h1>
          {client.societe && (
            <p className="text-sm text-muted-foreground">{nomComplet}</p>
          )}
          {client.archive && (
            <StampBadge tone="encre" seed={client.id} className="mt-2">
              Archivé
            </StampBadge>
          )}
        </div>
        <div className="flex gap-2 shrink-0">
          {client.telephone && (
            <Button asChild size="icon" variant="outline">
              <a href={`tel:${client.telephone}`}>
                <Phone className="size-4" />
              </a>
            </Button>
          )}
          {client.email && (
            <Button asChild size="icon" variant="outline">
              <a href={`mailto:${client.email}`}>
                <Mail className="size-4" />
              </a>
            </Button>
          )}
          <Button asChild size="icon" variant="outline">
            <Link href={`/clients/${client.id}/modifier`}>
              <Pencil className="size-4" />
            </Link>
          </Button>
          <form
            action={
              client.archive
                ? unarchiveClient.bind(null, client.id)
                : archiveClient.bind(null, client.id)
            }
          >
            <Button size="icon" variant="outline" type="submit">
              {client.archive ? (
                <ArchiveRestore className="size-4" />
              ) : (
                <Archive className="size-4" />
              )}
            </Button>
          </form>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm">
          <Link href={`/devis/nouveau?clientId=${client.id}`}>
            <Plus className="size-4" />
            Devis
          </Link>
        </Button>
        <Button asChild size="sm" variant="secondary">
          <Link href={`/factures/nouveau?clientId=${client.id}`}>
            <Plus className="size-4" />
            Facture
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-serif">Coordonnées</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-1 text-sm sm:grid-cols-2">
          {client.siret && <div>SIRET : {client.siret}</div>}
          {client.tva && <div>TVA : {client.tva}</div>}
          {client.adresse && <div className="sm:col-span-2 whitespace-pre-line">{client.adresse}</div>}
          {client.email && <div>{client.email}</div>}
          {client.telephone && <div>{client.telephone}</div>}
          {client.siteWeb && <div className="sm:col-span-2">{client.siteWeb}</div>}
        </CardContent>
      </Card>

      {client.notes && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-serif">Notes</CardTitle>
          </CardHeader>
          <CardContent className="text-sm whitespace-pre-line">
            {client.notes}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-serif">Devis ({client.devis.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {client.devis.length === 0 && (
            <p className="text-sm text-muted-foreground">Aucun devis.</p>
          )}
          {client.devis.map((d) => (
            <Link
              key={d.id}
              href={`/devis/${d.id}`}
              className="flex items-center justify-between rounded-md border p-3 text-sm hover:bg-accent/40"
            >
              <span>{d.numero}</span>
              <StampBadge tone={DEVIS_STATUT_TONE[d.statut]} seed={d.id}>
                {DEVIS_STATUT_LABEL[d.statut]}
              </StampBadge>
            </Link>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-serif">
            Factures ({client.factures.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {client.factures.length === 0 && (
            <p className="text-sm text-muted-foreground">Aucune facture.</p>
          )}
          {client.factures.map((f) => {
            const paye = f.paiements.reduce((s, p) => s + Number(p.montant), 0);
            return (
              <Link
                key={f.id}
                href={`/factures/${f.id}`}
                className="flex items-center justify-between rounded-md border p-3 text-sm hover:bg-accent/40"
              >
                <span>{f.numero}</span>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">
                    <Money value={paye} /> payé
                  </span>
                  <StampBadge tone={FACTURE_STATUT_TONE[f.statut]} seed={f.id}>
                    {FACTURE_STATUT_LABEL[f.statut]}
                  </StampBadge>
                </div>
              </Link>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
