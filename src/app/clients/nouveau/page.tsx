import { createClient } from "@/lib/actions/clients";
import { ClientForm } from "../client-form";

export default function NouveauClientPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Nouveau client</h1>
      <ClientForm action={createClient} submitLabel="Créer le client" />
    </div>
  );
}
