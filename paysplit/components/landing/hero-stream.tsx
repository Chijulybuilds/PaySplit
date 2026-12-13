"use client";

import { motion, useInView } from "motion/react";
import { useRef } from "react";
import { Counter } from "./counter";

/**
 * The hero: a salary lands and visibly divides into streams.
 * Sequence (desktop), started when the figure scrolls into view: the amount
 * counts up → five streams draw out → each destination appears and counts up
 * → dashes start flowing along the streams.
 */

const SALARY = 600_000;
const H = 460; // svg viewBox height

const STREAMS = [
  { id: "savings", label: "Savings", amount: 200_000, tone: "amber", y: 50 },
  { id: "mum", label: "Mum", amount: 100_000, tone: "stream", y: 140 },
  { id: "brother", label: "Brother", amount: 50_000, tone: "stream", y: 230 },
  { id: "church", label: "Church, 10%", amount: 60_000, tone: "stream", y: 320 },
  { id: "left", label: "Stays with you", amount: 190_000, tone: "mute", y: 410 },
] as const;

const COLORS = {
  amber: "#85caf9",
  stream: "#33a7f5",
  mute: "#92a0bf",
} as const;

const SRC = { x: 215, y: 230 };
const DEST_X = 690;

function streamPath(y: number) {
  return `M${SRC.x} ${SRC.y} C 430 ${SRC.y}, 470 ${y}, ${DEST_X} ${y}`;
}

export function HeroStream() {
  const ref = useRef<HTMLDivElement>(null);
  const go = useInView(ref, { once: true, amount: 0.15 });
  const state = go ? "show" : "hide";

  return (
    <div ref={ref}>
      {/* ≥ md: the full composition */}
      <div
        className="relative mx-auto hidden w-full max-w-5xl md:block"
        style={{ aspectRatio: `1000 / ${H}` }}
        role="img"
        aria-label="A salary of 600,000 naira splitting into savings, three transfers and a remainder"
      >
        <svg viewBox={`0 0 1000 ${H}`} className="absolute inset-0 size-full" fill="none" aria-hidden="true">
          {STREAMS.map((s, i) => (
            <g key={s.id}>
              <motion.path
                d={streamPath(s.y)}
                stroke={COLORS[s.tone]}
                strokeWidth={3 + s.amount / 30_000}
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={
                  go
                    ? { pathLength: 1, opacity: s.tone === "mute" ? 0.45 : 0.9 }
                    : { pathLength: 0, opacity: 0 }
                }
                transition={{ delay: 1.1 + i * 0.12, duration: 0.9, ease: [0.65, 0, 0.35, 1] }}
              />
              <motion.path
                d={streamPath(s.y)}
                stroke="#0b1220"
                strokeWidth={1.5}
                strokeLinecap="round"
                className="stream-flow"
                initial={{ opacity: 0 }}
                animate={go ? { opacity: 0.75 } : { opacity: 0 }}
                transition={{ delay: 2.2 + i * 0.1, duration: 0.6 }}
              />
            </g>
          ))}
        </svg>

        {/* source */}
        <motion.div
          className="absolute left-0 w-[22%] -translate-y-1/2"
          style={{ top: `${(SRC.y / H) * 100}%` }}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={state === "show" ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.5 }}
        >
          <p className="text-sm text-mute">Salary lands</p>
          <p className="mt-1 text-[clamp(1.5rem,3.4vw,2.75rem)] font-semibold leading-none">
            <Counter to={SALARY} delay={0.15} duration={1.0} active={go} />
          </p>
        </motion.div>

        {/* destinations */}
        {STREAMS.map((s, i) => (
          <motion.div
            key={s.id}
            className="absolute w-[28%] -translate-y-1/2"
            style={{ left: `${(DEST_X + 18) / 10}%`, top: `${(s.y / H) * 100}%` }}
            initial={{ opacity: 0, x: -10 }}
            animate={state === "show" ? { opacity: 1, x: 0 } : { opacity: 0, x: -10 }}
            transition={{ delay: 1.8 + i * 0.12, duration: 0.5, ease: "easeOut" }}
          >
            <p className="text-sm text-mute">{s.label}</p>
            <p className="text-[clamp(1rem,1.9vw,1.5rem)] font-medium leading-tight">
              <Counter to={s.amount} delay={1.85 + i * 0.12} duration={0.8} active={go} />
            </p>
          </motion.div>
        ))}
      </div>

      {/* < md: same story as stacked bars */}
      <div className="md:hidden" role="img" aria-label="A salary of 600,000 naira splitting into five destinations">
        <p className="text-sm text-mute">Salary lands</p>
        <p className="mt-1 text-4xl font-semibold leading-none">
          <Counter to={SALARY} delay={0.2} active={go} />
        </p>
        <ul className="mt-6 space-y-4">
          {STREAMS.map((s, i) => (
            <li key={s.id}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm text-mute">{s.label}</span>
                <Counter to={s.amount} delay={0.8 + i * 0.1} duration={0.8} active={go} className="text-base font-medium" />
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink-3">
                <motion.div
                  className="h-full origin-left rounded-full"
                  style={{ background: COLORS[s.tone], width: `${(s.amount / SALARY) * 100}%` }}
                  initial={{ scaleX: 0 }}
                  animate={go ? { scaleX: 1 } : { scaleX: 0 }}
                  transition={{ delay: 0.7 + i * 0.1, duration: 0.8, ease: [0.65, 0, 0.35, 1] }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
