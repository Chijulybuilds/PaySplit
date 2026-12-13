"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/transactions", label: "Transactions" },
  { href: "/wallets", label: "Destination" },
  { href: "/rules", label: "Split Rules" },
];

export function TopNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="no-scrollbar flex h-full items-stretch gap-1 overflow-x-auto">
      {ITEMS.map(({ href, label }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex items-center whitespace-nowrap px-3 text-sm transition-colors sm:px-4",
              active ? "font-semibold text-fg" : "text-gray-800 hover:text-fg",
            )}
          >
            {label}
            {active && <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-brand" aria-hidden="true" />}
          </Link>
        );
      })}
    </nav>
  );
}
