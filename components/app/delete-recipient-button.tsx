"use client";

import { Trash2 } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteRecipientAction } from "@/server/actions/recipients";

export function DeleteRecipientButton({ id, label }: { id: string; label: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      aria-label={`Remove ${label}`}
      onClick={() =>
        start(async () => {
          const res = await deleteRecipientAction(id);
          if (!res.ok) toast.error(res.error);
          else toast.success(`${label} removed.`);
        })
      }
    >
      <Trash2 className="size-4" aria-hidden="true" />
    </Button>
  );
}
