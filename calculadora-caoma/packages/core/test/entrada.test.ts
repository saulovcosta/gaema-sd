import { describe, expect, it } from "vitest";
import { fracaoDoPercentual, lerNumero, percentualDaFracao, textoDoNumero } from "../src/index";

describe("Números digitados no padrão brasileiro", () => {
  it("lê vírgula decimal e ponto de milhar", () => {
    expect(lerNumero("1.900,50")).toBe(1900.5);
    expect(lerNumero("19.000")).toBe(19000);
    expect(lerNumero("0,10")).toBe(0.1);
    expect(lerNumero("5,50")).toBe(5.5);
    expect(lerNumero("5.50")).toBe(5.5);
    expect(lerNumero(" 40 ")).toBe(40);
    expect(lerNumero("1.613")).toBe(1613);
  });
  it("zero antes do ponto é sempre decimal: 0.444 é 0,444 ha, nunca 444", () => {
    expect(lerNumero("0.444")).toBe(0.444);
    expect(lerNumero("0,444")).toBe(0.444);
    expect(lerNumero("2,148")).toBe(2.148);
  });
  it("recusa o que não é número", () => {
    for (const t of ["", "abc", "1,2,3", "10 ha", "R$ 5", "1e3"]) expect(lerNumero(t), t).toBeNull();
  });
  it("escreve com vírgula e converte percentual sem ruído de ponto flutuante", () => {
    expect(textoDoNumero(1900.5)).toBe("1900,5");
    expect(textoDoNumero(null)).toBe("");
    expect(fracaoDoPercentual(10)).toBe(0.1);
    expect(fracaoDoPercentual(55)).toBe(0.55);
    expect(percentualDaFracao(0.07)).toBe(7);
    expect(percentualDaFracao(0.1)).toBe(10);
    expect(fracaoDoPercentual(null)).toBeNull();
  });
});
