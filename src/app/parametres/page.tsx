import Link from "next/link";
import { Trash2, ChevronRight } from "lucide-react";
import { getEntreprise } from "@/lib/actions/entreprise";
import { listModeles } from "@/lib/actions/modeles";
import { Card } from "@/components/ui/card";
import { EntrepriseForm } from "./entreprise-form";
import { ModelesSection } from "./modeles-section";
import type { LigneEditable } from "@/components/lignes-editor";

export default async function ParametresPage() {
  const [entreprise, modeles] = await Promise.all([getEntreprise(), listModeles()]);

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <div className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">
          Informations reprises sur vos devis et factures
        </div>
        <h1 className="text-3xl">Paramètres</h1>
      </div>
      <EntrepriseForm entreprise={entreprise} />
      <ModelesSection
        modeles={modeles.map((m) => ({
          id: m.id,
          nom: m.nom,
          type: m.type,
          lignes: m.lignes as unknown as LigneEditable[],
        }))}
      />
      <Link href="/corbeille">
        <Card className="p-4 flex items-center justify-between hover:bg-accent/40 transition-colors">
          <span className="flex items-center gap-2.5 text-sm font-medium">
            <Trash2 className="size-4 text-muted-foreground" />
            Corbeille
          </span>
          <ChevronRight className="size-4 text-muted-foreground" />
        </Card>
      </Link>
    </div>
  );
}
