"use client";

import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    // "user" honours the OS-level reduced-motion setting everywhere.
    <MotionConfig reducedMotion="user">
      {children}
      <Toaster
        theme="dark"
        position="bottom-right"
        toastOptions={{
          style: {
            background: "var(--color-ink-3)",
            border: "1px solid var(--color-line)",
            color: "var(--color-paper)",
          },
        }}
      />
    </MotionConfig>
  );
}
