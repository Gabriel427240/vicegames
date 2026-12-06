"use client";

import { Check, Eye, EyeOff, Loader2, X } from "lucide-react";
import { useId, useState } from "react";
import { formatCpf } from "@/lib/utils/cpf";
import { digits, formatCep, formatPhone, UFS } from "@/lib/utils/br";
import { cn } from "@/lib/utils/cn";
import { PASSWORD_RULES } from "../schemas";

export const fieldClass = (invalid?: boolean) =>
  cn(
    "h-12 w-full rounded-md border bg-surface px-4 text-base outline-none placeholder:text-subtle focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-60",
    invalid ? "border-danger" : "border-border focus-visible:border-brand",
  );

/** Campo com rótulo visível, dica e erro logo abaixo (ligados por aria-describedby). */
export function Field({
  name,
  label,
  error,
  hint,
  className,
  format,
  ...input
}: Omit<React.ComponentProps<"input">, "name"> & {
  name: string;
  label: string;
  error?: string;
  hint?: string;
  /** Formata enquanto digita (CPF, celular, CEP). */
  format?: (v: string) => string;
}) {
  const generated = useId();
  const id = input.id ?? generated;
  const describedBy = error ? `${id}-erro` : hint ? `${id}-dica` : undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={fieldClass(Boolean(error))}
        onChange={format ? (e) => (e.currentTarget.value = format(e.currentTarget.value)) : undefined}
        {...input}
      />
      {error ? (
        <p id={`${id}-erro`} className="text-sm text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-dica`} className="text-xs text-subtle">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

/** Senha com botão de mostrar e, se `rules`, a lista de requisitos marcando em tempo real. */
export function PasswordField({
  name,
  label,
  error,
  rules,
  autoComplete,
}: {
  name: string;
  label: string;
  error?: string;
  rules?: boolean;
  autoComplete: "new-password" | "current-password";
}) {
  const id = useId();
  const [show, setShow] = useState(false);
  const [value, setValue] = useState("");
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          required
          maxLength={72}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={[error && `${id}-erro`, rules && `${id}-regras`].filter(Boolean).join(" ") || undefined}
          className={cn(fieldClass(Boolean(error)), "pr-12")}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Esconder senha" : "Mostrar senha"}
          aria-pressed={show}
          className="absolute top-0 right-0 grid size-12 place-items-center text-muted hover:text-foreground"
        >
          {show ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
        </button>
      </div>
      {error && (
        <p id={`${id}-erro`} className="text-sm text-danger">
          {error}
        </p>
      )}
      {rules && (
        <ul id={`${id}-regras`} className="grid gap-1 text-xs sm:grid-cols-2" aria-label="Requisitos da senha">
          {PASSWORD_RULES.map((r) => {
            const ok = r.test(value);
            return (
              <li key={r.id} className={cn("flex items-center gap-1.5", ok ? "text-success" : "text-subtle")}>
                {ok ? <Check className="size-3.5" aria-hidden="true" /> : <X className="size-3.5" aria-hidden="true" />}
                {r.label}
                <span className="sr-only">{ok ? "(atendido)" : "(pendente)"}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export type ProfileDefaults = {
  fullName?: string;
  cpf?: string;
  birthDate?: string;
  phone?: string;
  cep?: string;
  street?: string;
  number?: string;
  complement?: string;
  district?: string;
  city?: string;
  state?: string;
};

/**
 * Dados pessoais + endereço. O CEP preenche rua, bairro, cidade e UF pelo ViaCEP
 * (o cliente confere e completa o número). `cpfLocked`: CPF já cadastrado não muda por aqui.
 */
export function ProfileFields({
  defaults = {},
  errors = {},
  cpfLocked,
}: {
  defaults?: ProfileDefaults;
  errors?: Partial<Record<string, string>>;
  cpfLocked?: boolean;
}) {
  const [addr, setAddr] = useState({
    street: defaults.street ?? "",
    district: defaults.district ?? "",
    city: defaults.city ?? "",
    state: defaults.state ?? "",
  });
  const [cepState, setCepState] = useState<"idle" | "loading" | "notfound" | "ok">("idle");
  const stateId = useId();

  async function lookup(cep: string) {
    const d = digits(cep);
    if (d.length !== 8) return;
    setCepState("loading");
    try {
      const res = await fetch(`https://viacep.com.br/ws/${d}/json/`);
      const json = (await res.json()) as { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string };
      if (!res.ok || json.erro) {
        setCepState("notfound");
        return;
      }
      setAddr((a) => ({
        street: json.logradouro || a.street,
        district: json.bairro || a.district,
        city: json.localidade || a.city,
        state: json.uf || a.state,
      }));
      setCepState("ok");
      document.getElementById("numero-endereco")?.focus();
    } catch {
      setCepState("notfound");
    }
  }

  return (
    <>
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 font-display-heavy text-xl">Seus dados</legend>
        <Field name="fullName" label="Nome completo" autoComplete="name" required defaultValue={defaults.fullName} error={errors.fullName} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            name="cpf"
            label="CPF"
            inputMode="numeric"
            autoComplete="off"
            placeholder="000.000.000-00"
            required
            maxLength={14}
            defaultValue={defaults.cpf ? formatCpf(defaults.cpf) : ""}
            readOnly={cpfLocked}
            format={formatCpf}
            error={errors.cpf}
            hint={cpfLocked ? "Para trocar o CPF, fale com o suporte." : "Exigido para pagamentos com Pix."}
          />
          <Field
            name="birthDate"
            label="Data de nascimento"
            type="date"
            autoComplete="bday"
            required
            max={new Date().toISOString().slice(0, 10)}
            defaultValue={defaults.birthDate}
            error={errors.birthDate}
          />
        </div>
        <Field
          name="phone"
          label="Celular com DDD"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="(11) 91234-5678"
          required
          maxLength={15}
          defaultValue={defaults.phone ? formatPhone(defaults.phone) : ""}
          format={formatPhone}
          error={errors.phone}
        />
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 font-display-heavy text-xl">Endereço</legend>
        <div className="grid gap-4 sm:grid-cols-[12rem_1fr] sm:items-start">
          <Field
            name="cep"
            label="CEP"
            inputMode="numeric"
            autoComplete="postal-code"
            placeholder="00000-000"
            required
            maxLength={9}
            defaultValue={defaults.cep ? formatCep(defaults.cep) : ""}
            onChange={(e) => {
              e.currentTarget.value = formatCep(e.currentTarget.value);
              if (digits(e.currentTarget.value).length === 8) void lookup(e.currentTarget.value);
              else setCepState("idle");
            }}
            error={errors.cep}
          />
          <p className="flex min-h-12 items-center gap-2 text-sm text-muted sm:mt-7" aria-live="polite">
            {cepState === "loading" && (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Buscando endereço…
              </>
            )}
            {cepState === "notfound" && "CEP não encontrado. Preencha o endereço abaixo."}
            {cepState === "ok" && "Endereço encontrado. Confira e informe o número."}
            {cepState === "idle" && (
              <a
                href="https://buscacepinter.correios.com.br/app/endereco/index.php"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2 hover:text-foreground"
              >
                Não sei meu CEP
              </a>
            )}
          </p>
        </div>
        <Field
          name="street"
          label="Rua / avenida"
          autoComplete="address-line1"
          required
          value={addr.street}
          onChange={(e) => setAddr({ ...addr, street: e.target.value })}
          error={errors.street}
        />
        <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
          <Field id="numero-endereco" name="number" label="Número" autoComplete="off" required defaultValue={defaults.number} error={errors.number} />
          <Field name="complement" label="Complemento (opcional)" autoComplete="address-line2" placeholder="Apto, bloco…" defaultValue={defaults.complement} error={errors.complement} />
        </div>
        <Field
          name="district"
          label="Bairro"
          required
          value={addr.district}
          onChange={(e) => setAddr({ ...addr, district: e.target.value })}
          error={errors.district}
        />
        <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
          <Field
            name="city"
            label="Cidade"
            autoComplete="address-level2"
            required
            value={addr.city}
            onChange={(e) => setAddr({ ...addr, city: e.target.value })}
            error={errors.city}
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor={stateId} className="text-sm font-semibold">
              Estado
            </label>
            <select
              id={stateId}
              name="state"
              required
              autoComplete="address-level1"
              value={addr.state}
              onChange={(e) => setAddr({ ...addr, state: e.target.value })}
              aria-invalid={errors.state ? true : undefined}
              className={fieldClass(Boolean(errors.state))}
            >
              <option value="" disabled>
                UF
              </option>
              {UFS.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </select>
            {errors.state && <p className="text-sm text-danger">{errors.state}</p>}
          </div>
        </div>
      </fieldset>
    </>
  );
}
