"use client";

import { Loader2, UserPlus } from "lucide-react";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { addAdmin } from "../team-actions";
import { inputClass } from "../ui";

export function AddAdminForm() {
  const [state, action, pending] = useActionState(addAdmin, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return (
    <form
      ref={ref}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="flex flex-col gap-2"
    >
      <label htmlFor="admin-email" className="text-sm font-semibold">
        E-mail do novo admin
      </label>
      <div className="flex flex-wrap gap-2">
        <input id="admin-email" name="email" type="email" required placeholder="pessoa@exemplo.com" className={`${inputClass} min-w-56 flex-1`} />
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <UserPlus aria-hidden="true" />}
          Dar acesso
        </Button>
      </div>
      {state && (
        <p role="status" className={state.ok ? "text-sm text-success" : "text-sm text-danger"}>
          {state.message}
        </p>
      )}
    </form>
  );
}
