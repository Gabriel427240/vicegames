import { cn } from "@/lib/utils/cn";

/** Bandeiras aceitas (Mercado Pago, Checkout Transparente). Marcas simplificadas em SVG. */
const BRANDS: { name: string; svg: React.ReactNode }[] = [
  {
    name: "Pix",
    svg: (
      <svg viewBox="0 0 48 32" aria-hidden="true">
        <g transform="translate(8 8) scale(0.5)" fill="#32BCAD">
          <path d="M16 2l6.5 6.5-3.2 3.2a4.6 4.6 0 0 0-6.6 0L9.5 8.5z" />
          <path d="M16 30l-6.5-6.5 3.2-3.2a4.6 4.6 0 0 0 6.6 0l3.2 3.2z" />
          <path d="M2 16l6.5-6.5 3.2 3.2a4.6 4.6 0 0 0 0 6.6l-3.2 3.2z" />
          <path d="M30 16l-6.5 6.5-3.2-3.2a4.6 4.6 0 0 0 0-6.6l3.2-3.2z" />
        </g>
        <text x="27" y="20.5" fontFamily="Arial, sans-serif" fontSize="10" fontWeight="700" fill="#32BCAD">
          pix
        </text>
      </svg>
    ),
  },
  {
    name: "Visa",
    svg: (
      <svg viewBox="0 0 48 32" aria-hidden="true">
        <text
          x="24"
          y="21"
          textAnchor="middle"
          fontFamily="Arial Black, Arial, sans-serif"
          fontSize="13"
          fontStyle="italic"
          fontWeight="900"
          fill="#1A1F71"
        >
          VISA
        </text>
      </svg>
    ),
  },
  {
    name: "Mastercard",
    svg: (
      <svg viewBox="0 0 48 32" aria-hidden="true">
        <circle cx="19" cy="16" r="9" fill="#EB001B" />
        <circle cx="29" cy="16" r="9" fill="#F79E1B" />
        <path d="M24 8.5a9 9 0 0 1 0 15 9 9 0 0 1 0-15z" fill="#FF5F00" />
      </svg>
    ),
  },
  {
    name: "Elo",
    svg: (
      <svg viewBox="0 0 48 32" aria-hidden="true">
        <circle cx="13" cy="16" r="2.6" fill="#FFCB05" />
        <circle cx="13" cy="9.8" r="2.6" fill="#00A4E0" />
        <circle cx="13" cy="22.2" r="2.6" fill="#EF4123" />
        <text x="19" y="21" fontFamily="Arial, sans-serif" fontSize="13" fontWeight="700" fill="#000">
          elo
        </text>
      </svg>
    ),
  },
  {
    name: "American Express",
    svg: (
      <svg viewBox="0 0 48 32" aria-hidden="true">
        <rect x="6" y="6" width="36" height="20" rx="2" fill="#2E77BC" />
        <text
          x="24"
          y="19.5"
          textAnchor="middle"
          fontFamily="Arial, sans-serif"
          fontSize="8"
          fontWeight="800"
          fill="#fff"
        >
          AMEX
        </text>
      </svg>
    ),
  },
  {
    name: "Hipercard",
    svg: (
      <svg viewBox="0 0 48 32" aria-hidden="true">
        <rect x="4" y="7" width="40" height="18" rx="3" fill="#B3131B" />
        <text
          x="24"
          y="19.5"
          textAnchor="middle"
          fontFamily="Arial, sans-serif"
          fontSize="7.5"
          fontWeight="700"
          fill="#fff"
        >
          Hipercard
        </text>
      </svg>
    ),
  },
];

export function PaymentBrands({ className }: { className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-2", className)} aria-label="Formas de pagamento aceitas">
      {BRANDS.map((b) => (
        <li
          key={b.name}
          title={b.name}
          className="grid h-8 w-12 place-items-center rounded-md bg-white shadow-sm [&_svg]:h-full [&_svg]:w-full"
        >
          {b.svg}
          <span className="sr-only">{b.name}</span>
        </li>
      ))}
    </ul>
  );
}
