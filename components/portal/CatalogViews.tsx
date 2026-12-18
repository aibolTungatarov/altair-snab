import { AddToCart, InCartBadge, type AddToCartProduct } from "@/components/portal/AddToCart";
import { StockLabel } from "@/components/portal/StockLabel";
import { Money } from "@/components/shared/Money";
import { ProductImage } from "@/components/shared/ProductImage";
import { formatQty } from "@/lib/format";

export type CatalogProduct = AddToCartProduct & {
  sku: string;
  brand: string | null;
  categorySlug: string | null;
  categoryName: string | null;
};

function PackHint({ product }: { product: CatalogProduct }) {
  if (product.pack_size <= 1) return null;
  return <span className="text-xs text-muted-foreground">Упаковка {formatQty(product.pack_size, product.unit)}</span>;
}

function Prices({ product, align = "left" }: { product: CatalogProduct; align?: "left" | "right" }) {
  return (
    <div className={align === "right" ? "text-right" : undefined}>
      <Money value={product.price} decimals className="block font-heading text-base font-bold text-foreground" />
      <span className="text-xs text-muted-foreground">
        РРЦ <Money value={product.base_price} strike muted decimals />
      </span>
    </div>
  );
}

/** Таблица (от 1024 px) и список карточек (на узких экранах). */
export function CatalogTable({ products }: { products: CatalogProduct[] }) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border bg-card lg:block">
        <table className="w-full text-sm">
          <caption className="sr-only">Каталог товаров с ценами партнёра</caption>
          <thead>
            <tr className="border-b bg-muted/50 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              <th scope="col" className="hidden px-4 py-3 xl:table-cell">
                Артикул
              </th>
              <th scope="col" className="px-4 py-3">
                Товар
              </th>
              <th scope="col" className="px-4 py-3">
                Наличие
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                РРЦ
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Ваша цена
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                <span className="sr-only">Количество и добавление в корзину</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className="border-b transition-colors last:border-b-0 hover:bg-muted/30">
                <td className="hidden px-4 py-3 align-middle font-mono text-xs whitespace-nowrap text-muted-foreground xl:table-cell">
                  {product.sku}
                </td>
                <td className="px-4 py-3 align-middle">
                  <div className="flex items-center gap-3">
                    <ProductImage size="xs" categorySlug={product.categorySlug} name={product.name} />
                    <div className="min-w-0">
                      <p className="leading-snug font-medium text-foreground">{product.name}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-mono text-xs text-muted-foreground xl:hidden">{product.sku}</span>
                        <PackHint product={product} />
                        <InCartBadge productId={product.id} unit={product.unit} />
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 align-middle">
                  <StockLabel stock={product.stock} packSize={product.pack_size} unit={product.unit} />
                </td>
                <td className="px-4 py-3 text-right align-middle">
                  <Money value={product.base_price} muted decimals />
                </td>
                <td className="px-4 py-3 text-right align-middle">
                  <Money value={product.price} decimals className="font-semibold text-foreground" />
                </td>
                <td className="px-4 py-3 align-middle">
                  <AddToCart product={product} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="flex flex-col gap-3 lg:hidden" aria-label="Каталог товаров">
        {products.map((product) => (
          <li key={product.id} className="rounded-xl border bg-card p-4">
            <div className="flex gap-3">
              <ProductImage size="sm" categorySlug={product.categorySlug} name={product.name} />
              <div className="min-w-0 flex-1">
                <p className="leading-snug font-medium text-foreground">{product.name}</p>
                <p className="mt-0.5 font-mono text-xs text-muted-foreground">{product.sku}</p>
                <StockLabel
                  stock={product.stock}
                  packSize={product.pack_size}
                  unit={product.unit}
                  className="mt-1.5 text-xs"
                />
              </div>
            </div>
            <div className="mt-3 flex items-end justify-between gap-3">
              <Prices product={product} />
              <PackHint product={product} />
            </div>
            <AddToCart product={product} layout="stack" className="mt-3" />
          </li>
        ))}
      </ul>
    </>
  );
}

/** Плитка карточек. */
export function CatalogGrid({ products }: { products: CatalogProduct[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" aria-label="Каталог товаров">
      {products.map((product) => (
        <li key={product.id} className="flex flex-col rounded-xl border bg-card p-4">
          <ProductImage categorySlug={product.categorySlug} name={product.name} label={product.brand} />
          <p className="mt-3 font-mono text-xs text-muted-foreground">{product.sku}</p>
          <p className="mt-1 leading-snug font-medium text-foreground">{product.name}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <StockLabel stock={product.stock} packSize={product.pack_size} unit={product.unit} className="text-xs" />
            <PackHint product={product} />
          </div>
          <div className="mt-auto pt-4">
            <Prices product={product} />
            <AddToCart product={product} layout="stack" className="mt-3" />
          </div>
        </li>
      ))}
    </ul>
  );
}
