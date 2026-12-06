import { cn } from "@/lib/utils/cn";

/**
 * Selos de confiança próprios da loja (SVG, sem marcas de terceiros).
 * Selos de certificadoras (Norton, Site Blindado, Reclame Aqui etc.) só entram
 * com certificação contratada, usando o selo oficial fornecido por elas.
 */

/** Medalha dourada com borda serrilhada. */
function Rosette({ id, children }: { id: string; children: React.ReactNode }) {
  const teeth = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const a2 = ((i + 0.5) / 28) * Math.PI * 2;
    return `${50 + Math.cos(a) * 49},${50 + Math.sin(a) * 49} ${50 + Math.cos(a2) * 44},${50 + Math.sin(a2) * 44}`;
  }).join(" ");
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe27a" />
          <stop offset="0.5" stopColor="#fcc400" />
          <stop offset="1" stopColor="#b8860b" />
        </linearGradient>
      </defs>
      <polygon points={teeth} fill={`url(#${id}-g)`} />
      <circle cx="50" cy="50" r="39" fill="#1a1206" />
      <circle cx="50" cy="50" r="35" fill="none" stroke={`url(#${id}-g)`} strokeWidth="1.5" />
      {children}
    </svg>
  );
}

const label = { fontFamily: "Arial Black, Arial, sans-serif", fontWeight: 900, textAnchor: "middle" } as const;

function SealCompraSegura() {
  return (
    <Rosette id="seal-compra">
      <rect x="41" y="27" width="18" height="14" rx="2.5" fill="#fcc400" />
      <path d="M44.5 27v-4a5.5 5.5 0 0 1 11 0v4" fill="none" stroke="#fcc400" strokeWidth="3" />
      <text x="50" y="58" fontSize="17" fill="#fcc400" {...label}>
        100%
      </text>
      <text x="50" y="71" fontSize="9" fill="#fff" {...label}>
        SEGURA
      </text>
    </Rosette>
  );
}

function SealGarantia() {
  return (
    <Rosette id="seal-garantia">
      <text x="50" y="52" fontSize="30" fill="#fcc400" {...label}>
        7
      </text>
      <text x="50" y="63" fontSize="9" fill="#fff" {...label}>
        DIAS DE
      </text>
      <text x="50" y="73" fontSize="8" fill="#fcc400" {...label}>
        GARANTIA
      </text>
    </Rosette>
  );
}

/** Selo retangular verde: escudo + texto (estilo "site seguro"). */
function ShieldBadge({
  id,
  title,
  subtitle,
  icon,
}: {
  id: string;
  title: string;
  subtitle: string;
  icon: "check" | "lock";
}) {
  return (
    <svg viewBox="0 0 180 64" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#eef2f0" />
        </linearGradient>
        <linearGradient id={`${id}-sh`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#34d058" />
          <stop offset="1" stopColor="#1a8f3a" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="178" height="62" rx="8" fill={`url(#${id}-bg)`} stroke="#c9d6cf" />
      <path d="M32 8l20 7v15c0 13-9 22-20 26-11-4-20-13-20-26V15z" fill={`url(#${id}-sh)`} />
      {icon === "check" ? (
        <path
          d="M23 32l6 6 12-13"
          fill="none"
          stroke="#fff"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <>
          <rect x="24" y="29" width="16" height="13" rx="2" fill="#fff" />
          <path d="M27 29v-4a5 5 0 0 1 10 0v4" fill="none" stroke="#fff" strokeWidth="3" />
        </>
      )}
      <text
        x="62"
        y="30"
        textLength="108"
        lengthAdjust="spacingAndGlyphs"
        fontFamily="Arial Black, Arial, sans-serif"
        fontSize="15"
        fontWeight="900"
        fill="#1a8f3a"
      >
        {title}
      </text>
      <rect x="62" y="37" width="108" height="17" rx="3" fill="#1a8f3a" />
      <text
        x="116"
        y="49.5"
        textAnchor="middle"
        fontFamily="Arial, sans-serif"
        fontSize="10"
        fontWeight="800"
        fill="#fff"
        textLength="98"
        lengthAdjust="spacingAndGlyphs"
      >
        {subtitle}
      </text>
    </svg>
  );
}

const SEALS = [
  {
    label: "Site seguro: conexão criptografada (SSL/HTTPS)",
    wide: true,
    node: <ShieldBadge id="seal-ssl" title="SITE SEGURO" subtitle="SSL CERTIFICADO" icon="lock" />,
  },
  {
    label: "Chaves oficiais de distribuidores autorizados",
    wide: true,
    node: <ShieldBadge id="seal-oficial" title="CHAVE ORIGINAL" subtitle="100% OFICIAL" icon="check" />,
  },
  { label: "Compra 100% segura", wide: false, node: <SealCompraSegura /> },
  { label: "Garantia de 7 dias", wide: false, node: <SealGarantia /> },
];

export function TrustSeals({ className }: { className?: string }) {
  return (
    <ul className={cn("flex flex-wrap items-center gap-3", className)} aria-label="Selos de segurança">
      {SEALS.map((s) => (
        <li
          key={s.label}
          title={s.label}
          className={cn("h-16 shrink-0 [&_svg]:h-full [&_svg]:w-full", s.wide ? "w-44" : "w-16")}
        >
          {s.node}
          <span className="sr-only">{s.label}</span>
        </li>
      ))}
    </ul>
  );
}
