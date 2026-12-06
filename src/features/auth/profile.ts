import "server-only";
import { sql } from "drizzle-orm";
import { withDb } from "@/db";

export type Profile = {
  full_name: string | null;
  cpf: string | null;
  phone: string | null;
  birth_date: string | null;
  cep: string | null;
  street: string | null;
  number: string | null;
  complement: string | null;
  district: string | null;
  city: string | null;
  state: string | null;
  role: "customer" | "admin";
};

export async function getProfile(userId: string): Promise<Profile | null> {
  const rows = await withDb((db) =>
    db.execute(sql`
      select full_name, cpf, phone, birth_date::text as birth_date, cep, street, number, complement,
             district, city, state, role
      from profiles where id = ${userId}`),
  );
  return (rows as unknown as Profile[] | null)?.[0] ?? null;
}

/** Cadastro completo: exigido para comprar (contas antigas e Google completam no primeiro acesso). */
export function isProfileComplete(p: Profile | null): boolean {
  return Boolean(
    p && p.full_name && p.cpf && p.phone && p.birth_date && p.cep && p.street && p.number && p.district && p.city && p.state,
  );
}
