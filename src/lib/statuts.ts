import type { StampTone } from "@/components/stamp-badge";

export const DEVIS_STATUT_LABEL: Record<string, string> = {
  BROUILLON: "Brouillon",
  ENVOYE: "Envoyé",
  ACCEPTE: "Accepté",
  REFUSE: "Refusé",
  EXPIRE: "Expiré",
};

export const DEVIS_STATUT_TONE: Record<string, StampTone> = {
  BROUILLON: "encre",
  ENVOYE: "ardoise",
  ACCEPTE: "olive",
  REFUSE: "brique",
  EXPIRE: "brique",
};

export const FACTURE_STATUT_LABEL: Record<string, string> = {
  NON_PAYE: "Non payé",
  PARTIELLEMENT_PAYE: "Partiellement payé",
  PAYE: "Payé",
  EN_RETARD: "En retard",
};

export const FACTURE_STATUT_TONE: Record<string, StampTone> = {
  NON_PAYE: "ardoise",
  PARTIELLEMENT_PAYE: "ardoise",
  PAYE: "olive",
  EN_RETARD: "brique",
};
