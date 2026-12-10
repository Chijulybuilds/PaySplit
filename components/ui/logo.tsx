import Link from "next/link";
import { cn } from "@/lib/utils";

/** One line in, three lines out. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={cn("size-6", className)} aria-hidden="true">
      <path d="M2 12h7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M9 12c4 0 4-6 9-6h4" stroke="#ffb224" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M9 12h13" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M9 12c4 0 4 6 9 6h4" stroke="#5c95ff" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2 text-paper", className)}>
      <LogoMark />
      <span className="text-lg font-semibold tracking-tight">PaySplit</span>
    </Link>
  );
}
