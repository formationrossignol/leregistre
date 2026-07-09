const TONES = {
  encre: "stamp--encre",
  ocre: "stamp--ocre",
  olive: "stamp--olive",
  brique: "stamp--brique",
  ardoise: "stamp--ardoise",
} as const;

export type StampTone = keyof typeof TONES;

// Rotation déterministe (pas de Math.random : évite les écarts SSR/CSR).
function seededRotation(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  const normalized = (Math.abs(hash) % 41) / 10 - 2; // -2 .. +2
  return Math.round(normalized * 10) / 10;
}

export function StampBadge({
  children,
  tone = "encre",
  seed,
  className = "",
}: {
  children: React.ReactNode;
  tone?: StampTone;
  seed: string;
  className?: string;
}) {
  // Le brouillon (encre) reste droit — seuls les tampons encrés sont de travers.
  const rotation = tone === "encre" ? 0 : seededRotation(seed + tone);
  return (
    <span
      className={`stamp ${TONES[tone]} ${className}`}
      style={{ "--rot": `${rotation}deg` } as React.CSSProperties}
    >
      {children}
    </span>
  );
}
