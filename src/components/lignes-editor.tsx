"use client";

import { useState } from "react";
import { Plus, X, BookMarked, Save } from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatEUR, ligneTotal, ligneTva } from "@/lib/money";
import { montantEnLettres } from "@/lib/nombre-lettres";
import { createModele } from "@/lib/actions/modeles";
import { cn } from "@/lib/utils";

export type LigneEditable = {
  designation: string;
  quantite: number;
  prixUnitaire: number;
  remise: number;
  produitId?: string | null;
  tauxTva?: number;
};

export type ProduitOption = { id: string; nom: string; prix: number };
export type ModeleOption = { id: string; nom: string; lignes: LigneEditable[] };

const cellInput =
  "w-full border-0 border-b-2 border-transparent bg-transparent px-2.5 py-3 text-sm text-foreground outline-none placeholder:text-ink-faint placeholder:italic focus:border-primary focus:bg-gold-wash/40";
const numCell = "font-mono text-right tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none";

function emptyLigne(): LigneEditable {
  return { designation: "", quantite: 1, prixUnitaire: 0, remise: 0, tauxTva: 0 };
}

export function LignesEditor({
  name,
  initialLignes,
  produits,
  modeles = [],
  withTva = false,
  plafond,
  documentType = "facture",
}: {
  name: string;
  initialLignes?: LigneEditable[];
  produits: ProduitOption[];
  /** Modèles de lignes réutilisables, proposés en chargement rapide et destination d'enregistrement. */
  modeles?: ModeleOption[];
  withTva?: boolean;
  /** Garde-fou plafond intégré : affiche l'impact de ce document sur le CA annuel. */
  plafond?: { caAnnee: number; max: number };
  documentType?: "facture" | "devis";
}) {
  const [lignes, setLignes] = useState<LigneEditable[]>(
    initialLignes?.length ? initialLignes : [emptyLigne()]
  );
  const [saveOpen, setSaveOpen] = useState(false);
  const [modeleNom, setModeleNom] = useState("");
  const [saving, setSaving] = useState(false);

  function estVide(l: LigneEditable) {
    return !l.designation && l.prixUnitaire === 0;
  }

  function chargerModele(modeleId: string) {
    const modele = modeles.find((m) => m.id === modeleId);
    if (!modele) return;
    setLignes((prev) => {
      const base = prev.length === 1 && estVide(prev[0]) ? [] : prev;
      return [...base, ...modele.lignes.map((l) => ({ ...l }))];
    });
  }

  async function enregistrerModele() {
    const nom = modeleNom.trim();
    if (!nom) return;
    setSaving(true);
    const result = await createModele(
      nom,
      documentType === "facture" ? "FACTURE" : "DEVIS",
      lignes
    );
    setSaving(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success("Modèle enregistré");
    setSaveOpen(false);
    setModeleNom("");
  }

  function update(index: number, patch: Partial<LigneEditable>) {
    setLignes((prev) => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  }

  function addLigne() {
    setLignes((prev) => [...prev, emptyLigne()]);
  }

  function removeLigne(index: number) {
    setLignes((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  }

  function applyProduit(index: number, produitId: string) {
    const produit = produits.find((p) => p.id === produitId);
    if (!produit) return;
    update(index, { produitId, designation: produit.nom, prixUnitaire: produit.prix });
  }

  const sousTotal = lignes.reduce((s, l) => s + l.quantite * l.prixUnitaire, 0);
  const total = lignes.reduce(
    (s, l) => s + ligneTotal(l.quantite, l.prixUnitaire, l.remise),
    0
  );
  const remises = sousTotal - total;
  const tva = withTva
    ? lignes.reduce(
        (s, l) => s + ligneTva(l.quantite, l.prixUnitaire, l.remise, l.tauxTva ?? 0),
        0
      )
    : 0;
  const totalTTC = total + tva;

  const apres = plafond ? plafond.caAnnee + totalTTC : 0;
  const pctApres = plafond && plafond.max > 0 ? Math.min((apres / plafond.max) * 100, 100) : 0;

  return (
    <div className="space-y-4">
      <input type="hidden" name={name} value={JSON.stringify(lignes)} />

      {modeles.length > 0 && (
        <div className="flex items-center gap-2">
          <BookMarked className="size-3.5 text-ink-faint" />
          <Select value="" onValueChange={chargerModele}>
            <SelectTrigger size="sm" className="w-fit border-none bg-transparent px-0 text-xs text-ink-faint shadow-none hover:text-ink-soft">
              <SelectValue placeholder="Charger un modèle…" />
            </SelectTrigger>
            <SelectContent>
              {modeles.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.nom}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="-mx-2 overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse">
          <thead>
            <tr className="border-b border-rule-strong">
              <th className="px-2.5 pb-2.5 text-left text-[0.7rem] font-semibold tracking-[0.12em] text-ink-faint uppercase">
                Désignation
              </th>
              <th className="w-24 px-2.5 pb-2.5 text-right text-[0.7rem] font-semibold tracking-[0.12em] text-ink-faint uppercase">
                Qté
              </th>
              <th className="w-28 px-2.5 pb-2.5 text-right text-[0.7rem] font-semibold tracking-[0.12em] text-ink-faint uppercase">
                Prix unit. €
              </th>
              <th className="w-24 px-2.5 pb-2.5 text-right text-[0.7rem] font-semibold tracking-[0.12em] text-ink-faint uppercase">
                Remise %
              </th>
              {withTva && (
                <th className="w-20 px-2.5 pb-2.5 text-right text-[0.7rem] font-semibold tracking-[0.12em] text-ink-faint uppercase">
                  TVA %
                </th>
              )}
              <th className="w-32 px-2.5 pb-2.5 text-right text-[0.7rem] font-semibold tracking-[0.12em] text-ink-faint uppercase">
                Total
              </th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {lignes.map((ligne, i) => (
              <tr key={i} className="border-b border-border align-top">
                <td className="p-0">
                  <div className="flex flex-col gap-1 py-1.5">
                    {produits.length > 0 && (
                      <Select value={ligne.produitId ?? ""} onValueChange={(v) => applyProduit(i, v)}>
                        <SelectTrigger size="sm" className="ml-2.5 h-6 w-fit border-none bg-transparent px-0 text-xs text-ink-faint shadow-none hover:text-ink-soft">
                          <SelectValue placeholder="Choisir dans le catalogue…" />
                        </SelectTrigger>
                        <SelectContent>
                          {produits.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.nom}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    <input
                      className={cellInput}
                      placeholder="Écrivez la prestation…"
                      value={ligne.designation}
                      onChange={(e) => update(i, { designation: e.target.value })}
                      aria-label="Désignation"
                    />
                  </div>
                </td>
                <td className="p-0">
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    className={cn(cellInput, numCell)}
                    value={ligne.quantite}
                    onChange={(e) => update(i, { quantite: Number(e.target.value) })}
                    aria-label="Quantité"
                  />
                </td>
                <td className="p-0">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className={cn(cellInput, numCell)}
                    value={ligne.prixUnitaire}
                    onChange={(e) => update(i, { prixUnitaire: Number(e.target.value) })}
                    aria-label="Prix unitaire"
                  />
                </td>
                <td className="p-0">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    className={cn(cellInput, numCell)}
                    value={ligne.remise}
                    onChange={(e) => update(i, { remise: Number(e.target.value) })}
                    aria-label="Remise en pourcentage"
                  />
                </td>
                {withTva && (
                  <td className="p-0">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      className={cn(cellInput, numCell)}
                      value={ligne.tauxTva ?? 0}
                      onChange={(e) => update(i, { tauxTva: Number(e.target.value) })}
                      aria-label="Taux de TVA"
                    />
                  </td>
                )}
                <td className="px-2.5 py-3 text-right font-mono text-sm font-medium tabular-nums whitespace-nowrap">
                  {formatEUR(ligneTotal(ligne.quantite, ligne.prixUnitaire, ligne.remise))}
                </td>
                <td className="p-0 text-center">
                  <button
                    type="button"
                    onClick={() => removeLigne(i)}
                    disabled={lignes.length === 1}
                    aria-label="Supprimer la ligne"
                    className="inline-flex size-7 items-center justify-center rounded text-ink-faint transition-colors hover:bg-brick-wash hover:text-destructive disabled:pointer-events-none disabled:opacity-40"
                  >
                    <X className="size-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={addLigne}
          className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm font-medium text-ink-soft transition-colors hover:border-rule-strong hover:text-foreground"
        >
          <Plus className="size-3.5" />
          Ajouter une ligne
        </button>
        <button
          type="button"
          onClick={() => setSaveOpen(true)}
          disabled={lignes.every(estVide)}
          className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-ink-faint transition-colors hover:text-ink-soft disabled:pointer-events-none disabled:opacity-40"
        >
          <Save className="size-3.5" />
          Enregistrer comme modèle
        </button>
      </div>

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Enregistrer ces lignes comme modèle</DialogTitle>
          </DialogHeader>
          <Input
            autoFocus
            placeholder="Nom du modèle"
            value={modeleNom}
            onChange={(e) => setModeleNom(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && enregistrerModele()}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setSaveOpen(false)}>
              Annuler
            </Button>
            <Button type="button" onClick={enregistrerModele} disabled={saving || !modeleNom.trim()}>
              {saving ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="ml-auto w-full max-w-80 space-y-1 text-sm">
        <div className="flex justify-between px-2.5 py-1 text-ink-soft">
          <span>Sous-total</span>
          <span className="font-mono">{formatEUR(sousTotal)}</span>
        </div>
        {remises > 0 && (
          <div className="flex justify-between px-2.5 py-1 text-ink-soft">
            <span>Remises</span>
            <span className="font-mono">− {formatEUR(remises)}</span>
          </div>
        )}
        {withTva && tva > 0 && (
          <div className="flex justify-between px-2.5 py-1 text-ink-soft">
            <span>TVA</span>
            <span className="font-mono">{formatEUR(tva)}</span>
          </div>
        )}
        <div className="flex justify-between border-t-[3px] border-double border-t-rule-strong px-2.5 pt-3 text-base font-semibold">
          <span>Total</span>
          <span className="font-mono text-lg">{formatEUR(totalTTC)}</span>
        </div>
        {totalTTC > 0 && (
          <div className="border-t border-border px-2.5 pt-3 text-right font-serif text-sm italic text-ink-soft">
            {documentType === "facture" ? "Arrêté la présente facture à la somme de " : "Arrêté le présent devis à la somme de "}
            {montantEnLettres(totalTTC)}.
          </div>
        )}
      </div>

      {plafond && (
        <div className="flex items-center gap-3 rounded-md border border-border bg-olive-wash/50 px-4 py-3 text-sm text-ink-soft">
          <div className="h-1.5 w-24 shrink-0 overflow-hidden rounded-sm border border-border bg-card">
            <div
              className={cn(
                "h-full",
                pctApres >= 90 ? "bg-destructive" : pctApres >= 70 ? "bg-primary" : "bg-secondary"
              )}
              style={{ width: `${pctApres}%` }}
            />
          </div>
          <span>
            Après encaissement :{" "}
            <strong className="font-mono font-medium text-foreground">{formatEUR(apres)}</strong> sur{" "}
            {formatEUR(plafond.max)} · {pctApres.toFixed(0)} % du plafond.
          </span>
        </div>
      )}
    </div>
  );
}
