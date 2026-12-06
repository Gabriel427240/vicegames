import { describe, expect, it } from "vitest";
import { formatBrasilia, fromBrasiliaInput, toBrasiliaInput } from "@/lib/utils/datetime";

describe("datas no horário de Brasília", () => {
  it("converte o campo para UTC", () => {
    expect(fromBrasiliaInput("2026-12-24T18:00")?.toISOString()).toBe("2026-12-24T21:00:00.000Z");
  });
  it("recusa vazio e formato errado", () => {
    expect(fromBrasiliaInput("")).toBeNull();
    expect(fromBrasiliaInput("24/12/2026")).toBeNull();
    expect(fromBrasiliaInput(undefined)).toBeNull();
  });
  it("faz o caminho de volta", () => {
    expect(toBrasiliaInput(new Date("2026-12-25T02:30:00Z"))).toBe("2026-12-24T23:30");
    expect(toBrasiliaInput(fromBrasiliaInput("2027-01-01T00:00"))).toBe("2027-01-01T00:00");
    expect(toBrasiliaInput(null)).toBe("");
  });
  it("formata para leitura", () => {
    expect(formatBrasilia("2026-12-24T21:00:00Z")).toBe("24/12/2026, 18:00");
  });
});
