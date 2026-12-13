"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { FieldError, Hint, Input, Label } from "@/components/ui/field";
import { authClient } from "@/lib/auth-client";

const schema = z.object({
  name: z.string().trim().optional(),
  email: z.email("Enter a valid email address"),
  password: z.string().min(8, "Use at least 8 characters"),
});
type Values = z.infer<typeof schema>;

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.07H2.18a11 11 0 0 0 0 9.86l3.66-2.83Z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.6 10.6 0 0 0 12 1 11 11 0 0 0 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
    </svg>
  );
}

export function AuthForm({
  mode,
  googleEnabled,
  initialError,
}: {
  mode: "login" | "signup";
  googleEnabled: boolean;
  initialError?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<"google" | "email" | null>(null);
  const isSignup = mode === "signup";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  async function continueWithGoogle() {
    setBusy("google");
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: "/dashboard" });
    if (error) {
      toast.error(error.message ?? "Could not start Google sign-in.");
      setBusy(null);
    }
    // on success the browser is redirected to Google
  }

  async function onSubmit(values: Values) {
    setBusy("email");
    const { error } = isSignup
      ? await authClient.signUp.email({
          email: values.email,
          password: values.password,
          name: values.name?.trim() || values.email.split("@")[0]!,
        })
      : await authClient.signIn.email({ email: values.email, password: values.password });
    setBusy(null);

    if (error) {
      toast.error(error.message ?? "Something went wrong. Please try again.");
      return;
    }
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">
        {isSignup ? "Create your account" : "Welcome back"}
      </h1>
      <p className="mt-2 text-subtle">
        {isSignup ? "Start splitting your salary in a few minutes." : "Sign in to see your latest cycle."}
      </p>

      {initialError && (
        <p role="alert" className="mt-5 rounded-lg border border-red-text/30 bg-red/10 px-3 py-2 text-sm text-red-text">
          We couldn&apos;t sign you in. Please try again.
        </p>
      )}

      {googleEnabled ? (
        <>
          <Button
            variant="outline"
            size="lg"
            className="mt-6 w-full"
            onClick={continueWithGoogle}
            disabled={busy !== null}
          >
            <GoogleMark />
            {busy === "google" ? "Opening Google…" : "Continue with Google"}
          </Button>

          <div className="my-6 flex items-center gap-3 text-sm text-subtle" aria-hidden="true">
            <span className="h-px flex-1 bg-hair" />
            or use your email
            <span className="h-px flex-1 bg-hair" />
          </div>
        </>
      ) : (
        <div className="mt-6" />
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {isSignup && (
          <div>
            <Label htmlFor="name">Name</Label>
            <Input id="name" autoComplete="name" placeholder="Ada Okafor" {...register("name")} />
          </div>
        )}
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" {...register("email")} />
          <FieldError message={errors.email?.message} />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            {...register("password")}
          />
          <FieldError message={errors.password?.message} />
          {isSignup && <Hint>At least 8 characters.</Hint>}
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={busy !== null}>
          {busy === "email" ? "Please wait…" : isSignup ? "Create account" : "Sign in"}
        </Button>
      </form>

      <p className="mt-6 text-sm text-subtle">
        {isSignup ? "Already have an account? " : "New to PaySplit? "}
        <Link href={isSignup ? "/login" : "/signup"} className="font-medium text-brand-strong underline underline-offset-4 hover:text-brand-strong">
          {isSignup ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
