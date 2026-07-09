import { db } from "@/lib/db";

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
function startOfYear(d: Date) {
  return new Date(d.getFullYear(), 0, 1);
}

async function sommePaiements(depuis: Date, jusqua: Date): Promise<number> {
  const result = await db.paiement.aggregate({
    _sum: { montant: true },
    where: {
      date: { gte: depuis, lt: jusqua },
      facture: { annulee: false },
    },
  });
  return Number(result._sum.montant ?? 0);
}

export async function getCADashboard(now = new Date()) {
  const demain = new Date(startOfDay(now).getTime() + 24 * 3600 * 1000);
  const [aujourdHui, ceMois, cetteAnnee] = await Promise.all([
    sommePaiements(startOfDay(now), demain),
    sommePaiements(startOfMonth(now), demain),
    sommePaiements(startOfYear(now), demain),
  ]);
  return { aujourdHui, ceMois, cetteAnnee };
}

export async function getCAAnnee(year: number): Promise<number> {
  const debut = new Date(year, 0, 1);
  const fin = new Date(year + 1, 0, 1);
  return sommePaiements(debut, fin);
}

export async function getCAParMois(year: number): Promise<number[]> {
  const results = await Promise.all(
    Array.from({ length: 12 }, (_, mois) =>
      sommePaiements(new Date(year, mois, 1), new Date(year, mois + 1, 1))
    )
  );
  return results;
}

export async function getCAParClient(
  year: number,
  topN = 6
): Promise<{ nom: string; total: number }[]> {
  const debut = new Date(year, 0, 1);
  const fin = new Date(year + 1, 0, 1);

  const paiements = await db.paiement.findMany({
    where: {
      date: { gte: debut, lt: fin },
      facture: { annulee: false },
    },
    select: {
      montant: true,
      facture: {
        select: {
          client: { select: { id: true, nom: true, prenom: true, societe: true } },
        },
      },
    },
  });

  const parClient = new Map<string, { nom: string; total: number }>();
  for (const p of paiements) {
    const client = p.facture.client;
    const nom = client.societe || `${client.prenom ?? ""} ${client.nom}`.trim();
    const entry = parClient.get(client.id);
    if (entry) entry.total += Number(p.montant);
    else parClient.set(client.id, { nom, total: Number(p.montant) });
  }

  const tries = [...parClient.values()].sort((a, b) => b.total - a.total);
  if (tries.length <= topN) return tries;

  const top = tries.slice(0, topN);
  const autres = tries.slice(topN).reduce((s, c) => s + c.total, 0);
  return [...top, { nom: "Autres", total: autres }];
}
