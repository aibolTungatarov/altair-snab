/** Схематичная карта: офис и склад в Казани. SVG без внешних тайлов. */
export function MapSketch({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 560 300"
      className={className}
      role="img"
      aria-label="Схема проезда: офис на улице Технической и склад на улице Складской в Казани"
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="560" height="300" fill="var(--navy-50)" />
      <path d="M0 210 C 120 190, 200 240, 320 215 S 500 170, 560 190 L 560 300 L 0 300 Z" fill="#dbe9f6" />
      <g stroke="#ffffff" strokeWidth="14" strokeLinecap="round" fill="none">
        <path d="M-10 120 H 570" />
        <path d="M150 -10 V 310" />
        <path d="M380 -10 L 430 310" />
      </g>
      <g stroke="#ffffff" strokeWidth="6" strokeLinecap="round" fill="none">
        <path d="M-10 50 H 570" />
        <path d="M60 -10 V 200" />
        <path d="M260 -10 V 200" />
        <path d="M150 170 H 400" />
        <path d="M480 -10 V 180" />
      </g>
      <g fill="var(--navy-100)">
        <rect x="72" y="62" width="64" height="44" rx="4" />
        <rect x="166" y="62" width="80" height="44" rx="4" />
        <rect x="272" y="62" width="92" height="44" rx="4" />
        <rect x="72" y="134" width="64" height="26" rx="4" />
        <rect x="166" y="134" width="80" height="26" rx="4" />
        <rect x="494" y="62" width="60" height="44" rx="4" />
      </g>
      <rect x="400" y="130" width="70" height="40" rx="4" fill="var(--brand-soft)" stroke="var(--brand)" strokeOpacity="0.5" />
      <text x="300" y="139" fontSize="11" fill="var(--muted-foreground)">ул. Техническая</text>
      <text x="400" y="44" fontSize="11" fill="var(--muted-foreground)">ул. Складская</text>

      <g transform="translate(205 98)">
        <circle r="18" fill="var(--navy-900)" fillOpacity="0.12" />
        <circle r="8" fill="var(--navy-900)" stroke="#ffffff" strokeWidth="3" />
      </g>
      <rect x="160" y="16" width="90" height="24" rx="6" fill="var(--navy-900)" />
      <text x="205" y="32" textAnchor="middle" fontSize="11" fontWeight="600" fill="#ffffff">Офис</text>
      <path d="M205 40 V 86" stroke="var(--navy-900)" strokeWidth="1.5" />

      <g transform="translate(435 150)">
        <circle r="20" fill="var(--brand)" fillOpacity="0.18" />
        <circle r="9" fill="var(--brand)" stroke="#ffffff" strokeWidth="3" />
      </g>
      <rect x="392" y="236" width="86" height="24" rx="6" fill="var(--brand)" />
      <text x="435" y="252" textAnchor="middle" fontSize="11" fontWeight="600" fill="#ffffff">Склад</text>
      <path d="M435 160 V 236" stroke="var(--brand)" strokeWidth="1.5" />
    </svg>
  );
}
