import { createProduit } from "@/lib/actions/produits";
import { ProduitForm } from "../produit-form";

export default function NouveauProduitPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Nouveau produit</h1>
      <ProduitForm action={createProduit} submitLabel="Créer" />
    </div>
  );
}
