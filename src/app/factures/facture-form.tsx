"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import type { FactureFormState } from "@/lib/actions/factures";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { LignesEditor, type ProduitOption, type ModeleOption } from "@/components/lignes-editor";

const initialState: FactureFormState = {};

const MODES_PAIEMENT = [
  { value: "VIREMENT", label: "Virement" },
  { value: "CARTE", label: "Carte bancaire" },
  { value: "CHEQUE", label: "Chèque" },
  { value: "ESPECES", label: "Espèces" },
  { value: "PRELEVEMENT", label: "Prélèvement" },
  { value: "AUTRE", label: "Autre" },
];

export function FactureForm({
  clients,
  produits,
  modeles = [],
  defaultClientId,
  action,
  plafond,
}: {
  clients: { id: string; nom: string; prenom: string | null; societe: string | null }[];
  produits: ProduitOption[];
  modeles?: ModeleOption[];
  defaultClientId?: string;
  action: (prevState: FactureFormState, formData: FormData) => Promise<FactureFormState>;
  plafond?: { caAnnee: number; max: number };
}) {
  const [state, formAction, pending] = useActionState(action, initialState);

  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state]);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <form action={formAction} className="space-y-4">
      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 border-b border-border pb-3 font-serif text-base italic">
            Client &amp; dates
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="clientId">Client</Label>
            <Select name="clientId" defaultValue={defaultClientId ?? ""}>
              <SelectTrigger id="clientId" className="w-full">
                <SelectValue placeholder="Choisir un client" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.societe || `${c.prenom ?? ""} ${c.nom}`.trim()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="date">Date</Label>
            <Input id="date" name="date" type="date" defaultValue={today} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="echeance">Échéance</Label>
            <Input id="echeance" name="echeance" type="date" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="modePaiement">Mode de paiement</Label>
            <Select name="modePaiement">
              <SelectTrigger id="modePaiement" className="w-full">
                <SelectValue placeholder="Choisir" />
              </SelectTrigger>
              <SelectContent>
                {MODES_PAIEMENT.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="langue">Langue du document</Label>
            <Select name="langue" defaultValue="FR">
              <SelectTrigger id="langue" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="FR">Français</SelectItem>
                <SelectItem value="EN">English</SelectItem>
              </SelectContent>
            </Select>
          </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 border-b border-border pb-3 font-serif text-base italic">
            Prestations
          </div>
          <LignesEditor name="lignes" produits={produits} modeles={modeles} withTva plafond={plafond} documentType="facture" />
        </CardContent>
      </Card>

      <Button type="submit" disabled={pending}>
        {pending ? "Création…" : "Créer la facture"}
      </Button>
    </form>
  );
}
