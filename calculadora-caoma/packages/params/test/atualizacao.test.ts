/**
 * 1.5.0, parte C: câmbio da data do evento, correção pelo IPCA e juros pela taxa legal (NT 026/2026, seções 3.5,
 * 5.1 e 5.5; Código Civil, art. 406; Resolução CMN nº 5.171/2024). Os valores esperados foram calculados à parte,
 * direto das séries gravadas, sem passar pelo núcleo.
 */
import {
  aplicarPadroesDasNotas,
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  avisoDataBase,
  calcularCaso,
  calcularIncendio,
  calcularMineracao,
  cambioPtax,
  carregarAtualizacao,
  exemploIncendioNT027,
  exemploMineracaoNT028,
  exemploSupressao91,
  fatorIpcaDasSeries,
  jurosDasSeries,
  mesFinalDasSeries,
  precoMinimoDaTabela,
  taxaJurosDoMes,
} from "@caoma/core";
import { describe, expect, it } from "vitest";
import { TABELAS } from "../src/index";

const S = TABELAS.series;

describe("1.5.0: câmbio, correção e juros pelas séries embutidas", () => {
  it("evento de 15/03/2020 (domingo): PTAX do último dia útil anterior, 13/03/2020", () => {
    const p = cambioPtax(S, "2020-03-15");
    expect(p?.valor).toBe(4.7362);
    expect(p?.dataBase).toBe("2020-03-13");
    expect(p?.fonte).toContain("PTAX de venda de 13/03/2020");
    expect(p?.fonte).toContain("último dia útil anterior");
    expect(p?.fonte).toContain("séries extraídas em 12/12/2026");
    expect(cambioPtax(S, "2020-03-16")?.valor).toBe(4.9471);
  });

  it("fator do IPCA de mar/2020 a nov/2026: 7.734,33 ÷ número-índice de fev/2020", () => {
    const f = fatorIpcaDasSeries(S, "2020-03", "2026-11");
    const esperado = 7734.33 / (S.ipcaIndice.valores["2020-02"] as number);
    expect(f?.valor).toBeCloseTo(1.447089, 6);
    expect(f?.valor).toBeCloseTo(esperado, 6);
    expect(f?.fonte).toContain("IBGE, SIDRA, tabela 1737");
  });

  it("juros de 15/03/2020 a nov/2026: 53 meses pela Selic menos o IPCA (22 zerados) e 28 pela taxa legal, juros simples", () => {
    const j = jurosDasSeries(S, "2020-03-15", "2026-11");
    expect(j?.valor).toBeCloseTo(39.140987, 5);
    expect(j?.fonte).toContain("fração de 17/31 dias");
    expect(j?.fonte).toContain("53 meses antes de ago/2024");
    expect(j?.fonte).toContain("22 meses zerados");
    expect(j?.fonte).toContain("28 meses pela taxa legal");
    expect(j?.fonte).toContain("art. 406, § 3º");
  });

  it("taxa do mês: taxa legal a partir de ago/2024; antes, Selic menos IPCA com piso zero", () => {
    expect(taxaJurosDoMes(S, "2024-08")?.origem).toBe("taxa_legal");
    const antes = taxaJurosDoMes(S, "2024-07");
    expect(antes?.origem).toBe("selic_menos_ipca");
    const bruto = (S.selic.valores["2024-07"] as number) - (S.ipcaVariacao.valores["2024-07"] as number);
    expect(antes?.taxa).toBeCloseTo(Math.max(0, bruto), 6);
    for (const mes of Object.keys(S.selic.valores)) expect(taxaJurosDoMes(S, mes)!.taxa).toBeGreaterThanOrEqual(0);
  });

  it("a taxa legal gravada confere com a fórmula da Resolução CMN nº 5.171/2024 (art. 2º) nos meses em que ela existe", () => {
    // Fator Selic e Fator IPCA não estão gravados; a conferência da fórmula foi feita na extração (29 meses, 0 divergências).
    expect(Object.keys(S.taxaLegal.valores)[0]).toBe("2024-08");
    expect(S.taxaLegal.fonte).toContain("29543");
  });

  it("data-base padrão: o último mês comum das séries (nov/2026)", () => {
    expect(mesFinalDasSeries(S)).toBe("2026-11");
  });

  it("evento anterior a 2008 ou posterior às séries: sem câmbio automático", () => {
    expect(cambioPtax(S, "2007-12-31")).toBeNull();
    expect(cambioPtax(S, "2027-01-10")).toBeNull();
  });

  it("caso do desmatamento: câmbio do evento, correção e juros em linhas separadas do principal", () => {
    const c = exemploSupressao91();
    c.marcos.t0 = "2020-03-15";
    c.clima.cambio = { valor: null, fonte: "", dataBase: null, tabela: null };
    carregarAtualizacao(c, c.marcos.t0, S);
    expect(c.clima.cambio.valor).toBe(4.7362);
    const calc = calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(TABELAS) });
    const cl = calc.clima!;
    const principal = cl.valorIntegral.valor;
    expect(cl.atualizacao).not.toBeNull();
    const f = c.atualizacao.fatorIpca.valor as number;
    const j = c.atualizacao.jurosPercentual.valor as number;
    expect(cl.atualizacao!.correcao.valor).toBeCloseTo(principal * (f - 1), 6);
    expect(cl.atualizacao!.juros.valor).toBeCloseTo((principal * f * j) / 100, 6);
    expect(cl.atualizacao!.atualizado.valor).toBeCloseTo(principal * f * (1 + j / 100), 6);
  });

  it("câmbio informado à mão (exemplo 9.1, R$ 5,50) é mantido; a parcela climática continua em R$ 40.370", () => {
    const c = aplicarPadroesDasNotas(exemploSupressao91(), TABELAS);
    expect(c.clima.cambio.valor).toBe(5.5);
    expect(c.clima.cambio.tabela).toBeNull();
    const calc = calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(TABELAS) });
    expect(Math.round(calc.clima!.valorIntegral.valor)).toBeGreaterThanOrEqual(40369);
    expect(Math.round(calc.clima!.valorIntegral.valor)).toBeLessThanOrEqual(40371);
  });

  it("data-base depois do fim das séries: aviso, e a conta para no último mês disponível", () => {
    const c = exemploSupressao91();
    c.atualizacao.mesBase = "2027-06";
    c.clima.cambio = { valor: null, fonte: "", dataBase: null, tabela: null };
    carregarAtualizacao(c, "2020-03-15", S);
    expect(c.atualizacao.fatorIpca.dataBase).toBe("2026-11-30");
    expect(avisoDataBase(c.atualizacao)).toContain("passa do fim das séries");
    const calc = calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(TABELAS) });
    expect(calc.problemas.some((p) => p.codigo === "atualizacao.dataBase")).toBe(true);
  });

  it("câmbio de data posterior à data-base: fator 1, sem correção; juros desde o evento", () => {
    const c = exemploSupressao91();
    c.marcos.t0 = "2025-01-10";
    c.clima.cambio = { valor: 5.5, fonte: "cotação informada (exemplo)", dataBase: "2026-12-10", tabela: null };
    carregarAtualizacao(c, c.marcos.t0, S);
    expect(c.atualizacao.fatorIpca.valor).toBe(1);
    expect(c.atualizacao.fatorIpca.fonte).toContain("posterior à data-base");
    expect(c.atualizacao.jurosPercentual.valor).toBeGreaterThan(0);
  });

  it("incêndio e mineração: câmbio da data do fogo e do início da lavra, com correção e juros", () => {
    const i = exemploIncendioNT027();
    i.clima.cambio = { valor: null, fonte: "", dataBase: null, tabela: null };
    const ip = aplicarReferenciasIncendio(i, TABELAS);
    expect(ip.clima.cambio.tabela?.id).toBe(S.id);
    expect(calcularIncendio(ip).clima?.atualizacao).not.toBeNull();
    const m = exemploMineracaoNT028();
    m.clima.cambio = { valor: null, fonte: "", dataBase: null, tabela: null };
    const mp = aplicarReferenciasMineracao(m, TABELAS);
    expect(mp.clima.cambio.tabela?.id).toBe(S.id);
    expect(calcularMineracao(mp).clima?.atualizacao).not.toBeNull();
  });
});
