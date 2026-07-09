"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const MOIS = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];

export function CAChart({ data }: { data: number[] }) {
  const chartData = data.map((montant, i) => ({ mois: MOIS[i], montant }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={chartData}>
        <XAxis dataKey="mois" fontSize={12} tickLine={false} axisLine={false} />
        <YAxis fontSize={12} tickLine={false} axisLine={false} width={40} />
        <Tooltip
          formatter={(value) =>
            new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(
              Number(value ?? 0)
            )
          }
        />
        <Bar dataKey="montant" fill="var(--primary)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
