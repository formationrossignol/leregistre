"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { FileMinus } from "lucide-react";
import { creerAvoir, type AvoirFormState } from "@/lib/actions/factures";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const initialState: AvoirFormState = {};

export function AvoirForm({ factureId, totalRestant }: { factureId: string; totalRestant: number }) {
  const [open, setOpen] = useState(false);
  const action = creerAvoir.bind(null, factureId);
  const [state, formAction, pending] = useActionState(action, initialState);

  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <FileMinus className="size-4" />
          Créer un avoir
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nouvel avoir</DialogTitle>
        </DialogHeader>
        <form
          action={async (formData) => {
            await formAction(formData);
            setOpen(false);
          }}
          className="space-y-3"
        >
          <div className="space-y-1.5">
            <Label htmlFor="montant">Montant (€)</Label>
            <Input
              id="montant"
              name="montant"
              type="number"
              step="0.01"
              min="0"
              defaultValue={totalRestant.toFixed(2)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="motif">Motif</Label>
            <Input id="motif" name="motif" />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="total" className="size-4" />
            Avoir total
          </label>
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? "Création…" : "Créer l'avoir"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
