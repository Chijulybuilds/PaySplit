import { redirect } from "next/navigation";

export default async function SimulateRedirect({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  redirect(error ? `/account?error=${encodeURIComponent(error)}` : "/account");
}
