"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";

const clientSchema = z.object({
  nom: z.string().min(1, "Nom requis"),
  prenom: z.string().optional(),
  societe: z.string().optional(),
  siret: z.string().optional(),
  tva: z.string().optional(),
  adresse: z.string().optional(),
  telephone: z.string().optional(),
  email: z.string().email("Email invalide").optional().or(z.literal("")),
  siteWeb: z.string().optional(),
  notes: z.string().optional(),
});

export type ClientFormState = { error?: string };

function parseClientForm(formData: FormData) {
  return clientSchema.safeParse({
    nom: formData.get("nom"),
    prenom: formData.get("prenom") || undefined,
    societe: formData.get("societe") || undefined,
    siret: formData.get("siret") || undefined,
    tva: formData.get("tva") || undefined,
    adresse: formData.get("adresse") || undefined,
    telephone: formData.get("telephone") || undefined,
    email: formData.get("email") || "",
    siteWeb: formData.get("siteWeb") || undefined,
    notes: formData.get("notes") || undefined,
  });
}

export async function createClient(
  _prevState: ClientFormState,
  formData: FormData
): Promise<ClientFormState> {
  const parsed = parseClientForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
  }

  const client = await db.client.create({
    data: { ...parsed.data, email: parsed.data.email || null },
  });

  revalidatePath("/clients");
  redirect(`/clients/${client.id}`);
}

export async function updateClient(
  id: string,
  _prevState: ClientFormState,
  formData: FormData
): Promise<ClientFormState> {
  const parsed = parseClientForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
  }

  await db.client.update({
    where: { id },
    data: { ...parsed.data, email: parsed.data.email || null },
  });

  revalidatePath("/clients");
  revalidatePath(`/clients/${id}`);
  redirect(`/clients/${id}`);
}

export async function archiveClient(id: string) {
  await db.client.update({ where: { id }, data: { archive: true } });
  revalidatePath("/clients");
  revalidatePath(`/clients/${id}`);
}

export async function unarchiveClient(id: string) {
  await db.client.update({ where: { id }, data: { archive: false } });
  revalidatePath("/clients");
  revalidatePath(`/clients/${id}`);
}

export async function supprimerDefinitivementClient(id: string): Promise<{ error?: string }> {
  try {
    await db.client.delete({ where: { id } });
  } catch {
    return { error: "Impossible : ce client a des devis ou factures liés." };
  }
  revalidatePath("/corbeille");
  return {};
}

export async function dupliquerClient(id: string) {
  const original = await db.client.findUnique({ where: { id } });
  if (!original) throw new Error("Client introuvable");

  await db.client.create({
    data: {
      nom: `${original.nom} (copie)`,
      prenom: original.prenom,
      societe: original.societe,
      siret: original.siret,
      tva: original.tva,
      adresse: original.adresse,
      telephone: original.telephone,
      email: null,
      siteWeb: original.siteWeb,
      notes: original.notes,
    },
  });

  revalidatePath("/clients");
}

export async function renommerClient(id: string, nom: string) {
  const trimmed = nom.trim();
  if (!trimmed) return;

  const client = await db.client.findUnique({ where: { id } });
  if (!client) throw new Error("Client introuvable");

  // Renomme le libellé affiché : la société si elle existe, sinon le nom.
  await db.client.update({
    where: { id },
    data: client.societe ? { societe: trimmed } : { nom: trimmed },
  });

  revalidatePath("/clients");
  revalidatePath(`/clients/${id}`);
}
