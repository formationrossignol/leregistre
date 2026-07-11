"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";

const produitSchema = z.object({
  nom: z.string().min(1, "Nom requis"),
  reference: z.string().optional(),
  prix: z.coerce.number().min(0, "Prix invalide"),
  unite: z.string().optional(),
  description: z.string().optional(),
  categorie: z.string().optional(),
});

export type ProduitFormState = { error?: string };

function parseProduitForm(formData: FormData) {
  return produitSchema.safeParse({
    nom: formData.get("nom"),
    reference: formData.get("reference") || undefined,
    prix: formData.get("prix"),
    unite: formData.get("unite") || undefined,
    description: formData.get("description") || undefined,
    categorie: formData.get("categorie") || undefined,
  });
}

export async function createProduit(
  _prevState: ProduitFormState,
  formData: FormData
): Promise<ProduitFormState> {
  const parsed = parseProduitForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
  }

  await db.produit.create({ data: parsed.data });
  revalidatePath("/produits");
  redirect("/produits");
}

export async function updateProduit(
  id: string,
  _prevState: ProduitFormState,
  formData: FormData
): Promise<ProduitFormState> {
  const parsed = parseProduitForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
  }

  await db.produit.update({ where: { id }, data: parsed.data });
  revalidatePath("/produits");
  redirect("/produits");
}

export async function archiveProduit(id: string) {
  await db.produit.update({ where: { id }, data: { archive: true } });
  revalidatePath("/produits");
}

export async function unarchiveProduit(id: string) {
  await db.produit.update({ where: { id }, data: { archive: false } });
  revalidatePath("/produits");
}

export async function supprimerDefinitivementProduit(id: string): Promise<{ error?: string }> {
  try {
    await db.produit.delete({ where: { id } });
  } catch {
    return { error: "Impossible : ce produit est utilisé sur des devis ou factures." };
  }
  revalidatePath("/corbeille");
  return {};
}

export async function dupliquerProduit(id: string) {
  const original = await db.produit.findUnique({ where: { id } });
  if (!original) throw new Error("Produit introuvable");

  await db.produit.create({
    data: {
      nom: `${original.nom} (copie)`,
      reference: original.reference,
      prix: original.prix,
      unite: original.unite,
      description: original.description,
      categorie: original.categorie,
    },
  });

  revalidatePath("/produits");
}

export async function renommerProduit(id: string, nom: string) {
  const trimmed = nom.trim();
  if (!trimmed) return;

  await db.produit.update({ where: { id }, data: { nom: trimmed } });
  revalidatePath("/produits");
}
