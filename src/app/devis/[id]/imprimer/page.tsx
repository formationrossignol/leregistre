import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ligneTotal } from "@/lib/money";
import { SignaturePad } from "../signature-pad";
import { PrintButton } from "@/components/print-button";
import { Money } from "@/components/money";
import { StampBadge } from "@/components/stamp-badge";
import { DEVIS_STATUT_TONE } from "@/lib/statuts";
import { montantEnLettres, amountInWords } from "@/lib/nombre-lettres";
import { DOCUMENT_LABELS, DOCUMENT_LOCALE, devisStatutLabel } from "@/lib/i18n-document";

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
  const t = DOCUMENT_LABELS[devis.langue];
  const locale = DOCUMENT_LOCALE[devis.langue];

  return (
    <div className="min-h-screen bg-background py-10 print:min-h-0 print:bg-white print:py-0">
      <div className="print:hidden mb-4 max-w-2xl mx-auto px-4">
        <PrintButton />
      </div>

      <div className="paper max-w-2xl mx-auto space-y-7 rounded-lg border border-border bg-card p-10 text-card-foreground print:shadow-none print:rounded-none print:border-0 print:p-0 print:max-w-none">
        <header className="flex justify-between items-start gap-6 pb-5 border-b divider-dashed">
          <div className="flex items-start gap-3.5">
            {entreprise?.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={entreprise.logoUrl}
                alt=""
                className="h-11 w-11 shrink-0 rounded-md border border-border object-contain p-1"
              />
            )}
            <div>
              <div className="font-serif text-xl">{entreprise?.nom}</div>
              <div className="mt-1 w-8 border-t border-rule-strong" />
              <div className="mt-2 space-y-0.5 text-sm text-ink-soft">
                {entreprise?.adresse && <div className="whitespace-pre-line">{entreprise.adresse}</div>}
                {entreprise?.siret && <div>SIRET : {entreprise.siret}</div>}
                {entreprise?.email && <div>{entreprise.email}</div>}
                {entreprise?.telephone && <div>{entreprise.telephone}</div>}
              </div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-ink-faint">
              {t.devisTitle}
            </div>
            <div className="mt-1 font-serif italic text-2xl">{devis.numero}</div>
            <div className="mt-2 space-y-0.5 text-sm text-ink-soft">
              <div>{t.dateLabel} : {devis.date.toLocaleDateString(locale)}</div>
              {devis.dateValidite && (
                <div>{t.validiteLabel} : {devis.dateValidite.toLocaleDateString(locale)}</div>
              )}
            </div>
            <div className="mt-2.5 flex justify-end">
              <StampBadge tone={DEVIS_STATUT_TONE[devis.statut]} seed={devis.id}>
                {devisStatutLabel(devis.langue, devis.statut)}
              </StampBadge>
            </div>
          </div>
        </header>

        <div>
          <div className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-ink-faint mb-1">
            {t.adresseA}
          </div>
          <div className="font-medium">{nomClient}</div>
          {devis.client.adresse && (
            <div className="text-sm text-ink-soft whitespace-pre-line">{devis.client.adresse}</div>
          )}
          {devis.client.siret && <div className="text-sm text-ink-soft">SIRET : {devis.client.siret}</div>}
        </div>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-b-2 border-rule-strong text-left">
              <th className="py-2 text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                {t.designation}
              </th>
              <th className="py-2 text-right text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                {t.qte}
              </th>
              <th className="py-2 text-right text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                {t.prixUnitaire}
              </th>
              <th className="py-2 text-right text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                {t.remise}
              </th>
              <th className="py-2 text-right text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                {t.total}
              </th>
            </tr>
          </thead>
          <tbody>
            {devis.lignes.map((l) => (
              <tr key={l.id} className="border-b divider-dashed">
                <td className="py-2.5">{l.designation}</td>
                <td className="py-2.5 text-right font-mono tabular-nums">{Number(l.quantite)}</td>
                <td className="py-2.5 text-right"><Money value={l.prixUnitaire} /></td>
                <td className="py-2.5 text-right font-mono tabular-nums text-ink-soft">
                  {Number(l.remise) > 0 ? `${Number(l.remise)}%` : "–"}
                </td>
                <td className="py-2.5 text-right">
                  <Money
                    value={ligneTotal(Number(l.quantite), Number(l.prixUnitaire), Number(l.remise))}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end">
          <div className="w-full max-w-56 flex justify-between items-baseline border-t-[3px] border-double border-rule-strong pt-2">
            <span className="font-serif italic text-lg">{t.total}</span>
            <Money value={total} className="text-xl font-semibold text-primary" />
          </div>
        </div>

        {total > 0 && (
          <div className="text-right font-serif text-sm italic text-ink-soft">
            {t.arreteDevis} {devis.langue === "EN" ? amountInWords(total) : montantEnLettres(total)}.
          </div>
        )}

        {devis.notes && (
          <div className="text-sm text-ink-soft whitespace-pre-line border-t border-border pt-4">
            {devis.notes}
          </div>
        )}

        {entreprise?.tvaApplicable === false && (
          <p className="text-xs text-ink-faint">TVA non applicable, art. 293 B du CGI</p>
        )}

        {devis.signatureUrl ? (
          <div>
            <div className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-ink-faint mb-1.5">
              {t.signeLe} {devis.signeAt?.toLocaleDateString(locale)}
            </div>
            <div className="inline-block rounded-md border border-dashed border-rule-strong bg-muted/40 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={devis.signatureUrl} alt="Signature du client" className="h-24" />
            </div>
          </div>
        ) : (
          <SignaturePad devisId={devis.id} />
        )}
      </div>
    </div>
  );
}
