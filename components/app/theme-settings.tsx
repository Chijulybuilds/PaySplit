"use client";

import { Check, Palette } from "lucide-react";
import { useDashboardTheme } from "@/components/app/dashboard-theme";

export function ThemeSettings() {
  const { theme, setTheme } = useDashboardTheme();

  return (
    <section className="rounded-xl border border-line bg-white p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-ink-2 text-amber">
          <Palette className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-semibold">Dashboard theme</h2>
          <p className="mt-1 text-sm text-mute">Choose the look you prefer. This setting is saved on this device.</p>
        </div>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2" role="group" aria-label="Dashboard theme">
        {([
          { value: "white" as const, name: "White", detail: "A clean, bright dashboard", swatch: "bg-white" },
          { value: "blue" as const, name: "PaySplit Blue", detail: "Our signature light blue theme", swatch: "bg-[#e8efff]" },
        ]).map((option) => {
          const selected = theme === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => setTheme(option.value)}
              className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${selected ? "border-amber ring-2 ring-amber/20" : "border-line hover:border-amber/50"}`}
            >
              <span className={`size-11 shrink-0 rounded-lg border border-line ${option.swatch}`} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{option.name}</span>
                <span className="mt-0.5 block text-xs text-mute">{option.detail}</span>
              </span>
              {selected && <Check className="size-4 text-amber" aria-label="Selected" />}
            </button>
          );
        })}
      </div>
    </section>
  );
}
