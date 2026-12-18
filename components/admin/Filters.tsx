"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const ALL = "all";

/** Обновляет параметры адреса: сбрасывает страницу и открытую карточку. */
function useUpdateParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  function update(changes: Record<string, string | undefined>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete("page");
    const query = next.toString();
    startTransition(() => router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false }));
  }

  return { update, isPending, searchParams };
}

type SearchBoxProps = {
  /** Имя параметра адреса. */
  param?: string;
  placeholder: string;
  label: string;
  className?: string;
};

/** Поле поиска: значение хранится в адресе, запрос уходит через 400 мс после ввода. */
export function SearchBox({ param = "q", placeholder, label, className }: SearchBoxProps) {
  const { update, isPending, searchParams } = useUpdateParams();
  const current = searchParams.get(param) ?? "";
  const [value, setValue] = useState(current);
  const [syncedWith, setSyncedWith] = useState(current);
  const timer = useRef<number | null>(null);

  // Адрес изменился извне (вкладка, «назад»): подставляем значение из адреса.
  if (syncedWith !== current) {
    setSyncedWith(current);
    if (value.trim() !== current) setValue(current);
  }

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  function send(next: string) {
    const trimmed = next.trim();
    if (trimmed === current) return;
    update({ [param]: trimmed || undefined });
  }

  function onChange(next: string) {
    setValue(next);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => send(next), 400);
  }

  return (
    <form
      role="search"
      className={cn("relative w-full sm:w-72", className)}
      onSubmit={(event) => {
        event.preventDefault();
        if (timer.current) window.clearTimeout(timer.current);
        send(value);
      }}
    >
      <Search
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="h-9 bg-card pr-8 pl-8 [&::-webkit-search-cancel-button]:hidden"
      />
      {isPending ? (
        <Loader2
          className="absolute top-1/2 right-2.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
          aria-hidden="true"
        />
      ) : value ? (
        <button
          type="button"
          onClick={() => {
            if (timer.current) window.clearTimeout(timer.current);
            setValue("");
            send("");
          }}
          className="absolute top-1/2 right-1.5 flex size-6 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label="Очистить поиск"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </form>
  );
}

type SelectFilterProps = {
  param: string;
  label: string;
  /** Подпись варианта «все». */
  allLabel: string;
  options: Array<{ value: string; label: string }>;
  className?: string;
};

/** Выпадающий фильтр, значение хранится в адресе. */
export function SelectFilter({ param, label, allLabel, options, className }: SelectFilterProps) {
  const { update, searchParams } = useUpdateParams();
  const raw = searchParams.get(param);
  const value = raw && options.some((o) => o.value === raw) ? raw : ALL;

  return (
    <Select value={value} onValueChange={(next) => update({ [param]: next === ALL ? undefined : next })}>
      <SelectTrigger
        size="sm"
        aria-label={label}
        className={cn("h-9 w-full bg-card sm:w-48", value !== ALL && "border-primary/40 bg-accent", className)}
      >
        <SelectValue placeholder={allLabel} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{allLabel}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
