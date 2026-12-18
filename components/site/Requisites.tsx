import { COMPANY_INFO } from "@/lib/constants";
import { cn } from "@/lib/utils";

const ROWS: { label: string; value: string; mono?: boolean }[] = [
  { label: "Полное наименование", value: COMPANY_INFO.legalName },
  { label: "ИНН / КПП", value: `${COMPANY_INFO.inn} / ${COMPANY_INFO.kpp}`, mono: true },
  { label: "ОГРН", value: COMPANY_INFO.ogrn, mono: true },
  { label: "Юридический адрес", value: COMPANY_INFO.legalAddress },
  { label: "Адрес склада", value: COMPANY_INFO.warehouseAddress },
  { label: "Банк", value: COMPANY_INFO.bank },
  { label: "БИК", value: COMPANY_INFO.bik, mono: true },
  { label: "Расчётный счёт", value: COMPANY_INFO.account, mono: true },
  { label: "Корр. счёт", value: COMPANY_INFO.corrAccount, mono: true },
];

/** Таблица реквизитов компании из COMPANY_INFO. */
export function Requisites({ className }: { className?: string }) {
  return (
    <dl className={cn("overflow-hidden rounded-xl border bg-card text-sm", className)}>
      {ROWS.map((row) => (
        <div key={row.label} className="flex flex-col gap-0.5 border-b px-4 py-3 last:border-0 sm:grid sm:grid-cols-[200px_1fr] sm:gap-4 sm:px-5">
          <dt className="text-muted-foreground">{row.label}</dt>
          <dd className={cn("font-medium break-words text-foreground", row.mono && "tabular")}>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
