import type { Metadata } from "next";

import { SettingsForm } from "@/components/onec/SettingsForm";
import { onecTableClass as t, OnecTitle } from "@/components/onec/ui";
import { requireRole } from "@/lib/auth";
import { EXCHANGE_TIMEOUT_MS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { getOnecSettings, MAX_LATENCY_MS } from "@/lib/onec/db";
import { getSiteOrigin } from "@/lib/onec/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Доступность базы" };

const ODATA = "/api/1c/odata/standard.odata";

const ENDPOINTS: { method: string; path: string; note: string }[] = [
  { method: "GET", path: "/api/1c/hs/exchange/ping", note: "Проверка связи" },
  { method: "GET", path: `${ODATA}/`, note: "Сервисный документ: список наборов сущностей" },
  { method: "GET", path: `${ODATA}/Catalog_Номенклатура`, note: "Товары; $top, $skip, $filter=Артикул eq '…'" },
  { method: "GET", path: `${ODATA}/Catalog_Контрагенты`, note: "Контрагенты" },
  { method: "POST", path: `${ODATA}/Catalog_Контрагенты`, note: "Создать или обновить контрагента (по полю ВнешнийИдентификатор)" },
  { method: "GET", path: `${ODATA}/Document_ЗаказКлиента`, note: "Список заказов клиентов" },
  { method: "GET", path: `${ODATA}/Document_ЗаказКлиента(guid'<Ref_Key>')`, note: "Один заказ" },
  { method: "POST", path: `${ODATA}/Document_ЗаказКлиента`, note: "Создать заказ: 201; повтор с тем же идентификатором — 200" },
  { method: "POST", path: "/api/exchange/1c/order-status", note: "1С → сайт: статус заказа (заголовок X-Exchange-Secret)" },
  { method: "POST", path: "/api/exchange/1c/catalog", note: "1С → сайт: цены и остатки (заголовок X-Exchange-Secret)" },
];

export default async function Page() {
  await requireRole("admin", "manager");
  const [settings, origin] = await Promise.all([getOnecSettings(), getSiteOrigin()]);
  const username = process.env.ONEC_USERNAME || "exchange";

  const curlPing = `curl -u "${username}:$ONEC_PASSWORD" "${origin}/api/1c/hs/exchange/ping"`;
  const curlProducts = `curl -u "${username}:$ONEC_PASSWORD" -G "${origin}${ODATA}/Catalog_Номенклатура" \\\n  --data-urlencode "\\$top=3" --data-urlencode "\\$filter=Артикул eq 'AS-DR-1850'"`;
  const curlStatus = `curl -X POST "${origin}/api/exchange/1c/order-status" \\\n  -H "Content-Type: application/json" -H "X-Exchange-Secret: $EXCHANGE_WEBHOOK_SECRET" \\\n  -d '{"ВнешнийИдентификатор":"<id заказа на сайте>","Статус":"in_progress","Менеджер":"Игорь Белов"}'`;

  return (
    <section>
      <OnecTitle aside={<span>Настройки изменены: {formatDateTime(settings.updated_at, { withSeconds: true })}</span>}>
        Доступность базы
      </OnecTitle>

      <SettingsForm
        key={`${settings.is_available}:${settings.latency_ms}`}
        isAvailable={settings.is_available}
        latencyMs={settings.latency_ms}
        maxLatencyMs={MAX_LATENCY_MS}
        timeoutMs={EXCHANGE_TIMEOUT_MS}
      />

      <h2 className="mt-4 mb-1 text-[13px] font-bold">Памятка: адреса обмена</h2>
      <p className="mb-1.5 max-w-4xl text-onec-muted">
        Базовый адрес: <span className="text-onec-text">{origin}</span>. Запросы к /api/1c — с Basic-авторизацией
        пользователя обмена «{username}» (пароль — в переменной окружения ONEC_PASSWORD). Ошибки приходят в формате
        odata.error с кодами 400, 401, 404 и 503.
      </p>
      <div className={cn(t.wrap, "max-w-5xl")}>
        <table className={t.table}>
          <thead>
            <tr>
              <th className={cn(t.th, "w-16")}>Метод</th>
              <th className={t.th}>Адрес</th>
              <th className={t.th}>Назначение</th>
            </tr>
          </thead>
          <tbody>
            {ENDPOINTS.map((endpoint) => (
              <tr key={`${endpoint.method} ${endpoint.path}`} className={t.tr}>
                <td className={cn(t.td, "font-bold")}>{endpoint.method}</td>
                <td className={cn(t.td, "font-mono text-[12px] break-all")}>{endpoint.path}</td>
                <td className={t.td}>{endpoint.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-4 mb-1 text-[13px] font-bold">Примеры curl</h2>
      <div className="grid max-w-5xl gap-2">
        {[
          { title: "Проверка связи", code: curlPing },
          { title: "Номенклатура с отбором по артикулу", code: curlProducts },
          { title: "Передача статуса заказа на сайт", code: curlStatus },
        ].map((example) => (
          <figure key={example.title} className="border border-onec-panel-border">
            <figcaption className="border-b border-onec-panel-border bg-onec-panel px-2 py-1 text-onec-muted">
              {example.title}
            </figcaption>
            <pre className="overflow-x-auto bg-[#fcfcfc] px-2 py-1.5 font-mono text-[12px] leading-relaxed whitespace-pre">
              {example.code}
            </pre>
          </figure>
        ))}
      </div>
    </section>
  );
}
