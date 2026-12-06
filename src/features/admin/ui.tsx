import { cn } from "@/lib/utils/cn";

/** Peças visuais simples e consistentes do painel admin. */

export function AdminTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <h1 className="font-display-heavy text-3xl sm:text-4xl">{title}</h1>
      {children}
    </div>
  );
}

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-xl border border-border bg-surface p-4 sm:p-5", className)}
      {...props}
    />
  );
}

export function Stat({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "warn" | "ok";
}) {
  return (
    <Card>
      <p className="text-sm text-muted">{label}</p>
      <p
        className={cn(
          "font-display-heavy text-3xl tabular-nums",
          tone === "warn" && "text-brand",
          tone === "ok" && "text-success",
        )}
      >
        {value}
      </p>
      {hint && <p className="text-xs text-subtle">{hint}</p>}
    </Card>
  );
}

/** Tabela rolável no celular. */
export function Table({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full min-w-[40rem] text-left text-sm [&_td]:px-3 [&_td]:py-2.5 [&_th]:px-3 [&_th]:py-2.5 [&_th]:font-semibold [&_th]:text-muted [&_thead]:bg-surface [&_tr]:border-b [&_tr]:border-border/60">
        {children}
      </table>
    </div>
  );
}

export const inputClass =
  "h-11 w-full rounded-md border border-border bg-background px-3 text-sm outline-none placeholder:text-subtle focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/40";

export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-subtle">{hint}</p>}
    </div>
  );
}
