"use server";

import { sql } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { withDb } from "@/db";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getProfile, isProfileComplete } from "./profile";
import { safeNext } from "./safe-next";
import { fieldErrors, passwordSchema, profileSchema, signupSchema, type FieldErrors } from "./schemas";

export type AuthState = {
  ok: boolean;
  message?: string;
  errors?: FieldErrors;
  /** Login recusado porque o e-mail ainda não foi confirmado. */
  unconfirmed?: string;
} | null;

async function siteOrigin(): Promise<string> {
  const h = await headers();
  return h.get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

async function callbackUrl(next: string): Promise<string> {
  const url = new URL("/auth/callback", await siteOrigin());
  url.searchParams.set("next", next);
  return url.toString();
}

const tooMany = (e: { status?: number; message: string }) => e.status === 429 || /rate|limit|security purposes/i.test(e.message);

/** Lê os campos de perfil do formulário (nomes iguais aos do schema). */
function profileFields(form: FormData) {
  const get = (k: string) => String(form.get(k) ?? "");
  return {
    fullName: get("fullName"),
    cpf: get("cpf"),
    birthDate: get("birthDate"),
    phone: get("phone"),
    cep: get("cep"),
    street: get("street"),
    number: get("number"),
    complement: get("complement"),
    district: get("district"),
    city: get("city"),
    state: get("state"),
  };
}

type ProfileData = z.output<typeof profileSchema>;

async function writeProfile(userId: string, p: ProfileData) {
  await withDb((db) =>
    db.execute(sql`
      update profiles set full_name = ${p.fullName}, cpf = ${p.cpf}, birth_date = ${p.birthDate}, phone = ${p.phone},
        cep = ${p.cep}, street = ${p.street}, number = ${p.number}, complement = ${p.complement || null},
        district = ${p.district}, city = ${p.city}, state = ${p.state}, updated_at = now()
      where id = ${userId}`),
  );
}

async function cpfTaken(cpf: string, exceptUserId?: string): Promise<boolean> {
  const rows = await withDb((db) =>
    db.execute(sql`select 1 from profiles where cpf = ${cpf} ${exceptUserId ? sql`and id <> ${exceptUserId}` : sql``} limit 1`),
  );
  return ((rows as unknown as unknown[] | null) ?? []).length > 0;
}

const CPF_TAKEN = "Este CPF já tem cadastro. Entre com a conta original ou recupere a senha.";

/** Cadastro do cliente: dados completos + senha forte. A conta só vale depois de confirmar o e-mail. */
export async function signUpAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const parsed = signupSchema.safeParse({
    ...profileFields(form),
    email: String(form.get("email") ?? ""),
    password: String(form.get("password") ?? ""),
    confirmPassword: String(form.get("confirmPassword") ?? ""),
    acceptedTerms: form.get("acceptedTerms") === "on",
  });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), message: "Confira os campos destacados." };
  const d = parsed.data;

  if (await cpfTaken(d.cpf)) return { ok: false, errors: { cpf: CPF_TAKEN } };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: d.email,
    password: d.password,
    options: { emailRedirectTo: await callbackUrl("/conta?confirmado=1"), data: { full_name: d.fullName } },
  });
  if (error) {
    if (tooMany(error)) return { ok: false, message: "Muitas tentativas. Espere alguns minutos e tente de novo." };
    if (/password/i.test(error.message)) return { ok: false, errors: { password: "Senha fraca ou muito comum. Escolha outra." } };
    if (/registered|exists/i.test(error.message)) return { ok: false, errors: { email: "Este e-mail já tem cadastro. Entre ou recupere a senha." } };
    console.error("[cadastro]", error.message);
    return { ok: false, message: "Não foi possível criar a conta agora. Tente de novo em instantes." };
  }
  // Com confirmação ligada, e-mail já cadastrado volta como usuário "vazio" (sem identidades).
  if (!data.user || data.user.identities?.length === 0) {
    return { ok: false, errors: { email: "Este e-mail já tem cadastro. Entre ou recupere a senha." } };
  }

  try {
    await writeProfile(data.user.id, d);
  } catch (err) {
    // CPF cadastrado ao mesmo tempo por outra conta: desfaz a conta recém-criada.
    await createAdminClient().auth.admin.deleteUser(data.user.id).catch(() => {});
    if (String(err).includes("profiles_cpf_key")) return { ok: false, errors: { cpf: CPF_TAKEN } };
    console.error("[cadastro] perfil:", err);
    return { ok: false, message: "Não foi possível criar a conta agora. Tente de novo em instantes." };
  }
  return { ok: true, message: d.email };
}

