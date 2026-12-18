import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ExternalLink, Lock, PackageCheck, ShieldCheck, Truck } from "lucide-react";

import { Money } from "@/components/shared/Money";
import { ProductImage } from "@/components/shared/ProductImage";
import { ProductCard } from "@/components/site/ProductCard";
import { StockIndicator } from "@/components/site/StockIndicator";
import { COMPANY_FACTS } from "@/components/site/content";
import { getProductBySlug, getRelatedProducts } from "@/components/site/queries";
import { Button } from "@/components/ui/button";
import { getCurrentUser, isApprovedPartner } from "@/lib/auth";
import { formatPercent, formatQty } from "@/lib/format";
import { partnerPrice, round2 } from "@/lib/pricing";
import type { CurrentUser, ProductWithCategory } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/catalog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Товар не найден" };
  const firstSentence = product.description?.split(/(?<=\.)\s/)[0] ?? "";
  return {
    title: product.name,
    description: `${product.name}, артикул ${product.sku}. ${firstSentence}`.trim(),
    alternates: { canonical: `/catalog/${product.slug}` },
  };
}

function PriceBlock({ product, user }: { product: ProductWithCategory; user: CurrentUser | null }) {
  if (isApprovedPartner(user) && user?.company) {
    const discount = user.company.discount_percent;
    const price = partnerPrice(product.base_price, discount);
    return (
      <div className="flex flex-col gap-4 rounded-xl border border-success/25 bg-success-soft/60 p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">Ваша цена, скидка {formatPercent(discount)}</p>
            <Money value={price} className="font-heading text-[32px] leading-tight font-extrabold text-navy-900" />
          </div>
          <div className="text-right text-sm">
            <p className="text-muted-foreground">
              РРЦ <Money value={product.base_price} strike />
            </p>
            <p className="font-medium text-success">
              Экономия <Money value={round2(product.base_price - price)} />
            </p>
          </div>
        </div>
        <Button asChild size="xl" className="w-full sm:w-fit">
          <Link href={`/portal/catalog?q=${encodeURIComponent(product.sku)}`}>
            Открыть в кабинете
            <ExternalLink aria-hidden="true" />
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl border bg-card p-5">
      <div>
        <p className="text-sm text-muted-foreground">Рекомендованная розничная цена</p>
        <Money value={product.base_price} className="font-heading text-[32px] leading-tight font-extrabold text-navy-900" />
      </div>
      <div className="flex items-start gap-3 rounded-lg border border-dashed border-brand/40 bg-brand-soft/60 p-4">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-brand-hover">
          <Lock className="size-4" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1 text-sm">
          <p className="font-semibold text-navy-900">Цена партнёра — после регистрации</p>
          {user ? (
            user.profile.role === "partner" ? (
              <p className="text-foreground/75">
                Цена появится, когда заявку вашей компании одобрят.{" "}
                <Link href="/pending" className="font-medium text-link hover:underline">
                  Статус заявки
                </Link>
              </p>
            ) : (
              <p className="text-foreground/75">Партнёры видят здесь свою цену со скидкой от 5 до 15 % от РРЦ.</p>
            )
          ) : (
            <p className="text-foreground/75">
              Скидка от 5 до 15 % от РРЦ закрепляется за компанией. Уже партнёр?{" "}
              <Link href={`/login?next=${encodeURIComponent("/portal/catalog")}`} className="font-medium text-link hover:underline">
                Войдите
              </Link>
            </p>
          )}
        </div>
      </div>
      {user ? null : (
        <Button asChild variant="brand" size="xl" className="w-full sm:w-fit">
          <Link href="/register">
            Стать партнёром
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      )}
    </div>
  );
}

export default async function ProductPage({ params }: PageProps<"/catalog/[slug]">) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [user, related] = await Promise.all([getCurrentUser(), getRelatedProducts(product)]);
  const discount = isApprovedPartner(user) ? (user?.company?.discount_percent ?? null) : null;
  const specs = Object.entries(product.specs ?? {});

  return (
    <div className="container-page py-8 sm:py-12">
      <nav aria-label="Хлебные крошки" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          Главная
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/catalog" className="hover:text-foreground">
          Каталог
        </Link>
        {product.category ? (
          <>
            <span aria-hidden="true">/</span>
            <Link href={`/catalog?category=${product.category.slug}`} className="hover:text-foreground">
              {product.category.name}
            </Link>
          </>
        ) : null}
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <ProductImage
            categorySlug={product.category?.slug}
            icon={product.category?.icon}
            name={product.name}
            label={product.brand}
            size="lg"
            className="max-h-[520px] border"
          />
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              {product.brand ? <span className="font-semibold text-navy-700">{product.brand}</span> : null}
              <span className="tabular rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                Артикул {product.sku}
              </span>
            </div>
            <h1 className="text-[28px] leading-tight font-extrabold text-navy-900 sm:text-[36px]">{product.name}</h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <StockIndicator stock={product.stock} packSize={product.pack_size} unit={product.unit} showQty className="text-sm" />
              <span className="text-muted-foreground">
                {product.pack_size > 1
                  ? `Кратность упаковки: ${formatQty(product.pack_size, product.unit)}`
                  : `Продаётся поштучно, ед. изм. — ${product.unit}`}
              </span>
            </div>
          </div>

          <PriceBlock product={product} user={user} />

          <ul className="grid gap-3 text-sm sm:grid-cols-3">
            <li className="flex items-start gap-2.5 rounded-lg border bg-card p-3">
              <Truck className="mt-0.5 size-4 shrink-0 text-navy-700" aria-hidden="true" />
              <span>Отгрузка в день заказа, если оформить до {COMPANY_FACTS.shipmentCutoff}</span>
            </li>
            <li className="flex items-start gap-2.5 rounded-lg border bg-card p-3">
              <PackageCheck className="mt-0.5 size-4 shrink-0 text-navy-700" aria-hidden="true" />
              <span>Со склада в Казани, остатки обновляются из 1С</span>
            </li>
            <li className="flex items-start gap-2.5 rounded-lg border bg-card p-3">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-navy-700" aria-hidden="true" />
              <span>Гарантия производителя и закрывающие документы</span>
            </li>
          </ul>

          {product.description ? (
            <section className="flex flex-col gap-2">
              <h2 className="text-lg font-bold text-navy-900">Описание</h2>
              <p className="leading-relaxed text-foreground/85">{product.description}</p>
            </section>
          ) : null}

          {specs.length > 0 ? (
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-bold text-navy-900">Характеристики</h2>
              <dl className="overflow-hidden rounded-xl border bg-card text-sm">
                {specs.map(([key, value]) => (
                  <div key={key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-4 border-b px-4 py-3 last:border-0 odd:bg-muted/40">
                    <dt className="text-muted-foreground">{key}</dt>
                    <dd className="font-medium text-foreground">{value}</dd>
                  </div>
                ))}
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-4 px-4 py-3 odd:bg-muted/40">
                  <dt className="text-muted-foreground">Упаковка</dt>
                  <dd className="font-medium text-foreground">{formatQty(product.pack_size, product.unit)}</dd>
                </div>
              </dl>
            </section>
          ) : null}
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-16 sm:mt-20">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl font-extrabold text-navy-900 sm:text-[28px]">Похожие товары</h2>
            {product.category ? (
              <Link
                href={`/catalog?category=${product.category.slug}`}
                className="inline-flex items-center gap-1 text-sm font-semibold text-link hover:underline"
              >
                Все товары категории <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
          <ul className="mt-6 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <li key={item.id}>
                <ProductCard product={item} discountPercent={discount} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
