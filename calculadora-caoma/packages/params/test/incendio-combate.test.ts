/**
 * Decisão de 13/12/2026: os custos de combate ao fogo pagos em dinheiro entram na base de atualização.
 * Correção desde a data de cada desembolso (Súmula 43 do STJ) e juros desde o evento (Súmula 54 do STJ), uma linha por item.
 */
import { describe, expect, it } from "vitest";
import { aplicarReferenciasIncendio, calcularIncendio, exemploIncendioNT027, itemCombateVazio, regimesDasSeries } from "@caoma/core";
import { TABELAS } from "../src/index";

const S = TABELAS.series;
function caso() {
  const c = exemploIncendioNT027();
  c.datas.fogo = "2022-09-01";
  c.combate.houve = { resposta: "sim", evidencia: "notas de empenho (hipotéticas)" };
  const a = { ...itemCombateVazio("a"), item: "Brigada contratada", data: "2022-09-10", valor: 10000, quemSuportou: "Estado (hipotético)", fonte: "nota hipotética" };
  const b = { ...itemCombateVazio("b"), item: "Aeronave", data: "2023-06-15", valor: 6000, jaRessarcido: 1000, quemSuportou: "Estado (hipotético)", fonte: "nota hipotética" };
  c.combate.itens = [a, b];
  return aplicarReferenciasIncendio(c, TABELAS);
}

describe("combate pago em dinheiro: correção desde o desembolso, juros desde o evento", () => {
  it("cada item tem a sua moeda e a sua linha, com o valor líquido do ressarcimento", () => {
    const c = caso();
    const at = calcularIncendio(c).cenarios[0]!.atualizacao!;
    const ls = at.linhas.filter((l) => l.parcela.startsWith("Custo de combate"));
    expect(ls.map((l) => l.parcela)).toEqual(["Custo de combate: Brigada contratada", "Custo de combate: Aeronave"]);
    expect(ls.map((l) => l.valor)).toEqual([10000, 5000]);
    const fim = c.atualizacao.mesBase ?? "2026-11";
    const a = regimesDasSeries(S, "2022-09-01", "2022-09", fim)!;
    const b = regimesDasSeries(S, "2022-09-01", "2023-06", fim)!;
    for (const [l, r] of [[ls[0]!, a], [ls[1]!, b]] as const) {
      expect(l.fatorIpca).toBeCloseTo(r.fator.valor!, 9);
      expect(l.selicPercentual).toBeCloseTo(r.selic.valor ?? 0, 9);
      expect(l.jurosPercentual).toBeCloseTo(r.juros.valor!, 9);
    }
    // a data do desembolso muda o regime de cada item (o mais tardio recebe só juros no intervalo até a moeda dele)
    expect(ls[0]!.selicPercentual).not.toBeCloseTo(ls[1]!.selicPercentual, 6);
    expect(ls[0]!.jurosPercentual).toBeGreaterThan(0);
    expect(ls[1]!.jurosPercentual).toBeGreaterThan(0);
  });
  it("o total atualizado soma o combate corrigido e com juros; a base inclui o combate", () => {
    const at = calcularIncendio(caso()).cenarios[0]!.atualizacao!;
    const somaLinhas = at.linhas.reduce((s, l) => s + l.total, 0);
    const semAt = at.atualizada.valor - somaLinhas;
    expect(semAt).toBeGreaterThanOrEqual(-1e-6);
    expect(at.base.valor).toBeGreaterThanOrEqual(15000);
    expect(at.base.formula).toContain("custos de combate");
    expect(at.atualizada.valor).toBeGreaterThan(at.base.valor);
  });
  it("sem itens de combate, não há linha de combate", () => {
    const c = exemploIncendioNT027();
  c.datas.fogo = "2022-09-01";
    const at = calcularIncendio(aplicarReferenciasIncendio(c, TABELAS)).cenarios[0]!.atualizacao;
    expect((at?.linhas ?? []).some((l) => l.parcela.startsWith("Custo de combate"))).toBe(false);
  });
});
