"use client";

import { Loader2, Save } from "lucide-react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { saveProfileAction } from "../actions";
import { ProfileFields, type ProfileDefaults } from "./fields";
import { keepValues } from "./submit";

export function ProfileForm({ defaults, cpfLocked, next }: { defaults: ProfileDefaults; cpfLocked: boolean; next?: string }) {
  const [state, action, pending] = useActionState(saveProfileAction, null);
  return (
    <form onSubmit={keepValues(action)} noValidate className="flex flex-col gap-8">
      {next && <input type="hidden" name="next" value={next} />}
      <ProfileFields defaults={defaults} errors={state?.errors} cpfLocked={cpfLocked} />
      {state?.message && (
        <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-sm text-success" : "text-sm text-danger"}>
          {state.message}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto sm:self-start">
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Save aria-hidden="true" />}
        {next ? "Salvar e continuar" : "Salvar dados"}
      </Button>
    </form>
  );
}
