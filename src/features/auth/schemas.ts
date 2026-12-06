import { z } from "zod";
import { isValidCpf } from "@/lib/utils/cpf";
import { ageOn, digits, isValidCep, isValidMobile, UFS } from "@/lib/utils/br";

/** Símbolos aceitos pelo Supabase na regra de senha forte. */
const SYMBOLS = "!@#$%^&*()_+-=[]{};'\\:\"|<>?,./`~";

/** Regras da senha forte (as mesmas configuradas no Supabase). */
export const PASSWORD_RULES = [
  { id: "len", label: "8 caracteres ou mais", test: (p: string) => p.length >= 8 },
  { id: "lower", label: "Uma letra minúscula", test: (p: string) => /[a-z]/.test(p) },
  { id: "upper", label: "Uma letra maiúscula", test: (p: string) => /[A-Z]/.test(p) },
  { id: "digit", label: "Um número", test: (p: string) => /[0-9]/.test(p) },
  { id: "symbol", label: "Um símbolo (! @ # $ % & * …)", test: (p: string) => [...p].some((c) => SYMBOLS.includes(c)) },
] as const;

export const isStrongPassword = (p: string) => PASSWORD_RULES.every((r) => r.test(p)) && p.length <= 72;

export const passwordSchema = z.string().refine(isStrongPassword, "A senha não atende a todos os requisitos.");

const required = (msg: string, max = 120) => z.string().trim().min(1, msg).max(max);

/** Dados pessoais e endereço: cadastro, completar perfil (Google) e "Meus dados". */
export const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .max(120)
    .refine((v) => v.length >= 5 && v.split(/\s+/).length >= 2, "Digite nome e sobrenome."),
  cpf: z.string().refine(isValidCpf, "CPF inválido.").transform(digits),
  birthDate: z.string().refine((v) => {
    const age = ageOn(v);
    return age !== null && age >= 0 && age <= 120;
  }, "Data de nascimento inválida."),
  phone: z.string().refine(isValidMobile, "Celular inválido. Use DDD + 9 dígitos.").transform(digits),
  cep: z.string().refine(isValidCep, "CEP inválido.").transform(digits),
  street: required("Informe a rua.", 160),
  number: required("Informe o número.", 20),
  complement: z.string().trim().max(80).optional().default(""),
  district: required("Informe o bairro."),
  city: required("Informe a cidade."),
  state: z.enum(UFS, "Escolha o estado."),
});

export const signupSchema = profileSchema.extend({
  email: z.email("E-mail inválido.").trim().toLowerCase().max(254),
  password: passwordSchema,
  confirmPassword: z.string(),
  acceptedTerms: z.literal(true, "Aceite os termos para criar a conta."),
}).refine((v) => v.password === v.confirmPassword, { message: "As senhas não são iguais.", path: ["confirmPassword"] });

export type ProfileInput = z.input<typeof profileSchema>;
export type FieldErrors = Partial<Record<string, string>>;

/** Primeira mensagem de erro de cada campo (para mostrar ao lado do campo). */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}
