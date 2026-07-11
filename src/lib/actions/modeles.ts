"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import type { LigneEditable } from "@/components/lignes-editor";

const ligneSchema = z.object({
  designation: z.string().min(1),
  quantite: z.coerce.number().positive(),
  prixUnitaire: z.coerce.number().min(0),
  remise: z.coerce.number().min(0).max(100).default(0),
  produitId: z.string().optional().nullable(),
  tauxTva: z.coerce.number().min(0).max(100).optional(),
});

const modeleSchema = z.object({
  nom: z.string().min(1, "Nom requis"),
  type: z.enum(["FACTURE", "DEVIS", "TOUS"]).default("TOUS"),
  lignes: z.array(ligneSchema).min(1, "Au moins une ligne requise"),
});

export type ModeleActionState = { error?: string; success?: boolean };

export async function listModeles(type?: "FACTURE" | "DEVIS") {
  return db.modele.findMany({
    where: type ? { type: { in: [type, "TOUS"] } } : undefined,
    orderBy: { nom: "asc" },
  });
}

export async function createModele(
  nom: string,
  type: "FACTURE" | "DEVIS" | "TOUS",
  lignes: LigneEditable[]
): Promise<ModeleActionState> {
  const parsed = modeleSchema.safeParse({ nom, type, lignes });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
  }

  await db.modele.create({
    data: { nom: parsed.data.nom, type: parsed.data.type, lignes: parsed.data.lignes },
  });

  revalidatePath("/parametres");
  revalidatePath("/factures/nouveau");
  revalidatePath("/devis/nouveau");
  return { success: true };
}

export async function deleteModele(id: string) {
  await db.modele.delete({ where: { id } });
  revalidatePath("/parametres");
  revalidatePath("/factures/nouveau");
  revalidatePath("/devis/nouveau");
}
