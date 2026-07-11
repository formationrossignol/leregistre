import { createClient } from "@/lib/actions/clients";
import { ClientForm } from "../client-form";

export default function NouveauClientPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <div className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">
          Fichier clients
        </div>
        <h1 className="text-3xl">Nouveau client</h1>
      </div>
      <ClientForm action={createClient} submitLabel="Créer le client" />
    </div>
  );
}
