import { db } from "@/lib/db";
import { ImportReview } from "./import-review";

export default async function ImporterFacturesPage() {
  const clients = await db.client.findMany({
    where: { archive: false },
    orderBy: { nom: "asc" },
    select: { id: true, nom: true, prenom: true, societe: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Importer des factures</h1>
        <p className="text-sm text-muted-foreground">
          Depuis un export CSV ou des PDF de factures existantes.
        </p>
      </div>
      <ImportReview clients={clients} />
    </div>
  );
}
