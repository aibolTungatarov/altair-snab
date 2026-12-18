"use client";

import { useTransition } from "react";
import { Check, Loader2, Undo2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { setLeadProcessedAction } from "@/lib/admin/actions";

/** Отметка обращения «обработано» / возврат в работу. */
export function LeadToggle({ leadId, processed, name }: { leadId: string; processed: boolean; name: string }) {
  const [isPending, startTransition] = useTransition();

  function toggle() {
    startTransition(async () => {
      const result = await setLeadProcessedAction({ leadId, processed: !processed });
      if (result.ok) toast.success(result.message ?? "Готово", { description: name });
      else toast.error(result.error);
    });
  }

  return processed ? (
    <Button size="xs" variant="ghost" onClick={toggle} disabled={isPending} className="text-muted-foreground">
      {isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Undo2 aria-hidden="true" />}
      Вернуть в работу
    </Button>
  ) : (
    <Button size="xs" variant="outline" onClick={toggle} disabled={isPending}>
      {isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Check aria-hidden="true" />}
      Обработано
    </Button>
  );
}
