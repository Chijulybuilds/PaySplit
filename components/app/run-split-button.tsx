"use client";

import { Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { runCycleNowAction } from "@/server/actions/money";

/** Manual trigger for the split (the scheduled run uses the same code path). */
export function RunSplitButton({ variant = "outline" }: { variant?: "outline" | "primary" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      variant={variant}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await runCycleNowAction();
          if (res.ok) toast.success(res.data.message);
          else toast.error(res.error);
          router.refresh();
        })
      }
    >
      <Play className="size-4" aria-hidden="true" />
      {pending ? "Running…" : "Run split now"}
    </Button>
  );
}
