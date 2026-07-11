"use client";

import { useState, useTransition } from "react";
import { Trash2, BookMarked } from "lucide-react";
import { toast } from "sonner";
import { deleteModele } from "@/lib/actions/modeles";
import { formatEUR } from "@/lib/money";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { LigneEditable } from "@/components/lignes-editor";

const TYPE_LABEL: Record<string, string> = {
  FACTURE: "Facture",
  DEVIS: "Devis",
  TOUS: "Facture & devis",
};

export function ModelesSection({
  modeles,
}: {
  modeles: { id: string; nom: string; type: string; lignes: LigneEditable[] }[];
}) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleDelete(id: string) {
    setPendingId(id);
    startTransition(async () => {
      await deleteModele(id);
      setPendingId(null);
      toast.success("Modèle supprimé");
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Modèles de lignes</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        {modeles.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Aucun modèle pour l&apos;instant — enregistrez-en un depuis l&apos;éditeur de lignes
            d&apos;un devis ou d&apos;une facture.
          </p>
        ) : (
          modeles.map((m) => {
            const total = m.lignes.reduce(
              (s, l) => s + l.quantite * l.prixUnitaire * (1 - l.remise / 100),
              0
            );
            return (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 border-b divider-dashed py-2.5 last:border-0 last:pb-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <BookMarked className="size-3.5 shrink-0 text-ink-faint" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{m.nom}</div>
                    <div className="text-xs text-ink-faint">
                      {TYPE_LABEL[m.type]} · {m.lignes.length} ligne{m.lignes.length > 1 ? "s" : ""} ·{" "}
                      {formatEUR(total)}
                    </div>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={isPending && pendingId === m.id}
                  onClick={() => handleDelete(m.id)}
                  aria-label={`Supprimer le modèle ${m.nom}`}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
