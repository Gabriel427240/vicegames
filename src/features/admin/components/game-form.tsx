"use client";

import { Loader2, Save } from "lucide-react";
import Image from "next/image";
import { startTransition, useActionState } from "react";
import { Button } from "@/components/ui/button";
import { saveGame } from "../catalog-actions";
import { Field, inputClass } from "../ui";

/** Envia sem o reset automático do React 19: em caso de erro, os campos continuam preenchidos. */
function keepValues(action: (fd: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };
}

export type GameFormData = {
  id?: string;
  title: string;
  slug: string;
  description: string;
  franchise: string;
  releaseDate: string;
  ageRating: string;
  trailerUrl: string;
  coverUrl: string;
  artUrl: string;
  genres: string[];
};

export function GameForm({ game, genres }: { game: GameFormData; genres: { slug: string; name: string }[] }) {
  const [state, action, pending] = useActionState(saveGame, null);
  return (
    <form onSubmit={keepValues(action)} className="flex flex-col gap-5">
      {game.id && <input type="hidden" name="id" value={game.id} />}
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Título" htmlFor="title">
          <input id="title" name="title" required defaultValue={game.title} className={inputClass} />
        </Field>
        <Field label="Endereço (slug)" htmlFor="slug" hint="Vazio = gerado pelo título. Mudar quebra links antigos.">
          <input id="slug" name="slug" defaultValue={game.slug} className={inputClass} placeholder="ex.: baldurs-gate-3" />
        </Field>
      </div>
      <Field label="Descrição" htmlFor="description">
        <textarea
          id="description"
          name="description"
          rows={4}
          defaultValue={game.description}
          className="w-full rounded-md border border-border bg-background p-3 text-sm outline-none focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/40"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Franquia" htmlFor="franchise">
          <input id="franchise" name="franchise" defaultValue={game.franchise} className={inputClass} />
        </Field>
        <Field label="Lançamento" htmlFor="releaseDate">
          <input id="releaseDate" name="releaseDate" type="date" defaultValue={game.releaseDate} className={inputClass} />
        </Field>
        <Field label="Classificação" htmlFor="ageRating">
          <select id="ageRating" name="ageRating" defaultValue={game.ageRating} className={inputClass}>
            <option value="">—</option>
            {["L", "10", "12", "14", "16", "18"].map((r) => (
              <option key={r} value={r}>
                {r === "L" ? "Livre" : `${r} anos`}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-semibold">Gêneros</legend>
        <div className="flex flex-wrap gap-2">
          {genres.map((g) => (
            <label
              key={g.slug}
              className="flex min-h-9 cursor-pointer items-center gap-2 rounded-full border border-border px-3 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand/10"
            >
              <input type="checkbox" name="genres" value={g.slug} defaultChecked={game.genres.includes(g.slug)} className="accent-[var(--color-brand)]" />
              {g.name}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 lg:grid-cols-2">
        <ImageField kind="capa" label="Capa (3:4)" url={game.coverUrl} name="coverUrl" fileName="coverFile" />
        <ImageField kind="arte" label="Arte larga (banner do topo)" url={game.artUrl} name="artUrl" fileName="artFile" />
      </div>

      <Field label="Trailer (URL do YouTube, opcional)" htmlFor="trailerUrl">
        <input id="trailerUrl" name="trailerUrl" defaultValue={game.trailerUrl} className={inputClass} placeholder="https://www.youtube.com/watch?v=..." />
      </Field>

      {state && (
        <p role="status" className={state.ok ? "text-sm text-success" : "text-sm text-danger"}>
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Save aria-hidden="true" />}
        {game.id ? "Salvar jogo" : "Criar jogo"}
      </Button>
    </form>
  );
}

function ImageField({ kind, label, url, name, fileName }: { kind: "capa" | "arte"; label: string; url: string; name: string; fileName: string }) {
  return (
    <div className="flex gap-4 rounded-lg border border-border p-3">
      <div className={kind === "capa" ? "relative aspect-[3/4] w-20 shrink-0 overflow-hidden rounded bg-surface-raised" : "relative aspect-video w-32 shrink-0 overflow-hidden rounded bg-surface-raised"}>
        {url && <Image src={url} alt="" fill sizes="128px" className="object-cover" />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Field label={label} htmlFor={fileName} hint="JPG, PNG ou WebP até 3 MB. Ou cole uma URL abaixo.">
          <input id={fileName} name={fileName} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="text-sm file:mr-3 file:rounded file:border-0 file:bg-surface-raised file:px-3 file:py-2 file:text-foreground" />
        </Field>
        <label htmlFor={name} className="sr-only">
          URL da {kind}
        </label>
        <input id={name} name={name} defaultValue={url} placeholder="/capas/... ou https://..." className={inputClass} />
      </div>
    </div>
  );
}
