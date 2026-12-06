"use client";

import { Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";

/** Botão que chama uma Server Action do admin e mostra o resultado. Pede confirmação se `confirm`. */
export function ActionButton({
  action,
  label,
  confirm,
  variant = "secondary",
}: {
  action: () => Promise<{ ok: boolean; message: string }>;
  label: string;
  confirm?: string;
  variant?: "primary" | "secondary";
}) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  return (
    <div className="flex flex-col gap-1">
      <Button
        type="button"
        size="sm"
        variant={variant}
        disabled={pending}
        onClick={() => {
          if (confirm && !window.confirm(confirm)) return;
          start(async () => setMsg(await action()));
        }}
      >
        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {label}
      </Button>
      {msg && (
        <p role="status" className={msg.ok ? "text-xs text-success" : "text-xs text-danger"}>
          {msg.message}
        </p>
      )}
    </div>
  );
}
