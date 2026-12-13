import { cn } from "@/lib/utils";

const styles: Record<string, string> = {
  SUCCESS: "bg-green/15 text-green-text",
  COMPLETED: "bg-green/15 text-green-text",
  PENDING: "bg-brand/15 text-brand-700",
  PARTIAL: "bg-orange/15 text-orange-text",
  FAILED: "bg-red/10 text-red-text",
  REVERSED: "bg-gray-100 text-gray-700",
  UNAVAILABLE: "bg-red/10 text-red-text",
  AVAILABLE: "bg-green/15 text-green-text",
};

const labels: Record<string, string> = {
  SUCCESS: "Success",
  COMPLETED: "Complete",
  PENDING: "Pending",
  PARTIAL: "Needs attention",
  FAILED: "Failed",
  REVERSED: "Refunded",
  UNAVAILABLE: "Unavailable",
  AVAILABLE: "Available",
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        styles[status] ?? "bg-gray-100 text-gray-700",
      )}
    >
      {label ?? labels[status] ?? status}
    </span>
  );
}
