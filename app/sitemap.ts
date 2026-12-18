import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";

import { getSiteUrl } from "@/components/site/site-url";

/** Пересобирать карту сайта раз в час: цены и остатки меняются, а список товаров — редко. */
export const revalidate = 3600;

type ProductRow = { slug: string; updated_at: string };
type CategoryRow = { slug: string };

async function loadCatalog(): Promise<{ products: ProductRow[]; categories: CategoryRow[] }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return { products: [], categories: [] };
  // Публичные данные: анонимный клиент без cookies, чтобы карта сайта кешировалась.
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const [products, categories] = await Promise.all([
    supabase.from("products").select("slug, updated_at").eq("is_active", true).order("name"),
    supabase.from("categories").select("slug").order("sort"),
  ]);
  return {
    products: (products.data ?? []) as ProductRow[],
    categories: (categories.data ?? []) as CategoryRow[],
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const now = new Date();
  const { products, categories } = await loadCatalog();

  const pages: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/catalog`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/partners`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/contacts`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/register`, lastModified: now, changeFrequency: "yearly", priority: 0.5 },
  ];

  return [
    ...pages,
    ...categories.map((c) => ({
      url: `${base}/catalog?category=${encodeURIComponent(c.slug)}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...products.map((p) => ({
      url: `${base}/catalog/${p.slug}`,
      lastModified: new Date(p.updated_at),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
