import { DEMO_EMAIL_DOMAIN } from "../lib/constants";
import { seed } from "../db/seed";
import { connect } from "./_db";
import { migrate } from "./migrate";

/**
 * db:reset — применить миграции, очистить все данные (включая auth-пользователей демо
 * и пользователей, зарегистрированных через сайт) и засеять заново.
 */
async function main() {
  const sql = connect();
  try {
    await migrate(sql);

    await sql.begin(async (tx) => {
      // Пользователи сайта: демо-домен + все, у кого есть профиль. Посторонние записи auth не трогаем.
      const users = await tx<{ id: string }[]>`
        select id from auth.users
        where email like ${"%@" + DEMO_EMAIL_DOMAIN}
           or id in (select id from public.profiles)
      `;
      await tx`
        truncate table
          public.exchange_log,
          public.order_status_history,
          public.order_items,
          public.orders,
          public.cart_items,
          public.profiles,
          public.companies,
          public.products,
          public.categories,
          public.leads,
          public.onec_orders,
          public.onec_products,
          public.onec_counterparties,
          public.onec_settings
        cascade
      `;
      // Сначала таблицы (на auth.users ссылаются companies.reviewed_by, orders.user_id), затем пользователи.
      if (users.length > 0) {
        await tx`delete from auth.users where id = any(${users.map((u) => u.id)}::uuid[])`;
      }
      await tx`alter sequence public.order_number_seq restart with 1001`;
      await tx`alter sequence public.onec_counterparty_seq restart with 318`;
      await tx`alter sequence public.onec_order_seq restart with 4217`;
    });
    console.log("✓ данные очищены");

    await seed(sql);
  } finally {
    await sql.end();
  }
}

main().catch((error) => {
  console.error("✗ Ошибка сброса:", error instanceof Error ? error.message : error);
  process.exit(1);
});
