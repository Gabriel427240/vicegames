"use client";

import { useEffect, useRef, useState } from "react";

const fmt = new Intl.NumberFormat("pt-BR");

/**
 * Número que sobe de 0 até `to` quando aparece na tela (uma vez só).
 * O HTML do servidor já traz o valor final (SEO e sem JS); com
 * `prefers-reduced-motion` fica parado no valor final.
 */
export function CountUp({
  to,
  duration = 1800,
  prefix = "",
  suffix = "",
  className,
}: {
  to: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(to);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Começa do zero só se ainda não estiver visível (evita "piscar" quem já está vendo).
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) return;
    setValue(0);

    let frame = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          setValue(Math.round(to * eased));
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [to, duration]);

  return (
    <span ref={ref} className={className}>
      <span aria-hidden="true" className="tabular-nums">
        {prefix}
        {fmt.format(value)}
        {suffix}
      </span>
      <span className="sr-only">
        {prefix}
        {fmt.format(to)}
        {suffix}
      </span>
    </span>
  );
}
