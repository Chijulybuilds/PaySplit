import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";

export function Amount({ kobo, className, compact }: { kobo: number; className?: string; compact?: boolean }) {
  return <span className={cn("tabular", className)}>{formatNaira(kobo, { compact })}</span>;
}
