"use client";

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

// Palette catégorielle validée (CVD-safe, ordre fixe — voir dataviz skill).
const COULEURS = [
  "#9C4A3B", // brique
  "#0077A3", // bleu-encre
  "#C08A34", // ocre
  "#55702A", // olive
  "#8C3F74", // prune
  "#B8860B", // ambre
  "#7A6F62", // Autres (neutre)
];

function formatEUR(value: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(value);
}

export function CAParClientChart({ data }: { data: { nom: string; total: number }[] }) {
  const totalGlobal = data.reduce((s, d) => s + d.total, 0);

  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={data}
          dataKey="total"
          nameKey="nom"
          innerRadius={56}
          outerRadius={90}
          paddingAngle={2}
          strokeWidth={2}
          stroke="var(--card)"
          label={({ percent }) =>
            percent && percent >= 0.08 ? `${Math.round(percent * 100)}%` : ""
          }
          labelLine={false}
        >
          {data.map((d, i) => (
            <Cell key={d.nom} fill={COULEURS[i % COULEURS.length]} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value, name) => [
            `${formatEUR(Number(value ?? 0))} (${
              totalGlobal > 0 ? Math.round((Number(value ?? 0) / totalGlobal) * 100) : 0
            }%)`,
            name,
          ]}
        />
        <Legend
          layout="vertical"
          verticalAlign="middle"
          align="right"
          wrapperStyle={{ fontSize: 12 }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
