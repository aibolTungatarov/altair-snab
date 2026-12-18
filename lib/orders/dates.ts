import { TIMEZONE } from "@/lib/constants";

/** Дата «ГГГГ-ММ-ДД» в часовом поясе проекта со сдвигом на days дней. */
export function isoDateInTimezone(days = 0, now: Date = new Date()): string {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const date = new Date(`${today}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Самая ранняя желаемая дата доставки — завтра. */
export function minDesiredDate(now: Date = new Date()): string {
  return isoDateInTimezone(1, now);
}
