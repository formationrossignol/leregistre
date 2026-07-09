import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ligneTotal } from "@/lib/money";
import { SignaturePad } from "../signature-pad";
import { PrintButton } from "@/components/print-button";
import { Money } from "@/components/money";

export default async function ImprimerDevisPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [devis, entreprise] = await Promise.all([
    db.devis.findUnique({
      where: { id },
      include: { client: true, lignes: { orderBy: { ordre: "asc" } } },
    }),
    db.entreprise.findFirst(),
  ]);

  if (!devis) notFound();

  const total = devis.lignes.reduce(
    (s, l) => s + ligneTotal(Number(l.quantite), Number(l.prixUnitaire), Number(l.remise)),
    0
  );
  const nomClient =
    devis.client.societe || `${devis.client.prenom ?? ""} ${devis.client.nom}`.trim();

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
          <div className="text-xl font-serif italic">DEVIS {devis.numero}</div>
          <div className="text-sm">Date : {devis.date.toLocaleDateString("fr-FR")}</div>
          {devis.dateValidite && (
            <div className="text-sm">
              Valable jusqu&apos;au : {devis.dateValidite.toLocaleDateString("fr-FR")}
            </div>
          )}
        </div>
      </header>

      <div>
        <div className="text-sm text-muted-foreground mb-1">Client</div>
        <div className="font-medium">{nomClient}</div>
        {devis.client.adresse && (
          <div className="text-sm whitespace-pre-line">{devis.client.adresse}</div>
        )}
        {devis.client.siret && <div className="text-sm">SIRET : {devis.client.siret}</div>}
      </div>

      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left">
            <th className="py-2">Désignation</th>
            <th className="py-2 text-right">Qté</th>
            <th className="py-2 text-right">P.U.</th>
            <th className="py-2 text-right">Remise</th>
            <th className="py-2 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {devis.lignes.map((l) => (
            <tr key={l.id} className="border-b divider-dashed">
              <td className="py-2">{l.designation}</td>
              <td className="py-2 text-right">{Number(l.quantite)}</td>
              <td className="py-2 text-right"><Money value={l.prixUnitaire} /></td>
              <td className="py-2 text-right">
                {Number(l.remise) > 0 ? `${Number(l.remise)}%` : "—"}
              </td>
              <td className="py-2 text-right">
                <Money
                  value={ligneTotal(Number(l.quantite), Number(l.prixUnitaire), Number(l.remise))}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex justify-end items-baseline gap-2 text-lg">
        <span className="font-serif">Total</span>
        <Money value={total} className="font-semibold text-xl" />
      </div>

      {devis.notes && (
        <div className="text-sm whitespace-pre-line border-t pt-3">{devis.notes}</div>
      )}

      {entreprise?.tvaApplicable === false && (
        <p className="text-xs text-muted-foreground">
          TVA non applicable, art. 293 B du CGI
        </p>
      )}

      {devis.signatureUrl ? (
        <div>
          <div className="text-sm text-muted-foreground mb-1">
            Signé le {devis.signeAt?.toLocaleDateString("fr-FR")}
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={devis.signatureUrl} alt="Signature du client" className="h-24" />
        </div>
      ) : (
        <SignaturePad devisId={devis.id} />
      )}
      </div>
    </div>
  );
}
