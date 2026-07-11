import { createProduit } from "@/lib/actions/produits";
import { ProduitForm } from "../produit-form";

export default function NouveauProduitPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <div className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">
          Catalogue
        </div>
        <h1 className="text-3xl">Nouveau produit</h1>
      </div>
      <ProduitForm action={createProduit} submitLabel="Créer" />
    </div>
  );
}
