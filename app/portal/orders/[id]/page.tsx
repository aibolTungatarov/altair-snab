import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CircleCheck, Clock3, TriangleAlert } from "lucide-react";

import { CancelOrderButton, RepeatOrderButton } from "@/components/portal/OrderActions";
import { OrderHistory, OrderProgress } from "@/components/portal/OrderTimeline";
import { AutoRefresh } from "@/components/shared/AutoRefresh";
import { Money } from "@/components/shared/Money";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { requireApprovedPartner } from "@/lib/auth";
import { ORDER_CANCELLABLE_STATUSES } from "@/lib/constants";
import { formatDate, formatDateLong, formatDateTime, formatPercent, formatQty } from "@/lib/format";
import { getOrderDetails } from "@/lib/orders/queries";
import { createClient } from "@/lib/supabase/server";
import type { Order } from "@/lib/types";
import { uuidSchema } from "@/lib/validators";

export async function generateMetadata({ params }: PageProps<"/portal/orders/[id]">): Promise<Metadata> {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) return { title: "Заказ не найден" };
  const supabase = await createClient();
  const { data } = await supabase.from("orders").select("number").eq("id", id).maybeSingle<{ number: string }>();
  return { title: data ? `Заказ ${data.number}` : "Заказ не найден" };
}

function CreatedNotice({ created, order }: { created: string | undefined; order: Order }) {
  if (created !== "synced" && created !== "delayed") return null;
  if (order.onec_number && order.exchange_status === "synced") {
    return (
      <Alert className="mb-6 border-success/30 bg-success-soft text-success">
        <CircleCheck aria-hidden="true" />
        <AlertTitle>Заказ принят в 1С, документ № {order.onec_number}</AlertTitle>
        <AlertDescription className="text-success/90">
          Менеджер возьмёт его в работу — статус на этой странице обновится автоматически.
        </AlertDescription>
      </Alert>
    );
  }
  return (
    <Alert className="mb-6 border-warning/30 bg-warning-soft text-warning">
      <Clock3 aria-hidden="true" />
      <AlertTitle>Заказ сохранён, передача в 1С задерживается</AlertTitle>
      <AlertDescription className="text-warning/90">
        Мы отправим его повторно — ничего делать не нужно. Номер документа 1С появится здесь после передачи.
      </AlertDescription>
    </Alert>
  );
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-sm whitespace-nowrap text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium text-foreground sm:text-right">{children}</dd>
    </div>
  );
}

