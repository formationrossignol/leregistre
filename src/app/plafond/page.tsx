import { getEntreprise } from "@/lib/actions/entreprise";
import { getCAAnnee } from "@/lib/ca";
import { PLAFONDS, tauxAtteint, palierAtteint } from "@/lib/plafond";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlafondJauge } from "@/components/plafond-jauge";
import { StampBadge } from "@/components/stamp-badge";
import { Money } from "@/components/money";

const ACTIVITE_LABELS: Record<string, string> = {
  VENTE_MARCHANDISES: "Vente de marchandises",
  PRESTATION_BIC: "Prestations de services (BIC)",
  PRESTATION_BNC: "Prestations de services (BNC)",
};

export default async function PlafondPage() {
  const entreprise = await getEntreprise();
  const annee = new Date().getFullYear();
  const caRealise = await getCAAnnee(annee);
  const plafond = PLAFONDS[entreprise.activiteType];
  const taux = tauxAtteint(caRealise, entreprise.activiteType);
  const palier = palierAtteint(caRealise, entreprise.activiteType);
  const restant = Math.max(plafond - caRealise, 0);

  const joursEcoules = Math.ceil(
    (new Date().getTime() - new Date(annee, 0, 1).getTime()) / (24 * 3600 * 1000)
  );
  const joursTotal = ((annee % 4 === 0 && annee % 100 !== 0) || annee % 400 === 0) ? 366 : 365;
  const projection = joursEcoules > 0 ? (caRealise / joursEcoules) * joursTotal : 0;

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <div className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">
          {ACTIVITE_LABELS[entreprise.activiteType]} · Année {annee}
        </div>
        <h1 className="text-3xl">Plafond micro-entreprise</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between text-base">
            <span>Chiffre d&apos;affaires réalisé</span>
            {palier !== null && (
              <StampBadge tone={palier >= 90 ? "brique" : "ocre"} seed="palier-plafond">
                {palier}% du plafond
              </StampBadge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <PlafondJauge taux={taux} realise={caRealise} max={plafond} />
          <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <div>
              <div className="text-muted-foreground">Plafond annuel</div>
              <Money value={plafond} className="font-medium" />
            </div>
            <div>
              <div className="text-muted-foreground">CA réalisé</div>
              <Money value={caRealise} className="font-medium" />
            </div>
            <div>
              <div className="text-muted-foreground">Restant</div>
              <Money value={restant} className="font-medium" />
            </div>
            <div>
              <div className="text-muted-foreground">Projection fin d&apos;année</div>
              <Money
                value={projection}
                className={`font-medium ${projection > plafond ? "text-destructive" : ""}`}
              />
            </div>
          </div>
          {projection > plafond && (
            <p className="text-sm text-destructive">
              Au rythme actuel, votre CA dépassera le plafond avant la fin de l&apos;année.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-serif">Seuils d&apos;alerte</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {[70, 80, 90, 100].map((seuil) => {
            const atteint = taux >= seuil;
            return (
              <div
                key={seuil}
                className="flex items-center justify-between text-sm border-b divider-dashed pb-2 last:border-0 last:pb-0"
              >
                <span>
                  {seuil}% du plafond (<Money value={(plafond * seuil) / 100} />)
                </span>
                <StampBadge tone={atteint ? (seuil >= 90 ? "brique" : "olive") : "encre"} seed={`seuil-${seuil}`}>
                  {atteint ? "Atteint" : "Non atteint"}
                </StampBadge>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Le CA réalisé correspond aux encaissements effectivement perçus (régime
        micro-entrepreneur = comptabilité de trésorerie), et non aux montants
        facturés.
      </p>
    </div>
  );
}
