import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { updateClient } from "@/lib/actions/clients";
import { ClientForm } from "../../client-form";

export default async function ModifierClientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const client = await db.client.findUnique({ where: { id } });
  if (!client) notFound();

  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Modifier le client</h1>
      <ClientForm
        client={client}
        action={updateClient.bind(null, id)}
        submitLabel="Enregistrer"
      />
    </div>
  );
}
