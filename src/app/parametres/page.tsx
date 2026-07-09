import Link from "next/link";
import { Trash2, ChevronRight } from "lucide-react";
import { getEntreprise } from "@/lib/actions/entreprise";
import { Card } from "@/components/ui/card";
import { EntrepriseForm } from "./entreprise-form";

export default async function ParametresPage() {
  const entreprise = await getEntreprise();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Paramètres</h1>
        <p className="text-sm text-muted-foreground">
          Informations de votre micro-entreprise, utilisées sur devis et
          factures.
        </p>
      </div>
      <EntrepriseForm entreprise={entreprise} />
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
