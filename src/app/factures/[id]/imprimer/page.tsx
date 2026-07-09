import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ligneTotal, ligneTva } from "@/lib/money";
import { PrintButton } from "@/components/print-button";
import { Money } from "@/components/money";

export default async function ImprimerFacturePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [facture, entreprise] = await Promise.all([
    db.facture.findUnique({
      where: { id },
      include: { client: true, lignes: { orderBy: { ordre: "asc" } } },
    }),
    db.entreprise.findFirst(),
  ]);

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
  const nomClient =
    facture.client.societe || `${facture.client.prenom ?? ""} ${facture.client.nom}`.trim();

  return (
    <div className="min-h-screen bg-neutral-200 py-8 print:min-h-0 print:bg-white print:py-0 dark:bg-neutral-800">
      <div className="print:hidden mb-4 max-w-2xl mx-auto px-4">
        <PrintButton />
      </div>

      <div className="max-w-2xl mx-auto space-y-6 bg-white text-[#2b2420] rounded-lg shadow-md p-8 print:shadow-none print:rounded-none print:p-0 print:max-w-none">
      <header className="flex justify-between items-start border-b pb-4">
        <div>
          <div className="font-serif text-lg">{entreprise?.nom}</div>
          {entreprise?.adresse && (
            <div className="text-sm whitespace-pre-line">{entreprise.adresse}</div>
          )}
          {entreprise?.siret && <div className="text-sm">SIRET : {entreprise.siret}</div>}
          {entreprise?.email && <div className="text-sm">{entreprise.email}</div>}
          {entreprise?.telephone && <div className="text-sm">{entreprise.telephone}</div>}
        </div>
        <div className="text-right">
          <div className="text-xl font-serif italic">FACTURE {facture.numero}</div>
          <div className="text-sm">Date : {facture.date.toLocaleDateString("fr-FR")}</div>
          {facture.echeance && (
            <div className="text-sm">
              Échéance : {facture.echeance.toLocaleDateString("fr-FR")}
            </div>
          )}
        </div>
      </header>

      <div>
        <div className="text-sm text-muted-foreground mb-1">Client</div>
        <div className="font-medium">{nomClient}</div>
        {facture.client.adresse && (
          <div className="text-sm whitespace-pre-line">{facture.client.adresse}</div>
        )}
        {facture.client.siret && (
          <div className="text-sm">SIRET : {facture.client.siret}</div>
        )}
      </div>

      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left">
            <th className="py-2">Désignation</th>
            <th className="py-2 text-right">Qté</th>
            <th className="py-2 text-right">P.U. HT</th>
            <th className="py-2 text-right">Remise</th>
            {totalTVA > 0 && <th className="py-2 text-right">TVA</th>}
            <th className="py-2 text-right">Total HT</th>
          </tr>
        </thead>
        <tbody>
          {facture.lignes.map((l) => (
            <tr key={l.id} className="border-b divider-dashed">
              <td className="py-2">{l.designation}</td>
              <td className="py-2 text-right">{Number(l.quantite)}</td>
              <td className="py-2 text-right"><Money value={l.prixUnitaire} /></td>
              <td className="py-2 text-right">
                {Number(l.remise) > 0 ? `${Number(l.remise)}%` : "—"}
              </td>
              {totalTVA > 0 && (
                <td className="py-2 text-right">
                  {Number(l.tauxTva) > 0 ? `${Number(l.tauxTva)}%` : "—"}
                </td>
              )}
              <td className="py-2 text-right">
                <Money
                  value={ligneTotal(Number(l.quantite), Number(l.prixUnitaire), Number(l.remise))}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="space-y-1">
        <div className="flex justify-end gap-4 text-sm">
          <span className="text-muted-foreground">Total HT</span>
          <Money value={totalHT} />
        </div>
        {totalTVA > 0 ? (
          <div className="flex justify-end gap-4 text-sm">
            <span className="text-muted-foreground">TVA</span>
            <Money value={totalTVA} />
          </div>
        ) : (
          facture.mentionTva && (
            <div className="flex justify-end text-xs text-muted-foreground">
              {facture.mentionTva}
            </div>
          )
        )}
        <div className="flex justify-end items-baseline gap-4 text-lg">
          <span className="font-serif">Total TTC</span>
          <Money value={totalTTC} className="font-semibold text-xl" />
        </div>
      </div>

      <div className="border-t pt-3 space-y-1 text-xs text-muted-foreground">
        {facture.modePaiement && <div>Mode de règlement : {facture.modePaiement}</div>}
        {facture.penalitesRetard && <div>{facture.penalitesRetard}</div>}
        {facture.indemniteForfaitaire && (
          <div>
            Indemnité forfaitaire pour frais de recouvrement en cas de retard de paiement :
            40 €.
          </div>
        )}
        {entreprise?.mentionsLegales && <div>{entreprise.mentionsLegales}</div>}
      </div>
      </div>
    </div>
  );
}
