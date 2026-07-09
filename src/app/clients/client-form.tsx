"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import type { ClientFormState } from "@/lib/actions/clients";
import type { Client } from "@/generated/prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";

const initialState: ClientFormState = {};

export function ClientForm({
  client,
  action,
  submitLabel = "Enregistrer",
}: {
  client?: Client;
  action: (prevState: ClientFormState, formData: FormData) => Promise<ClientFormState>;
  submitLabel?: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);

  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={formAction} className="space-y-4">
      <Card>
        <CardContent className="grid gap-4 pt-6 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="nom">Nom</Label>
            <Input id="nom" name="nom" defaultValue={client?.nom} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="prenom">Prénom</Label>
            <Input id="prenom" name="prenom" defaultValue={client?.prenom ?? ""} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="societe">Société</Label>
            <Input id="societe" name="societe" defaultValue={client?.societe ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="siret">SIRET</Label>
            <Input id="siret" name="siret" defaultValue={client?.siret ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tva">N° TVA</Label>
            <Input id="tva" name="tva" defaultValue={client?.tva ?? ""} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="adresse">Adresse</Label>
            <Textarea
              id="adresse"
              name="adresse"
              defaultValue={client?.adresse ?? ""}
              rows={2}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="telephone">Téléphone</Label>
            <Input
              id="telephone"
              name="telephone"
              defaultValue={client?.telephone ?? ""}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              defaultValue={client?.email ?? ""}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="siteWeb">Site web</Label>
            <Input id="siteWeb" name="siteWeb" defaultValue={client?.siteWeb ?? ""} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              name="notes"
              defaultValue={client?.notes ?? ""}
              rows={3}
            />
          </div>
        </CardContent>
      </Card>
      <Button type="submit" disabled={pending}>
        {pending ? "Enregistrement…" : submitLabel}
      </Button>
    </form>
  );
}
