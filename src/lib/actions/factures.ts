"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { ligneTotal } from "@/lib/money";

const ligneSchema = z.object({
  designation: z.string().min(1),
  quantite: z.coerce.number().positive(),
  prixUnitaire: z.coerce.number().min(0),
  remise: z.coerce.number().min(0).max(100).default(0),
  tauxTva: z.coerce.number().min(0).max(100).default(0),
  produitId: z.string().optional().nullable(),
});

const factureSchema = z.object({
  clientId: z.string().min(1, "Client requis"),
  date: z.string().min(1),
  echeance: z.string().optional(),
  modePaiement: z
    .enum(["VIREMENT", "CARTE", "CHEQUE", "ESPECES", "PRELEVEMENT", "AUTRE"])
    .optional(),
  langue: z.enum(["FR", "EN"]).default("FR"),
  lignes: z.string().transform((s, ctx) => {
    try {
      const parsed = JSON.parse(s);
      const result = z.array(ligneSchema).min(1, "Au moins une ligne requise").safeParse(parsed);
      if (!result.success) {
        ctx.addIssue({ code: "custom", message: "Lignes invalides" });
        return z.NEVER;
      }
      return result.data;
    } catch {
      ctx.addIssue({ code: "custom", message: "Lignes invalides" });
      return z.NEVER;
    }
  }),
});

export type FactureFormState = { error?: string };

export async function prochainNumeroFacture(): Promise<string> {
  const entreprise = await db.entreprise.findFirst();
  if (!entreprise) throw new Error("Entreprise non configurée");
  const annee = new Date().getFullYear();
  const numero = `${annee}-${String(entreprise.prochainNumeroFacture).padStart(4, "0")}`;
  await db.entreprise.update({
    where: { id: entreprise.id },
    data: { prochainNumeroFacture: { increment: 1 } },
  });
  return numero;
}