export default async function PortalOrderPage({ params, searchParams }: PageProps<"/portal/orders/[id]">) {
  const user = await requireApprovedPartner();
  const { id } = await params;
  const { created } = await searchParams;

  const details = await getOrderDetails(id, user.company.id);
  if (!details) notFound();
  const { order, items, history } = details;
  const cancellable = ORDER_CANCELLABLE_STATUSES.includes(order.status);
  const discountAmount = Math.round((order.subtotal - order.total) * 100) / 100;

  return (
    <>
      <PageHeader
        title={`Заказ ${order.number}`}
        description={`от ${formatDateLong(order.created_at)}`}
        breadcrumbs={[{ label: "Заказы", href: "/portal/orders" }, { label: order.number }]}
        badges={<StatusBadge kind="order" status={order.status} />}
        actions={
          <>
            <RepeatOrderButton orderId={order.id} />
            {cancellable ? <CancelOrderButton orderId={order.id} orderNumber={order.number} /> : null}
          </>
        }
      />

      <CreatedNotice created={Array.isArray(created) ? created[0] : created} order={order} />

      {order.exchange_status === "error" && !created ? (
        <Alert className="mb-6 border-warning/30 bg-warning-soft text-warning">
          <TriangleAlert aria-hidden="true" />
          <AlertTitle>Передача в 1С задерживается</AlertTitle>
          <AlertDescription className="text-warning/90">
            Заказ сохранён и не потеряется: мы отправим его в 1С повторно.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          <section className="rounded-xl border bg-card p-5" aria-labelledby="order-progress">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <h2 id="order-progress" className="text-base font-semibold">
                Статус заказа
              </h2>
              <AutoRefresh intervalMs={3000} />
            </div>
            <OrderProgress status={order.status} history={history} />
          </section>

          <section className="overflow-hidden rounded-xl border bg-card" aria-labelledby="order-items">
            <h2 id="order-items" className="border-b px-5 py-4 text-base font-semibold">
              Позиции · {items.length}
            </h2>
            <div className="hidden md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    <th scope="col" className="w-10 px-4 py-2.5 text-right">
                      №
                    </th>
                    <th scope="col" className="px-4 py-2.5">
                      Товар
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-right">
                      Кол-во
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-right">
                      Цена
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-right">
                      Сумма
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id} className="border-b last:border-b-0">
                      <td className="px-4 py-3 text-right text-muted-foreground tabular">{item.line_no}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{item.name}</p>
                        <p className="font-mono text-xs text-muted-foreground">{item.sku}</p>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap tabular">{formatQty(item.qty, item.unit)}</td>
                      <td className="px-4 py-3 text-right">
                        <Money value={item.price} decimals />
                        <p className="text-xs">
                          <Money value={item.base_price} strike muted decimals />
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Money value={item.sum} decimals className="font-semibold" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y md:hidden">
              {items.map((item) => (
                <li key={item.id} className="px-4 py-3">
                  <p className="text-sm leading-snug font-medium">{item.name}</p>
                  <p className="font-mono text-xs text-muted-foreground">{item.sku}</p>
                  <div className="mt-1.5 flex items-baseline justify-between gap-3 text-sm">
                    <span className="text-muted-foreground">
                      {formatQty(item.qty, item.unit)} × <Money value={item.price} decimals />
                    </span>
                    <Money value={item.sum} decimals className="font-semibold" />
                  </div>
                </li>
              ))}
            </ul>
            <dl className="flex flex-col gap-2 border-t bg-muted/30 px-5 py-4 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Сумма по РРЦ</dt>
                <dd>
                  <Money value={order.subtotal} decimals />
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Скидка {formatPercent(order.discount_percent)}</dt>
                <dd className="text-success">
                  −<Money value={discountAmount} decimals />
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-t pt-2">
                <dt className="font-medium">К оплате</dt>
                <dd>
                  <Money value={order.total} decimals className="font-heading text-xl font-extrabold" />
                </dd>
              </div>
            </dl>
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <section className="rounded-xl border bg-card p-5" aria-labelledby="order-info">
            <h2 id="order-info" className="mb-4 text-base font-semibold">
              Документ 1С
            </h2>
            <dl className="flex flex-col gap-3">
              <InfoRow label="Обмен">
                <StatusBadge kind="exchange" status={order.exchange_status} />
              </InfoRow>
              <InfoRow label="Номер документа">
                {order.onec_number ? (
                  <span className="font-mono">{order.onec_number}</span>
                ) : (
                  <span className="font-normal text-muted-foreground">появится после передачи</span>
                )}
              </InfoRow>
              <InfoRow label="Менеджер">
                {order.manager_name ?? <span className="font-normal text-muted-foreground">будет назначен в 1С</span>}
              </InfoRow>
              <InfoRow label="Обновлён">{formatDateTime(order.updated_at)}</InfoRow>
            </dl>
          </section>

          <section className="rounded-xl border bg-card p-5" aria-labelledby="order-delivery">
            <h2 id="order-delivery" className="mb-4 text-base font-semibold">
              Доставка
            </h2>
            <dl className="flex flex-col gap-3">
              <div>
                <dt className="text-sm text-muted-foreground">Адрес</dt>
                <dd className="mt-0.5 text-sm font-medium">{order.delivery_address ?? "—"}</dd>
              </div>
              <InfoRow label="Желаемая дата">{order.desired_date ? formatDate(order.desired_date) : "—"}</InfoRow>
              {order.comment ? (
                <div>
                  <dt className="text-sm text-muted-foreground">Комментарий</dt>
                  <dd className="mt-0.5 text-sm whitespace-pre-line">{order.comment}</dd>
                </div>
              ) : null}
            </dl>
          </section>

          <section className="rounded-xl border bg-card p-5" aria-labelledby="order-history">
            <h2 id="order-history" className="mb-4 text-base font-semibold">
              История
            </h2>
            <OrderHistory history={history} />
          </section>
        </aside>
      </div>
    </>
  );
}
