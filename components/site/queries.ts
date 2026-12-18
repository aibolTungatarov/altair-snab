import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";
import type { Category, ProductWithCategory } from "@/lib/types";

/* Чтение каталога для публичного сайта. Серверный клиент под RLS: аноним видит категории и активные товары. */

export type CategoryWithCount = Category & { productCount: number };

export type CatalogSort = "name" | "price_asc" | "price_desc";

export const CATALOG_SORTS: { value: CatalogSort; label: string }[] = [
  { value: "name", label: "По названию" },
  { value: "price_asc", label: "Сначала дешевле" },
  { value: "price_desc", label: "Сначала дороже" },
];

export type CatalogFilters = {
  q: string;
  category: string | null;
  sort: CatalogSort;
  inStock: boolean;
};

const PRODUCT_SELECT = "*, category:categories(id, slug, name, icon)";

export const getCategories = cache(async (): Promise<CategoryWithCount[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*, products(count)")
    .eq("products.is_active", true)
    .order("sort")
    .order("name");
  if (error) throw new Error(`Не удалось загрузить категории: ${error.message}`);

  return (data ?? []).map((row) => {
    const { products, ...category } = row as Category & { products: { count: number }[] | null };
    return { ...category, productCount: products?.[0]?.count ?? 0 };
  });
});

/** Убирает символы, которые ломают синтаксис фильтров PostgREST. */
function sanitizeSearch(value: string): string {
  return value
    .replace(/[%_,()*\\"':]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

export async function getProducts(filters: CatalogFilters, categoryId: string | null): Promise<ProductWithCategory[]> {
  const supabase = await createClient();
  let query = supabase.from("products").select(PRODUCT_SELECT).eq("is_active", true);

  if (categoryId) query = query.eq("category_id", categoryId);
  if (filters.inStock) query = query.gt("stock", 0);

  const q = sanitizeSearch(filters.q);
  if (q) query = query.or(`name.ilike.%${q}%,sku.ilike.%${q}%`);

  if (filters.sort === "price_asc") query = query.order("base_price", { ascending: true });
  else if (filters.sort === "price_desc") query = query.order("base_price", { ascending: false });
  query = query.order("name", { ascending: true });

  const { data, error } = await query;
  if (error) throw new Error(`Не удалось загрузить товары: ${error.message}`);
  return (data ?? []) as ProductWithCategory[];
}

export const getProductBySlug = cache(async (slug: string): Promise<ProductWithCategory | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw new Error(`Не удалось загрузить товар: ${error.message}`);
  return (data as ProductWithCategory | null) ?? null;
});

export async function getRelatedProducts(product: ProductWithCategory, limit = 4): Promise<ProductWithCategory[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_active", true)
    .eq("category_id", product.category_id)
    .neq("id", product.id)
    .order("stock", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Не удалось загрузить похожие товары: ${error.message}`);
  return (data ?? []) as ProductWithCategory[];
}

/**
 * «Популярные» товары для главной: позиции в наличии, по очереди из каждой категории
 * (внутри категории — с наибольшим остатком). Так на витрине всегда весь ассортимент.
 */
export async function getPopularProducts(limit = 8): Promise<ProductWithCategory[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_active", true)
    .gt("stock", 0)
    .order("stock", { ascending: false });
  if (error) throw new Error(`Не удалось загрузить товары: ${error.message}`);

  const products = (data ?? []) as ProductWithCategory[];
  const byCategory = new Map<string, ProductWithCategory[]>();
  for (const product of products) {
    const list = byCategory.get(product.category_id) ?? [];
    list.push(product);
    byCategory.set(product.category_id, list);
  }

  const categories = await getCategories();
  const queues = categories.map((c) => byCategory.get(c.id) ?? []).filter((list) => list.length > 0);
  const result: ProductWithCategory[] = [];
  let round = 0;
  while (result.length < limit && queues.some((list) => list.length > round)) {
    for (const list of queues) {
      if (result.length >= limit) break;
      const item = list[round];
      if (item) result.push(item);
    }
    round += 1;
  }
  return result;
}

export function parseCatalogFilters(params: Record<string, string | string[] | undefined>): CatalogFilters {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
  const sortParam = first(params.sort);
  const sort: CatalogSort = sortParam === "price_asc" || sortParam === "price_desc" ? sortParam : "name";
  const category = first(params.category).trim();
  return {
    q: first(params.q).trim().slice(0, 80),
    category: category || null,
    sort,
    inStock: first(params.stock) === "1",
  };
}
