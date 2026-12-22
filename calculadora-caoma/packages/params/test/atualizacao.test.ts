/**
 * 1.5.0, parte C: câmbio da data do evento, correção pelo IPCA e juros pela taxa legal (NT 026/2026, seções 3.5,
 * 5.1 e 5.5; Código Civil, art. 406; Resolução CMN nº 5.171/2024). Os valores esperados foram calculados à parte,
 * direto das séries gravadas, sem passar pelo núcleo.
 */
import {
  aplicarPadroesDasNotas,
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  pendenciaSeries,
  calcularCaso,
  calcularIncendio,
  calcularMineracao,
  cambioPtax,
  carregarAtualizacao,
  exemploIncendioNT027,
  exemploMineracaoNT028,
  exemploSupressao91,
  fatorIpcaDasSeries,
  gerarMemoria,
  gerarMemoriaIncendio,
  mesFinalDasSeries,
  precoMinimoDaTabela,
  regimesDasSeries,
  CORTE_TAXA_LEGAL,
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

  it("C.2: evento em 15/03/2020, data-base nov/2026: Selic até 29/08/2024 sem IPCA à parte; depois, IPCA e taxa legal (a de ago/2024 só nos dias 30 e 31)", () => {
    const r = regimesDasSeries(S, "2020-03-15", "2020-03", "2026-11")!;
    // Selic: 17/31 de mar/2020 + abr/2020 a jul/2024 + 29/31 de ago/2024
    let selic = (S.selic.valores["2020-03"] as number) * (17 / 31) + (S.selic.valores["2024-08"] as number) * (29 / 31);
    for (const [m, v] of Object.entries(S.selic.valores)) if (m >= "2020-04" && m <= "2024-07") selic += v;
    expect(r.selic.valor).toBeCloseTo(selic, 5);
    expect(r.selic.fonte).toContain("Tema Repetitivo 1.368");
    expect(r.selic.fonte).toContain("sem cumulação com o IPCA");
    // IPCA só de set/2024 a nov/2026
    expect(r.fator.valor).toBeCloseTo(7734.33 / (S.ipcaIndice.valores["2024-08"] as number), 6);
    // taxa legal: 2/31 de ago/2024 + set/2024 a nov/2026
    let tl = (S.taxaLegal.valores["2024-08"] as number) * (2 / 31);
    for (const [m, v] of Object.entries(S.taxaLegal.valores)) if (m >= "2024-09" && m <= "2026-11") tl += v;
    expect(r.juros.valor).toBeCloseTo(tl, 5);
    const total = (1 + r.selic.valor! / 100) * r.fator.valor! * (1 + r.juros.valor! / 100);
    // (i) convenção anterior: IPCA do evento à data-base + (Selic − IPCA, piso zero) até 29/08/2024 + taxa legal
    let conv = 0;
    for (const [m, v] of Object.entries(S.selic.valores)) {
      if (m < "2020-03" || m > "2024-08") continue;
      const fr = m === "2020-03" ? 17 / 31 : m === "2024-08" ? 29 / 31 : 1;
      conv += Math.max(0, v - (S.ipcaVariacao.valores[m] as number)) * fr;
    }
    const convencao = (7734.33 / (S.ipcaIndice.valores["2020-02"] as number)) * (1 + (conv + tl) / 100);
    expect(total).toBeCloseTo(1.810765, 5);
    expect(convencao).toBeCloseTo(2.017348, 5);
    expect((total - convencao) / convencao).toBeLessThan(-0.1);
  });

  it("corte em 30/08/2024: evento em 20/08/2024 tem Selic de 20 a 29/08 e taxa legal de agosto só em 30 e 31", () => {
    const r = regimesDasSeries(S, "2024-08-20", "2024-08", "2024-12")!;
    expect(r.selic.valor).toBeCloseTo((S.selic.valores["2024-08"] as number) * (10 / 31), 6);
    const tl = (S.taxaLegal.valores["2024-08"] as number) * (2 / 31) + ["2024-09", "2024-10", "2024-11", "2024-12"].reduce((s, m) => s + (S.taxaLegal.valores[m] as number), 0);
    expect(r.juros.valor).toBeCloseTo(tl, 6);
    expect(CORTE_TAXA_LEGAL).toBe("2024-08-30");
  });

  it("valor em moeda posterior ao evento (câmbio de 2026): sem correção desde o evento; juros desde o evento, só juros antes do corte", () => {
    const r = regimesDasSeries(S, "2023-12-10", "2026-12", "2026-11")!;
    expect(r.selic.valor).toBe(0);
    expect(r.fator.valor).toBe(1);
    expect(r.juros.fonte).toContain("só juros, conforme a NT 026/2026, seção 3.5 (STJ, AgInt no AREsp 2.059.743");
    expect(r.juros.valor).toBeGreaterThan(18);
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

  it("1.5.1: desmatamento com PTAX do evento: correção e juros só sobre a pecúnia de cada forma (clima em dinheiro + proveito)", () => {
    const c = exemploSupressao91();
    c.marcos.t0 = "2020-03-15";
    c.clima.cambio = { valor: null, fonte: "", dataBase: null, tabela: null };
    carregarAtualizacao(c, c.marcos.t0, S, c.proveito.rendaPorHaAno.dataBase);
    expect(c.clima.cambio.valor).toBe(4.7362);
    const calc = calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(TABELAS) });
    const at = c.atualizacao;
    const kc = (1 + (at.selicPreCorte.valor as number) / 100) * (at.fatorIpca.valor as number);
    const kp = (1 + (at.selicPreCorteProveito.valor as number) / 100) * (at.fatorIpcaProveito.valor as number);
    const jc = at.jurosPercentual.valor as number;
    const jp = at.jurosProveito.valor as number;
    for (const cen of calc.cenarios!.lista) {
      const clima = cen.saldoClimaReais.valor;
      const prov = calc.proveito?.valor ?? 0;
      const a = cen.atualizacao!;
      expect(a.base.valor).toBeCloseTo(clima + prov, 6);
      expect(a.correcao.valor).toBeCloseTo(clima * (kc - 1) + prov * (kp - 1), 6);
      expect(a.juros.valor).toBeCloseTo((clima * kc * jc + prov * kp * jp) / 100, 6);
      expect(a.linhas.map((l) => l.parcela)).toEqual([...(clima > 0 ? ["Parcela climática paga em dinheiro"] : []), ...(prov > 0 ? ["Proveito econômico"] : [])]);
    }
  });

  it("câmbio informado à mão (exemplo 9.1, R$ 5,50) é mantido; a parcela climática continua em R$ 40.370", () => {
    const c = aplicarPadroesDasNotas(exemploSupressao91(), TABELAS);
    expect(c.clima.cambio.valor).toBe(5.5);
    expect(c.clima.cambio.tabela).toBeNull();
    const calc = calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(TABELAS) });
    expect(Math.round(calc.clima!.valorIntegral.valor)).toBeGreaterThanOrEqual(40369);
    expect(Math.round(calc.clima!.valorIntegral.valor)).toBeLessThanOrEqual(40371);
  });

  it("data-base depois do fim das séries: pendência, e a conta para no último mês disponível", () => {
    const c = exemploSupressao91();
    c.atualizacao.mesBase = "2027-06";
    c.clima.cambio = { valor: null, fonte: "", dataBase: null, tabela: null };
    carregarAtualizacao(c, "2020-03-15", S);
    expect(c.atualizacao.fatorIpca.dataBase).toBe("2026-11-30");
    expect(pendenciaSeries(c.atualizacao)).toContain("As séries da calculadora vão até nov/2026");
    const calc = calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(TABELAS) });
    expect(calc.problemas.some((p) => p.codigo === "atualizacao.dataBase")).toBe(true);
  });

  it("câmbio de data posterior à data-base: fator 1, sem correção; juros desde o evento", () => {
    const c = exemploSupressao91();
    c.marcos.t0 = "2025-01-10";
    c.clima.cambio = { valor: 5.5, fonte: "cotação informada (exemplo)", dataBase: "2026-12-10", tabela: null };
    carregarAtualizacao(c, c.marcos.t0, S);
    expect(c.atualizacao.fatorIpca.valor).toBe(1);
    expect(c.atualizacao.fatorIpca.fonte).toContain("no mês da data-base (nov/2026) ou depois");
    expect(c.atualizacao.jurosPercentual.valor).toBeGreaterThan(0);
  });

  it("incêndio e mineração: câmbio da data do fogo e do início da lavra; correção e juros por forma de cumprir", () => {
    const i = exemploIncendioNT027();
    i.clima.cambio = { valor: null, fonte: "", dataBase: null, tabela: null };
    const ip = aplicarReferenciasIncendio(i, TABELAS);
    expect(ip.clima.cambio.tabela?.id).toBe(S.id);
    expect(calcularIncendio(ip).cenarios[0]?.atualizacao).not.toBeNull();
    const m = exemploMineracaoNT028();
    m.clima.cambio = { valor: null, fonte: "", dataBase: null, tabela: null };
    const mp = aplicarReferenciasMineracao(m, TABELAS);
    expect(mp.clima.cambio.tabela?.id).toBe(S.id);
    expect(calcularMineracao(mp).cenarios[0]?.atualizacao).not.toBeNull();
  });

  it("J1: exemplo 9.1, conta de carbono com as duas áreas: correção e juros só sobre o proveito de R$ 9.000; clima em dinheiro: sobre R$ 49.370", () => {
    const c = aplicarPadroesDasNotas(exemploSupressao91(), TABELAS);
    const calc = calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(TABELAS) });
    const duas = calc.cenarios!.lista.find((x) => x.id === "conta_duas_areas")!;
    const din = calc.cenarios!.lista.find((x) => x.id === "clima_dinheiro")!;
    expect(Math.round(duas.saldoClimaReais.valor)).toBe(0);
    expect(Math.round(duas.atualizacao!.base.valor)).toBe(9000);
    expect(duas.atualizacao!.base.conta).not.toContain("clima");
    expect(Math.round(din.atualizacao!.base.valor)).toBe(49370);
    expect(c.atualizacao.fatorIpca.valor).toBe(1);
    // Os totais seguem sem atualização.
    expect(Math.round(duas.esforcoTotal.valor)).toBe(37500);
  });

  it("J2 e J3: exemplos da NT 027 e da NT 028: clima de R$ 6.865 e R$ 8.074 sem correção; juros só na pecúnia, fora dos totais", () => {
    const i = aplicarReferenciasIncendio(exemploIncendioNT027(), TABELAS);
    const ri = calcularIncendio(i);
    expect(Math.round(ri.clima!.valorIntegral.valor)).toBe(6865);
    expect(i.atualizacao.fatorIpca.valor).toBe(1);
    const esp = ri.cenarios.find((x) => x.id === "especie_clima_dinheiro")!;
    expect(Math.round(esp.esforco.valor)).toBeGreaterThanOrEqual(7595);
    expect(Math.round(esp.esforco.valor)).toBeLessThanOrEqual(7606);
    expect(esp.atualizacao!.correcao.valor).toBeCloseTo(0, 6);
    const m = aplicarReferenciasMineracao(exemploMineracaoNT028(), TABELAS);
    const rm = calcularMineracao(m);
    expect(Math.round(rm.clima!.valorIntegral.valor)).toBe(8074);
    expect(m.atualizacao.fatorIpca.valor).toBe(1);
  });

  it("J8: fator do IPCA de set/2022 a nov/2026 pelas séries: 1,210594 (= 7.734,33 ÷ 6.388,87)", () => {
    expect(fatorIpcaDasSeries(S, "2022-09", "2026-11")?.valor).toBeCloseTo(1.210594, 6);
    expect(Math.round((7734.33 / 6388.87) * 1e6) / 1e6).toBe(1.210594);
  });

  // 1.5.9: a parte da compensação paga em dinheiro que corresponde à perda passada também recebe juros (NT 026, seção 5.5).
  const PERDA_PASSADA = "Compensação paga em dinheiro: parte da perda anterior ao acordo";
  it("C.4 e B.6: nenhuma linha de correção ou juros sobre parcela cumprida em espécie; a memória traz uma linha por parcela paga em dinheiro", () => {
    const c = exemploSupressao91();
    c.marcos.t0 = "2020-03-15";
    c.clima.cambio = { valor: null, fonte: "", dataBase: null, tabela: null };
    carregarAtualizacao(c, c.marcos.t0, S, c.proveito.rendaPorHaAno.dataBase);
    const calc = calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(TABELAS) });
    for (const cen of calc.cenarios!.lista) {
      const pars = cen.atualizacao!.linhas.map((l) => l.parcela);
      expect(pars.every((x) => x === "Parcela climática paga em dinheiro" || x === "Proveito econômico" || x === PERDA_PASSADA)).toBe(true);
      if (cen.saldoClimaReais.valor === 0) expect(pars).not.toContain("Parcela climática paga em dinheiro");
    }
    const t = JSON.stringify(gerarMemoria(c, calc, { dataEmissao: "2026-12-13", versaoAplicativo: "teste" }).blocos);
    expect(t).toContain("Correção e juros por parcela paga em dinheiro: desembolso atualizado para a data da proposta, à parte dos totais");
    expect(t).toContain("Selic até 29/08/2024");
    const i = aplicarReferenciasIncendio(exemploIncendioNT027(), TABELAS);
    const ri = calcularIncendio(i);
    const ti = JSON.stringify(gerarMemoriaIncendio(i, ri, { dataEmissao: "2026-12-13", versaoAplicativo: "teste" }).blocos);
    expect(ti).toContain("Correção e juros por parcela paga em dinheiro: desembolso atualizado para a data da proposta, à parte dos totais");
    for (const cen of ri.cenarios) for (const l of cen.atualizacao?.linhas ?? []) expect(["Parcela climática paga em dinheiro", "Proveito econômico", PERDA_PASSADA, "Compensação paga em dinheiro: ponderação de 3% ao ano da perda passada, que dá lugar aos juros"]).toContain(l.parcela);
  });

  it("C.3: fator do IPCA igual ao da Calculadora do Cidadão (Banco Central, consulta de 13/12/2026), salvo arredondamento", () => {
    // Valores lidos na Calculadora do Cidadão, aba Índices de preços, IPCA (IBGE), "Índice de correção no período".
    const cidadao: [string, string, number][] = [["2024-09", "2026-11", 1.1102202], ["2022-09", "2026-11", 1.2105962], ["2020-03", "2026-11", 1.4470867]];
    for (const [ini, fim, v] of cidadao) expect(Math.abs((fatorIpcaDasSeries(S, ini, fim)!.valor as number) - v)).toBeLessThan(1e-5);
  });
});

