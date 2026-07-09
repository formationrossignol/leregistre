import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { updateProduit } from "@/lib/actions/produits";
import { ProduitForm } from "../../produit-form";

export default async function ModifierProduitPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const produit = await db.produit.findUnique({ where: { id } });
  if (!produit) notFound();

  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Modifier le produit</h1>
      <ProduitForm
        produit={produit}
        action={updateProduit.bind(null, id)}
        submitLabel="Enregistrer"
      />
    </div>
  );
}
