/** Decisão de 13/12/2026: a recuperação da área atingida não se paga em dinheiro, em nenhuma faixa. Dinheiro só na compensação e no clima. */
import { describe, expect, it } from "vitest";
import { calcularCaso, calcularIncendio, calcularMineracao, exemploIncendioNT027, exemploMineracaoNT028, exemploSupressao91 } from "../src/index";

const erros = (r: { problemas: { nivel: string; codigo: string }[] }) => r.problemas.filter((p) => p.nivel === "erro").map((p) => p.codigo);

describe("recuperação em dinheiro: erro bloqueante nos três módulos", () => {
  it("desmatamento: marcado, o cálculo para com o erro; desmarcado, não há erro", () => {
    const c = exemploSupressao91();
    expect(erros(calcularCaso(c))).not.toContain("recuperacao.dinheiro");
    c.recuperacao.emDinheiro = true;
    const r = calcularCaso(c);
    expect(erros(r)).toContain("recuperacao.dinheiro");
    expect(r.problemas.find((p) => p.codigo === "recuperacao.dinheiro")?.mensagem).toContain("não converte a recuperação da área atingida em dinheiro por conta própria, em nenhuma faixa");
  });
  it("desmatamento: vale também com projeto aprovado e na faixa 1", () => {
    const c = exemploSupressao91();
    c.recuperacao.emDinheiro = true;
    c.recuperacao.projetoAprovado = { existe: "sim", processo: "1/2026", orgao: "órgão", orcamento: { valor: 50000, fonte: "projeto", dataBase: "2026-11-30", tabela: null }, prazoAnos: 3 };
    expect(erros(calcularCaso(c))).toContain("recuperacao.dinheiro");
  });
  it("incêndio e mineração: mesmo bloqueio", () => {
    const i = exemploIncendioNT027();
    expect(erros(calcularIncendio(i))).not.toContain("recuperacao.dinheiro");
    i.recuperacao.emDinheiro = true;
    expect(erros(calcularIncendio(i))).toContain("recuperacao.dinheiro");
    const m = exemploMineracaoNT028();
    expect(erros(calcularMineracao(m))).not.toContain("recuperacao.dinheiro");
    m.recuperacao.emDinheiro = true;
    expect(erros(calcularMineracao(m))).toContain("recuperacao.dinheiro");
  });
  it("a compensação e o clima continuam podendo ser pagos em dinheiro", () => {
    const c = exemploSupressao91();
    c.compensacao.forma = "dinheiro";
    expect(erros(calcularCaso(c))).not.toContain("recuperacao.dinheiro");
  });
});
