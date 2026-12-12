/**
 * 1.5.0, parte D: teste de coerência do incêndio contra a supressão da mesma área e vegetação (NT 027/2026, seção 1),
 * e regra da sobreposição (a área já medida como supressão não entra no incêndio).
 */
import { aplicarReferenciasIncendio, calcularIncendio, coerenciaIncendioSupressao, exemploIncendioNT027, gerarMemoriaIncendio } from "@caoma/core";
import { describe, expect, it } from "vitest";
import { TABELAS } from "../src/index";

const META = { dataEmissao: "2026-12-12", versaoAplicativo: "teste" };

describe("1.5.0, parte D: incêndio × supressão", () => {
  it("exemplo da NT 027: cerca de R$ 771 por hectare, abaixo da supressão da mesma vegetação, sem alerta", () => {
    const c = aplicarReferenciasIncendio(exemploIncendioNT027(), TABELAS);
    const r = calcularIncendio(c);
    const k = coerenciaIncendioSupressao(c, r, TABELAS)!;
    expect(Math.round(k.incendioPorHa)).toBeGreaterThanOrEqual(760);
    expect(Math.round(k.incendioPorHa)).toBeLessThanOrEqual(780);
    expect(k.supressaoPorHa).toBeGreaterThan(k.incendioPorHa);
    expect(k.alerta).toBe(false);
  });

  it("10 ha suprimidos e queimados mais 5 ha só queimados: só os 5 ha entram no incêndio", () => {
    const c = exemploIncendioNT027();
    const e = c.estratos[0]!;
    e.areaHa = 15;
    e.sobrepostaHa = 10;
    const x = aplicarReferenciasIncendio(c, TABELAS);
    const r = calcularIncendio(x);
    expect(r.areaEfetiva).toBe(5);
    const base = calcularIncendio(aplicarReferenciasIncendio(Object.assign(exemploIncendioNT027(), { estratos: [{ ...exemploIncendioNT027().estratos[0]!, areaHa: 5, sobrepostaHa: 0 }] }), TABELAS));
    expect(Math.round(r.clima!.valorIntegral.valor)).toBe(Math.round(base.clima!.valorIntegral.valor));
    const k = coerenciaIncendioSupressao(x, r, TABELAS)!;
    expect(k.alerta).toBe(false);
  });

  it("severidade exagerada: o incêndio passa a supressão e a memória traz o alerta", () => {
    const c = exemploIncendioNT027();
    const e = c.estratos[0]!;
    e.d = 1;
    e.r = 0.9;
    e.T = 60;
    e.material = { valor: 400, fonte: "valor exagerado (teste)", dataBase: null, tabela: null };
    const x = aplicarReferenciasIncendio(c, TABELAS);
    const r = calcularIncendio(x);
    const k = coerenciaIncendioSupressao(x, r, TABELAS)!;
    expect(k.alerta).toBe(true);
    expect(k.mensagem).toContain("Rever severidade, perda que não volta e estoque (NT 027/2026, seção 1).");
    expect(JSON.stringify(gerarMemoriaIncendio(x, r, META, { coerencia: k }).blocos)).toContain("Rever severidade, perda que não volta e estoque");
  });
});
