/** Cookie с отметкой «цены и остатки выгружены по состоянию на …» (значение — updated_at последней выгруженной позиции). */
export const EXPORT_MARK_COOKIE = "onec_catalog_exported_at";

/** Позиция изменена после последней выгрузки на сайт. */
export function isChangedSinceExport(updatedAt: string, mark: string | null | undefined): boolean {
  if (!mark) return false;
  const markTime = Date.parse(mark);
  return !Number.isNaN(markTime) && Date.parse(updatedAt) > markTime;
}
