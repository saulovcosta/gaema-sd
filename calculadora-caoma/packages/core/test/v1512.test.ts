/**
 * Versão 1.5.12: quatro correções (casos sintéticos).
 * C-01: o já pago ou executado em outra esfera sai dos cenários, do desembolso e das peças, sem mudar o valor do dano.
 * C-02: a forma escolhida para a compensação vale em toda a proposta da faixa 1.
 * C-03: no incêndio e na mineração, a proposta segue a forma de cumprir registrada no caso.
 * C-04: a mineração tem o mesmo quadro de deduções dos outros módulos.
 */
import { describe, expect, it } from "vitest";
import * as k from "../src/index";
import { incendio158, mineracao158 } from "./apoio-modulos";
import { divergencias, T } from "./apoio-coerencia";

const META = { dataEmissao: "2026-12-22", versaoAplicativo: "1.5.12" };
const texto = (d: k.Documento) => JSON.stringify(d.blocos);
const ded = (tipo: k.TipoDeducao, parcela: string, valor: number, id = "d1"): k.DeducaoOutraEsfera => ({ ...k.deducaoVazia(id), tipo, esfera: k.TIPOS_DEDUCAO[tipo].esfera, parcela, descricao: "pagamento hipotético", valor, prova: "comprovante hipotético" });
const arred = (a: { titulo: string; pecunia: number; campo: number; esforco: number }[] | undefined) => (a ?? []).map((x) => [x.pecunia, x.campo, x.esforco].map(Math.round));

function desmatamento(mexer: (c: k.Caso) => void) {
  const bruto = k.exemploSupressao91();
  mexer(bruto);
  const c = k.carregarAtualizacao(k.carregarQuadroA5(bruto, T), bruto.marcos.t0, T.series, bruto.proveito.rendaPorHaAno.dataBase, undefined, bruto.proveito.dataRealizacao);
  const calc = k.calcularCaso(c);
  const ex = k.calcularExtrasDesmatamento(c, calc);
  return { c, calc, ex, r: k.dadosReuniao(c, calc, ex, false) };
}
const incendio = (mexer: (c: k.CasoIncendio) => void) => {
  const b = incendio158();
  mexer(b);
  const c = k.aplicarReferenciasIncendio(b, T);
  const calc = k.calcularIncendio(c);
  return { c, calc, r: k.dadosReuniaoModulo(c, calc) };
};
const mineracao = (mexer: (c: k.CasoMineracao) => void) => {
  const b = mineracao158();
  mexer(b);
  const c = k.aplicarReferenciasMineracao(b, T);
  const calc = k.calcularMineracao(c);
  return { c, calc, r: k.dadosReuniaoModulo(c, calc) };
};
const dinheiro = (c: { compensacao: { forma: string } }) => void (c.compensacao.forma = "dinheiro");

