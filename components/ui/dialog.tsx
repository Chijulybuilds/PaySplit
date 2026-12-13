"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Modal built on the native <dialog>: the browser traps focus, closes on Esc,
 * restores focus to the opener and makes the page behind inert. We add the
 * backdrop-click close and the styling.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onClose={onClose}
      onClick={(e) => {
        // A click on the backdrop lands on the <dialog> element itself.
        if (e.target === ref.current) onClose();
      }}
      className={cn(
        "dialog-in m-auto w-[min(678px,calc(100vw-2rem))] rounded-3xl border border-hair bg-white p-0 text-fg shadow-2xl backdrop:bg-black/50",
        className,
      )}
    >
      {open && (
        <div className="relative px-6 pb-6 pt-8 sm:px-10">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-4 top-4 grid size-9 place-items-center rounded-full text-subtle hover:bg-gray-50 hover:text-fg"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
          <h2 id={titleId} className="text-center text-2xl font-semibold tracking-tight text-brand-850">
            {title}
          </h2>
          {description && (
            <p id={descId} className="mx-auto mt-1.5 max-w-md text-center text-sm text-subtle">
              {description}
            </p>
          )}
          <div className="mt-6">{children}</div>
        </div>
      )}
    </dialog>
  );
}
