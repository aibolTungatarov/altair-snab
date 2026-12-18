import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgePercent, LayoutGrid, SearchX } from "lucide-react";

import { EmptyState } from "@/components/shared/EmptyState";
import { CategoryIcon } from "@/components/shared/ProductImage";
import { CatalogToolbar } from "@/components/site/CatalogToolbar";
import { ProductCard } from "@/components/site/ProductCard";
import {
  CATALOG_SORTS,
  getCategories,
  getProducts,
  parseCatalogFilters,
  type CatalogFilters,
} from "@/components/site/queries";
import { Button } from "@/components/ui/button";
import { getCurrentUser, isApprovedPartner } from "@/lib/auth";
import { formatCount, formatPercent } from "@/lib/format";
import type { CurrentUser } from "@/lib/types";
import { cn } from "@/lib/utils";

export async function generateMetadata({ searchParams }: PageProps<"/catalog">): Promise<Metadata> {
  const filters = parseCatalogFilters(await searchParams);
  const description =
    "Электроинструмент, ручной инструмент, крепёж, расходные материалы, измерительный инструмент и средства защиты оптом. Рекомендованные цены и наличие на складе в Казани.";
  if (!filters.category) return { title: "Каталог", description, alternates: { canonical: "/catalog" } };
  const category = (await getCategories()).find((c) => c.slug === filters.category);
  return {
    title: category ? `${category.name} — каталог` : "Каталог",
    description: category?.description ?? description,
    alternates: { canonical: category ? `/catalog?category=${category.slug}` : "/catalog" },
  };
}

function catalogHref(filters: CatalogFilters, patch: Partial<CatalogFilters>): string {
  const next = { ...filters, ...patch };
  const params = new URLSearchParams();
  if (next.category) params.set("category", next.category);
  if (next.q) params.set("q", next.q);
  if (next.sort !== "name") params.set("sort", next.sort);
  if (next.inStock) params.set("stock", "1");
  const query = params.toString();
  return query ? `/catalog?${query}` : "/catalog";
}

function CompactPartnerHint({ user, discount }: { user: CurrentUser | null; discount: number | null }) {
  if (discount !== null) {
    return (
      <p className="rounded-lg border border-success/20 bg-success-soft px-3 py-2.5 text-sm text-success">
        Цены с вашей скидкой {formatPercent(discount)}.{" "}
        <Link href="/portal/catalog" className="font-semibold text-link hover:underline">
          Заказать в кабинете
        </Link>
      </p>
    );
  }
  return (
    <p className="flex items-center gap-2.5 rounded-lg border border-brand/25 bg-brand-soft px-3 py-2.5 text-sm text-foreground/80">
      <BadgePercent className="size-4 shrink-0 text-brand-hover" aria-hidden="true" />
      <span>
        Партнёрам — специальные цены.{" "}
        {user ? (
          "Появятся после одобрения заявки."
        ) : (
          <Link href="/register" className="font-semibold text-link hover:underline">
            Стать партнёром
          </Link>
        )}
      </span>
    </p>
  );
}

function PartnerHint({ user, discount }: { user: CurrentUser | null; discount: number | null }) {
  if (discount !== null) {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-success/20 bg-success-soft p-4 text-sm">
        <p className="font-semibold text-success">Цены с вашей скидкой {formatPercent(discount)}</p>
        <p className="text-foreground/80">Под РРЦ — ваша цена. Оформить заказ можно в кабинете.</p>
        <Link href="/portal/catalog" className="inline-flex items-center gap-1 font-semibold text-link hover:underline">
          Каталог в кабинете <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
    );
  }
  if (user) {
    return (
      <div className="flex flex-col gap-2 rounded-xl border bg-card p-4 text-sm">
        <p className="font-semibold text-navy-900">Партнёрам — специальные цены</p>
        <p className="text-muted-foreground">Цены партнёра появятся здесь, как только заявку вашей компании одобрят.</p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-brand/25 bg-brand-soft p-4 text-sm">
      <span className="flex size-9 items-center justify-center rounded-lg bg-white text-brand-hover">
        <BadgePercent className="size-5" aria-hidden="true" />
      </span>
      <p className="font-heading text-base font-bold text-navy-900">Партнёрам — специальные цены</p>
      <p className="text-foreground/75">Скидка от 5 до 15 % от РРЦ, остатки склада и заказы прямо в 1С.</p>
      <Button asChild variant="brand" size="sm" className="w-fit">
        <Link href="/register">Стать партнёром</Link>
      </Button>
    </div>
  );
}

