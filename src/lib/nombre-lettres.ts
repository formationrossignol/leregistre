const UNITES = [
  "zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix",
  "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf",
];
const DIZAINES: Record<number, string> = {
  2: "vingt", 3: "trente", 4: "quarante", 5: "cinquante", 6: "soixante",
};

function moinsDeCent(n: number): string {
  if (n < 20) return UNITES[n];
  const d = Math.floor(n / 10);
  const u = n % 10;
  if (d === 7) return u === 1 ? "soixante et onze" : "soixante-" + UNITES[10 + u];
  if (d === 9) return "quatre-vingt-" + UNITES[10 + u];
  if (d === 8) return u === 0 ? "quatre-vingts" : "quatre-vingt-" + UNITES[u];
  if (u === 0) return DIZAINES[d];
  if (u === 1) return DIZAINES[d] + " et un";
  return DIZAINES[d] + "-" + UNITES[u];
}

function moinsDeMille(n: number, suivi: boolean): string {
  const c = Math.floor(n / 100);
  const r = n % 100;
  let out: string;
  if (c === 0) {
    out = moinsDeCent(n);
  } else {
    const tete = c === 1 ? "cent" : UNITES[c] + " cents";
    out = r === 0 ? tete : (c === 1 ? "cent" : UNITES[c] + " cent") + " " + moinsDeCent(r);
  }
  // « quatre-vingts » et « deux cents » perdent leur s devant un autre numéral
  if (suivi) out = out.replace(/(vingt|cent)s$/, "$1");
  return out;
}

function enLettres(n: number): string {
  if (n === 0) return "zéro";
  const parts: string[] = [];
  const millions = Math.floor(n / 1e6);
  const milliers = Math.floor((n % 1e6) / 1000);
  const reste = n % 1000;
  if (millions) parts.push(millions === 1 ? "un million" : moinsDeMille(millions, false) + " millions");
  if (milliers) parts.push(milliers === 1 ? "mille" : moinsDeMille(milliers, true) + " mille");
  if (reste) parts.push(moinsDeMille(reste, false));
  return parts.join(" ");
}

/** Convertit un montant en euros en toutes lettres, pour l'arrêté de compte. */
export function montantEnLettres(montant: number): string {
  const euros = Math.floor(montant);
  const centimes = Math.round((montant - euros) * 100);
  let out = enLettres(euros) + (euros > 1 ? " euros" : " euro");
  if (centimes > 0) {
    out += " et " + enLettres(centimes) + (centimes > 1 ? " centimes" : " centime");
  }
  return out;
}
