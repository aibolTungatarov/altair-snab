"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LayoutGrid, Loader2, Rows3, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export type CatalogParams = {
  q: string;
  category: string;
  inStock: boolean;
  view: "table" | "grid";
};

const ALL = "all";

function toQuery(params: CatalogParams): string {
  const search = new URLSearchParams();
  if (params.q.trim()) search.set("q", params.q.trim());
  if (params.category) search.set("category", params.category);
  if (params.inStock) search.set("stock", "1");
  if (params.view === "grid") search.set("view", "grid");
  const text = search.toString();
  return text ? `?${text}` : "";
}

/** Фильтры каталога кабинета. Все значения хранятся в URL (q, category, stock, view). */
export function CatalogFilters({
  value,
  categories,
}: {
  value: CatalogParams;
  categories: Array<{ slug: string; name: string }>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [q, setQ] = useState(value.q);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function navigate(next: Partial<CatalogParams>) {
    window.clearTimeout(timer.current);
    const params = { ...value, q, ...next };
    startTransition(() => router.replace(`${pathname}${toQuery(params)}`, { scroll: false }));
  }

  function onSearch(text: string) {
    setQ(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => navigate({ q: text }), 350);
  }

  const hasFilters = Boolean(value.q || value.category || value.inStock || q);

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 sm:p-4 lg:flex-row lg:items-center">
      <div className="relative min-w-0 flex-1">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={q}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Название или артикул"
          aria-label="Поиск по названию и артикулу"
          className="h-10 pr-9 pl-9"
        />
        {isPending ? (
          <Loader2
            className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
            aria-hidden="true"
          />
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Select
          value={value.category || ALL}
          onValueChange={(next) => navigate({ category: next === ALL ? "" : next })}
        >
          <SelectTrigger className="h-10 w-full sm:w-[240px]" aria-label="Категория">
            <SelectValue placeholder="Все категории" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Все категории</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category.slug} value={category.slug}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex h-10 flex-1 items-center gap-2 rounded-md border px-3 sm:flex-none">
          <Switch
            id="catalog-in-stock"
            checked={value.inStock}
            onCheckedChange={(checked) => navigate({ inStock: checked })}
          />
          <Label htmlFor="catalog-in-stock" className="cursor-pointer text-sm font-normal whitespace-nowrap">
            Только в наличии
          </Label>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex h-10 items-center rounded-md border p-1" role="group" aria-label="Вид каталога">
            {(
              [
                { view: "table", label: "Таблица", icon: Rows3 },
                { view: "grid", label: "Плитка", icon: LayoutGrid },
              ] as const
            ).map((option) => (
              <button
                key={option.view}
                type="button"
                aria-pressed={value.view === option.view}
                title={option.label}
                onClick={() => navigate({ view: option.view })}
                className={cn(
                  "flex h-8 items-center gap-1.5 rounded px-2.5 text-sm transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  value.view === option.view
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <option.icon className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">{option.label}</span>
              </button>
            ))}
          </div>

          {hasFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-10"
              onClick={() => {
                setQ("");
                navigate({ q: "", category: "", inStock: false });
              }}
            >
              <X aria-hidden="true" />
              Сбросить
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
