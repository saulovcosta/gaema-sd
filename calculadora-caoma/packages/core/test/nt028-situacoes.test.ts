/** Cava alagada (NT 028/2026, seção 3.4), versão 1.2.0. */
import { describe, expect, it } from "vitest";
import { TABELAS } from "../../params/src/index";
import { aplicarReferenciasMineracao, calcularMineracao, exemploMineracaoNT028, gerarMemoriaMineracao, type CasoMineracao } from "../src/index";

const calc = (c: CasoMineracao) => calcularMineracao(aplicarReferenciasMineracao(c, TABELAS));
const lago = (r: number): CasoMineracao => {
  const c = exemploMineracaoNT028();
  c.componentes[0]!.tipo = "cava_alagada";
  c.linhas[0]!.r = r;
  return c;
};
const codigos = (c: CasoMineracao) => calc(c).problemas.map((p) => p.codigo);

describe("Cava convertida em lago (seção 3.4)", () => {
  it("r = 0 avisa que o lago não equivale automaticamente ao ecossistema anterior", () => expect(codigos(lago(0))).toContain("linha.l1.lago0"));
  it("r = d = 100% avisa que o lago não é, por si, perda integral e perpétua", () => expect(codigos(lago(1))).toContain("linha.l1.lagoIntegral"));
  it("sem demonstração de margens, segurança e lençol, avisa", () => expect(codigos(lago(0.3))).toContain("cavaAlagada.demonstracao"));
  it("o déficit residual terrestre continua apurado e não muda a conta: 30 ha-ano como na cava seca", () => expect(Math.abs((calc(lago(0.3)).perda?.interina.valor ?? NaN) - 30)).toBeLessThan(1e-9));
  it("a memória registra a demonstração exigida", () => {
    const c = lago(0.3);
    c.cavaAlagada.estabilidadeMargens = { resposta: "sim", evidencia: "laudo (exemplo)" };
    const t = JSON.stringify(gerarMemoriaMineracao(c, calc(c), { dataEmissao: "2026-12-11", versaoAplicativo: "teste" }).blocos);
    expect(t).toContain("estabilidade das margens");
    expect(t).toContain("laudo (exemplo)");
  });
});
