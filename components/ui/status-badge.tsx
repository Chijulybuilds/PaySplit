import { cn } from "@/lib/utils";

const styles: Record<string, string> = {
  SUCCESS: "bg-ok/10 text-ok",
  COMPLETED: "bg-ok/10 text-ok",
  PENDING: "bg-stream/10 text-stream",
  PARTIAL: "bg-amber/10 text-amber",
  FAILED: "bg-bad/10 text-bad",
  REVERSED: "bg-mute/10 text-mute",
};

const labels: Record<string, string> = {
  SUCCESS: "Sent",
  COMPLETED: "Complete",
  PENDING: "Sending",
  PARTIAL: "Needs attention",
  FAILED: "Failed",
  REVERSED: "Refunded",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        styles[status] ?? "bg-mute/10 text-mute",
      )}
    >
      {labels[status] ?? status}
    </span>
  );
}
