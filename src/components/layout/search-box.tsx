"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { formatBRL } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";

type Suggestion = { slug: string; title: string; priceCents: number };

/**
 * Busca com autocomplete (padrão combobox da WAI-ARIA).
 * É um <form> GET para /busca: sem JavaScript, continua funcionando.
 */
export function SearchBox({
  className,
  defaultValue = "",
}: {
  className?: string;
  defaultValue?: string;
}) {
  const router = useRouter();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState(defaultValue);
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setItems([]);
      return;
    }
    const ctrl = new AbortController();
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/busca?q=${encodeURIComponent(term)}`, {
          signal: ctrl.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { items: Suggestion[] };
        setItems(data.items);
        setActive(-1);
      } catch {
        // Requisição cancelada ou rede fora: mantém o que já havia.
      }
    }, 200);
    return () => {
      ctrl.abort();
      window.clearTimeout(t);
    };
  }, [q]);

  const showList = open && items.length > 0;

  function go(slug: string) {
    setOpen(false);
    router.push(`/jogo/${slug}`);
  }

  return (
    <form
      action="/busca"
      method="get"
      role="search"
      className={cn("relative", className)}
      onSubmit={(e) => {
        if (active >= 0 && items[active]) {
          e.preventDefault();
          go(items[active].slug);
        }
      }}
    >
      <label htmlFor={`${listId}-input`} className="sr-only">
        Buscar jogos
      </label>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-subtle"
      />
      <input
        ref={inputRef}
        id={`${listId}-input`}
        name="q"
        type="search"
        autoComplete="off"
        enterKeyHint="search"
        placeholder="Buscar jogos, gift cards..."
        value={q}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (!showList) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((i) => (i + 1) % items.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => (i <= 0 ? items.length - 1 : i - 1));
          } else if (e.key === "Escape") {
            setOpen(false);
            setActive(-1);
          }
        }}
        className="h-11 w-full rounded-md border border-border bg-surface pr-3 pl-10 text-base text-foreground placeholder:text-subtle hover:border-muted focus:border-brand focus-visible:outline-none sm:text-sm"
      />
      <ul
        id={listId}
        role="listbox"
        aria-label="Sugestões"
        hidden={!showList}
        className="absolute inset-x-0 top-full z-50 mt-1 overflow-hidden rounded-md border border-border bg-surface-raised shadow-2xl"
      >
        {items.map((it, i) => (
          <li
            key={it.slug}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === active}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => go(it.slug)}
            onMouseEnter={() => setActive(i)}
            className={cn(
              "flex min-h-11 cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm",
              i === active && "bg-surface",
            )}
          >
            <span className="line-clamp-1">{it.title}</span>
            <span className="shrink-0 font-semibold text-brand tabular-nums">
              {formatBRL(it.priceCents)}
            </span>
          </li>
        ))}
      </ul>
    </form>
  );
}
