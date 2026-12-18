/** Страница-заглушка раздела «Эмулятор 1С» (этап 1). */
export function OnecStub({ title, note }: { title: string; note: string }) {
  return (
    <section>
      <h1 className="mb-2 text-[17px] font-bold">{title}</h1>
      <div className="border border-onec-panel-border bg-onec-panel p-3 text-onec-muted">{note}</div>
    </section>
  );
}
