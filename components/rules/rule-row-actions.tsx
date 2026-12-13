"use client";

import { Pause, Play, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteRuleAction, setRuleActiveAction } from "@/server/actions/rules";

export function RuleRowActions({ id, name, active }: { id: string; name: string; active: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        disabled={pending}
        aria-label={active ? `Pause ${name}` : `Resume ${name}`}
        onClick={() =>
          start(async () => {
            const res = await setRuleActiveAction(id, !active);
            if (!res.ok) toast.error(res.error);
            else toast.success(active ? "Rule paused." : "Rule resumed.");
            router.refresh();
          })
        }
      >
        {active ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        disabled={pending}
        aria-label={`Delete ${name}`}
        onClick={() => {
          if (!confirm(`Delete the rule "${name}"? Past transactions are kept.`)) return;
          start(async () => {
            const res = await deleteRuleAction(id);
            if (!res.ok) toast.error(res.error);
            else toast.success("Rule deleted.");
            router.refresh();
          });
        }}
      >
        <Trash2 className="size-4" aria-hidden="true" />
      </Button>
    </>
  );
}
