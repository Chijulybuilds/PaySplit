import { cn } from "@/lib/utils";

const control =
  "h-10 w-full rounded-lg border border-line bg-ink-2 px-3 text-sm text-paper placeholder:text-mute/70 transition-colors hover:border-mute/50 focus-visible:border-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber/30 disabled:opacity-50";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(control, className)} {...props} />;
}

export function Select({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <select className={cn(control, "appearance-none pr-8", className)} {...props}>
      {children}
    </select>
  );
}

export function Label({ className, ...props }: React.ComponentProps<"label">) {
  return <label className={cn("mb-1.5 block text-sm font-medium text-paper", className)} {...props} />;
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-sm text-bad">
      {message}
    </p>
  );
}

export function Hint({ children }: { children: React.ReactNode }) {
  return <p className="mt-1.5 text-sm text-mute">{children}</p>;
}
