import { cn } from "@/lib/utils";

export type Segment = { label: string; kobo: number; tone: "amber" | "stream" | "mute" };

const toneClass = { amber: "bg-amber", stream: "bg-stream", mute: "bg-mute/60" } as const;

/** One bar showing how an income was divided. Widths are proportional. */
export function AllocationBar({ segments }: { segments: Segment[] }) {
  const total = segments.reduce((s, x) => s + x.kobo, 0);
  if (total <= 0) return null;

  return (
    <div
      className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-ink-3"
      role="img"
      aria-label={segments.map((s) => `${s.label} ${Math.round((s.kobo / total) * 100)}%`).join(", ")}
    >
      {segments
        .filter((s) => s.kobo > 0)
        .map((s) => (
          <div
            key={s.label}
            className={cn("h-full first:rounded-l-full last:rounded-r-full", toneClass[s.tone])}
            style={{ width: `${(s.kobo / total) * 100}%` }}
          />
        ))}
    </div>
  );
}
