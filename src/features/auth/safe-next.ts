/**
 * Destino depois do login. Só aceita caminho interno ("/checkout"), nunca outro site
 * ("//malicioso.com", "https://..."): evita redirecionamento aberto.
 */
export function safeNext(value: string | null | undefined, fallback = "/conta"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  return value;
}
