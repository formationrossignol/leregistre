"use server";

import { revalidatePath } from "next/cache";
import Papa from "papaparse";
import { PDFParse } from "pdf-parse";
import { db } from "@/lib/db";

export type LigneImport = {
  source: string;
  numero: string;
  date: string; // yyyy-mm-dd, éventuellement vide si non détecté
  clientNom: string;
  montant: number | null;
  erreur?: string;
};

const CSV_ALIASES = {
  numero: ["numero", "numéro", "n°", "no", "number", "num", "reference", "référence"],
  date: ["date", "date facture", "invoice date"],
  client: ["client", "nom", "société", "societe", "company", "name", "raison sociale"],
  montant: ["montant", "montant ttc", "total", "total ttc", "amount", "ttc"],
};

function matchAlias(header: string, aliases: string[]): boolean {
  const h = header.trim().toLowerCase();
  return aliases.some((a) => h === a || h.includes(a));
}

function parseCsv(text: string, filename: string): LigneImport[] {
  const result = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
  });

  const headers = result.meta.fields ?? [];
  const colFor = (aliases: string[]) => headers.find((h) => matchAlias(h, aliases));
  const numeroCol = colFor(CSV_ALIASES.numero);
  const dateCol = colFor(CSV_ALIASES.date);
  const clientCol = colFor(CSV_ALIASES.client);
  const montantCol = colFor(CSV_ALIASES.montant);

  return result.data.map((row, i) => {
    const montantRaw = montantCol ? row[montantCol] : "";
    const montant = montantRaw
      ? Number(montantRaw.replace(/[^\d,.-]/g, "").replace(",", "."))
      : NaN;
    const dateRaw = dateCol ? row[dateCol]?.trim() : "";

    return {
      source: `${filename} (ligne ${i + 2})`,
      numero: (numeroCol ? row[numeroCol] : "")?.trim() ?? "",
      date: normaliserDate(dateRaw ?? ""),
      clientNom: (clientCol ? row[clientCol] : "")?.trim() ?? "",
      montant: Number.isFinite(montant) ? montant : null,
      erreur: !montantCol ? "Colonne montant non détectée" : undefined,
    };
  });
}

const MOIS_FR: Record<string, string> = {
  janvier: "01", février: "02", fevrier: "02", mars: "03", avril: "04", mai: "05",
  juin: "06", juillet: "07", août: "08", aout: "08", septembre: "09",
  octobre: "10", novembre: "11", décembre: "12", decembre: "12",
};

function normaliserDate(raw: string): string {
  if (!raw) return "";
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const fr = raw.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (fr) return `${fr[3]}-${fr[2].padStart(2, "0")}-${fr[1].padStart(2, "0")}`;
  const long = raw.match(/(\d{1,2})\s+([a-zûé]+)\s+(\d{4})/i);
  if (long) {
    const mois = MOIS_FR[long[2].toLowerCase()];
    if (mois) return `${long[3]}-${mois}-${long[1].padStart(2, "0")}`;
  }
  return "";
}

async function parsePdf(buffer: Buffer, filename: string): Promise<LigneImport> {
  let text = "";
  try {
    const parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    await parser.destroy();
    text = result.text ?? "";
  } catch {
    return {
      source: filename,
      numero: "",
      date: "",
      clientNom: "",
      montant: null,
      erreur: "Impossible de lire ce PDF (image scannée sans texte, ou fichier corrompu)",
    };
  }

  if (!text.trim()) {
    return {
      source: filename,
      numero: "",
      date: "",
      clientNom: "",
      montant: null,
      erreur: "Aucun texte détecté (PDF scanné/image — non pris en charge)",
    };
  }

  const numeroMatch = text.match(/(?:facture|invoice)\s*n?°?\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-/.]{2,})/i);
  const totalLigne = text
    .split("\n")
    .find((l) => /total\s*ttc|amount\s*due|grand\s*total/i.test(l));
  const montantMatches = [...(totalLigne ?? text).matchAll(/(\d[\d\s]{0,12},\d{2})\s?€/g)];
  const dernierMontant = montantMatches.at(-1)?.[1];
  const dateMatch =
    text.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/) ??
    text.match(/(\d{1,2})\s+([a-zûé]+)\s+(\d{4})/i);

  return {
    source: filename,
    numero: numeroMatch?.[1] ?? "",
    date: dateMatch ? normaliserDate(dateMatch[0]) : "",
    clientNom: "",
    montant: dernierMontant ? Number(dernierMontant.replace(/\s/g, "").replace(",", ".")) : null,
    erreur: dernierMontant ? undefined : "Montant non détecté — à saisir manuellement",
  };
}

export async function analyserImport(formData: FormData): Promise<LigneImport[]> {
  const fichiers = formData.getAll("fichiers") as File[];
  const lignes: LigneImport[] = [];

  for (const fichier of fichiers) {
    if (fichier.type === "text/csv" || fichier.name.toLowerCase().endsWith(".csv")) {
      const text = await fichier.text();
      lignes.push(...parseCsv(text, fichier.name));
    } else if (fichier.type === "application/pdf" || fichier.name.toLowerCase().endsWith(".pdf")) {
      const buffer = Buffer.from(await fichier.arrayBuffer());
      lignes.push(await parsePdf(buffer, fichier.name));
    } else {
      lignes.push({
        source: fichier.name,
        numero: "",
        date: "",
        clientNom: "",
        montant: null,
        erreur: "Format non pris en charge (CSV ou PDF uniquement)",
      });
    }
  }

  return lignes;
}

export type LigneAImporter = {
  numero: string;
  date: string;
  clientId?: string;
  clientNomNouveau?: string;
  montant: number;
  statut: "NON_PAYE" | "PAYE";
};

export type ImportResult = {
  reussies: number;
  echouees: { numero: string; raison: string }[];
};

export async function importerFactures(lignes: LigneAImporter[]): Promise<ImportResult> {
  const entreprise = await db.entreprise.findFirst();
  const resultat: ImportResult = { reussies: 0, echouees: [] };

  for (const ligne of lignes) {
    try {
      let clientId = ligne.clientId;
      if (!clientId && ligne.clientNomNouveau?.trim()) {
        const client = await db.client.create({ data: { nom: ligne.clientNomNouveau.trim() } });
        clientId = client.id;
      }
      if (!clientId) {
        resultat.echouees.push({ numero: ligne.numero || "(sans numéro)", raison: "Client manquant" });
        continue;
      }

      await db.facture.create({
        data: {
          numero: ligne.numero || `IMPORT-${Date.now()}-${resultat.reussies}`,
          clientId,
          date: ligne.date ? new Date(ligne.date) : new Date(),
          statut: ligne.statut,
          tvaApplicable: entreprise?.tvaApplicable ?? false,
          mentionTva: entreprise?.tvaApplicable ? undefined : "TVA non applicable, art. 293 B du CGI",
          importee: true,
          lignes: {
            create: [
              {
                designation: "Montant importé",
                quantite: 1,
                prixUnitaire: ligne.montant,
                remise: 0,
                tauxTva: 0,
                ordre: 0,
              },
            ],
          },
        },
      });
      resultat.reussies += 1;
    } catch {
      resultat.echouees.push({
        numero: ligne.numero || "(sans numéro)",
        raison: "Numéro de facture déjà utilisé",
      });
    }
  }

  revalidatePath("/factures");
  return resultat;
}
