"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

type UrlSheetProps = {
  /** Панель открыта, пока в адресе есть параметр карточки. */
  open: boolean;
  /** Адрес страницы без параметра карточки — куда вернуться при закрытии. */
  closeHref: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Бейджи и действия под заголовком. */
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
};

/** Боковая панель-карточка, открываемая параметром адреса (`?company=…`, `?log=…`). */
export function UrlSheet({ open, closeHref, title, description, headerExtra, children }: UrlSheetProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  function close() {
    startTransition(() => router.push(closeHref, { scroll: false }));
  }

  return (
    <Sheet open={open} onOpenChange={(next) => (next ? undefined : close())}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full gap-0 p-0 sm:max-w-xl lg:max-w-2xl"
      >
        <SheetHeader className="border-b px-5 py-4 pr-14">
          <SheetTitle className="font-heading text-lg leading-snug">{title}</SheetTitle>
          {description ? (
            <SheetDescription>{description}</SheetDescription>
          ) : (
            <SheetDescription className="sr-only">Подробная информация</SheetDescription>
          )}
          {headerExtra ? <div className="mt-1 flex flex-wrap items-center gap-2">{headerExtra}</div> : null}
        </SheetHeader>
        <button
          type="button"
          onClick={close}
          className="absolute top-3.5 right-3.5 flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          aria-label="Закрыть"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </SheetContent>
    </Sheet>
  );
}
