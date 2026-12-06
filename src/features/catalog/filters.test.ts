import { describe, expect, it } from "vitest";
import { filtersToQuery, parseFilters } from "./filters";

describe("parseFilters", () => {
  it("lê filtros válidos da URL", () => {
    expect(
      parseFilters({
        plataforma: "ps5",
        genero: "rpg",
        preco: "10000",
        ofertas: "1",
        ordem: "desconto",
      }),
    ).toEqual({
      plataforma: "ps5",
      genero: "rpg",
      q: undefined,
      ofertas: true,
      preVenda: undefined,
      precoMax: 10000,
      ordem: "desconto",
      pagina: undefined,
    });
  });

  it("descarta valores inválidos ou maliciosos", () => {
    const f = parseFilters({
      plataforma: "ps5'; drop table",
      preco: "123",
      ordem: "qualquer",
      pagina: "-3",
    });
    expect(f.plataforma).toBeUndefined();
    expect(f.precoMax).toBeUndefined();
    expect(f.ordem).toBeUndefined();
    expect(f.pagina).toBeUndefined();
  });

  it("limita o tamanho da busca", () => {
    expect(parseFilters({ q: "a".repeat(200) }).q).toHaveLength(80);
  });
});

describe("filtersToQuery", () => {
  it("faz o caminho de volta sem valores padrão", () => {
    expect(filtersToQuery({ plataforma: "xbox", ordem: "destaque", pagina: 1 })).toBe(
      "?plataforma=xbox",
    );
    expect(filtersToQuery({})).toBe("");
  });
});
