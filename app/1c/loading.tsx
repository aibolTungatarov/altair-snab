export default function Loading() {
  return (
    <div role="status" aria-label="Загрузка данных" className="animate-pulse">
      <div className="mb-2 h-6 w-56 bg-onec-panel" />
      <div className="mb-2 h-9 border border-onec-panel-border bg-onec-panel" />
      <div className="border border-onec-panel-border">
        {Array.from({ length: 12 }, (_, index) => (
          <div key={index} className="h-7 border-b border-[#e4e4e4] odd:bg-white even:bg-onec-row-alt" />
        ))}
      </div>
      <p className="mt-2 text-[12px] text-onec-muted">Чтение данных информационной базы…</p>
    </div>
  );
}