export default async function CatalogPage({ searchParams }: PageProps<"/catalog">) {
  const filters = parseCatalogFilters(await searchParams);
  const [categories, user] = await Promise.all([getCategories(), getCurrentUser()]);
  const activeCategory = filters.category ? (categories.find((c) => c.slug === filters.category) ?? null) : null;
  const unknownCategory = Boolean(filters.category && !activeCategory);
  const products = unknownCategory ? [] : await getProducts(filters, activeCategory?.id ?? null);
  const discount = isApprovedPartner(user) ? (user?.company?.discount_percent ?? null) : null;
  const totalCount = categories.reduce((sum, c) => sum + c.productCount, 0);
  const hasFilters = Boolean(filters.q || filters.inStock || filters.category);

  const categoryLinks = [
    { slug: null, name: "Все товары", icon: null, count: totalCount },
    ...categories.map((c) => ({ slug: c.slug, name: c.name, icon: c.icon, count: c.productCount })),
  ];

  return (
    <div className="container-page py-10 sm:py-14">
      <header className="flex flex-col gap-3">
        <nav aria-label="Хлебные крошки" className="text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Главная
          </Link>
          <span className="mx-2" aria-hidden="true">
            /
          </span>
          {activeCategory ? (
            <>
              <Link href="/catalog" className="hover:text-foreground">
                Каталог
              </Link>
              <span className="mx-2" aria-hidden="true">
                /
              </span>
              <span className="text-foreground" aria-current="page">
                {activeCategory.name}
              </span>
            </>
          ) : (
            <span className="text-foreground" aria-current="page">
              Каталог
            </span>
          )}
        </nav>
        <h1 className="text-[32px] leading-tight font-extrabold text-navy-900 sm:text-[40px]">
          {activeCategory?.name ?? "Каталог"}
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          {activeCategory?.description ??
            "Рекомендованные розничные цены и наличие на складе в Казани. Партнёры видят свою цену и оформляют заказ в кабинете."}
        </p>
      </header>

      {/* Категории на мобильном: горизонтальные чипы */}
      <nav aria-label="Категории" className="-mx-4 mt-6 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:hidden">
        <ul className="flex w-max gap-2">
          {categoryLinks.map((item) => {
            const active = (item.slug ?? null) === (activeCategory?.slug ?? null) && !unknownCategory;
            return (
              <li key={item.slug ?? "all"}>
                <Link
                  href={catalogHref(filters, { category: item.slug })}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors",
                    active ? "border-navy-900 bg-navy-900 text-white" : "bg-card text-foreground hover:border-navy-700/40",
                  )}
                >
                  {item.name}
                  <span className={cn("text-xs", active ? "text-white/60" : "text-muted-foreground")}>{item.count}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-6 grid grid-cols-1 *:min-w-0 gap-8 lg:mt-10 lg:grid-cols-[248px_1fr]">
        <aside className="hidden flex-col gap-6 lg:flex">
          <nav aria-label="Категории">
            <p className="mb-2 px-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase">Категории</p>
            <ul className="flex flex-col gap-0.5">
              {categoryLinks.map((item) => {
                const active = (item.slug ?? null) === (activeCategory?.slug ?? null) && !unknownCategory;
                return (
                  <li key={item.slug ?? "all"}>
                    <Link
                      href={catalogHref(filters, { category: item.slug })}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                        active ? "bg-navy-900 font-semibold text-white" : "text-foreground hover:bg-accent",
                      )}
                    >
                      {item.slug ? (
                        <CategoryIcon
                          categorySlug={item.slug}
                          icon={item.icon}
                          className={cn("size-4 shrink-0", active ? "text-brand" : "text-navy-700")}
                        />
                      ) : (
                        <LayoutGrid className={cn("size-4 shrink-0", active ? "text-brand" : "text-navy-700")} aria-hidden="true" />
                      )}
                      <span className="flex-1">{item.name}</span>
                      <span className={cn("tabular text-xs", active ? "text-white/60" : "text-muted-foreground")}>
                        {item.count}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <PartnerHint user={user} discount={discount} />
        </aside>

        <div className="flex min-w-0 flex-col gap-5">
          <CatalogToolbar
            q={filters.q}
            sort={filters.sort}
            inStock={filters.inStock}
            sorts={CATALOG_SORTS}
          />

          <div className="lg:hidden">
            <CompactPartnerHint user={user} discount={discount} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="text-muted-foreground" aria-live="polite">
              {products.length > 0 ? (
                <>
                  Найдено <span className="font-semibold text-foreground">{formatCount(products.length, ["товар", "товара", "товаров"])}</span>
                  {filters.q ? <> по запросу «{filters.q}»</> : null}
                </>
              ) : (
                "Ничего не найдено"
              )}
            </p>
            {hasFilters ? (
              <Link href="/catalog" className="font-medium text-link hover:underline">
                Сбросить фильтры
              </Link>
            ) : null}
          </div>

          {products.length > 0 ? (
            <ul className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
              {products.map((product) => (
                <li key={product.id}>
                  <ProductCard product={product} discountPercent={discount} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={SearchX}
              title={unknownCategory ? "Такой категории нет" : "Под эти условия товаров нет"}
              description={
                unknownCategory
                  ? "Возможно, ссылка устарела. Выберите категорию из списка."
                  : "Попробуйте изменить запрос или снять фильтр «В наличии». Артикул можно вводить частично, например DR-18."
              }
              action={
                <Button asChild variant="outline">
                  <Link href="/catalog">Показать все товары</Link>
                </Button>
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}
