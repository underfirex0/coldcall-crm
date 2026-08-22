"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function SimpleBarChart({
  data,
  dataKey,
  labelKey,
  color = "#2F7A63",
}: {
  data: Record<string, unknown>[];
  dataKey: string;
  labelKey: string;
  color?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E7E4DC" vertical={false} />
        <XAxis
          dataKey={labelKey}
          tick={{ fontSize: 11, fill: "#6B6A62" }}
          axisLine={{ stroke: "#E7E4DC" }}
          tickLine={false}
        />
        <YAxis tick={{ fontSize: 11, fill: "#6B6A62" }} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip
          contentStyle={{ borderRadius: 12, border: "1px solid #E7E4DC", fontSize: 12 }}
          cursor={{ fill: "#2F7A6310" }}
        />
        <Bar dataKey={dataKey} fill={color} radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
