"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils/cn";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Contador regressivo até `endsAt` (ISO). Renderiza "--" no servidor para não divergir
 * na hidratação; largura fixa (tabular-nums) evita salto de layout.
 */
export function Countdown({
  endsAt,
  label,
  className,
}: {
  endsAt: string;
  label?: string;
  className?: string;
}) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const end = new Date(endsAt).getTime();
  const t = now === null ? null : parts(end - now);
  const text =
    t === null
      ? "--:--:--"
      : t.d > 0
        ? `${t.d}d ${pad(t.h)}:${pad(t.m)}:${pad(t.s)}`
        : `${pad(t.h)}:${pad(t.m)}:${pad(t.s)}`;

  return (
    <span className={cn("inline-flex items-baseline gap-1.5", className)}>
      {label && <span>{label}</span>}
      <time dateTime={endsAt} className="font-display font-extrabold tabular-nums">
        {text}
      </time>
    </span>
  );
}
