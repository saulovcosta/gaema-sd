/** Técnicas combinadas (NT 026/2026, seção 5.4; NT 027/2026 e NT 028/2026, parágrafo de custos). */
import { describe, expect, it } from "vitest";
import { TABELAS } from "../../params/src/index";
import { aplicarReferenciasIncendio, aplicarReferenciasMineracao, aplicarTriagem, calcularCaso, calcularIncendio, calcularMineracao, exemploIncendioNT027, exemploMineracaoNT028, exemploSupressao91 } from "../src/index";

const metade = [{ tecnica: "conducao" as const, fracao: 0.5 }, { tecnica: "plantio" as const, fracao: 0.5 }];
const noventa = [{ tecnica: "conducao" as const, fracao: 0.5 }, { tecnica: "plantio" as const, fracao: 0.4 }];

describe("Técnicas combinadas", () => {
  it("desmatamento: 50% condução e 50% plantio em 10 ha custa 5 × 1.898,15 + 5 × 19.374,87", () => {
    const c = exemploSupressao91();
    c.recuperacao.custoPorHa = { valor: null, fonte: "", dataBase: null, tabela: null };
    c.recuperacao.tecnicas = metade;
    const t = aplicarTriagem(c, TABELAS);
    expect(t.recuperacao.custoPorHa.valor).toBe(Math.round((0.5 * 1898.15 + 0.5 * 19374.87) * 100) / 100);
    expect(Math.round(calcularCaso(t).cenarios?.fazerParcelas[0]?.valor ?? NaN)).toBe(Math.round(5 * 1898.15 + 5 * 19374.87));
    expect(t.recuperacao.custoPorHa.fonte).toContain("50% × R$ 1.898,15");
  });
  it("desmatamento: soma de 90% bloqueia", () => {
    const c = exemploSupressao91();
    c.recuperacao.tecnicas = noventa;
    expect(calcularCaso(c).problemas.some((p) => p.nivel === "erro" && p.codigo.startsWith("tecnicas.") && p.mensagem.includes("90"))).toBe(true);
  });
  it("incêndio e mineração: compensação combinada pela Portaria corrigida; 90% bloqueia", () => {
    const i = exemploIncendioNT027();
    i.compensacao.tecnicas = metade;
    const ci = calcularIncendio(aplicarReferenciasIncendio(i, TABELAS));
    expect(Math.round(ci.compensacao?.custo?.valor ?? NaN)).toBe(Math.round(((5 * 1.03 ** 2.5 + 3 * 1.03 ** 1.5 + 1.03 ** 0.5) / 24.594799) * (0.5 * 1898.15 + 0.5 * 19374.87)));
    const m = exemploMineracaoNT028();
    m.compensacao.tecnicas = noventa;
    expect(calcularMineracao(aplicarReferenciasMineracao(m, TABELAS)).problemas.some((p) => p.codigo === "comp.tecnicas" && p.nivel === "erro")).toBe(true);
  });
});
