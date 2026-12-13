"use client";

import { motion, useInView } from "motion/react";
import { useRef } from "react";

const STEPS = [
  {
    title: "Add the people you pay",
    body: "Save a bank account once. PaySplit checks the account name with the bank before anything is ever sent.",
  },
  {
    title: "Write your rule",
    body: "Take a percentage, a fixed amount, or whatever is left. The split updates as you type, so you can see it before it runs.",
  },
  {
    title: "Get paid",
    body: "When your salary lands, PaySplit splits it, sends each transfer, and keeps a record you can check line by line.",
  },
];

/** A genuine sequence, so it is numbered, and its connecting line draws as it scrolls into view. */
export function Steps() {
  const ref = useRef<HTMLOListElement>(null);
  const inView = useInView(ref, { once: true, margin: "-20% 0px" });

  return (
    <ol ref={ref} className="relative grid gap-10 md:grid-cols-3 md:gap-8">
      <motion.span
        aria-hidden="true"
        className="absolute left-4 top-4 hidden h-px origin-left bg-line md:block"
        style={{ width: "calc(100% - 2rem)" }}
        initial={{ scaleX: 0 }}
        animate={inView ? { scaleX: 1 } : {}}
        transition={{ duration: 1.1, ease: [0.65, 0, 0.35, 1] }}
      />
      {STEPS.map((step, i) => (
        <li key={step.title} className="relative md:pt-12">
          <span className="absolute left-0 top-0 grid size-8 place-items-center rounded-full border border-line bg-ink text-sm font-medium text-brand-300">
            {i + 1}
          </span>
          <h3 className="mt-12 text-lg font-semibold md:mt-0">{step.title}</h3>
          <p className="mt-2 max-w-sm leading-relaxed text-mute">{step.body}</p>
        </li>
      ))}
    </ol>
  );
}
