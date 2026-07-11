import { db } from "@/lib/db";
import { createDevis } from "@/lib/actions/devis";
import { listModeles } from "@/lib/actions/modeles";
import type { LigneEditable } from "@/components/lignes-editor";
import { DevisForm } from "../devis-form";

export default async function NouveauDevisPage({
  searchParams,
}: {
  searchParams: Promise<{ clientId?: string }>;
}) {
  const { clientId } = await searchParams;
  const [clients, produits, modeles] = await Promise.all([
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
    listModeles("DEVIS"),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Nouveau devis</h1>
      <DevisForm
        clients={clients}
        produits={produits.map((p) => ({ ...p, prix: Number(p.prix) }))}
        modeles={modeles.map((m) => ({ id: m.id, nom: m.nom, lignes: m.lignes as unknown as LigneEditable[] }))}
        defaultClientId={clientId}
        action={createDevis}
      />
    </div>
  );
}
