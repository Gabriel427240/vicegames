import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { hashKeyCode, normalizeKeyCode } = await import("@/lib/crypto/keys");

describe("normalizeKeyCode", () => {
  it("remove espaços e padroniza caixa", () => {
    expect(normalizeKeyCode("  abcd-efgh ijkl ")).toBe("ABCD-EFGHIJKL");
  });

  it("rejeita código vazio", () => {
    expect(() => normalizeKeyCode("   ")).toThrow();
  });
});

describe("hashKeyCode", () => {
  it("gera o mesmo hash para variações do mesmo código", () => {
    expect(hashKeyCode("abcd-1234")).toBe(hashKeyCode(" ABCD-1234 "));
    expect(hashKeyCode("abcd-1234")).toMatch(/^[0-9a-f]{64}$/);
  });

  it("gera hashes diferentes para códigos diferentes", () => {
    expect(hashKeyCode("AAAA-0001")).not.toBe(hashKeyCode("AAAA-0002"));
  });
});
