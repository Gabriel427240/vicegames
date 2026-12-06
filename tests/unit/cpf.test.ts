import { describe, expect, it } from "vitest";
import { formatCpf, isValidCpf } from "@/lib/utils/cpf";
import { safeNext } from "@/features/auth/safe-next";

describe("isValidCpf", () => {
  it("aceita CPF válido com e sem máscara", () => {
    expect(isValidCpf("529.982.247-25")).toBe(true);
    expect(isValidCpf("52998224725")).toBe(true);
  });
  it("recusa dígito verificador errado, repetidos e tamanho errado", () => {
    expect(isValidCpf("529.982.247-24")).toBe(false);
    expect(isValidCpf("111.111.111-11")).toBe(false);
    expect(isValidCpf("1234")).toBe(false);
  });
});

describe("formatCpf", () => {
  it("formata enquanto digita", () => {
    expect(formatCpf("529")).toBe("529");
    expect(formatCpf("5299822")).toBe("529.982.2");
    expect(formatCpf("52998224725")).toBe("529.982.247-25");
    expect(formatCpf("529.982.247-2599")).toBe("529.982.247-25");
  });
});

describe("safeNext", () => {
  it("aceita só caminhos internos", () => {
    expect(safeNext("/checkout")).toBe("/checkout");
    expect(safeNext("//malicioso.com")).toBe("/conta");
    expect(safeNext("https://malicioso.com")).toBe("/conta");
    expect(safeNext("/\\malicioso.com")).toBe("/conta");
    expect(safeNext(undefined, "/")).toBe("/");
  });
});
