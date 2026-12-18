import Link from "next/link";

import { Money } from "@/components/shared/Money";
import { ProductImage } from "@/components/shared/ProductImage";
import { StockIndicator } from "@/components/site/StockIndicator";
import { partnerPrice } from "@/lib/pricing";
import type { ProductWithCategory } from "@/lib/types";
import { cn } from "@/lib/utils";

type ProductCardProps = {
  product: ProductWithCategory;
  /** Скидка одобренного партнёра: если задана, рядом с РРЦ показывается его цена. */
  discountPercent?: number | null;
  className?: string;
};

/** Карточка товара для витрины и каталога: заглушка изображения, артикул, наличие, РРЦ. */
export function ProductCard({ product, discountPercent, className }: ProductCardProps) {
  const hasDiscount = typeof discountPercent === "number" && discountPercent > 0;

  return (
    <Link
      href={`/catalog/${product.slug}`}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-xl border bg-card transition-colors outline-none hover:border-navy-700/40 focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className,
      )}
    >
      <div className="p-1.5 pb-0 sm:p-2 sm:pb-0">
        <ProductImage
          categorySlug={product.category?.slug}
          icon={product.category?.icon}
          name={product.name}
          label={product.brand}
          size="md"
          className="rounded-lg transition-transform duration-300 group-hover:scale-[1.015]"
        />
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-3 sm:gap-3 sm:p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="hidden truncate sm:inline">{product.category?.name}</span>
          <span className="tabular shrink-0 font-mono text-[11px]">{product.sku}</span>
        </div>
        <h3 className="line-clamp-3 min-h-[3.75rem] font-sans text-[13px] sm:line-clamp-2 sm:min-h-[2.75rem] sm:text-[15px] leading-snug font-semibold text-foreground group-hover:text-navy-700">
          {product.name}
        </h3>
        <div className="mt-auto flex flex-col gap-2 border-t border-dashed pt-3 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
          <div className="flex flex-col gap-0.5">
            {hasDiscount ? (
              <>
                <span className="text-[11px] text-muted-foreground">
                  РРЦ <Money value={product.base_price} strike muted />
                </span>
                <Money value={partnerPrice(product.base_price, discountPercent)} className="text-base font-bold text-navy-900 sm:text-lg" />
              </>
            ) : (
              <>
                <span className="text-[11px] text-muted-foreground">РРЦ</span>
                <Money value={product.base_price} className="text-base font-bold text-navy-900 sm:text-lg" />
              </>
            )}
          </div>
          <StockIndicator stock={product.stock} packSize={product.pack_size} />
        </div>
      </div>
    </Link>
  );
}
