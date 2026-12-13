import { Logo } from "@/components/ui/logo";

/** White card over the dark brand backdrop, as in the Figma auth screens. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="relative flex min-h-dvh flex-col items-center bg-ink px-4 py-8 text-paper"
      style={{ backgroundImage: "radial-gradient(70% 60% at 50% 0%, rgba(51,167,245,.28), transparent 70%)" }}
    >
      <Logo className="mb-8" />
      <main className="w-full max-w-md rounded-[28px] bg-white p-7 text-fg shadow-2xl sm:p-10">{children}</main>
      <p className="mt-6 text-center text-sm text-mute">Demo build on payment sandboxes (test mode). No real money moves.</p>
    </div>
  );
}
