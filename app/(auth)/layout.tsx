import { Logo } from "@/components/ui/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <aside className="hidden flex-col justify-between border-r border-line bg-ink-2 p-10 lg:flex">
        <Logo />
        <div>
          <p className="tabular text-5xl font-semibold leading-none tracking-tight">₦600,000</p>
          <p className="mt-4 max-w-sm text-lg leading-relaxed text-mute">
            lands on the 25th. By the time you check your phone, savings are saved and your family
            has been paid.
          </p>
        </div>
        <p className="text-sm text-mute">Demo build on Paystack test mode.</p>
      </aside>

      <main className="flex items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <Logo className="mb-10 lg:hidden" />
          {children}
        </div>
      </main>
    </div>
  );
}
