"use client";

import { RefreshCw } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { runCycleNowAction } from "@/server/actions/money";

export function RunCycleButton() {
  const [pending, start] = useTransition();

  return (
    <Button
      variant="secondary"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await runCycleNowAction();
          if (res.ok) toast.success(res.data.message);
          else toast.error(res.error);
        })
      }
    >
      <RefreshCw className={pending ? "size-4 animate-spin" : "size-4"} aria-hidden="true" />
      {pending ? "Running…" : "Run cycle now"}
    </Button>
  );
}
