"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatNaira } from "@/lib/money";

export interface FlowPoint {
  label: string;
  wallets: number;
  beneficiaries: number;
}

/** Wallets go up in blue, beneficiaries down in black, as in the dashboard design. */
export function CashFlowChart({ data }: { data: FlowPoint[] }) {
  const rows = data.map((d) => ({ label: d.label, wallets: d.wallets / 100, beneficiaries: -d.beneficiaries / 100 }));
  const empty = rows.every((r) => r.wallets === 0 && r.beneficiaries === 0);
  return (
    <div>
      <div className="h-64 w-full" role="img" aria-label="Bar chart of money sent to wallets and beneficiaries over the last nine months">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} stackOffset="sign" margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#e4e7ec" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#6b6b6b" }} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={52}
              tick={{ fontSize: 12, fill: "#6b6b6b" }}
              tickFormatter={(v: number) => formatNaira(Math.abs(v) * 100, { compact: true })}
            />
            <Tooltip
              cursor={{ fill: "rgba(51,167,245,0.08)" }}
              formatter={(v, name) => [formatNaira(Math.abs(Number(v)) * 100), name === "wallets" ? "To wallets" : "To beneficiaries"]}
              contentStyle={{ borderRadius: 12, border: "1px solid #e4e7ec", fontSize: 13 }}
            />
            <Bar dataKey="wallets" stackId="a" fill="#33a7f5" radius={[6, 6, 0, 0]} maxBarSize={28} />
            <Bar dataKey="beneficiaries" stackId="a" fill="#141414" radius={[0, 0, 6, 6]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {empty && <p className="mt-2 text-center text-sm text-subtle">Your first split will appear here.</p>}
      <ul className="mt-3 flex gap-5 text-sm text-subtle">
        <li className="flex items-center gap-2"><span className="size-2.5 rounded-sm bg-brand" aria-hidden="true" />To wallets</li>
        <li className="flex items-center gap-2"><span className="size-2.5 rounded-sm bg-fg" aria-hidden="true" />To beneficiaries</li>
      </ul>
    </div>
  );
}
