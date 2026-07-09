-- AlterTable
ALTER TABLE "Devis" ADD COLUMN     "corbeille" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Entreprise" ALTER COLUMN "anneeExercice" SET DEFAULT EXTRACT(year FROM now())::int;
