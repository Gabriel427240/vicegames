import type { PlatformFamily, PlatformRef } from "./types";

/** Nomes e cores de apoio por família. Só texto: nada de logos de terceiros na identidade. */
export const FAMILY_META: Record<
  PlatformFamily,
  { label: string; short: string; accent: string; activation: string[] }
> = {
  playstation: {
    label: "PlayStation",
    short: "PS",
    accent: "#2f7de1",
    activation: [
      "No console ou no app PlayStation, entre na PlayStation Store.",
      "Abra o menu e escolha “Resgatar códigos”.",
      "Digite o código recebido e confirme. O jogo aparece na sua biblioteca.",
    ],
  },
  xbox: {
    label: "Xbox",
    short: "XB",
    accent: "#22a34a",
    activation: [
      "No console, abra a Loja ou acesse microsoft.com/redeem no navegador.",
      "Entre com a conta Microsoft onde quer o jogo.",
      "Digite o código de 25 caracteres e confirme.",
    ],
  },
  nintendo: {
    label: "Nintendo Switch",
    short: "NS",
    accent: "#e5484d",
    activation: [
      "No console, abra o Nintendo eShop e escolha o usuário.",
      "Toque em “Resgatar código” no menu à esquerda.",
      "Digite o código de 16 caracteres e confirme o download.",
    ],
  },
  pc: {
    label: "PC",
    short: "PC",
    accent: "#fcc400",
    activation: [
      "Abra o aplicativo da loja indicada no produto (Steam, Epic, Battle.net...).",
      "Procure a opção “Ativar um produto” ou “Resgatar código”.",
      "Digite o código e o jogo entra na sua biblioteca.",
    ],
  },
};

export const FAMILY_ORDER: PlatformFamily[] = ["playstation", "xbox", "nintendo", "pc"];

/** Famílias distintas de uma lista de plataformas, na ordem padrão. */
export function familiesOf(platforms: PlatformRef[]): PlatformFamily[] {
  const set = new Set(platforms.map((p) => p.family));
  return FAMILY_ORDER.filter((f) => set.has(f));
}
