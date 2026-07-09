import type { Decimal } from "@/generated/prisma/internal/prismaNamespace";

export function toNumber(value: Decimal | number | string | null | undefined): number {
  if (value === null || value === undefined) return 0;
  return typeof value === "object" ? Number(value.toString()) : Number(value);
}

export function formatEUR(value: Decimal | number | string | null | undefined): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(toNumber(value));
}

export function ligneTotal(quantite: number, prixUnitaire: number, remise: number): number {
  const brut = quantite * prixUnitaire;
  return brut - brut * (remise / 100);
}

export function ligneTva(
  quantite: number,
  prixUnitaire: number,
  remise: number,
  tauxTva: number
): number {
  return ligneTotal(quantite, prixUnitaire, remise) * (tauxTva / 100);
}
