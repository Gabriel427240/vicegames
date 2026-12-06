"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Envia o formulário de filtros a cada mudança, sem recarregar a página
 * (navegação do Next). Sem JavaScript, o botão "Filtrar" do <noscript> assume.
 */
export function AutoSubmit() {
  const ref = useRef<HTMLSpanElement>(null);
  const router = useRouter();

  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    const onChange = () => {
      const data = new FormData(form);
      const params = new URLSearchParams();
      for (const [key, value] of data) {
        if (typeof value === "string" && value && !(key === "ordem" && value === "destaque")) {
          params.set(key, value);
        }
      }
      const qs = params.toString();
      router.push(`${form.getAttribute("action") ?? ""}${qs ? `?${qs}` : ""}`, { scroll: false });
    };
    form.addEventListener("change", onChange);
    return () => form.removeEventListener("change", onChange);
  }, [router]);

  return <span ref={ref} hidden />;
}
