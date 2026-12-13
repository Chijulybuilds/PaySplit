import { cn } from "@/lib/utils";

/** The big rounded container each Figma screen sits in. */
export function Panel({ className, ...props }: React.ComponentProps<"section">) {
  return <section className={cn("rounded-[28px] border border-hair bg-white p-3 sm:p-4", className)} {...props} />;
}

/** The soft grey inner block that holds a table or a form. */
export function Inset({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("rounded-3xl border border-hair bg-gray-50/70 p-3 sm:p-4", className)} {...props} />;
}

/** A white card with the light blue tint at the top. */
export function TintCard({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("card-tint rounded-3xl border border-hair/70 p-5", className)} {...props} />;
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="grid place-items-center px-6 py-12 text-center">
      <p className="text-base font-semibold text-fg">{title}</p>
      <p className="mt-1.5 max-w-sm text-sm text-subtle">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
