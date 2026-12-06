import { sql } from "drizzle-orm";
import { withDb } from "@/db";
import { ActionButton } from "@/features/admin/components/action-button";
import { AddAdminForm } from "@/features/admin/components/team-form";
import { getUser } from "@/features/auth/session";
import { removeAdmin, resetAdmin2fa } from "@/features/admin/team-actions";
import { AdminTitle, Card, Table } from "@/features/admin/ui";
import { formatBrasilia } from "@/lib/utils/datetime";

export const metadata = { title: "Equipe" };
export const dynamic = "force-dynamic";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.vicegamestc.com";

export default async function AdminEquipe() {
  const me = await getUser();
  const admins = ((await withDb((db) =>
    db.execute(sql`
      select u.id, u.email, u.last_sign_in_at,
        exists (select 1 from auth.mfa_factors f where f.user_id = u.id and f.status = 'verified') as has_2fa
      from profiles p join auth.users u on u.id = p.id
      where p.role = 'admin' order by u.email`),
  )) ?? []) as unknown as { id: string; email: string; last_sign_in_at: Date | null; has_2fa: boolean }[];
  const link = `${SITE.replace(/\/$/, "")}/admin/entrar`;

  return (
    <>
      <AdminTitle title="Equipe" />
      <Card className="mb-6 flex flex-col gap-4">
        <AddAdminForm />
        <div className="rounded-md border border-border bg-background p-3 text-sm text-muted">
          <p className="mb-1 font-semibold text-foreground">Como a pessoa entra</p>
          <ol className="list-decimal space-y-1 pl-5">
            <li>
              Abre <span className="font-mono text-foreground select-all">{link}</span> e digita o e-mail cadastrado aqui.
            </li>
            <li>Clica no link que chega no e-mail (no mesmo navegador).</li>
            <li>No primeiro acesso, escaneia o QR Code com o Google Authenticator ou Microsoft Authenticator.</li>
            <li>Nos próximos acessos: link do e-mail + código de 6 dígitos do app.</li>
          </ol>
        </div>
      </Card>

      <Table>
        <thead>
          <tr>
            <th>E-mail</th>
            <th>App autenticador</th>
            <th>Último acesso</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {admins.map((a) => (
            <tr key={a.id}>
              <td className="font-semibold">
                {a.email}
                {a.id === me?.id && <span className="ml-2 text-xs font-normal text-subtle">(você)</span>}
              </td>
              <td>
                {a.has_2fa ? (
                  <span className="rounded bg-success/15 px-2 py-0.5 text-xs font-semibold text-success">Configurado</span>
                ) : (
                  <span className="rounded bg-brand/15 px-2 py-0.5 text-xs font-semibold text-brand">Pendente</span>
                )}
              </td>
              <td className="text-muted">{formatBrasilia(a.last_sign_in_at)}</td>
              <td>
                {a.id !== me?.id && (
                  <div className="flex flex-wrap justify-end gap-2">
                    {a.has_2fa && (
                      <ActionButton
                        action={resetAdmin2fa.bind(null, a.id)}
                        label="Redefinir 2FA"
                        confirm={`Apagar o app autenticador de ${a.email}? A pessoa vai precisar ler um novo QR Code.`}
                      />
                    )}
                    <ActionButton
                      action={removeAdmin.bind(null, a.id)}
                      label="Tirar acesso"
                      confirm={`Tirar o acesso de ${a.email} ao painel?`}
                    />
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}
