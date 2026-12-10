"use client";

import { animate, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";

/**
 * Counts a naira amount up from zero once `active` is true.
 * Shows the final value straight away under reduced motion.
 */
export function Counter({
  to,
  delay = 0,
  duration = 1.1,
  active = true,
  className,
}: {
  to: number;
  delay?: number;
  duration?: number;
  active?: boolean;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [value, setValue] = useState(reduce ? to : 0);

  useEffect(() => {
    if (reduce) {
      setValue(to);
      return;
    }
    if (!active) return;
    const controls = animate(0, to, {
      duration,
      delay,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setValue(Math.round(v)),
    });
    return () => controls.stop();
  }, [to, delay, duration, reduce, active]);

  return <span className={cn("tabular", className)}>{formatNaira(value * 100, { compact: true })}</span>;
}
