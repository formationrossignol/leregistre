"use client";

import {
  Area,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const MOIS = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];

const fmt = (v: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(v);

export function CACumuleChart({
  caParMois,
  plafond,
  moisCourant,
}: {
  caParMois: number[];
  plafond: number;
  moisCourant: number;
}) {
  const cumulParMois = caParMois.reduce<number[]>((acc, m) => {
    acc.push((acc.at(-1) ?? 0) + m);
    return acc;
  }, []);
  const cumulCourant = cumulParMois[moisCourant];
  const tauxMensuel = moisCourant > 0 ? cumulCourant / (moisCourant + 1) : cumulCourant;

  const data = MOIS.map((mois, i) => ({
    mois,
    realise: i <= moisCourant ? cumulParMois[i] : null,
    projection: i >= moisCourant ? cumulCourant + tauxMensuel * (i - moisCourant) : null,
  }));

  return (
    <ResponsiveContainer width="100%" height={240}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <XAxis dataKey="mois" fontSize={11} tickLine={false} axisLine={false} stroke="var(--ink-faint)" />
        <YAxis fontSize={11} tickLine={false} axisLine={false} width={44} stroke="var(--ink-faint)" />
        <Tooltip
          formatter={(value) => fmt(Number(value ?? 0))}
          contentStyle={{
            background: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius)",
            fontSize: "0.8rem",
          }}
        />
        <ReferenceLine
          y={plafond}
          stroke="var(--destructive)"
          strokeDasharray="6 5"
          strokeOpacity={0.65}
          label={{
            value: `plafond · ${fmt(plafond)}`,
            position: "insideTopRight",
            fill: "var(--destructive)",
            fontSize: 11,
          }}
        />
        <Area
          type="monotone"
          dataKey="realise"
          stroke="var(--secondary)"
          strokeWidth={2.5}
          fill="var(--secondary)"
          fillOpacity={0.08}
          connectNulls={false}
          dot={false}
        />
        <Line
          type="monotone"
          dataKey="projection"
          stroke="var(--ink-faint)"
          strokeWidth={1.5}
          strokeDasharray="2 6"
          dot={false}
          connectNulls
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
