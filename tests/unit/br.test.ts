import { describe, expect, it } from "vitest";
import { isStrongPassword, signupSchema } from "@/features/auth/schemas";
import { ageOn, formatCep, formatPhone, isValidMobile } from "@/lib/utils/br";

describe("celular, CEP e idade", () => {
  it("valida celular com DDD", () => {
    expect(isValidMobile("(11) 91234-5678")).toBe(true);
    expect(isValidMobile("11 81234-5678")).toBe(false);
    expect(isValidMobile("(20) 91234-5678")).toBe(false);
    expect(isValidMobile("1191234567")).toBe(false);
  });
  it("formata enquanto digita", () => {
    expect(formatPhone("1191234")).toBe("(11) 91234");
    expect(formatPhone("11912345678")).toBe("(11) 91234-5678");
    expect(formatCep("01310100")).toBe("01310-100");
  });
  it("calcula idade", () => {
    const hoje = new Date("2026-12-06T12:00:00Z");
    expect(ageOn("2008-12-06", hoje)).toBe(18);
    expect(ageOn("2008-12-07", hoje)).toBe(17);
    expect(ageOn("2026-02-30", hoje)).toBeNull();
  });
});

describe("senha forte e cadastro", () => {
  it("exige os cinco requisitos", () => {
    expect(isStrongPassword("Vice@2026")).toBe(true);
    expect(isStrongPassword("vice@2026")).toBe(false);
    expect(isStrongPassword("Vice2026")).toBe(false);
    expect(isStrongPassword("Vi@1")).toBe(false);
  });
  it("valida o cadastro completo", () => {
    const base = {
      fullName: "Maria da Silva",
      cpf: "529.982.247-25",
      birthDate: "1995-05-10",
      phone: "(11) 91234-5678",
      cep: "01310-100",
      street: "Avenida Paulista",
      number: "1000",
      complement: "",
      district: "Bela Vista",
      city: "São Paulo",
      state: "SP",
      email: "Maria@Exemplo.com",
      password: "Vice@2026",
      confirmPassword: "Vice@2026",
      acceptedTerms: true,
    };
    const ok = signupSchema.safeParse(base);
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.cpf).toBe("52998224725");
      expect(ok.data.phone).toBe("11912345678");
      expect(ok.data.email).toBe("maria@exemplo.com");
    }
    const diff = signupSchema.safeParse({ ...base, confirmPassword: "Outra@2026" });
    expect(diff.success).toBe(false);
  });
});
