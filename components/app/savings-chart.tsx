"use client";

import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatNaira } from "@/lib/money";

export function SavingsChart({ points }: { points: { label: string; kobo: number }[] }) {
  return (
    <div className="h-48 w-full" role="img" aria-label="Savings balance over time">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="savingsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffb224" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#ffb224" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="label" stroke="#92a0bf" fontSize={12} tickLine={false} axisLine={false} />
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Tooltip
            cursor={{ stroke: "#243357" }}
            contentStyle={{
              background: "#172340",
              border: "1px solid #243357",
              borderRadius: 8,
              color: "#edf1f8",
              fontSize: 13,
            }}
            formatter={(v) => [formatNaira(Number(v)), "Savings"]}
          />
          <Area
            type="monotone"
            dataKey="kobo"
            stroke="#ffb224"
            strokeWidth={2}
            fill="url(#savingsFill)"
            isAnimationActive
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
