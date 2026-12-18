import type { Metadata } from "next";
import { PackageSearch } from "lucide-react";

import { CatalogFilters, type CatalogParams } from "@/components/portal/CatalogFilters";
import { CatalogGrid, CatalogTable, type CatalogProduct } from "@/components/portal/CatalogViews";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { ToneBadge } from "@/components/shared/StatusBadge";
import { requireApprovedPartner } from "@/lib/auth";
import { formatCount, formatPercent } from "@/lib/format";
import { partnerPrice } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";
import type { Category, Product } from "@/lib/types";

export const metadata: Metadata = { title: "Каталог" };

type ProductRow = Pick<
  Product,
  "id" | "sku" | "name" | "brand" | "unit" | "pack_size" | "base_price" | "stock"
> & { category: Pick<Category, "slug" | "name"> | null };

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

/** Убирает из поискового запроса символы, которые ломают фильтр PostgREST. */
function sanitizeSearch(value: string): string {
  return value.replace(/[,()*%\\"':]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

export default async function PortalCatalogPage({ searchParams }: PageProps<"/portal/catalog">) {
  const user = await requireApprovedPartner();
  const sp = await searchParams;
  const params: CatalogParams = {
    q: first(sp.q).slice(0, 80),
    category: first(sp.category),
    inStock: first(sp.stock) === "1",
    view: first(sp.view) === "grid" ? "grid" : "table",
  };

  const supabase = await createClient();
  const { data: categories, error: categoriesError } = await supabase
    .from("categories")
    .select("id, slug, name, sort")
    .order("sort", { ascending: true })
    .returns<Array<Pick<Category, "id" | "slug" | "name" | "sort">>>();
  if (categoriesError) throw new Error("Не удалось загрузить категории");

  const category = (categories ?? []).find((c) => c.slug === params.category) ?? null;

  let query = supabase
    .from("products")
    .select("id, sku, name, brand, unit, pack_size, base_price, stock, category:categories(slug, name)")
    .eq("is_active", true)
    .order("name", { ascending: true })
    .limit(500);
  if (category) query = query.eq("category_id", category.id);
  if (params.inStock) query = query.gt("stock", 0);
  const search = sanitizeSearch(params.q);
  if (search) query = query.or(`name.ilike.%${search}%,sku.ilike.%${search}%`);

  const { data: rows, error } = await query.returns<ProductRow[]>();
  if (error) throw new Error("Не удалось загрузить каталог");

  const discount = user.company.discount_percent;
  const products: CatalogProduct[] = (rows ?? []).map((row) => ({
    id: row.id,
    sku: row.sku,
    name: row.name,
    brand: row.brand,
    unit: row.unit,
    pack_size: row.pack_size,
    stock: row.stock,
    base_price: row.base_price,
    price: partnerPrice(row.base_price, discount),
    categorySlug: row.category?.slug ?? null,
    categoryName: row.category?.name ?? null,
  }));

  const filtered = Boolean(params.q || category || params.inStock);

  return (
    <>
      <PageHeader
        title="Каталог"
        description="Цены указаны с учётом вашей скидки. Количество кратно упаковке и не больше остатка на складе."
        badges={<ToneBadge tone="brand">Ваша скидка {formatPercent(discount)}</ToneBadge>}
      />

      <div className="flex flex-col gap-4">
        <CatalogFilters
          value={params}
          categories={(categories ?? []).map((c) => ({ slug: c.slug, name: c.name }))}
        />

        <p className="text-sm text-muted-foreground" aria-live="polite">
          {category ? `${category.name}: ` : ""}
          {products.length > 0 ? `найдено ${formatCount(products.length, ["товар", "товара", "товаров"])}` : "ничего не найдено"}
        </p>

        {products.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title={filtered ? "По вашему запросу ничего не нашлось" : "Каталог пока пуст"}
            description={
              filtered
                ? "Проверьте артикул или название, выберите другую категорию или нажмите «Сбросить» в панели фильтров."
                : "Товары появятся после выгрузки номенклатуры из 1С."
            }
          />
        ) : params.view === "grid" ? (
          <CatalogGrid products={products} />
        ) : (
          <CatalogTable products={products} />
        )}
      </div>
    </>
  );
}
