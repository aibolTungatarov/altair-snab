"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

type SortOption = { value: string; label: string };

type CatalogToolbarProps = {
  q: string;
  sort: string;
  inStock: boolean;
  sorts: SortOption[];
};

const SEARCH_DELAY_MS = 350;

/** Поиск, сортировка и «в наличии» для каталога. Все значения живут в адресной строке. */
export function CatalogToolbar({ q, sort, inStock, sorts }: CatalogToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState(q);
  const [syncedQ, setSyncedQ] = useState(q);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Адрес поменялся снаружи (ссылка «Сбросить», «Назад»): подтягиваем поле, но не мешаем набору текста.
  if (q !== syncedQ) {
    setSyncedQ(q);
    const typed = query.trim();
    if (q === "" || !(typed.startsWith(q) || q.startsWith(typed))) setQuery(q);
  }

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function update(patch: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value === "") params.delete(key);
      else params.set(key, value);
    }
    const next = params.toString();
    startTransition(() => {
      router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
    });
  }

  function onQueryChange(value: string) {
    setQuery(value);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => update({ q: value.trim() || null }), SEARCH_DELAY_MS);
  }

  function submitNow() {
    if (timer.current) clearTimeout(timer.current);
    update({ q: query.trim() || null });
  }

  return (
    <form
      role="search"
      action={pathname}
      onSubmit={(event) => {
        event.preventDefault();
        submitNow();
      }}
      className="flex flex-col gap-3 rounded-xl border bg-card p-3 sm:flex-row sm:items-center"
    >
      <div className="relative min-w-0 flex-1">
        <Label htmlFor="catalog-search" className="sr-only">
          Поиск по названию или артикулу
        </Label>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          id="catalog-search"
          name="q"
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Название или артикул, например AS-DR-1850"
          autoComplete="off"
          enterKeyHint="search"
          className="h-11 pr-10 pl-9 [&::-webkit-search-cancel-button]:hidden"
        />
        {isPending ? (
          <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground" aria-label="Загрузка" />
        ) : query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              if (timer.current) clearTimeout(timer.current);
              update({ q: null });
            }}
            className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Очистить поиск"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="flex items-center gap-3">
        <Select value={sort} onValueChange={(value) => update({ sort: value === "name" ? null : value })}>
          <SelectTrigger className="h-11! min-w-0 flex-1 sm:w-[190px] sm:flex-none" aria-label="Сортировка">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sorts.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex h-11 shrink-0 items-center gap-2 rounded-md border px-3">
          <Switch
            id="catalog-in-stock"
            checked={inStock}
            onCheckedChange={(checked) => update({ stock: checked ? "1" : null })}
          />
          <Label htmlFor="catalog-in-stock" className="cursor-pointer text-sm font-normal whitespace-nowrap">
            В наличии
          </Label>
        </div>
      </div>
    </form>
  );
}
