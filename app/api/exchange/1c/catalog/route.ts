import { revalidatePath } from "next/cache";
import { z } from "zod";

import { formatCount } from "@/lib/format";
import { handleInbound, inboundError, type InboundOutcome } from "@/lib/exchange/inbound";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/types";

/* 1С → сайт: выгрузка цен и остатков (SPEC §7.3). */

const payloadSchema = z.object({
  Товары: z
    .array(
      z.object({
        Ref_Key: z.uuid(),
        Артикул: z.string().trim().max(100).nullish(),
        Цена: z.number().min(0).max(99_999_999),
        Остаток: z.number().int().min(0).max(2_000_000_000),
      }),
    )
    .min(1)
    .max(2000),
});

const UPDATE_BATCH = 12;
const POSITION_FORMS: [string, string, string] = ["позиция", "позиции", "позиций"];

async function importCatalog(payload: Json): Promise<InboundOutcome> {
  const parsed = payloadSchema.safeParse(payload);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path.join(".") || "тело запроса";
    return inboundError(400, `Некорректные данные: поле «${field}»`);
  }
  const rows = parsed.data.Товары;
  const label = `Цены и остатки: ${formatCount(rows.length, POSITION_FORMS)}`;
  const admin = createAdminClient();

  const refs = [...new Set(rows.map((row) => row.Ref_Key))];
  const known = new Set<string>();
  for (let i = 0; i < refs.length; i += 200) {
    const { data, error } = await admin
      .from("products")
      .select("onec_ref")
      .in("onec_ref", refs.slice(i, i + 200))
      .returns<{ onec_ref: string }[]>();
    if (error) return inboundError(500, "Не удалось прочитать товары", { entityLabel: label });
    for (const product of data ?? []) known.add(product.onec_ref);
  }

  const notFound: string[] = [];
  const toUpdate = rows.filter((row) => {
    if (known.has(row.Ref_Key)) return true;
    notFound.push(row.Артикул || row.Ref_Key);
    return false;
  });

  let updatedCount = 0;
  const updatedAt = new Date().toISOString();
  for (let i = 0; i < toUpdate.length; i += UPDATE_BATCH) {
    const results = await Promise.all(
      toUpdate.slice(i, i + UPDATE_BATCH).map((row) =>
        admin
          .from("products")
          .update({ base_price: row.Цена, stock: row.Остаток, updated_at: updatedAt })
          .eq("onec_ref", row.Ref_Key),
      ),
    );
    const failed = results.find((result) => result.error);
    if (failed) {
      return inboundError(500, `Не удалось обновить товары: обработано ${updatedCount} из ${toUpdate.length}`, {
        entityLabel: label,
      });
    }
    updatedCount += results.length;
  }

  if (updatedCount > 0) {
    for (const path of ["/", "/catalog", "/portal", "/portal/catalog", "/portal/cart", "/admin/products"]) {
      revalidatePath(path);
    }
    revalidatePath("/(site)/catalog/[slug]", "page");
  }

  return {
    status: 200,
    body: { Обновлено: updatedCount, НеНайдено: notFound },
    entityLabel: label,
  };
}

export async function POST(request: Request) {
  return handleInbound(request, { operation: "catalog.import", entityType: "catalog" }, importCatalog);
}
