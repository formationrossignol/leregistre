"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";

const entrepriseSchema = z.object({
  nom: z.string().min(1, "Nom requis"),
  adresse: z.string().optional(),
  siret: z.string().optional(),
  email: z.string().email("Email invalide").optional().or(z.literal("")),
  telephone: z.string().optional(),
  iban: z.string().optional(),
  bic: z.string().optional(),
  logoUrl: z.string().optional(),
  activiteType: z.enum(["VENTE_MARCHANDISES", "PRESTATION_BIC", "PRESTATION_BNC"]),
  tvaApplicable: z.boolean(),
  mentionsLegales: z.string().optional(),
  conditionsGenerales: z.string().optional(),
});

export async function getEntreprise() {
  const entreprise = await db.entreprise.findFirst();
  if (entreprise) return entreprise;
  return db.entreprise.create({
    data: {
      nom: "Mon Auto-Entreprise",
      activiteType: "PRESTATION_BIC",
      tvaApplicable: false,
      mentionsLegales: "TVA non applicable, art. 293 B du CGI",
    },
  });
}

export type EntrepriseFormState = { error?: string; success?: boolean };

export async function updateEntreprise(
  _prevState: EntrepriseFormState,
  formData: FormData
): Promise<EntrepriseFormState> {
  const parsed = entrepriseSchema.safeParse({
    nom: formData.get("nom"),
    adresse: formData.get("adresse") || undefined,
    siret: formData.get("siret") || undefined,
    email: formData.get("email") || "",
    telephone: formData.get("telephone") || undefined,
    iban: formData.get("iban") || undefined,
    bic: formData.get("bic") || undefined,
    logoUrl: formData.get("logoUrl") || "",
    activiteType: formData.get("activiteType"),
    tvaApplicable: formData.get("tvaApplicable") === "on",
    mentionsLegales: formData.get("mentionsLegales") || undefined,
    conditionsGenerales: formData.get("conditionsGenerales") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
  }

  const entreprise = await db.entreprise.findFirst();
  const data = {
    ...parsed.data,
    email: parsed.data.email || null,
    logoUrl: parsed.data.logoUrl || null,
  };
  if (entreprise) {
    await db.entreprise.update({ where: { id: entreprise.id }, data });
  } else {
    await db.entreprise.create({ data });
  }

  revalidatePath("/parametres");
  return { success: true };
}
