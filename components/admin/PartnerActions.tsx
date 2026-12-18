"use client";

import { useId, useState, useTransition } from "react";
import { Ban, Check, Loader2, Percent, RefreshCw, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import {
  approveCompanyAction,
  rejectCompanyAction,
  setCompanyBlockedAction,
  syncCompanyAction,
  updateDiscountAction,
} from "@/lib/admin/actions";
import { MAX_DISCOUNT_PERCENT } from "@/lib/constants";
import { formatPercent } from "@/lib/format";
import type { CompanyStatus } from "@/lib/types";
import { approveCompanySchema, rejectCompanySchema } from "@/lib/validators";

type PartnerActionsProps = {
  companyId: string;
  companyName: string;
  status: CompanyStatus;
  discountPercent: number;
  hasOnecRef: boolean;
};

/** Показывает итог передачи контрагента в 1С после одобрения. */
function notifyOneC(data: { onecOk: boolean; onecMessage: string } | undefined, title: string) {
  if (!data) {
    toast.success(title);
    return;
  }
  if (data.onecOk) toast.success(title, { description: data.onecMessage });
  else toast.warning(`${title}. ${data.onecMessage}`);
}

/** Поле скидки: строка → число; пустая строка → NaN (сообщит валидатор). */
function parseDiscount(value: string): number {
  const normalized = value.replace(",", ".").trim();
  return normalized === "" ? Number.NaN : Number(normalized);
}

function DiscountDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  initial,
  companyId,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  initial: number;
  companyId: string;
  onSubmit: (discountPercent: number) => Promise<boolean>;
}) {
  const inputId = useId();
  const [value, setValue] = useState(String(initial));
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = approveCompanySchema.safeParse({ companyId, discountPercent: parseDiscount(value) });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Проверьте скидку");
      return;
    }
    setError(null);
    startTransition(async () => {
      const done = await onSubmit(parsed.data.discountPercent);
      if (done) onOpenChange(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (isPending ? undefined : onOpenChange(next))}>
      <DialogContent className="sm:max-w-md" showCloseButton={false}>
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <div className="my-5 flex flex-col gap-2">
            <Label htmlFor={inputId}>Скидка партнёра, %</Label>
            <div className="relative w-40">
              <Input
                id={inputId}
                inputMode="decimal"
                autoFocus
                value={value}
                onChange={(event) => setValue(event.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={`${inputId}-hint`}
                className="pr-8 tabular"
              />
              <Percent
                className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
            <p id={`${inputId}-hint`} className={error ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
              {error ?? `От 0 до ${MAX_DISCOUNT_PERCENT} %. Цена партнёра = РРЦ − скидка.`}
            </p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Отмена
            </Button>
            <Button type="submit" disabled={isPending} className="min-w-32">
              {isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RejectDialog({
  open,
  onOpenChange,
  companyId,
  companyName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: string;
  companyName: string;
}) {
  const inputId = useId();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = rejectCompanySchema.safeParse({ companyId, reason });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Укажите причину");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await rejectCompanyAction(parsed.data);
      if (result.ok) {
        toast.success(result.message ?? "Заявка отклонена");
        onOpenChange(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (isPending ? undefined : onOpenChange(next))}>
      <DialogContent className="sm:max-w-lg" showCloseButton={false}>
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle>Отклонить заявку</DialogTitle>
            <DialogDescription>
              {companyName} не получит доступ к кабинету. Причину партнёр увидит на экране статуса заявки.
            </DialogDescription>
          </DialogHeader>
          <div className="my-5 flex flex-col gap-2">
            <Label htmlFor={inputId}>Причина отказа</Label>
            <Textarea
              id={inputId}
              autoFocus
              rows={4}
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Например: не удалось подтвердить реквизиты компании"
              aria-invalid={error ? true : undefined}
              aria-describedby={`${inputId}-hint`}
            />
            <p id={`${inputId}-hint`} className={error ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
              {error ?? `${reason.trim().length} из 500 символов`}
            </p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Отмена
            </Button>
            <Button type="submit" variant="destructive" disabled={isPending} className="min-w-32">
              {isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              Отклонить заявку
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Действия с заявкой партнёра в карточке: одобрить, отклонить, заблокировать, скидка, передача в 1С. */
export function PartnerActions({ companyId, companyName, status, discountPercent, hasOnecRef }: PartnerActionsProps) {
  const [dialog, setDialog] = useState<"approve" | "reject" | "discount" | null>(null);
  const [isSyncing, startSync] = useTransition();
  const close = (open: boolean) => (open ? undefined : setDialog(null));

  async function approve(value: number): Promise<boolean> {
    const result = await approveCompanyAction({ companyId, discountPercent: value });
    if (!result.ok) {
      toast.error(result.error);
      return false;
    }
    notifyOneC(result.data, result.message ?? "Партнёр одобрен");
    return true;
  }

  async function changeDiscount(value: number): Promise<boolean> {
    const result = await updateDiscountAction({ companyId, discountPercent: value });
    if (!result.ok) {
      toast.error(result.error);
      return false;
    }
    toast.success(result.message ?? "Скидка сохранена");
    return true;
  }

  async function setBlocked(blocked: boolean) {
    const result = await setCompanyBlockedAction({ companyId, blocked });
    if (!result.ok) {
      toast.error(result.error);
      throw new Error(result.error);
    }
    toast.success(result.message ?? "Готово");
  }

  function syncToOneC() {
    startSync(async () => {
      const result = await syncCompanyAction(companyId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      if (result.data?.onecOk) toast.success(result.data.onecMessage);
      else toast.warning(result.data?.onecMessage ?? "Передача контрагента в 1С задерживается");
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === "pending" || status === "rejected" ? (
        <Button size="sm" onClick={() => setDialog("approve")}>
          <Check aria-hidden="true" />
          {status === "rejected" ? "Одобрить повторно" : "Одобрить"}
        </Button>
      ) : null}
      {status === "pending" ? (
        <Button size="sm" variant="outline" onClick={() => setDialog("reject")}>
          <X aria-hidden="true" />
          Отклонить
        </Button>
      ) : null}
      {status === "approved" ? (
        <>
          <Button size="sm" variant="outline" onClick={() => setDialog("discount")}>
            <Percent aria-hidden="true" />
            Изменить скидку
          </Button>
          {!hasOnecRef ? (
            <Button size="sm" variant="outline" onClick={syncToOneC} disabled={isSyncing}>
              {isSyncing ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RefreshCw aria-hidden="true" />}
              Передать в 1С
            </Button>
          ) : null}
          <ConfirmDialog
            trigger={
              <Button size="sm" variant="outline" className="text-destructive hover:text-destructive">
                <Ban aria-hidden="true" />
                Заблокировать
              </Button>
            }
            title="Заблокировать партнёра?"
            description={`${companyName} потеряет доступ к кабинету и не сможет оформлять заказы. Уже оформленные заказы останутся в работе. Разблокировать можно в любой момент.`}
            confirmLabel="Заблокировать"
            destructive
            onConfirm={() => setBlocked(true)}
          />
        </>
      ) : null}
      {status === "blocked" ? (
        <ConfirmDialog
          trigger={
            <Button size="sm">
              <ShieldCheck aria-hidden="true" />
              Разблокировать
            </Button>
          }
          title="Разблокировать партнёра?"
          description={`${companyName} снова получит доступ к кабинету со скидкой ${formatPercent(discountPercent)}.`}
          confirmLabel="Разблокировать"
          onConfirm={() => setBlocked(false)}
        />
      ) : null}

      {dialog === "approve" ? (
        <DiscountDialog
          open
          onOpenChange={close}
          title="Одобрить заявку"
          description={`${companyName} получит доступ к кабинету и партнёрским ценам. Контрагент будет передан в 1С.`}
          confirmLabel="Одобрить"
          initial={discountPercent > 0 ? discountPercent : 5}
          companyId={companyId}
          onSubmit={approve}
        />
      ) : null}
      {dialog === "discount" ? (
        <DiscountDialog
          open
          onOpenChange={close}
          title="Изменить скидку"
          description={`Новая скидка для ${companyName} применится к следующим заказам. Уже оформленные заказы не пересчитываются.`}
          confirmLabel="Сохранить"
          initial={discountPercent}
          companyId={companyId}
          onSubmit={changeDiscount}
        />
      ) : null}
      {dialog === "reject" ? (
        <RejectDialog open onOpenChange={close} companyId={companyId} companyName={companyName} />
      ) : null}
    </div>
  );
}
