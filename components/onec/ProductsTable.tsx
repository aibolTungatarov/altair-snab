"use client";

import { useMemo, useState, useTransition } from "react";
import { Dices, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";

import { exportCatalogAction, simulateChangesAction, updateProductAction } from "@/app/1c/actions";
import { CommandBar, CommandButton, CommandSeparator, OnecEmpty, onecTableClass as t, StatusLine } from "@/components/onec/ui";
import { CURRENCY } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ActionResult } from "@/lib/types";

export type ProductRow = {
  ref_key: string;
  sku: string;
  description: string;
  unit: string;
  price: number;
  stock: number;
  updated_at: string;
  /** Изменена после последней выгрузки на сайт. */
  changed: boolean;
};

const inputClass =
  "h-6 w-full border border-transparent bg-transparent px-1.5 text-right tabular outline-none hover:border-[#b4b4b4] focus:border-onec-header-border focus:bg-white disabled:text-onec-muted";

function parsePrice(text: string): number {
  return Number(text.replace(/\s/g, "").replace(",", "."));
}

function priceText(value: number): string {
  return value.toFixed(2).replace(".", ",");
}

function ProductLine({ row, locked }: { row: ProductRow; locked: boolean }) {
  const [price, setPrice] = useState(priceText(row.price));
  const [stock, setStock] = useState(String(row.stock));
  const [isSaving, startSaving] = useTransition();

  const priceValue = parsePrice(price);
  const stockValue = Number(stock.replace(/\s/g, ""));
  const dirty = priceValue !== row.price || stockValue !== row.stock;

  const reset = () => {
    setPrice(priceText(row.price));
    setStock(String(row.stock));
  };

  const save = () => {
    if (!dirty || isSaving) return;
    if (!Number.isFinite(priceValue) || priceValue <= 0) {
      toast.error(`${row.sku}: цена должна быть числом больше нуля`);
      reset();
      return;
    }
    if (!Number.isInteger(stockValue) || stockValue < 0) {
      toast.error(`${row.sku}: остаток должен быть целым неотрицательным числом`);
      reset();
      return;
    }
    startSaving(async () => {
      try {
        const result = await updateProductAction(row.ref_key, priceValue, stockValue);
        if (result.ok) {
          toast.success(result.message ?? "Записано");
        } else {
          toast.error(result.error);
          reset();
        }
      } catch {
        toast.error("Не удалось записать: проверьте соединение и повторите");
        reset();
      }
    });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") event.currentTarget.blur();
    if (event.key === "Escape") reset();
  };

  return (
    <tr className={cn(t.tr, row.changed && "font-bold", dirty && "bg-onec-selected!")}>
      <td className={cn(t.td, "w-6 text-center text-[#b26a00]")} title={row.changed ? "Изменено после выгрузки на сайт" : undefined}>
        {isSaving ? <Loader2 className="inline size-3.5 animate-spin" aria-label="Запись" /> : row.changed ? "●" : ""}
      </td>
      <td className={cn(t.td, "tabular whitespace-nowrap")}>{row.sku}</td>
      <td className={t.td}>{row.description}</td>
      <td className={t.td}>{row.unit}</td>
      <td className={cn(t.td, "w-32 p-0.5")}>
        <input
          aria-label={`Цена, ${row.sku}`}
          inputMode="decimal"
          className={cn(inputClass, row.changed && "font-bold")}
          value={price}
          disabled={locked || isSaving}
          onChange={(event) => setPrice(event.target.value)}
          onBlur={save}
          onKeyDown={onKeyDown}
        />
      </td>
      <td className={cn(t.td, "w-24 p-0.5")}>
        <input
          aria-label={`Остаток, ${row.sku}`}
          inputMode="numeric"
          className={cn(inputClass, row.changed && "font-bold", stockValue === 0 && "text-[#b3261e]")}
          value={stock}
          disabled={locked || isSaving}
          onChange={(event) => setStock(event.target.value)}
          onBlur={save}
          onKeyDown={onKeyDown}
        />
      </td>
      <td className={cn(t.td, "tabular whitespace-nowrap font-normal text-onec-muted")}>{formatDateTime(row.updated_at)}</td>
    </tr>
  );
}

