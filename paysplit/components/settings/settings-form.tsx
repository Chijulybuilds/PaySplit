"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FieldError, Hint, Input, Label } from "@/components/ui/field";
import { authClient } from "@/lib/auth-client";
import { saveSettingsAction } from "@/server/actions/settings";

export interface SettingsInitial {
  name: string;
  email: string;
  phone: string;
  employer: string;
  salaryNaira: string;
  payday: number | "";
  notifyInApp: boolean;
  notifyEmail: boolean;
}

function Toggle({ id, label, hint, checked, onChange, disabled }: { id: string; label: string; hint?: string; checked: boolean; onChange?: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <label htmlFor={id} className="text-sm font-medium">{label}</label>
        {hint && <p className="text-sm text-subtle">{hint}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-40 ${checked ? "bg-brand-strong" : "bg-gray-300"}`}
      >
        <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </div>
  );
}

export function SettingsForm({ initial, canChangePassword }: { initial: SettingsInitial; canChangePassword: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const set = <K extends keyof SettingsInitial>(k: K, val: SettingsInitial[K]) => setV((p) => ({ ...p, [k]: val }));

  function save(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const res = await saveSettingsAction({
        name: v.name, phone: v.phone, employer: v.employer, salary: v.salaryNaira,
        payday: v.payday === "" ? undefined : v.payday, notifyInApp: v.notifyInApp, notifyEmail: v.notifyEmail,
      });
      if (!res.ok) return setError(res.error);
      setError("");
      toast.success("Settings saved.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <form onSubmit={save} className="space-y-5" noValidate>
        <section className="rounded-3xl bg-white p-5 sm:p-6">
          <h2 className="text-lg font-medium">Personal details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="s-name">Full name</Label><Input id="s-name" value={v.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" /></div>
            <div><Label htmlFor="s-email">Email</Label><Input id="s-email" value={v.email} disabled /></div>
            <div className="sm:col-span-2"><Label htmlFor="s-phone">Phone number</Label><Input id="s-phone" inputMode="tel" value={v.phone} onChange={(e) => set("phone", e.target.value)} placeholder="0803 456 7890" autoComplete="tel" /></div>
          </div>
        </section>

        <section className="rounded-3xl bg-white p-5 sm:p-6">
          <h2 className="text-lg font-medium">Salary income source</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Label htmlFor="s-emp">Employer</Label><Input id="s-emp" value={v.employer} onChange={(e) => set("employer", e.target.value)} placeholder="Acme Ltd" /></div>
            <div><Label htmlFor="s-sal">Monthly salary (₦)</Label><Input id="s-sal" inputMode="decimal" value={v.salaryNaira} onChange={(e) => set("salaryNaira", e.target.value)} placeholder="600,000" /></div>
            <div><Label htmlFor="s-day">Payday (day of month)</Label><Input id="s-day" type="number" min={1} max={28} value={v.payday} onChange={(e) => set("payday", e.target.value === "" ? "" : Number(e.target.value))} placeholder="25" /><Hint>1 to 28, so it exists every month.</Hint></div>
          </div>
        </section>

        <section className="rounded-3xl bg-white p-5 sm:p-6">
          <h2 className="text-lg font-medium">Notifications</h2>
          <div className="mt-2 divide-y divide-hair/70">
            <Toggle id="n-app" label="In-app" hint="Completed splits and failed transfers show in the bell." checked={v.notifyInApp} onChange={(x) => set("notifyInApp", x)} />
            <Toggle id="n-mail" label="Email" hint="The same alerts, sent to your inbox." checked={v.notifyEmail} onChange={(x) => set("notifyEmail", x)} />
            <Toggle id="n-sms" label="SMS" hint="Not available yet." checked={false} disabled />
          </div>
        </section>

        <FieldError message={error} />
        <Button type="submit" size="lg" disabled={pending}>{pending ? "Saving…" : "Save changes"}</Button>
      </form>

      {canChangePassword && <PasswordForm />}
    </div>
  );
}

function PasswordForm() {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const currentPassword = String(f.get("current") ?? "");
    const newPassword = String(f.get("next") ?? "");
    if (newPassword.length < 8) return setError("Use at least 8 characters for the new password.");
    start(async () => {
      const { error: err } = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
      if (err) return setError(err.message ?? "Couldn't change the password. Check the current one.");
      setError("");
      form.reset();
      toast.success("Password changed. Other devices were signed out.");
    });
  }
  return (
    <form onSubmit={submit} className="rounded-3xl bg-white p-5 sm:p-6" noValidate>
      <h2 className="text-lg font-medium">Security</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div><Label htmlFor="p-cur">Current password</Label><Input id="p-cur" name="current" type="password" autoComplete="current-password" /></div>
        <div><Label htmlFor="p-new">New password</Label><Input id="p-new" name="next" type="password" autoComplete="new-password" /></div>
      </div>
      <FieldError message={error} />
      <Button type="submit" variant="outline" className="mt-4" disabled={pending}>{pending ? "Changing…" : "Change password"}</Button>
    </form>
  );
}
