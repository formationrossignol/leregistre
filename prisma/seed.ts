import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const db = new PrismaClient({ adapter });

async function main() {
  const existing = await db.entreprise.findFirst();
  if (!existing) {
    await db.entreprise.create({
      data: {
        nom: "Mon Auto-Entreprise",
        activiteType: "PRESTATION_BIC",
        tvaApplicable: false,
        mentionsLegales: "TVA non applicable, art. 293 B du CGI",
      },
    });
    console.log("Entreprise par défaut créée.");
  } else {
    console.log("Entreprise déjà existante, rien à faire.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
