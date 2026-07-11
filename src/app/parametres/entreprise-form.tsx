"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { updateEntreprise, type EntrepriseFormState } from "@/lib/actions/entreprise";
import type { Entreprise } from "@/generated/prisma/client";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const ACTIVITE_LABELS: Record<string, string> = {
  VENTE_MARCHANDISES: "Vente de marchandises (plafond 188 700 €)",
  PRESTATION_BIC: "Prestations de services BIC (plafond 77 700 €)",
  PRESTATION_BNC: "Prestations de services BNC (plafond 77 700 €)",
};

const initialState: EntrepriseFormState = {};

const LOGO_MAX_BYTES = 500 * 1024;

export function EntrepriseForm({ entreprise }: { entreprise: Entreprise }) {
  const [state, formAction, pending] = useActionState(
    updateEntreprise,
    initialState
  );
  const [logoUrl, setLogoUrl] = useState(entreprise.logoUrl ?? "");
  const [logoInputKey, setLogoInputKey] = useState(0);

  useEffect(() => {
    if (state.success) toast.success("Paramètres enregistrés");
    if (state.error) toast.error(state.error);
  }, [state]);

  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > LOGO_MAX_BYTES) {
      toast.error("Logo trop lourd (500 Ko maximum) — réduisez l'image et réessayez.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setLogoUrl(reader.result as string);
    reader.readAsDataURL(file);
  }

  function removeLogo() {
    setLogoUrl("");
    setLogoInputKey((k) => k + 1);
  }

  return (
    <form action={formAction} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Entreprise</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="nom">Nom / raison sociale</Label>
            <Input id="nom" name="nom" defaultValue={entreprise.nom} required />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="adresse">Adresse</Label>
            <Textarea
              id="adresse"
              name="adresse"
              defaultValue={entreprise.adresse ?? ""}
              rows={2}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="siret">SIRET</Label>
            <Input id="siret" name="siret" defaultValue={entreprise.siret ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="telephone">Téléphone</Label>
            <Input
              id="telephone"
              name="telephone"
              defaultValue={entreprise.telephone ?? ""}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              defaultValue={entreprise.email ?? ""}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="logo">Logo</Label>
            <input type="hidden" name="logoUrl" value={logoUrl} />
            <div className="flex items-center gap-3">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt="Logo de l'entreprise"
                  className="h-12 w-12 shrink-0 rounded-md border border-border bg-card object-contain p-1"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-dashed border-rule-strong text-[0.65rem] text-ink-faint">
                  Aucun
                </div>
              )}
              <Input
                key={logoInputKey}
                id="logo"
                type="file"
                accept="image/png,image/jpeg,image/svg+xml"
                onChange={handleLogoChange}
                className="max-w-64"
              />
              {logoUrl && (
                <Button type="button" variant="ghost" size="sm" onClick={removeLogo}>
                  Retirer
                </Button>
              )}
            </div>
            <p className="text-xs text-ink-faint">
              PNG, JPEG ou SVG, 500 Ko maximum. Repris sur les factures, devis et le catalogue produits.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="activiteType">Type d&apos;activité</Label>
            <Select name="activiteType" defaultValue={entreprise.activiteType}>
              <SelectTrigger id="activiteType" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(ACTIVITE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Coordonnées bancaires</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="iban">IBAN</Label>
            <Input id="iban" name="iban" defaultValue={entreprise.iban ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bic">BIC</Label>
            <Input id="bic" name="bic" defaultValue={entreprise.bic ?? ""} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>TVA & mentions légales</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="tvaApplicable"
              defaultChecked={entreprise.tvaApplicable}
              className="size-4"
            />
            TVA applicable (décoché = mention &quot;TVA non applicable, art. 293 B
            du CGI&quot;)
          </label>
          <div className="space-y-1.5">
            <Label htmlFor="mentionsLegales">Mentions légales (pied de facture)</Label>
            <Textarea
              id="mentionsLegales"
              name="mentionsLegales"
              defaultValue={entreprise.mentionsLegales ?? ""}
              rows={3}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="conditionsGenerales">Conditions générales</Label>
            <Textarea
              id="conditionsGenerales"
              name="conditionsGenerales"
              defaultValue={entreprise.conditionsGenerales ?? ""}
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      <Button type="submit" disabled={pending}>
        {pending ? "Enregistrement…" : "Enregistrer"}
      </Button>
    </form>
  );
}
