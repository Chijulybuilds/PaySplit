import Link from "next/link";
import { cn } from "@/lib/utils";

export function href(path: string, params: Record<string, string | number | undefined | null>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v != null && v !== "" && v !== 1 && v !== "all") sp.set(k, String(v));
  const qs = sp.toString();
  return qs ? `${path}?${qs}` : path;
}

/** Tab-like filter links (server-rendered, so they work without JS and are shareable). */
export function FilterTabs({
  tabs,
  active,
  label,
  className,
}: {
  tabs: { key: string; label: string; href: string }[];
  active: string;
  label: string;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={cn("inline-flex rounded-xl bg-gray-100 p-1", className)}>
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={t.key === active ? "page" : undefined}
          className={cn(
            "rounded-lg px-4 py-1.5 text-sm transition-colors",
            t.key === active ? "bg-white font-medium text-fg shadow-sm" : "text-gray-800 hover:text-fg",
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

/** GET-form search box that keeps the other query params. */
export function SearchBox({
  action,
  q,
  keep,
  placeholder = "Search",
  autoFocus,
}: {
  action: string;
  q?: string;
  keep?: Record<string, string | undefined>;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  return (
    <form action={action} role="search" className="relative">
      {Object.entries(keep ?? {}).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <label htmlFor="search-q" className="sr-only">
        {placeholder}
      </label>
      <svg className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" strokeLinecap="round" />
      </svg>
      <input
        id="search-q"
        name="q"
        defaultValue={q}
        autoFocus={autoFocus}
        placeholder={placeholder}
        className="h-10 w-full min-w-48 rounded-xl border border-hair bg-white pl-10 pr-3 text-sm placeholder:text-gray-500 focus-visible:border-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 sm:w-64"
      />
    </form>
  );
}

export function Pagination({
  page,
  pages,
  total,
  shown,
  noun = "activity entries",
  makeHref,
}: {
  page: number;
  pages: number;
  total: number;
  shown: number;
  noun?: string;
  makeHref: (page: number) => string;
}) {
  const link = "rounded-lg border border-hair bg-white px-3 py-1.5 text-sm hover:bg-gray-50";
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-subtle">
      <p>
        Showing {shown} of {total.toLocaleString("en-NG")} {noun}
      </p>
      {pages > 1 && (
        <nav aria-label="Pagination" className="flex items-center gap-2">
          {page > 1 ? (
            <Link href={makeHref(page - 1)} className={link} rel="prev">
              Previous
            </Link>
          ) : (
            <span className={`${link} opacity-40`} aria-disabled="true">Previous</span>
          )}
          <span aria-current="page">
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link href={makeHref(page + 1)} className={link} rel="next">
              Next
            </Link>
          ) : (
            <span className={`${link} opacity-40`} aria-disabled="true">Next</span>
          )}
        </nav>
      )}
    </div>
  );
}
