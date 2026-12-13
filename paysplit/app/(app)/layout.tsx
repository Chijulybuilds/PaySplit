import { Search } from "lucide-react";
import Link from "next/link";
import { NotificationBell } from "@/components/app/notification-bell";
import { ProfileMenu } from "@/components/app/profile-menu";
import { TopNav } from "@/components/app/top-nav";
import { Logo } from "@/components/ui/logo";
import { requireUser } from "@/server/auth/session";
import { getShell } from "@/server/db/queries";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireUser();
  const { user, unread } = await getShell(session.id);

  return (
    <div className="min-h-dvh bg-canvas">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:shadow"
      >
        Skip to content
      </a>
      <header className="no-print sticky top-0 z-40 border-b border-hair bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[63px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-8">
          <Logo href="/dashboard" tone="light" className="shrink-0" />
          <div className="hidden h-full md:block">
            <TopNav />
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/transactions?focus=search"
              aria-label="Search transactions"
              className="grid size-10 place-items-center rounded-xl border border-hair bg-white hover:bg-gray-50"
            >
              <Search className="size-[18px]" aria-hidden="true" />
            </Link>
            <NotificationBell initialUnread={unread} />
            <ProfileMenu name={user.name} verified={user.kycStatus === "VERIFIED"} />
          </div>
        </div>
        <div className="h-11 border-t border-hair px-2 md:hidden">
          <TopNav />
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-[1440px] px-4 pb-16 pt-6 sm:px-8">
        {children}
      </main>
    </div>
  );
}
