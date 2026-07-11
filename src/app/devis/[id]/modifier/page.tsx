import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { updateDevis } from "@/lib/actions/devis";
import { DevisForm } from "../../devis-form";

export default async function ModifierDevisPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [devis, clients, produits] = await Promise.all([
    db.devis.findUnique({ where: { id }, include: { lignes: true } }),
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
  ]);

  if (!devis) notFound();

  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Modifier le devis {devis.numero}</h1>
      <DevisForm
        clients={clients}
        produits={produits.map((p) => ({ ...p, prix: Number(p.prix) }))}
        devis={{
          clientId: devis.clientId,
          date: devis.date,
          dateValidite: devis.dateValidite,
          langue: devis.langue,
          notes: devis.notes,
          lignes: devis.lignes
            .sort((a, b) => a.ordre - b.ordre)
            .map((l) => ({
              designation: l.designation,
              quantite: Number(l.quantite),
              prixUnitaire: Number(l.prixUnitaire),
              remise: Number(l.remise),
              produitId: l.produitId,
            })),
        }}
        action={updateDevis.bind(null, id)}
        submitLabel="Enregistrer"
      />
    </div>
  );
}
