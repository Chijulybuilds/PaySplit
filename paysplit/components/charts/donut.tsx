import { formatNaira } from "@/lib/money";

/** Plain SVG donut: planned split between wallets, beneficiaries and what stays unallocated. */
export function Donut({ wallets, beneficiaries, baseline }: { wallets: number; beneficiaries: number; baseline: number | null }) {
  const total = Math.max(baseline ?? 0, wallets + beneficiaries);
  const r = 52;
  const c = 2 * Math.PI * r;
  const seg = (v: number) => (total ? (v / total) * c : 0);
  const w = seg(wallets);
  const b = seg(beneficiaries);
  const pct = total ? Math.round(((wallets + beneficiaries) / total) * 100) : 0;
  return (
    <figure className="flex flex-wrap items-center gap-6">
      <svg viewBox="0 0 140 140" className="size-36 shrink-0 -rotate-90" role="img" aria-label={`${pct}% of salary is allocated`}>
        <circle cx="70" cy="70" r={r} fill="none" stroke="#ebebeb" strokeWidth="16" />
        <circle cx="70" cy="70" r={r} fill="none" stroke="#33a7f5" strokeWidth="16" strokeDasharray={`${w} ${c - w}`} />
        <circle cx="70" cy="70" r={r} fill="none" stroke="#141414" strokeWidth="16" strokeDasharray={`${b} ${c - b}`} strokeDashoffset={-w} />
        <text x="70" y="76" textAnchor="middle" transform="rotate(90 70 70)" className="fill-fg text-[22px] font-semibold">{pct}%</text>
      </svg>
      <figcaption className="space-y-3 text-sm">
        <p className="flex items-center gap-2"><span className="size-2.5 rounded-sm bg-brand" aria-hidden="true" /><span className="text-subtle">Wallets</span><span className="tabular ml-auto pl-4 font-medium">{formatNaira(wallets)}</span></p>
        <p className="flex items-center gap-2"><span className="size-2.5 rounded-sm bg-fg" aria-hidden="true" /><span className="text-subtle">Beneficiaries</span><span className="tabular ml-auto pl-4 font-medium">{formatNaira(beneficiaries)}</span></p>
      </figcaption>
    </figure>
  );
}
