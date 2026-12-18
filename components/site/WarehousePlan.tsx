/** Схема склада на Складской, 8: зоны хранения, комплектация и доки. Чистый SVG. */
export function WarehousePlan({ className }: { className?: string }) {
  const racks = Array.from({ length: 6 }, (_, i) => i);
  return (
    <svg
      viewBox="0 0 480 320"
      className={className}
      role="img"
      aria-label="Схема склада: четыре зоны стеллажного хранения, зона комплектации и три погрузочных дока"
    >
      <rect x="1" y="1" width="478" height="318" rx="14" fill="var(--card)" stroke="var(--border)" />
      <rect x="20" y="20" width="440" height="280" rx="8" fill="var(--navy-50)" stroke="var(--navy-100)" />

      {["A", "B", "C", "D"].map((zone, z) => {
        const x = 40 + z * 72;
        return (
          <g key={zone}>
            {racks.map((r) => (
              <rect key={r} x={x} y={48 + r * 30} width="52" height="18" rx="3" fill="var(--navy-100)" stroke="var(--navy-700)" strokeOpacity="0.25" />
            ))}
            <text x={x + 26} y="38" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--navy-700)">
              {`Зона ${zone}`}
            </text>
          </g>
        );
      })}

      <rect x="340" y="40" width="104" height="120" rx="6" fill="var(--brand-soft)" stroke="var(--brand)" strokeOpacity="0.5" strokeDasharray="4 4" />
      <text x="392" y="94" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--brand-hover)">
        Комплектация
      </text>
      <text x="392" y="110" textAnchor="middle" fontSize="10" fill="var(--brand-hover)" fillOpacity="0.8">
        сборка заказов
      </text>

      <rect x="340" y="176" width="104" height="52" rx="6" fill="var(--card)" stroke="var(--navy-100)" />
      <text x="392" y="200" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--navy-900)">
        Приёмка
      </text>
      <text x="392" y="215" textAnchor="middle" fontSize="10" fill="var(--muted-foreground)">
        поставки из 1С
      </text>

      {[0, 1, 2].map((d) => (
        <g key={d}>
          <rect x={60 + d * 100} y="268" width="72" height="32" rx="4" fill="var(--navy-900)" />
          <text x={96 + d * 100} y="288" textAnchor="middle" fontSize="10" fontWeight="600" fill="#ffffff">
            {`Док ${d + 1}`}
          </text>
        </g>
      ))}
      <path d="M392 160 V 176" stroke="var(--brand)" strokeWidth="2" strokeDasharray="3 3" />
      <path d="M340 140 H 300 V 250 H 132" fill="none" stroke="var(--brand)" strokeWidth="2" strokeDasharray="3 3" />
      <circle cx="132" cy="250" r="4" fill="var(--brand)" />
    </svg>
  );
}
