"use client";

import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { loadNotificationsAction, markAllReadAction } from "@/server/actions/notifications";
import { cn } from "@/lib/utils";

type Item = Awaited<ReturnType<typeof loadNotificationsAction>>["items"][number];

function ago(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  return `${Math.round(hrs / 24)} d ago`;
}

export function NotificationBell({ initialUnread }: { initialUnread: number }) {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(initialUnread);
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setError(false);
    loadNotificationsAction()
      .then((res) => {
        if (cancelled) return;
        setItems(res.items);
        setUnread(res.unread);
      })
      .catch(() => !cancelled && setError(true));

    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      cancelled = true;
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
        className="relative grid size-10 place-items-center rounded-xl border border-hair bg-white text-fg hover:bg-gray-50"
      >
        <Bell className="size-[18px]" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute right-2 top-2 size-2 rounded-full bg-red ring-2 ring-white" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-hair bg-white p-2 shadow-xl"
        >
          <div className="flex items-center justify-between px-3 py-2">
            <p className="text-sm font-semibold">Notifications</p>
            <button
              type="button"
              disabled={pending || unread === 0}
              onClick={() =>
                start(async () => {
                  await markAllReadAction();
                  setUnread(0);
                  setItems((prev) => prev?.map((n) => ({ ...n, read: true })) ?? prev);
                })
              }
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-strong disabled:text-gray-500"
            >
              <CheckCheck className="size-3.5" aria-hidden="true" /> Mark all read
            </button>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {error && <p className="px-3 py-6 text-center text-sm text-red-text">Couldn&apos;t load notifications. Try again.</p>}
            {!error && items === null && <p className="px-3 py-6 text-center text-sm text-subtle">Loading…</p>}
            {items?.length === 0 && (
              <p className="px-3 py-8 text-center text-sm text-subtle">
                Nothing yet. You&apos;ll see completed splits and failed transfers here.
              </p>
            )}
            <ul>
              {items?.map((n) => {
                const content = (
                  <>
                    <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-brand")} aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-fg">{n.title}</span>
                      <span className="mt-0.5 block text-[13px] leading-snug text-subtle">{n.body}</span>
                      <span className="mt-1 block text-xs text-gray-600">{ago(n.createdAt)}</span>
                    </span>
                  </>
                );
                return (
                  <li key={n.id}>
                    {n.href ? (
                      <Link href={n.href} onClick={() => setOpen(false)} className="flex gap-3 rounded-xl px-3 py-2.5 hover:bg-gray-50">
                        {content}
                      </Link>
                    ) : (
                      <div className="flex gap-3 rounded-xl px-3 py-2.5">{content}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
