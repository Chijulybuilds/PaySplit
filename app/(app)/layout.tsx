import { LogOut } from "lucide-react";
import { AppNav } from "@/components/app/app-nav";
import { DashboardTheme } from "@/components/app/dashboard-theme";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { requireUser } from "@/server/auth/session";
import { signOutAction } from "@/server/actions/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <DashboardTheme>
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="border-b border-line bg-ink-2/60 px-4 py-4 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-b-0 lg:border-r lg:py-6">
        <div className="mb-4 flex items-center justify-between lg:mb-8">
          <Logo href="/dashboard" />
          <form action={signOutAction} className="lg:hidden">
            <Button type="submit" variant="ghost" size="sm" aria-label="Sign out">
              <LogOut className="size-4" />
            </Button>
          </form>
        </div>
        <AppNav />
        <div className="mt-auto hidden pt-6 lg:block">
          <p className="truncate text-sm text-mute" title={user.email}>
            {user.name ?? user.email}
          </p>
          <form action={signOutAction} className="mt-2">
            <Button type="submit" variant="ghost" size="sm" className="-ml-3">
              <LogOut className="size-4" /> Sign out
            </Button>
          </form>
        </div>
      </aside>

      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-8 lg:py-12">{children}</main>
    </div>
    </DashboardTheme>
  );
}
