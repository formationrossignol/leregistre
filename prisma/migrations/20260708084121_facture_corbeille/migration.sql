-- AlterTable
ALTER TABLE "Entreprise" ALTER COLUMN "anneeExercice" SET DEFAULT EXTRACT(year FROM now())::int;

-- AlterTable
ALTER TABLE "Facture" ADD COLUMN     "corbeille" BOOLEAN NOT NULL DEFAULT false;
