import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { getCADashboard, getCAAnnee, getCAParMois, getCAParClient } from "@/lib/ca";
import { getEntreprise } from "@/lib/actions/entreprise";
import { PLAFONDS, tauxAtteint } from "@/lib/plafond";
import { ligneTotal, formatEUR, toNumber } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StampBadge } from "@/components/stamp-badge";
import { Money } from "@/components/money";
import { PlafondJauge } from "@/components/plafond-jauge";
import { CACumuleChart } from "@/components/ca-cumule-chart";
import { CAParClientChart } from "@/components/ca-par-client-chart";
import { DashboardGrid, type DashboardBlock } from "@/components/dashboard-grid";
import { FACTURE_STATUT_LABEL, FACTURE_STATUT_TONE } from "@/lib/statuts";

export default async function DashboardPage() {
  const now = new Date();
  const annee = now.getFullYear();

  const [
    ca,
    caAnnee,
    caParMois,
    caParClient,
    entreprise,
    nbDevis,
    nbFactures,
    facturesEnAttente,
    facturesEnRetard,
    prochainsEncaissements,
    dernieresFactures,
  ] = await Promise.all([
    getCADashboard(now),
    getCAAnnee(annee),
    getCAParMois(annee),
    getCAParClient(annee),
    getEntreprise(),
    db.devis.count({ where: { corbeille: false } }),
    db.facture.count({ where: { annulee: false, corbeille: false } }),
    db.facture.count({
      where: {
        annulee: false,
        corbeille: false,
        statut: { in: ["NON_PAYE", "PARTIELLEMENT_PAYE"] },
      },
    }),
    db.facture.count({ where: { annulee: false, corbeille: false, statut: "EN_RETARD" } }),
    db.facture.findMany({
      where: {
        annulee: false,
        corbeille: false,
        statut: { in: ["NON_PAYE", "PARTIELLEMENT_PAYE", "EN_RETARD"] },
        echeance: { not: null },
      },
      orderBy: { echeance: "asc" },
      take: 5,
      include: { client: true, lignes: true, paiements: true },
    }),
    db.facture.findMany({
      where: { corbeille: false },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { client: true, lignes: true },
    }),
  ]);

  const plafond = PLAFONDS[entreprise.activiteType];
  const taux = tauxAtteint(caAnnee, entreprise.activiteType);

  const moisPrecedent = now.getMonth() > 0 ? caParMois[now.getMonth() - 1] : null;
  const deltaMois = moisPrecedent !== null ? ca.ceMois - moisPrecedent : null;

  const blocks: DashboardBlock[] = [
    {
      id: "hero",
      content: (
        <div className="grid gap-4 md:grid-cols-[minmax(280px,1fr)_1.6fr]">
          <Card className="p-6">
            <div className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">
              Chiffre d&apos;affaires ·{" "}
              {now.toLocaleDateString("fr-FR", { month: "long" })}
            </div>
            <div className="mt-2.5 flex items-baseline gap-1">
              <Money value={ca.ceMois} className="font-mono text-4xl font-medium tracking-tight" />
            </div>
            {deltaMois !== null && (
              <div className="mt-2 text-sm text-ink-soft">
                <span className={deltaMois >= 0 ? "font-semibold text-secondary" : "font-semibold text-destructive"}>
                  {deltaMois >= 0 ? "+" : ""}
                  {formatEUR(deltaMois)}
                </span>{" "}
                vs mois précédent
              </div>
            )}
          </Card>

          <Card className="flex flex-col p-6">
            <div className="flex items-baseline justify-between">
              <div className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">
                Plafond micro-entreprise
              </div>
              <div className="font-serif text-lg italic text-secondary">{taux.toFixed(0)} %</div>
            </div>
            <div className="mt-5">
              <PlafondJauge taux={taux} realise={caAnnee} max={plafond} />
            </div>
            <Link href="/plafond" className="mt-auto pt-3 text-xs text-ink-faint hover:text-ink-soft hover:underline">
              Voir le détail du plafond →
            </Link>
          </Card>
        </div>
      ),
    },
    {
      id: "compteurs",
      content: (
        <Card className="grid grid-cols-2 py-0 sm:grid-cols-4">
          {[
            { label: "Devis en cours", value: nbDevis, href: "/devis" },
            { label: "Factures émises", value: nbFactures, href: "/factures" },
            { label: "En attente", value: facturesEnAttente, tone: "text-slate" },
            { label: "En retard", value: facturesEnRetard, tone: "text-destructive" },
          ].map((c, i) => {
            const inner = (
              <div
                className={`flex items-baseline justify-between gap-3 px-6 py-4.5 ${
                  i !== 3 ? "border-b sm:border-b-0 sm:border-r border-border" : ""
                }`}
              >
                <span className="text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                  {c.label}
                </span>
                <span className={`font-mono text-xl font-medium ${c.tone ?? ""}`}>{c.value}</span>
              </div>
            );
            return c.href ? (
              <Link key={c.label} href={c.href} className="hover:bg-accent/40">
                {inner}
              </Link>
            ) : (
              <div key={c.label}>{inner}</div>
            );
          })}
        </Card>
      ),
    },
    {
      id: "ca-chart",
      content: (
        <Card>
          <CardHeader>
            <CardTitle className="text-base pr-8">Progression annuelle</CardTitle>
            <p className="text-xs text-ink-faint">CA cumulé encaissé · {annee}</p>
          </CardHeader>
          <CardContent>
            <CACumuleChart caParMois={caParMois} plafond={plafond} moisCourant={now.getMonth()} />
          </CardContent>
        </Card>
      ),
    },
    ...(caParClient.length > 0
      ? [
          {
            id: "ca-par-client",
            content: (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base pr-8">CA par client {annee}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CAParClientChart data={caParClient} />
                </CardContent>
              </Card>
            ),
          },
        ]
      : []),
    ...(prochainsEncaissements.length > 0
      ? [
          {
            id: "prochains-encaissements",
            content: (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base pr-8">Prochains encaissements</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {prochainsEncaissements.map((f) => {
                    const total = f.lignes.reduce(
                      (s, l) =>
                        s + ligneTotal(Number(l.quantite), Number(l.prixUnitaire), Number(l.remise)),
                      0
                    );
                    const paye = f.paiements.reduce((s, p) => s + Number(p.montant), 0);
                    return (
                      <Link
                        key={f.id}
                        href={`/factures/${f.id}`}
                        className="flex items-center justify-between text-sm hover:underline border-b divider-dashed pb-2 last:border-0 last:pb-0"
                      >
                        <span>
                          {f.numero} · {f.client.societe || f.client.nom} ·{" "}
                          {f.echeance?.toLocaleDateString("fr-FR")}
                        </span>
                        <Money value={total - paye} className="font-medium" />
                      </Link>
                    );
                  })}
                </CardContent>
              </Card>
            ),
          },
        ]
      : []),
    {
      id: "dernieres-ecritures",
      content: (
        <Card className="ruled py-0">
          <div className="flex items-baseline justify-between px-6 pt-5 pb-3.5">
            <CardTitle className="text-base pr-8">Dernières écritures</CardTitle>
            <Link href="/factures" className="text-sm font-medium text-gold-dark hover:underline">
              Tout le registre →
            </Link>
          </div>
          {dernieresFactures.length === 0 ? (
            <p className="px-6 pb-5 text-sm text-muted-foreground">Aucune facture pour l&apos;instant.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">N°</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead className="hidden sm:table-cell">Date</TableHead>
                  <TableHead className="text-right">Montant</TableHead>
                  <TableHead className="pr-6">Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dernieresFactures.map((f) => {
                  const total = f.lignes.reduce(
                    (s, l) => s + ligneTotal(toNumber(l.quantite), toNumber(l.prixUnitaire), toNumber(l.remise)),
                    0
                  );
                  return (
                    <TableRow key={f.id}>
                      <TableCell className="pl-6 font-mono text-ink-soft">
                        <Link href={`/factures/${f.id}`}>{f.numero}</Link>
                      </TableCell>
                      <TableCell className="font-medium">
                        <Link href={`/factures/${f.id}`}>
                          {f.client.societe || `${f.client.prenom ?? ""} ${f.client.nom}`.trim()}
                        </Link>
                      </TableCell>
                      <TableCell className="hidden text-xs tracking-wide text-ink-soft uppercase sm:table-cell">
                        {f.date.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                      </TableCell>
                      <TableCell className="text-right font-mono">{formatEUR(total)}</TableCell>
                      <TableCell className="pr-6">
                        <StampBadge tone={f.annulee ? "encre" : FACTURE_STATUT_TONE[f.statut]} seed={f.id}>
                          {f.annulee ? "Annulée" : FACTURE_STATUT_LABEL[f.statut]}
                        </StampBadge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Card>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 border-b border-border pb-5">
        <div>
          <div className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">
            {now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
          </div>
          <h1 className="text-3xl">Tableau de bord</h1>
        </div>
        <Button asChild>
          <Link href="/factures/nouveau">
            <Plus className="size-4" />
            Nouvelle facture
          </Link>
        </Button>
      </div>

      <DashboardGrid blocks={blocks} />
    </div>
  );
}
