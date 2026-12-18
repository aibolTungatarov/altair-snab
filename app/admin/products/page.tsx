import type { Metadata } from "next";
import Link from "next/link";
import { Info, Package, SearchX } from "lucide-react";

import { AdminTable, type AdminColumn } from "@/components/admin/AdminTable";
import { SearchBox, SelectFilter } from "@/components/admin/Filters";
import { Pager } from "@/components/admin/Pager";
import { EmptyState } from "@/components/shared/EmptyState";
import { Money } from "@/components/shared/Money";
import { PageHeader } from "@/components/shared/PageHeader";
import { ProductImage } from "@/components/shared/ProductImage";
import { ToneBadge } from "@/components/shared/StatusBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { requireRole } from "@/lib/auth";
import { readPage, readParam, sanitizeSearch } from "@/lib/admin/params";
import { getProductsSummary, listCategories, listProducts, PAGE_SIZE, type ProductListRow } from "@/lib/admin/queries";
import { formatDateTime, formatNumber, formatQty } from "@/lib/format";
import { stockLevel, STOCK_LEVEL_LABELS } from "@/lib/pricing";

export const metadata: Metadata = { title: "Товары" };

const PATH = "/admin/products";
const STOCK_TONE = { none: "danger", low: "warning", ok: "success" } as const;

const columns: AdminColumn<ProductListRow>[] = [
  {
    key: "sku",
    header: "Артикул",
    cell: (row) => <span className="font-mono text-[12px]">{row.sku}</span>,
  },
  {
    key: "name",
    header: "Товар",
    className: "whitespace-normal",
    cell: (row) => (
      <span className="flex items-center gap-3">
        <ProductImage categorySlug={row.category?.slug} name={row.name} size="xs" className="size-8" />
        <span className="flex min-w-0 flex-col">
          {row.is_active ? (
            <Link href={`/catalog/${row.slug}`} className="font-medium text-foreground hover:text-link hover:underline">
              {row.name}
            </Link>
          ) : (
            <span className="font-medium text-foreground">{row.name}</span>
          )}
          <span className="text-xs text-muted-foreground">
            {row.brand ?? "Без бренда"}
            {row.pack_size > 1 ? ` · упаковка ${formatQty(row.pack_size, row.unit)}` : ""}
            {!row.is_active ? " · скрыт с сайта" : ""}
          </span>
        </span>
      </span>
    ),
  },
  { key: "category", header: "Категория", cell: (row) => <span className="text-muted-foreground">{row.category?.name ?? "—"}</span> },
  { key: "price", header: "РРЦ", align: "right", cell: (row) => <Money value={row.base_price} className="font-medium" /> },
  {
    key: "stock",
    header: "Остаток",
    align: "right",
    cell: (row) => {
      const level = stockLevel(row.stock, row.pack_size);
      return (
        <span className="inline-flex items-center justify-end gap-2">
          <span className="tabular">{formatQty(row.stock, row.unit)}</span>
          {level !== "ok" ? <ToneBadge tone={STOCK_TONE[level]} className="px-2 py-0.5 text-[11px]">{STOCK_LEVEL_LABELS[level]}</ToneBadge> : null}
        </span>
      );
    },
  },
  {
    key: "updated",
    header: "Обновлено",
    align: "right",
    cell: (row) => <span className="tabular text-muted-foreground">{formatDateTime(row.updated_at)}</span>,
  },
];

export default async function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireRole("admin");
  const params = await searchParams;
  const q = sanitizeSearch(readParam(params, "q"));
  const page = readPage(params);
  const categories = await listCategories();
  const categorySlug = readParam(params, "category");
  const category = categories.find((c) => c.slug === categorySlug);

  const [{ rows, total }, summary] = await Promise.all([
    listProducts({ categoryId: category?.id, q, page }),
    getProductsSummary(),
  ]);
  const filtered = Boolean(q || category);

  return (
    <>
      <PageHeader
        title="Товары"
        description="Номенклатура сайта. Только просмотр: цены и остатки приходят из 1С."
      />

      <Alert className="mb-4">
        <Info aria-hidden="true" />
        <AlertTitle>Источник данных — 1С</AlertTitle>
        <AlertDescription>
          <p>
            Цены (РРЦ) и остатки обновляются выгрузкой из учётной системы, поэтому здесь их не редактируют.
            {summary.lastImportAt ? ` Последняя выгрузка из 1С: ${formatDateTime(summary.lastImportAt)}.` : " Выгрузок из 1С пока не было."}
            {summary.lastUpdatedAt ? ` Последнее изменение товара: ${formatDateTime(summary.lastUpdatedAt)}.` : ""}
          </p>
          <p>
            Нет в наличии: {formatNumber(summary.outOfStock)}.{" "}
            <Link href="/admin/exchange?operation=catalog.import" className="font-medium text-link hover:underline">
              Выгрузки в журнале обмена
            </Link>
          </p>
        </AlertDescription>
      </Alert>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchBox placeholder="Название, артикул или бренд" label="Поиск товаров" />
        <SelectFilter
          param="category"
          label="Категория"
          allLabel="Все категории"
          options={categories.map((c) => ({ value: c.slug, label: c.name }))}
          className="sm:w-56"
        />
        {filtered ? (
          <Link href={PATH} className="text-sm font-medium text-link hover:underline sm:ml-1">
            Сбросить
          </Link>
        ) : null}
      </div>

      <AdminTable
        caption="Товары"
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        rowClassName={(row) => (!row.is_active ? "opacity-60" : undefined)}
        empty={
          filtered ? (
            <EmptyState
              size="compact"
              icon={SearchX}
              title="Товары не найдены"
              description="Измените запрос или категорию."
              action={
                <Link href={PATH} className="text-sm font-medium text-link hover:underline">
                  Сбросить фильтры
                </Link>
              }
            />
          ) : (
            <EmptyState
              size="compact"
              icon={Package}
              title="Товаров пока нет"
              description="Номенклатура появится после выгрузки из 1С."
            />
          )
        }
      />
      <Pager pathname={PATH} searchParams={params} page={page} pageSize={PAGE_SIZE.products} total={total} />
    </>
  );
}