export async function createFacture(
  _prevState: FactureFormState,
  formData: FormData
): Promise<FactureFormState> {
  const parsed = factureSchema.safeParse({
    clientId: formData.get("clientId"),
    date: formData.get("date"),
    echeance: formData.get("echeance") || undefined,
    modePaiement: formData.get("modePaiement") || undefined,
    langue: formData.get("langue") || undefined,
    lignes: formData.get("lignes"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
  }

  const [entreprise, client] = await Promise.all([
    db.entreprise.findFirst(),
    db.client.findUnique({ where: { id: parsed.data.clientId } }),
  ]);

  const numero = await prochainNumeroFacture();
  const estB2B = Boolean(client?.siret);

  const facture = await db.facture.create({
    data: {
      numero,
      clientId: parsed.data.clientId,
      date: new Date(parsed.data.date),
      echeance: parsed.data.echeance ? new Date(parsed.data.echeance) : undefined,
      modePaiement: parsed.data.modePaiement,
      langue: parsed.data.langue,
      tvaApplicable: entreprise?.tvaApplicable ?? false,
      mentionTva: entreprise?.tvaApplicable
        ? undefined
        : "TVA non applicable, art. 293 B du CGI",
      penalitesRetard:
        "Tout retard de paiement entraîne l'exigibilité d'une pénalité égale à 3 fois le taux d'intérêt légal.",
      indemniteForfaitaire: estB2B,
      lignes: {
        create: parsed.data.lignes.map((l, i) => ({
          designation: l.designation,
          quantite: l.quantite,
          prixUnitaire: l.prixUnitaire,
          remise: l.remise,
          tauxTva: l.tauxTva,
          produitId: l.produitId || undefined,
          ordre: i,
        })),
      },
    },
  });

  revalidatePath("/factures");
  redirect(`/factures/${facture.id}`);
}

async function recalculerStatut(factureId: string) {
  const facture = await db.facture.findUnique({
    where: { id: factureId },
    include: { lignes: true, paiements: true, avoirs: true },
  });
  if (!facture || facture.annulee) return;

  const total = facture.lignes.reduce(
    (s, l) =>
      s + ligneTotal(Number(l.quantite), Number(l.prixUnitaire), Number(l.remise)),
    0
  );
  const paye = facture.paiements.reduce((s, p) => s + Number(p.montant), 0);
  const avoirs = facture.avoirs.reduce((s, a) => s + Number(a.montant), 0);
  const restant = total - avoirs - paye;

  let statut: "NON_PAYE" | "PARTIELLEMENT_PAYE" | "PAYE" | "EN_RETARD" = "NON_PAYE";
  if (restant <= 0.005) {
    statut = "PAYE";
  } else if (paye > 0) {
    statut = "PARTIELLEMENT_PAYE";
  } else if (facture.echeance && facture.echeance.getTime() < Date.now()) {
    statut = "EN_RETARD";
  }

  await db.facture.update({ where: { id: factureId }, data: { statut } });
}

const paiementSchema = z.object({
  montant: z.coerce.number().positive("Montant invalide"),
  mode: z.enum(["VIREMENT", "CARTE", "CHEQUE", "ESPECES", "PRELEVEMENT", "AUTRE"]),
  date: z.string().min(1),
  reference: z.string().optional(),
});

export type PaiementFormState = { error?: string };

export async function ajouterPaiement(
  factureId: string,
  _prevState: PaiementFormState,
  formData: FormData
): Promise<PaiementFormState> {
  const parsed = paiementSchema.safeParse({
    montant: formData.get("montant"),
    mode: formData.get("mode"),
    date: formData.get("date"),
    reference: formData.get("reference") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
  }

  await db.paiement.create({
    data: {
      factureId,
      montant: parsed.data.montant,
      mode: parsed.data.mode,
      date: new Date(parsed.data.date),
      reference: parsed.data.reference,
    },
  });

  await recalculerStatut(factureId);
  revalidatePath(`/factures/${factureId}`);
  revalidatePath("/factures");
  return {};
}

const avoirSchema = z.object({
  montant: z.coerce.number().positive("Montant invalide"),
  motif: z.string().optional(),
  total: z.coerce.boolean().optional(),
});

export type AvoirFormState = { error?: string };

export async function creerAvoir(
  factureId: string,
  _prevState: AvoirFormState,
  formData: FormData
): Promise<AvoirFormState> {
  const entreprise = await db.entreprise.findFirst();
  if (!entreprise) return { error: "Entreprise non configurée" };

  const parsed = avoirSchema.safeParse({
    montant: formData.get("montant"),
    motif: formData.get("motif") || undefined,
    total: formData.get("total") === "on",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
  }

  const annee = new Date().getFullYear();
  const compteur = await db.avoir.count();
  const numero = `${annee}-A-${String(compteur + 1).padStart(4, "0")}`;

  await db.avoir.create({
    data: {
      numero,
      factureId,
      montant: parsed.data.montant,
      motif: parsed.data.motif,
      total: parsed.data.total ?? false,
    },
  });

  await recalculerStatut(factureId);
  revalidatePath(`/factures/${factureId}`);
  revalidatePath("/factures");
  return {};
}

export async function annulerFacture(id: string) {
  await db.facture.update({ where: { id }, data: { annulee: true } });
  revalidatePath(`/factures/${id}`);
  revalidatePath("/factures");
}

// Archivage non destructif : numéro et données conservés, uniquement masqué
// de la liste par défaut (conforme "aucune suppression possible après émission").
export async function mettreALaCorbeilleFacture(id: string) {
  await db.facture.update({ where: { id }, data: { corbeille: true } });
  revalidatePath(`/factures/${id}`);
  revalidatePath("/factures");
}

export async function restaurerFacture(id: string) {
  await db.facture.update({ where: { id }, data: { corbeille: false } });
  revalidatePath(`/factures/${id}`);
  revalidatePath("/factures");
}

export async function supprimerDefinitivementFacture(id: string): Promise<{ error?: string }> {
  try {
    await db.facture.delete({ where: { id } });
  } catch {
    return { error: "Suppression impossible." };
  }
  revalidatePath("/corbeille");
  return {};
}

export async function dupliquerFacture(id: string) {
  const original = await db.facture.findUnique({
    where: { id },
    include: { lignes: true },
  });
  if (!original) throw new Error("Facture introuvable");

  const entreprise = await db.entreprise.findFirst();
  const numero = await prochainNumeroFacture();

  const facture = await db.facture.create({
    data: {
      numero,
      clientId: original.clientId,
      modePaiement: original.modePaiement,
      langue: original.langue,
      tvaApplicable: entreprise?.tvaApplicable ?? false,
      mentionTva: entreprise?.tvaApplicable
        ? undefined
        : "TVA non applicable, art. 293 B du CGI",
      penalitesRetard: original.penalitesRetard,
      indemniteForfaitaire: original.indemniteForfaitaire,
      lignes: {
        create: original.lignes.map((l) => ({
          designation: l.designation,
          quantite: l.quantite,
          prixUnitaire: l.prixUnitaire,
          remise: l.remise,
          tauxTva: l.tauxTva,
          produitId: l.produitId,
          ordre: l.ordre,
        })),
      },
    },
  });

  revalidatePath("/factures");
  redirect(`/factures/${facture.id}`);
}
