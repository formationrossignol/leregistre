import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ligneTotal, ligneTva } from "@/lib/money";
import { PrintButton } from "@/components/print-button";
import { Money } from "@/components/money";
import { StampBadge } from "@/components/stamp-badge";
import { FACTURE_STATUT_TONE } from "@/lib/statuts";
import { montantEnLettres, amountInWords } from "@/lib/nombre-lettres";
import { DOCUMENT_LABELS, DOCUMENT_LOCALE, factureStatutLabel, modePaiementLabel } from "@/lib/i18n-document";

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
  const t = DOCUMENT_LABELS[facture.langue];
  const locale = DOCUMENT_LOCALE[facture.langue];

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
              {t.factureTitle}
            </div>
            <div className="mt-1 font-serif italic text-2xl">{facture.numero}</div>
            <div className="mt-2 space-y-0.5 text-sm text-ink-soft">
              <div>{t.dateLabel} : {facture.date.toLocaleDateString(locale)}</div>
              {facture.echeance && <div>{t.echeanceLabel} : {facture.echeance.toLocaleDateString(locale)}</div>}
            </div>
            <div className="mt-2.5 flex justify-end">
              <StampBadge tone={facture.annulee ? "encre" : FACTURE_STATUT_TONE[facture.statut]} seed={facture.id}>
                {facture.annulee ? t.annulee : factureStatutLabel(facture.langue, facture.statut)}
              </StampBadge>
            </div>
          </div>
        </header>

        <div>
          <div className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-ink-faint mb-1">
            {t.adresseA}
          </div>
          <div className="font-medium">{nomClient}</div>
          {facture.client.adresse && (
            <div className="text-sm text-ink-soft whitespace-pre-line">{facture.client.adresse}</div>
          )}
          {facture.client.siret && <div className="text-sm text-ink-soft">SIRET : {facture.client.siret}</div>}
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
                {t.prixUnitaireHT}
              </th>
              <th className="py-2 text-right text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                {t.remise}
              </th>
              {totalTVA > 0 && (
                <th className="py-2 text-right text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                  {t.tva}
                </th>
              )}
              <th className="py-2 text-right text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                {t.totalHT}
              </th>
            </tr>
          </thead>
          <tbody>
            {facture.lignes.map((l) => (
              <tr key={l.id} className="border-b divider-dashed">
                <td className="py-2.5">{l.designation}</td>
                <td className="py-2.5 text-right font-mono tabular-nums">{Number(l.quantite)}</td>
                <td className="py-2.5 text-right"><Money value={l.prixUnitaire} /></td>
                <td className="py-2.5 text-right font-mono tabular-nums text-ink-soft">
                  {Number(l.remise) > 0 ? `${Number(l.remise)}%` : "—"}
                </td>
                {totalTVA > 0 && (
                  <td className="py-2.5 text-right font-mono tabular-nums text-ink-soft">
                    {Number(l.tauxTva) > 0 ? `${Number(l.tauxTva)}%` : "—"}
                  </td>
                )}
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
          <div className="w-full max-w-56 space-y-1.5">
            <div className="flex justify-between text-sm">
              <span className="text-ink-soft">{t.totalHT}</span>
              <Money value={totalHT} />
            </div>
            {totalTVA > 0 ? (
              <div className="flex justify-between text-sm">
                <span className="text-ink-soft">{t.tva}</span>
                <Money value={totalTVA} />
              </div>
            ) : (
              facture.mentionTva && (
                <div className="text-right text-xs text-ink-faint">{facture.mentionTva}</div>
              )
            )}
            <div className="flex justify-between items-baseline border-t-[3px] border-double border-rule-strong pt-2">
              <span className="font-serif italic text-lg">{t.totalTTC}</span>
              <Money value={totalTTC} className="text-xl font-semibold text-primary" />
            </div>
          </div>
        </div>

        {totalTTC > 0 && (
          <div className="border-t border-border pt-4 text-right font-serif text-sm italic text-ink-soft">
            {t.arreteFacture} {facture.langue === "EN" ? amountInWords(totalTTC) : montantEnLettres(totalTTC)}.
          </div>
        )}

        {(facture.modePaiement ||
          facture.penalitesRetard ||
          facture.indemniteForfaitaire ||
          entreprise?.mentionsLegales) && (
          <div className="border-t border-border pt-4 space-y-1 text-xs leading-relaxed text-ink-faint">
            {facture.modePaiement && (
              <div>{t.modeReglement} : {modePaiementLabel(facture.langue, facture.modePaiement)}</div>
            )}
            {facture.penalitesRetard && <div>{facture.penalitesRetard}</div>}
            {facture.indemniteForfaitaire && (
              <div>
                Indemnité forfaitaire pour frais de recouvrement en cas de retard de paiement :
                40 €.
              </div>
            )}
            {entreprise?.mentionsLegales && <div>{entreprise.mentionsLegales}</div>}
          </div>
        )}
      </div>
    </div>
  );
}