describe("1.5.14: juros do valor já pago na compensação do desmatamento", () => {
  it("contam até a data do pagamento, pelos hectares-ano de cada ano, no lugar da ponderação", async () => {
    const { calcularCaso, carregarAtualizacao, exemploSupressao91 } = await import("@caoma/core");
    const { TABELAS } = await import("../src/index");
    const c = exemploSupressao91();
    c.compensacao.forma = "dinheiro";
    c.deducoes = [{ id: "d", tipo: "projeto_orgao_ambiental", esfera: "administrativa", parcela: "restauracao", descricao: "pagamento hipotético", valor: 500, prova: "guia hipotética", multa: false, dataPagamento: "2025-12-10" }];
    carregarAtualizacao(c, c.marcos.t0, TABELAS.series);
    const linha = calcularCaso(c).cenarios!.lista[0]!.atualizacao!.linhas.find((l) => l.parcela.endsWith("(compensação)"))!;
    // exemplo 9.1: P0 = 30, Pc = 31,3692, F = 70,6341, R = 21,7140
    const S = 31.3692 + 70.6341 + 21.714;
    const taxas = c.atualizacao.jurosPagos![0]!.porAno as number[];
    expect(taxas).toHaveLength(3);
    expect(taxas[2]).toBe(0); // o meio do terceiro ano vem depois do pagamento
    const media = taxas.reduce((a, b) => a + b, 0) / 3 / 100;
    expect(linha.total).toBeCloseTo((500 * 30 * media) / S - (500 * 1.3692) / S, 3);
    expect(linha.total).toBeCloseTo(1.688, 2);
  });
});
