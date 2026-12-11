"use client";

import { LayoutDashboard, ListChecks, ReceiptText, Settings, SlidersHorizontal, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/rules", label: "Rules", icon: SlidersHorizontal },
  { href: "/recipients", label: "Recipients", icon: Users },
  { href: "/transactions", label: "Transactions", icon: ReceiptText },
  { href: "/simulate", label: "Add salary", icon: ListChecks },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="App" className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active ? "bg-ink-3 text-paper" : "text-mute hover:bg-ink-2 hover:text-paper",
            )}
          >
            <Icon className={cn("size-4", active && "text-amber")} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