/** Login com e-mail e senha. */
export async function signInAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const next = safeNext(String(form.get("next") ?? ""));
  if (!z.email().safeParse(email).success || !password) {
    return { ok: false, message: "Digite seu e-mail e sua senha." };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (/not confirmed/i.test(error.message)) {
      return { ok: false, unconfirmed: email, message: "Confirme seu e-mail antes de entrar. Procure a mensagem da Vice Games na caixa de entrada ou no spam." };
    }
    if (tooMany(error)) return { ok: false, message: "Muitas tentativas. Espere alguns minutos e tente de novo." };
    return { ok: false, message: "E-mail ou senha incorretos." };
  }
  const profile = await getProfile(data.user.id);
  if (!isProfileComplete(profile)) redirect(`/conta/dados?completar=1&next=${encodeURIComponent(next)}`);
  redirect(next);
}

/** Reenvia o e-mail de confirmação do cadastro. */
export async function resendConfirmation(email: string): Promise<{ ok: boolean; message: string }> {
  if (!z.email().safeParse(email).success) return { ok: false, message: "E-mail inválido." };
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: await callbackUrl("/conta?confirmado=1") },
  });
  if (error && tooMany(error)) return { ok: false, message: "Aguarde um minuto para pedir de novo." };
  return { ok: true, message: "Se houver um cadastro pendente, enviamos um novo e-mail de confirmação." };
}

/** "Esqueci minha senha": e-mail com link para criar uma nova. Mesma resposta para qualquer e-mail. */
export async function requestPasswordReset(_prev: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!z.email().safeParse(email).success) return { ok: false, errors: { email: "Digite um e-mail válido." } };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: await callbackUrl("/conta/nova-senha") });
  if (error && tooMany(error)) return { ok: false, message: "Aguarde um minuto para pedir de novo." };
  return { ok: true, message: email };
}

/** Nova senha (depois do link de recuperação, ou dentro da conta). */
export async function updatePasswordAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirmPassword") ?? "");
  const parsed = passwordSchema.safeParse(password);
  if (!parsed.success) return { ok: false, errors: { password: parsed.error.issues[0]?.message } };
  if (password !== confirm) return { ok: false, errors: { confirmPassword: "As senhas não são iguais." } };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "O link expirou. Peça outro em “Esqueci minha senha”." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (/different|same/i.test(error.message)) return { ok: false, errors: { password: "Use uma senha diferente da anterior." } };
    if (/password/i.test(error.message)) return { ok: false, errors: { password: "Senha fraca ou muito comum. Escolha outra." } };
    console.error("[senha]", error.message);
    return { ok: false, message: "Não foi possível trocar a senha agora." };
  }
  return { ok: true, message: "Senha atualizada." };
}

/** Completar ou editar os dados pessoais e o endereço. */
export async function saveProfileAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/entrar?next=/conta/dados");
  const parsed = profileSchema.safeParse(profileFields(form));
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), message: "Confira os campos destacados." };
  // CPF já cadastrado não muda por aqui (é o pagador do Pix): troca só pelo suporte.
  const current = await getProfile(auth.user.id);
  if (current?.cpf && current.cpf !== parsed.data.cpf) {
    return { ok: false, errors: { cpf: "Para trocar o CPF, fale com o suporte." } };
  }
  if (await cpfTaken(parsed.data.cpf, auth.user.id)) return { ok: false, errors: { cpf: CPF_TAKEN } };
  try {
    await writeProfile(auth.user.id, parsed.data);
  } catch (err) {
    if (String(err).includes("profiles_cpf_key")) return { ok: false, errors: { cpf: CPF_TAKEN } };
    console.error("[perfil]", err);
    return { ok: false, message: "Não foi possível salvar agora." };
  }
  const next = String(form.get("next") ?? "");
  if (next) redirect(safeNext(next));
  return { ok: true, message: "Dados salvos." };
}