describe("C-01 e C-02: desmatamento", () => {
  const casos: [string, (c: k.Caso) => void, number[][], number | null][] = [
    ["sem pagamento", () => undefined, [[17756, 28500, 46256], [67626, 19000, 86626]], 40370],
    ["compensação em dinheiro", dinheiro, [[31293, 19000, 50293], [67626, 19000, 86626]], 36333],
    ["R$ 5.000 pagos pelo clima", (c) => c.deducoes.push(ded("prestacao_pecuniaria", "clima", 5000)), [[17756, 28500, 46256], [62626, 19000, 81626]], 35370],
    ["multa não abate", (c) => c.deducoes.push(ded("multa_administrativa", "clima", 5000)), [[17756, 28500, 46256], [67626, 19000, 86626]], 40370],
    ["pagamento acima da parcela", (c) => c.deducoes.push(ded("prestacao_pecuniaria", "clima", 1e6)), [[17756, 28500, 46256], [27256, 19000, 46256]], null],
    ["compensação em dinheiro e R$ 5.000 pagos pelo clima", (c) => (dinheiro(c), c.deducoes.push(ded("prestacao_pecuniaria", "clima", 5000))), [[27256, 19000, 46256], [62626, 19000, 81626]], 35370],
    ["restauração executada em parte", (c) => c.deducoes.push(ded("projeto_orgao_ambiental", "restauracao", 4000)), [[17756, 24500, 42256], [63626, 19000, 82626]], 40370],
    ["recuperação executada em parte", (c) => c.deducoes.push(ded("projeto_orgao_ambiental", "recomposicao", 9000)), [[17756, 19500, 37256], [67626, 10000, 77626]], 40370],
    ["proveito pago por inteiro", (c) => c.deducoes.push(ded("prestacao_pecuniaria", "proveito", 9000)), [[8756, 28500, 37256], [58626, 19000, 77626]], 40370],
  ];
  it.each(casos)("%s", (_nome, mexer, linhas, pendente) => {
    const { c, calc, ex, r } = desmatamento(mexer);
    expect(arred(r.alternativas)).toEqual(linhas);
    expect(r.garantido.climaPendente === null ? null : Math.round(r.garantido.climaPendente)).toBe(pendente);
    // O desembolso é a soma dos itens, e a primeira linha é a proposta.
    expect(r.pagar.itens.reduce((s, x) => s + x.valor, 0)).toBeCloseTo(r.pagar.total!.valor, 2);
    expect(r.pagar.total!.valor).toBeCloseTo(r.alternativas![0]!.pecunia, 2);
    expect(r.fazer.custo!.partes.reduce((s, x) => s + x.valor, 0)).toBeCloseTo(r.fazer.custo!.total, 2);
    // O valor do dano não muda.
    expect(ex.parcelas.map((x) => x.valor?.valor ?? null)).toEqual(desmatamento((y) => void (y.compensacao.forma = c.compensacao.forma)).ex.parcelas.map((x) => x.valor?.valor ?? null));
    expect(divergencias(c)).toEqual([]);
    // As peças trazem o já pago, e só quando houve abatimento.
    const pecas = [k.gerarMemoria(c, calc, META), k.gerarResumoReuniao(c, calc, META), k.gerarFicha(c, calc, META), k.gerarClausulas(c, calc, META)].map(texto);
    for (const t of pecas) expect(/já pago ou executado em outra esfera/i.test(t) && /O valor do dano fica inteiro na memória/.test(t)).toBe(ex.deducoes.total !== null);
  });
  it("compensação em dinheiro aparece como paga em dinheiro, e o projeto não gera crédito", () => {
    const { c, calc, ex, r } = desmatamento(dinheiro);
    expect(r.fazer.restauracaoEmDinheiro).toBe(true);
    expect(r.pagar.itens.find((x) => x.nome.startsWith("Compensação"))!.valor).toBeCloseTo(9500, 2);
    expect(Math.round(ex.pacote.clima.creditaveis!.valor)).toBeLessThan(ex.pacote.clima.debito!.valor);
    expect(texto(k.gerarMemoria(c, calc, META))).toContain("paga em dinheiro pelo custo do projeto");
  });
  it("faixa 2 com a compensação em dinheiro: o custo de campo da forma em espécie inclui o projeto", () => {
    const { ex, r } = desmatamento((c) => (dinheiro(c), (c.rito.reincidencia = { resposta: "sim", evidencia: "hipotética" })));
    expect(ex.pacote.tabelado).toBe(false);
    const [a, b] = r.alternativas!;
    expect(b!.campo - a!.campo).toBeCloseTo(ex.pacote.compensacaoReais!.valor, 2);
    expect(b!.esforco).toBeCloseTo(b!.pecunia + b!.campo, 2);
  });
  it("juros só sobre o saldo que falta pagar", () => {
    const base = desmatamento(() => undefined).calc.cenarios!.lista.find((x) => x.id === "clima_dinheiro")!.atualizacao!;
    const pago = desmatamento((c) => c.deducoes.push(ded("prestacao_pecuniaria", "clima", 5000))).calc.cenarios!.lista.find((x) => x.id === "clima_dinheiro")!.atualizacao!;
    expect(base.base.valor - pago.base.valor).toBeCloseTo(5000, 2);
    expect(pago.juros.valor).toBeLessThan(base.juros.valor);
  });
  it("dano moral coletivo arbitrado e pago em parte: entra o saldo, com o valor arbitrado na memória", () => {
    const { c, calc, ex } = desmatamento((x) => {
      x.danoMoral.valorArbitrado = 10000;
      x.danoMoral.dataBase = "2026-12-18";
      x.danoMoral.gravidadeCulpa = "motivação hipotética";
      x.deducoes.push(ded("prestacao_pecuniaria", "dano_moral", 4000));
    });
    expect(ex.pacote.dmc.contas.valor!.valor).toBe(6000);
    expect(ex.parcelas.find((x) => x.id === "dano_moral")!.valor!.valor).toBe(10000);
    expect(texto(k.gerarMemoria(c, calc, META))).toContain("valor arbitrado: R$ 10.000");
  });
});

