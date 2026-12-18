"use client";

import { useState } from "react";
import { Menu } from "lucide-react";

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

type MobileNavSheetProps = {
  /** Заголовок панели (для скринридеров и шапки). */
  title: string;
  /** Шапка панели: обычно логотип. */
  header?: React.ReactNode;
  children: React.ReactNode;
  side?: "left" | "right";
  triggerClassName?: string;
};

/** Мобильное меню: кнопка-гамбургер и выезжающая панель. Закрывается при клике по ссылке внутри. */
export function MobileNavSheet({ title, header, children, side = "left", triggerClassName }: MobileNavSheetProps) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Открыть меню"
          className={
            triggerClassName ??
            "inline-flex size-10 items-center justify-center rounded-lg text-foreground transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
          }
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>
      </SheetTrigger>
      <SheetContent side={side} className="flex w-[300px] max-w-[85vw] flex-col gap-0 p-0">
        <SheetHeader className="border-b px-4 py-4">
          <SheetTitle className={header ? "sr-only" : undefined}>{title}</SheetTitle>
          <SheetDescription className="sr-only">Навигация по разделам</SheetDescription>
          {header}
        </SheetHeader>
        <div
          className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3"
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("a")) setOpen(false);
          }}
        >
          {children}
        </div>
      </SheetContent>
    </Sheet>
  );
}
