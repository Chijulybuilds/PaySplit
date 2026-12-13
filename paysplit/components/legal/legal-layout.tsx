import Link from "next/link";
import { Logo } from "@/components/ui/logo";

/** Shared shell for the public Privacy and Terms pages. */
export function LegalLayout({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-ink text-paper">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <Link href="/" className="text-sm text-mute underline underline-offset-4 hover:text-paper">
          Back to home
        </Link>
      </header>

      <main className="mx-auto max-w-3xl px-5 pb-24 pt-8 sm:px-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-mute">Last updated {updated}</p>
        <div className="mt-10 space-y-8 leading-relaxed text-paper/90 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-paper [&_li]:mt-1.5 [&_ul]:list-disc [&_ul]:pl-6 [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-brand-300">
          {children}
        </div>
      </main>
    </div>
  );
}

/** Who runs the app. Set NEXT_PUBLIC_OPERATOR_NAME to your own name or organisation. */
export function OperatorName() {
  return <strong>{process.env.NEXT_PUBLIC_OPERATOR_NAME ?? "the PaySplit developer"}</strong>;
}

export function ContactLine() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return email ? (
    <a href={`mailto:${email}`}>{email}</a>
  ) : (
    <span>the developer, through the contact details on the project&apos;s GitHub repository</span>
  );
}
