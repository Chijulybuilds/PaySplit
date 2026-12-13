"use client";

import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    // "user" honours the OS-level reduced-motion setting everywhere.
    <MotionConfig reducedMotion="user">
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: "#ffffff",
            border: "1px solid var(--color-hair)",
            color: "var(--color-fg)",
            fontFamily: "var(--font-sans)",
          },
        }}
      />
    </MotionConfig>
  );
}
