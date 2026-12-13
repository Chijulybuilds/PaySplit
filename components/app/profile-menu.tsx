"use client";

import { ChevronDown, LogOut, Settings, ShieldCheck, Landmark } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOutAction } from "@/server/actions/auth";

export function Avatar({ name, className = "size-7" }: { name: string; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
  return (
    <span className={`${className} grid shrink-0 place-items-center rounded-full bg-brand-800 text-[11px] font-semibold text-white`} aria-hidden="true">
      {initials || "?"}
    </span>
  );
}

export function ProfileMenu({ name, verified }: { name: string; verified: boolean }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-fg hover:bg-gray-50";

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        className="flex h-10 items-center gap-2 rounded-xl border border-hair bg-white pl-2 pr-3 text-sm hover:bg-gray-50"
      >
        <Avatar name={name} />
        <span className="hidden max-w-24 truncate sm:inline">{name.split(" ")[0]}</span>
        <ChevronDown className="size-3.5 text-subtle" aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-12 z-50 w-56 rounded-2xl border border-hair bg-white p-1.5 shadow-xl">
          <Link role="menuitem" href="/settings" onClick={() => setOpen(false)} className={item}>
            <Settings className="size-4 text-subtle" aria-hidden="true" /> Profile &amp; settings
          </Link>
          <Link role="menuitem" href="/account" onClick={() => setOpen(false)} className={item}>
            <Landmark className="size-4 text-subtle" aria-hidden="true" /> Dedicated account
          </Link>
          {!verified && (
            <Link role="menuitem" href="/kyc" onClick={() => setOpen(false)} className={item}>
              <ShieldCheck className="size-4 text-subtle" aria-hidden="true" /> Verify identity
            </Link>
          )}
          <form action={signOutAction}>
            <button type="submit" role="menuitem" className={item}>
              <LogOut className="size-4 text-subtle" aria-hidden="true" /> Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