describe("C-01 e C-03: incêndio", () => {
  it.each([
    ["em espécie", () => undefined, [[10808, 79118, 89926], [13620, 76306, 89926]]],
    ["em dinheiro", dinheiro, [[13620, 76306, 89926], [10808, 79118, 89926]]],
    ["R$ 5.000 pagos pelo clima", (c: k.CasoIncendio) => void c.deducoes.push(ded("prestacao_pecuniaria", "clima", 5000)), [[5808, 79118, 84926], [8620, 76306, 84926]]],
  ] as [string, (c: k.CasoIncendio) => void, number[][]][])("%s", (_n, mexer, linhas) => {
    const { c, calc, r } = incendio(mexer);
    expect(arred(r.alternativas)).toEqual(linhas);
    expect(r.pagar.itens.reduce((s, x) => s + x.valor, 0)).toBeCloseTo(r.pagar.total!.valor, 2);
    expect(r.fazer.custo!.partes.reduce((s, x) => s + x.valor, 0)).toBeCloseTo(r.fazer.custo!.total, 2);
    expect(calc.parcelas.find((x) => x.id === "clima")!.valor!.valor).toBeCloseTo(10808.49, 1);
    const t = texto(k.gerarPropostaIncendio(c, calc, META));
    expect(t.includes("Já pago ou executado em outra esfera")).toBe(calc.deducoes.total !== null);
    for (const d of [k.gerarMemoriaIncendio(c, calc, META), k.gerarPropostaIncendio(c, calc, META)]) expect(texto(d)).not.toContain("NT 026");
  });
  it("a comparação com a supressão mede o dano, sem o abatimento", () => {
    const a = incendio(() => undefined);
    const b = incendio((c) => c.deducoes.push(ded("prestacao_pecuniaria", "clima", 5000)));
    const p = (x: typeof a) => k.coerenciaIncendioSupressao(x.c, x.calc, T)!.incendioPorHa;
    expect(p(b)).toBeCloseTo(p(a), 6);
  });
  it("combate pago em parte: o abatimento reparte-se entre os itens, sem saldo negativo", () => {
    const item = (id: string, valor: number) => ({ ...k.itemCombateVazio(id), item: `item ${id}`, data: "2025-09-12", valor, quemSuportou: "Estado", fonte: "hipotética" });
    const com = (v: number) => incendio((c) => {
      c.combate = { houve: { resposta: "sim", evidencia: "hipotética" }, itens: [item("a", 10000), item("b", 8000)] };
      if (v) c.deducoes.push(ded("prestacao_pecuniaria", "combate", v));
    }).calc.cenarios[0]!;
    expect(com(0).dinheiro.valor - com(12000).dinheiro.valor).toBeCloseTo(12000, 2);
    const linhas = com(12000).atualizacao!.linhas.filter((l) => /item/.test(l.parcela));
    expect(linhas.map((l) => l.valor)).toEqual([6000]);
  });
});

describe("C-03 e C-04: mineração", () => {
  it.each([
    ["em espécie", () => undefined, [[76431, 61263, 137694], [77694, 60000, 137694]]],
    ["em dinheiro", dinheiro, [[77694, 60000, 137694], [76431, 61263, 137694]]],
    ["R$ 2.000 pagos pelo clima", (c: k.CasoMineracao) => void c.deducoes.push(ded("prestacao_pecuniaria", "clima", 2000)), [[74431, 61263, 135694], [75694, 60000, 135694]]],
    ["multa não abate", (c: k.CasoMineracao) => void c.deducoes.push(ded("multa_administrativa", "clima", 2000)), [[76431, 61263, 137694], [77694, 60000, 137694]]],
  ] as [string, (c: k.CasoMineracao) => void, number[][]][])("%s", (_n, mexer, antes) => {
    const { c, calc, r } = mineracao(mexer);
    // 1.5.18 (NT 028/2026, seção 3.7): o proveito é a receita da venda. Os valores acima vêm da 1.5.12, que descontava o
    // custo de R$ 18 por metro cúbico nos 6.000 m³ vendidos. A diferença entra no dinheiro e na soma.
    const linhas = antes.map(([dinheiro, campo, soma]) => [dinheiro! + 6000 * 18, campo, soma! + 6000 * 18]);
    expect(arred(r.alternativas)).toEqual(linhas);
    const t = texto(k.gerarMemoriaMineracao(c, calc, META));
    expect(t).not.toContain("NT 026");
    expect(t.includes("Pagamentos ou execuções em outra esfera (NT 028/2026, seção 3.9)")).toBe(c.deducoes.length > 0);
  });
  it("esquema 14: arquivo do esquema 11 abre com o quadro vazio, e a dedução faz a ida e a volta", () => {
    expect(k.VERSAO_ESQUEMA_MINERACAO).toBe(14);
    const velho = JSON.parse(JSON.stringify(mineracao158()));
    delete velho.deducoes;
    velho.schemaVersion = 11;
    const r = k.importarQualquer(JSON.stringify({ aplicativo: "calculadora-caoma-dano-ambiental", schemaVersion: 11, caso: velho }));
    const c = r.caso as k.CasoMineracao;
    expect(c.deducoes).toEqual([]);
    expect(c.schemaVersion).toBe(14);
    c.deducoes.push(ded("prestacao_pecuniaria", "clima", 2000));
    expect((k.importarQualquer(k.exportarQualquer(c)).caso as k.CasoMineracao).deducoes).toEqual(c.deducoes);
  });
});
