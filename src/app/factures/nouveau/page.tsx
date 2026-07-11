import { db } from "@/lib/db";
import { createFacture } from "@/lib/actions/factures";
import { getEntreprise } from "@/lib/actions/entreprise";
import { listModeles } from "@/lib/actions/modeles";
import { getCAAnnee } from "@/lib/ca";
import { PLAFONDS } from "@/lib/plafond";
import type { LigneEditable } from "@/components/lignes-editor";
import { FactureForm } from "../facture-form";

export default async function NouvelleFacturePage({
  searchParams,
}: {
  searchParams: Promise<{ clientId?: string }>;
}) {
  const { clientId } = await searchParams;
  const [clients, produits, entreprise, caAnnee, modeles] = await Promise.all([
    db.client.findMany({
      where: { archive: false },
      orderBy: { nom: "asc" },
      select: { id: true, nom: true, prenom: true, societe: true },
    }),
    db.produit.findMany({
      where: { archive: false },
      orderBy: { nom: "asc" },
      select: { id: true, nom: true, prix: true },
    }),
    getEntreprise(),
    getCAAnnee(new Date().getFullYear()),
    listModeles("FACTURE"),
  ]);

  const numeroPrevu = `${new Date().getFullYear()}-${String(entreprise.prochainNumeroFacture).padStart(4, "0")}`;

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <div className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">
          Facture n° {numeroPrevu} · Brouillon
        </div>
        <h1 className="text-3xl">Nouvelle facture</h1>
      </div>
      <FactureForm
        clients={clients}
        produits={produits.map((p) => ({ ...p, prix: Number(p.prix) }))}
        modeles={modeles.map((m) => ({ id: m.id, nom: m.nom, lignes: m.lignes as unknown as LigneEditable[] }))}
        defaultClientId={clientId}
        action={createFacture}
        plafond={{ caAnnee, max: PLAFONDS[entreprise.activiteType] }}
      />
    </div>
  );
}
