import type { ActiviteType } from "@/generated/prisma/enums";

// Seuils micro-entreprise 2026 (BOI-BIC-DECLA-10-40-20)
export const PLAFONDS: Record<ActiviteType, number> = {
  VENTE_MARCHANDISES: 188700,
  PRESTATION_BIC: 77700,
  PRESTATION_BNC: 77700,
};

export const PALIERS_ALERTE = [70, 80, 90, 100] as const;

export function tauxAtteint(caRealise: number, activite: ActiviteType): number {
  const plafond = PLAFONDS[activite];
  if (plafond <= 0) return 0;
  return Math.min((caRealise / plafond) * 100, 999);
}

export function palierAtteint(caRealise: number, activite: ActiviteType): number | null {
  const taux = tauxAtteint(caRealise, activite);
  const paliers = [...PALIERS_ALERTE].reverse();
  for (const p of paliers) {
    if (taux >= p) return p;
  }
  return null;
}
