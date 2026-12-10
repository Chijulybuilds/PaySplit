import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";

/** Money in the monospace face so columns of figures line up. */
export function Amount({
  kobo,
  className,
  compact,
}: {
  kobo: number;
  className?: string;
  compact?: boolean;
}) {
  return <span className={cn("tabular", className)}>{formatNaira(kobo, { compact })}</span>;
}
