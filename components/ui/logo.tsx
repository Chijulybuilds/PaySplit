import Link from "next/link";
import { cn } from "@/lib/utils";

/** Rounded tile cut by a diagonal: one stream becomes two. Matches the Figma brand mark. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={cn("size-7", className)} aria-hidden="true">
      <rect x="1.5" y="1.5" width="29" height="29" rx="9" transform="rotate(-8 16 16)" fill="#33a7f5" />
      <path d="M6 24.5 26 7.5" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M12 24.5 25.5 13" stroke="#2279b3" strokeWidth="2.6" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

export function Logo({
  href = "/",
  className,
  tone = "dark",
}: {
  href?: string;
  className?: string;
  /** "dark" = for dark backgrounds (white text); "light" = for white backgrounds. */
  tone?: "dark" | "light";
}) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5", tone === "dark" ? "text-white" : "text-fg", className)}>
      <LogoMark />
      <span className="text-[17px] font-semibold tracking-tight">Paysplit</span>
    </Link>
  );
}
