"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import type { DevisFormState } from "@/lib/actions/devis";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { LignesEditor, type LigneEditable, type ProduitOption, type ModeleOption } from "@/components/lignes-editor";

const initialState: DevisFormState = {};

export function DevisForm({
  clients,
  produits,
  modeles = [],
  defaultClientId,
  devis,
  action,
  submitLabel = "Créer le devis",
}: {
  clients: { id: string; nom: string; prenom: string | null; societe: string | null }[];
  produits: ProduitOption[];
  modeles?: ModeleOption[];
  defaultClientId?: string;
  devis?: {
    clientId: string;
    date: Date;
    dateValidite: Date | null;
    langue?: string;
    notes: string | null;
    lignes: LigneEditable[];
  };
  action: (prevState: DevisFormState, formData: FormData) => Promise<DevisFormState>;
  submitLabel?: string;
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
            <Select
              name="clientId"
              defaultValue={devis?.clientId ?? defaultClientId ?? ""}
            >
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
            <Input
              id="date"
              name="date"
              type="date"
              defaultValue={devis ? devis.date.toISOString().slice(0, 10) : today}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dateValidite">Date de validité</Label>
            <Input
              id="dateValidite"
              name="dateValidite"
              type="date"
              defaultValue={devis?.dateValidite?.toISOString().slice(0, 10) ?? ""}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="langue">Langue du document</Label>
            <Select name="langue" defaultValue={devis?.langue ?? "FR"}>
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
          <LignesEditor
            name="lignes"
            initialLignes={devis?.lignes}
            produits={produits}
            modeles={modeles}
            documentType="devis"
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6 space-y-1.5">
          <div className="mb-2 border-b border-border pb-3 font-serif text-base italic">
            Notes
          </div>
          <Label htmlFor="notes">Visible sur le devis</Label>
          <Textarea
            id="notes"
            name="notes"
            defaultValue={devis?.notes ?? ""}
            rows={3}
          />
        </CardContent>
      </Card>

      <Button type="submit" disabled={pending}>
        {pending ? "Enregistrement…" : submitLabel}
      </Button>
    </form>
  );
}
