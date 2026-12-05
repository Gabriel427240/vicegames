"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils/cn";

const StageScene = dynamic(() => import("./stage-scene"), { ssr: false });

type NavigatorExtras = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
};

/** Decide se o aparelho merece a cena 3D. Na dúvida, fica a versão estática. */
function canRender3D(): boolean {
  const nav = navigator as NavigatorExtras;
  if (nav.connection?.saveData) return false;
  if (nav.connection?.effectiveType && /(^|-)2g$/.test(nav.connection.effectiveType)) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false;
  if ((nav.hardwareConcurrency ?? 4) < 4) return false;
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Camada 3D do hero. A versão estática (CSS, no servidor) fica sempre por baixo;
 * a cena só carrega depois que a página fica ociosa e aparece com fade.
 * Com `prefers-reduced-motion`, a cena não carrega (e sai se a preferência mudar).
 */
export function HeroStage() {
  const [allowed, setAllowed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const capable = canRender3D();
    let idleId: number | undefined;
    let timeoutId: number | undefined;

    const update = () => {
      if (!capable || reduce.matches) {
        setAllowed(false);
        return;
      }
      // Espera o conteúdo principal e a página ficar ociosa (não compete com o LCP).
      if ("requestIdleCallback" in window) {
        idleId = window.requestIdleCallback(() => setAllowed(true), { timeout: 2500 });
      } else {
        timeoutId = globalThis.setTimeout(() => setAllowed(true), 1200) as unknown as number;
      }
    };

    update();
    reduce.addEventListener("change", update);
    return () => {
      reduce.removeEventListener("change", update);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, []);

  if (!allowed) return null;

  return (
    <div
      aria-hidden="true"
      className={cn(
        "absolute inset-0 transition-opacity duration-1000",
        ready ? "opacity-100" : "opacity-0",
      )}
    >
      <StageScene animate onReady={() => setReady(true)} />
    </div>
  );
}
