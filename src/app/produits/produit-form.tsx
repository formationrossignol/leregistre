"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import type { ProduitFormState } from "@/lib/actions/produits";
import type { Produit } from "@/generated/prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";

const initialState: ProduitFormState = {};

export function ProduitForm({
  produit,
  action,
  submitLabel = "Enregistrer",
}: {
  produit?: Produit;
  action: (prevState: ProduitFormState, formData: FormData) => Promise<ProduitFormState>;
  submitLabel?: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);

  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={formAction} className="space-y-4">
      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 border-b border-border pb-3 font-serif text-base italic">
            Prestation
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="nom">Nom</Label>
            <Input id="nom" name="nom" defaultValue={produit?.nom} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reference">Référence</Label>
            <Input
              id="reference"
              name="reference"
              defaultValue={produit?.reference ?? ""}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="categorie">Catégorie</Label>
            <Input
              id="categorie"
              name="categorie"
              defaultValue={produit?.categorie ?? ""}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="prix">Prix unitaire (€)</Label>
            <Input
              id="prix"
              name="prix"
              type="number"
              step="0.01"
              min="0"
              defaultValue={produit ? Number(produit.prix) : ""}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="unite">Unité</Label>
            <Input
              id="unite"
              name="unite"
              placeholder="heure, jour, unité…"
              defaultValue={produit?.unite ?? ""}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              name="description"
              defaultValue={produit?.description ?? ""}
              rows={3}
            />
          </div>
          </div>
        </CardContent>
      </Card>
      <Button type="submit" disabled={pending}>
        {pending ? "Enregistrement…" : submitLabel}
      </Button>
    </form>
  );
}
