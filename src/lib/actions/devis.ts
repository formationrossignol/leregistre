"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { prochainNumeroFacture } from "@/lib/actions/factures";

const ligneSchema = z.object({
  designation: z.string().min(1),
  quantite: z.coerce.number().positive(),
  prixUnitaire: z.coerce.number().min(0),
  remise: z.coerce.number().min(0).max(100).default(0),
  produitId: z.string().optional().nullable(),
});

const devisSchema = z.object({
  clientId: z.string().min(1, "Client requis"),
  date: z.string().min(1),
  dateValidite: z.string().optional(),
  langue: z.enum(["FR", "EN"]).default("FR"),
  notes: z.string().optional(),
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

export type DevisFormState = { error?: string };

async function prochainNumeroDevis(): Promise<string> {
  const entreprise = await db.entreprise.findFirst();
  if (!entreprise) throw new Error("Entreprise non configurée");
  const annee = new Date().getFullYear();
  const numero = `${annee}-D-${String(entreprise.prochainNumeroDevis).padStart(4, "0")}`;
  await db.entreprise.update({
    where: { id: entreprise.id },
    data: { prochainNumeroDevis: { increment: 1 } },
  });
  return numero;
}

export async function createDevis(
  _prevState: DevisFormState,
  formData: FormData
): Promise<DevisFormState> {
  const parsed = devisSchema.safeParse({
    clientId: formData.get("clientId"),
    date: formData.get("date"),
    dateValidite: formData.get("dateValidite") || undefined,
    langue: formData.get("langue") || undefined,
    notes: formData.get("notes") || undefined,
    lignes: formData.get("lignes"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
  }

  const numero = await prochainNumeroDevis();
  const devis = await db.devis.create({
    data: {
      numero,
      clientId: parsed.data.clientId,
      date: new Date(parsed.data.date),
      dateValidite: parsed.data.dateValidite
        ? new Date(parsed.data.dateValidite)
        : undefined,
      langue: parsed.data.langue,
      notes: parsed.data.notes,
      lignes: {
        create: parsed.data.lignes.map((l, i) => ({
          designation: l.designation,
          quantite: l.quantite,
          prixUnitaire: l.prixUnitaire,
          remise: l.remise,
          produitId: l.produitId || undefined,
          ordre: i,
        })),
      },
    },
  });

  revalidatePath("/devis");
  redirect(`/devis/${devis.id}`);
}

export async function updateDevis(
  id: string,
  _prevState: DevisFormState,
  formData: FormData
): Promise<DevisFormState> {
  const parsed = devisSchema.safeParse({
    clientId: formData.get("clientId"),
    date: formData.get("date"),
    dateValidite: formData.get("dateValidite") || undefined,
    langue: formData.get("langue") || undefined,
    notes: formData.get("notes") || undefined,
    lignes: formData.get("lignes"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
  }

  await db.$transaction([
    db.ligneDevis.deleteMany({ where: { devisId: id } }),
    db.devis.update({
      where: { id },
      data: {
        clientId: parsed.data.clientId,
        date: new Date(parsed.data.date),
        dateValidite: parsed.data.dateValidite
          ? new Date(parsed.data.dateValidite)
          : undefined,
        langue: parsed.data.langue,
        notes: parsed.data.notes,
        lignes: {
          create: parsed.data.lignes.map((l, i) => ({
            designation: l.designation,
            quantite: l.quantite,
            prixUnitaire: l.prixUnitaire,
            remise: l.remise,
            produitId: l.produitId || undefined,
            ordre: i,
          })),
        },
      },
    }),
  ]);

  revalidatePath("/devis");
  revalidatePath(`/devis/${id}`);
  redirect(`/devis/${id}`);
}

export async function changerStatutDevis(
  id: string,
  statut: "ENVOYE" | "ACCEPTE" | "REFUSE" | "EXPIRE"
) {
  await db.devis.update({ where: { id }, data: { statut } });
  revalidatePath(`/devis/${id}`);
  revalidatePath("/devis");
}

export async function dupliquerDevis(id: string) {
  const original = await db.devis.findUnique({
    where: { id },
    include: { lignes: true },
  });
  if (!original) throw new Error("Devis introuvable");

  const numero = await prochainNumeroDevis();
  const copie = await db.devis.create({
    data: {
      numero,
      clientId: original.clientId,
      date: new Date(),
      dateValidite: original.dateValidite,
      langue: original.langue,
      notes: original.notes,
      lignes: {
        create: original.lignes.map((l) => ({
          designation: l.designation,
          quantite: l.quantite,
          prixUnitaire: l.prixUnitaire,
          remise: l.remise,
          produitId: l.produitId,
          ordre: l.ordre,
        })),
      },
    },
  });

  revalidatePath("/devis");
  redirect(`/devis/${copie.id}`);
}

export async function transformerEnFacture(id: string) {
  const devis = await db.devis.findUnique({
    where: { id },
    include: { lignes: true, facture: true },
  });
  if (!devis) throw new Error("Devis introuvable");
  if (devis.facture) throw new Error("Devis déjà transformé en facture");

  const [entreprise, client] = await Promise.all([
    db.entreprise.findFirst(),
    db.client.findUnique({ where: { id: devis.clientId } }),
  ]);
  const numero = await prochainNumeroFacture();
  const estB2B = Boolean(client?.siret);

  const facture = await db.facture.create({
    data: {
      numero,
      clientId: devis.clientId,
      devisId: devis.id,
      langue: devis.langue,
      tvaApplicable: entreprise?.tvaApplicable ?? false,
      mentionTva: entreprise?.tvaApplicable
        ? undefined
        : "TVA non applicable, art. 293 B du CGI",
      penalitesRetard:
        "Tout retard de paiement entraîne l'exigibilité d'une pénalité égale à 3 fois le taux d'intérêt légal.",
      indemniteForfaitaire: estB2B,
      lignes: {
        create: devis.lignes.map((l) => ({
          designation: l.designation,
          quantite: l.quantite,
          prixUnitaire: l.prixUnitaire,
          remise: l.remise,
          produitId: l.produitId,
          ordre: l.ordre,
        })),
      },
    },
  });

  await db.devis.update({ where: { id }, data: { statut: "ACCEPTE" } });

  revalidatePath("/devis");
  revalidatePath("/factures");
  redirect(`/factures/${facture.id}`);
}

export async function mettreALaCorbeilleDevis(id: string) {
  await db.devis.update({ where: { id }, data: { corbeille: true } });
  revalidatePath("/devis");
}

export async function restaurerDevis(id: string) {
  await db.devis.update({ where: { id }, data: { corbeille: false } });
  revalidatePath("/devis");
}

export async function supprimerDefinitivementDevis(id: string): Promise<{ error?: string }> {
  try {
    await db.devis.delete({ where: { id } });
  } catch {
    return { error: "Impossible : ce devis a été transformé en facture." };
  }
  revalidatePath("/corbeille");
  return {};
}

export async function enregistrerSignatureDevis(id: string, signatureDataUrl: string) {
  await db.devis.update({
    where: { id },
    data: { signatureUrl: signatureDataUrl, signeAt: new Date(), statut: "ACCEPTE" },
  });
  revalidatePath(`/devis/${id}`);
}
