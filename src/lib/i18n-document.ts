import type { DevisStatut, FactureStatut, Langue } from "@/generated/prisma/enums";
import { DEVIS_STATUT_LABEL, FACTURE_STATUT_LABEL } from "@/lib/statuts";

export const DOCUMENT_LABELS: Record<Langue, Record<string, string>> = {
  FR: {
    factureTitle: "Facture",
    devisTitle: "Devis",
    dateLabel: "Date",
    echeanceLabel: "Échéance",
    validiteLabel: "Valable jusqu'au",
    adresseA: "Adressé à",
    designation: "Désignation",
    qte: "Qté",
    prixUnitaireHT: "P.U. HT",
    prixUnitaire: "P.U.",
    remise: "Remise",
    tva: "TVA",
    totalHT: "Total HT",
    total: "Total",
    totalTTC: "Total TTC",
    modeReglement: "Mode de règlement",
    arreteFacture: "Arrêté la présente facture à la somme de",
    arreteDevis: "Arrêté le présent devis à la somme de",
    signeLe: "Signé le",
    annulee: "Annulée",
  },
  EN: {
    factureTitle: "Invoice",
    devisTitle: "Quote",
    dateLabel: "Date",
    echeanceLabel: "Due date",
    validiteLabel: "Valid until",
    adresseA: "Bill to",
    designation: "Description",
    qte: "Qty",
    prixUnitaireHT: "Unit price (excl. VAT)",
    prixUnitaire: "Unit price",
    remise: "Discount",
    tva: "VAT",
    totalHT: "Subtotal",
    total: "Total",
    totalTTC: "Total (incl. VAT)",
    modeReglement: "Payment method",
    arreteFacture: "This invoice is settled for the amount of",
    arreteDevis: "This quote is settled for the amount of",
    signeLe: "Signed on",
    annulee: "Cancelled",
  },
};

export const DOCUMENT_LOCALE: Record<Langue, string> = {
  FR: "fr-FR",
  EN: "en-GB",
};

const FACTURE_STATUT_LABEL_EN: Record<FactureStatut, string> = {
  NON_PAYE: "Unpaid",
  PARTIELLEMENT_PAYE: "Partially paid",
  PAYE: "Paid",
  EN_RETARD: "Overdue",
  ANNULEE: "Cancelled",
};

const DEVIS_STATUT_LABEL_EN: Record<DevisStatut, string> = {
  BROUILLON: "Draft",
  ENVOYE: "Sent",
  ACCEPTE: "Accepted",
  REFUSE: "Declined",
  EXPIRE: "Expired",
};

const MODE_PAIEMENT_LABEL: Record<Langue, Record<string, string>> = {
  FR: {
    VIREMENT: "Virement",
    CARTE: "Carte bancaire",
    CHEQUE: "Chèque",
    ESPECES: "Espèces",
    PRELEVEMENT: "Prélèvement",
    AUTRE: "Autre",
  },
  EN: {
    VIREMENT: "Bank transfer",
    CARTE: "Card",
    CHEQUE: "Cheque",
    ESPECES: "Cash",
    PRELEVEMENT: "Direct debit",
    AUTRE: "Other",
  },
};

export function factureStatutLabel(langue: Langue, statut: FactureStatut): string {
  return langue === "EN" ? FACTURE_STATUT_LABEL_EN[statut] : FACTURE_STATUT_LABEL[statut];
}

export function devisStatutLabel(langue: Langue, statut: DevisStatut): string {
  return langue === "EN" ? DEVIS_STATUT_LABEL_EN[statut] : DEVIS_STATUT_LABEL[statut];
}

export function modePaiementLabel(langue: Langue, mode: string): string {
  return MODE_PAIEMENT_LABEL[langue][mode] ?? mode;
}