/** Справочник «Номенклатура»: правка цены и остатка в строке, моделирование изменений, выгрузка на сайт. */
export function ProductsTable({ rows }: { rows: ProductRow[] }) {
  const [query, setQuery] = useState("");
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [running, setRunning] = useState<"simulate" | "export" | null>(null);
  const [isPending, startTransition] = useTransition();

  const changedCount = rows.filter((row) => row.changed).length;
  const visible = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("ru-RU");
    return rows.filter((row) => {
      if (onlyChanged && !row.changed) return false;
      if (!needle) return true;
      return row.sku.toLocaleLowerCase("ru-RU").includes(needle) || row.description.toLocaleLowerCase("ru-RU").includes(needle);
    });
  }, [rows, query, onlyChanged]);

  const runCommand = (kind: "simulate" | "export", action: () => Promise<ActionResult>) => {
    setRunning(kind);
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) {
          toast.success(result.message ?? "Готово");
          if (kind === "export") setOnlyChanged(false);
        } else {
          toast.error(result.error);
        }
      } catch {
        toast.error("Не удалось выполнить команду: проверьте соединение и повторите");
      } finally {
        setRunning(null);
      }
    });
  };

  const spinner = <Loader2 className="animate-spin" aria-hidden="true" />;

  return (
    <>
      <CommandBar>
        <CommandButton disabled={isPending} onClick={() => runCommand("simulate", simulateChangesAction)}>
          {running === "simulate" ? spinner : <Dices aria-hidden="true" />}
          Смоделировать изменения
        </CommandButton>
        <CommandButton primary disabled={isPending || rows.length === 0} onClick={() => runCommand("export", exportCatalogAction)}>
          {running === "export" ? spinner : <Upload aria-hidden="true" />}
          Выгрузить цены и остатки на сайт
        </CommandButton>
        <CommandSeparator />
        <label className="flex cursor-pointer items-center gap-1.5 select-none">
          <input
            type="checkbox"
            className="size-3.5 accent-[#b28a00]"
            checked={onlyChanged}
            onChange={(event) => setOnlyChanged(event.target.checked)}
          />
          Только невыгруженные ({changedCount})
        </label>
        <label htmlFor="products-search" className="sr-only">
          Поиск по артикулу или наименованию
        </label>
        <input
          id="products-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Поиск (артикул, наименование)"
          className="ml-auto h-7 w-64 border border-[#b4b4b4] bg-white px-2 outline-none focus:border-onec-header-border"
        />
      </CommandBar>

      {visible.length === 0 ? (
        <OnecEmpty
          title={rows.length === 0 ? "Справочник пуст" : "По заданному отбору позиций нет"}
          description={rows.length === 0 ? "В информационной базе нет номенклатуры." : "Измените строку поиска или снимите отбор."}
        />
      ) : (
        <div className={t.wrap}>
          <table className={t.table}>
            <thead>
              <tr>
                <th className={cn(t.th, "w-6")} aria-label="Признак изменения" />
                <th className={t.th}>Артикул</th>
                <th className={t.th}>Наименование</th>
                <th className={t.th}>Ед.</th>
                <th className={cn(t.th, "text-right")}>Цена, {CURRENCY.symbol}</th>
                <th className={cn(t.th, "text-right")}>Остаток</th>
                <th className={t.th}>Изменено</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <ProductLine key={`${row.ref_key}:${row.price}:${row.stock}`} row={row} locked={isPending} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <StatusLine>
        <span>Позиций: {visible.length} из {rows.length}</span>
        <span>
          {changedCount > 0
            ? `Не выгружено на сайт: ${changedCount} (отмечены ● и жирным)`
            : "Все изменения выгружены на сайт"}
        </span>
        <span>Цена и остаток правятся прямо в строке: Enter — записать, Esc — отменить</span>
      </StatusLine>
    </>
  );
}
