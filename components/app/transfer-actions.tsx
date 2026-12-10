"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { refundTransferAction, retryTransferAction } from "@/server/actions/money";

export function TransferActions({ transferId }: { transferId: string }) {
  const [pending, start] = useTransition();

  function run(kind: "retry" | "refund") {
    start(async () => {
      const res = kind === "retry" ? await retryTransferAction(transferId) : await refundTransferAction(transferId);
      if (!res.ok) toast.error(res.error);
      else toast.success(kind === "retry" ? "Retry sent." : "Refunded to your wallet.");
    });
  }

  return (
    <div className="flex gap-2">
      <Button size="sm" variant="secondary" disabled={pending} onClick={() => run("retry")}>
        Retry
      </Button>
      <Button size="sm" variant="danger" disabled={pending} onClick={() => run("refund")}>
        Refund to wallet
      </Button>
    </div>
  );
}
