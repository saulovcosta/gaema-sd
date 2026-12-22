/**
 * Versão 1.5.11: juros no lugar da ponderação de 3% ao ano na compensação do desmatamento paga em dinheiro (NT 026/2026,
 * seção 5.5), conta da taxa ponderada na memória, peças sem cifra quando há erro de entrada, soma parcial com a lista do
 * que falta apurar e fonte de todo número. Os números esperados são os do pedido da versão.
 */
import { describe, expect, it } from "vitest";
import {
  aplicarPadroesDasNotas,
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  bloqueioDasPecas,
  exemploIncendioNT027,
  exemploIncendioResidual,
  exemploMineracaoComProveito,
  exemploMineracaoNT028,
  gerarClausulas,
  gerarFicha,
  gerarFichaModulo,
  gerarPropostaIncendio,
  gerarPropostaMineracao,
  gerarResumoReuniao,
  gerarResumoReuniaoModulo,
  type CasoIncendio,
  type CasoMineracao,
  calcularCaso,
  calcularIncendio,
  calcularMineracao,
  carregarAtualizacao,
  carregarQuadroA5,
  exemploSupressao91,
  gerarMemoria,
  gerarMemoriaIncendio,
  gerarMemoriaMineracao,
  PARCELA_PERDA_PASSADA,
  PARCELA_PONDERACAO,
  precoMinimoDaTabela,
  type Bloco,
  type Caso,
  type Documento,
  type LinhaAtualizacao,
} from "../src/index";
import { T } from "./apoio-coerencia";
import { incendio158, mineracao158 } from "./apoio-modulos";

const META = { dataEmissao: "2026-12-21", versaoAplicativo: "1.5.11" };
const ajustado = (c: Caso, t = T): Caso => (c.modo === "triagem" ? aplicarPadroesDasNotas(c, t) : carregarAtualizacao(carregarQuadroA5(c, t), c.marcos.t0, t.series, c.proveito.rendaPorHaAno.dataBase, undefined, c.proveito.dataRealizacao));
const calc = (c: Caso) => calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(T) });
const caso91 = (f: (c: Caso) => void = () => {}, t = T): Caso => {
  const c = exemploSupressao91();
  c.compensacao.forma = "dinheiro";
  f(c);
  return ajustado(c, t);
};
const cent = (a: number, b: number) => expect(Math.abs(a - b), `${a} × ${b}`).toBeLessThanOrEqual(0.01);
/** Compensação em dinheiro atualizada: V − ponderação retirada + o maior entre juros e ponderação. */
function conta(c: Caso) {
  const r = calc(c);
  const cen = r.cenarios!.lista[0]!;
  const at = cen.atualizacao!;
  const pp = at.linhas.find((l) => l.parcela === PARCELA_PERDA_PASSADA)!;
  const pd = at.linhas.find((l) => l.parcela === PARCELA_PONDERACAO);
  const V = r.compensacao!.custoProjeto!.valor;
  return { r, at, pp, pd, V, juros: pp.total - pp.valor, desembolso: V - pp.valor - (pd?.valor ?? 0) + pp.total + (pd?.total ?? 0) };
}
const tabelas = (d: Documento) => d.blocos.filter((b): b is Extract<Bloco, { tipo: "tabela" }> => b.tipo === "tabela");
const n = (t: string) => Number(t.replace(/\./g, "").replace(",", ".").replace("%", "").replace("R$", "").trim());

describe("1.5.11, item H: juros no lugar da ponderação de 3% ao ano", () => {
  it("9.1 em dinheiro: R$ 2.303,64, R$ 105,14, 13,2882%, R$ 306,11 e desembolso de R$ 9.700,97", () => {
    const { pp, pd, V, juros, desembolso, at, r } = conta(caso91());
    expect(V).toBeCloseTo(9500, 6);
    const A = r.perda!.residualHaEquivalente ? 10 : 10;
    expect(pp.fracao!.num / A).toBeCloseTo(3, 4);
    expect(pp.fracao!.den / A).toBeCloseTo(12.3717, 4);
    cent(pp.valor, 2303.64);
    cent(pd!.valor, 105.14);
    expect(pp.jurosPercentual).toBeCloseTo(13.2882, 4);
    cent(juros, 306.11);
    cent(desembolso, 9700.97);
    // O total na data-base continua a ser o de antes, com V inteiro.
    expect(at.naDataBase).toBeCloseTo(r.cenarios!.lista[0]!.pecunia.valor, 6);
  });

  it("9.1 com evento em 10/12/2018, pela área da conta ponderada sem arredondar (R$ 14.105,86): R$ 6.180,16, R$ 791,63, 27,8621%, R$ 1.721,92 e desembolso de R$ 15.036,16", () => {
    const x = conta(caso91((c) => void (c.marcos.t0 = "2018-12-10")));
    // Na calculadora, V é a área do Quadro A5; as proporções da troca não dependem de V e se conferem na área da conta.
    const V = x.r.compensacao!.desconto.areaTotal.valor * 1900;
    cent(V, 14105.86);
    const k = V / x.V;
    cent(x.pp.valor * k, 6180.16);
    cent(x.pd!.valor * k, 791.63);
    expect(x.pp.jurosPercentual).toBeCloseTo(27.8621, 4);
    cent(x.juros * k, 1721.92);
    cent(x.desembolso * k, 15036.16);
  });

  it("série fictícia de taxa zero: desembolso igual a V", () => {
    const zero = JSON.parse(JSON.stringify(T)) as typeof T;
    for (const s of [zero.series.selic, zero.series.taxaLegal, zero.series.ipcaVariacao]) for (const k of Object.keys(s.valores)) s.valores[k] = 0;
    const { V, juros, desembolso, pd } = conta(caso91(() => {}, zero));
    expect(juros).toBe(0);
    expect(desembolso).toBeCloseTo(V, 8);
    expect(pd!.total).toBeCloseTo(pd!.valor, 8);
  });

  it("contabilidade simples no 9.1: a linha dos juros segue a fração P ÷ (PI + 22,5 × R), sem ponderação a retirar", () => {
    const { r, pp, pd, V } = conta(caso91((c) => void (c.compensacao.permanencia = "trinta_anos")));
    expect(pd).toBeUndefined();
    const pe = r.perda!;
    expect(pp.valor).toBeCloseTo((V * pe.passada.valor) / (pe.total.valor + 22.5 * pe.residualHaEquivalente.valor), 6);
    expect(pp.fracao!.ponderada).toBe(false);
    expect(pp.jurosPercentual).toBeCloseTo(13.2882, 4);
  });
});

describe("1.5.11, item C: a taxa ponderada se confere pela memória", () => {
  const confere = (d: Documento, linhas: LinhaAtualizacao[]) => {
    const pp = linhas.find((l) => l.parcela === PARCELA_PERDA_PASSADA)!;
    const q = tabelas(d).find((t) => t.legenda.startsWith("Juros por parcela anual da perda passada"))!;
    expect(q.cabecalho).toEqual(["Ano da perda", "Meio do ano", "Hectares-ano", "Peso", "Juros até a data-base"]);
    const soma = q.linhas.reduce((s, l) => s + n(l[3]!) * n(l[4]!), 0);
    expect(soma).toBeCloseTo(pp.jurosPercentual, 2);
    return q;
  };
  it("três módulos: soma de peso × juros do quadro igual à taxa da linha", () => {
    const c = caso91();
    const r = calc(c);
    confere(gerarMemoria(c, r, META), r.cenarios!.lista[0]!.atualizacao!.linhas);
    const i = incendio158();
    i.datas.fogo = "2025-09-15";
    const ci = aplicarReferenciasIncendio(i, T);
    const ri = calcularIncendio(ci);
    confere(gerarMemoriaIncendio(ci, ri, META), ri.cenarios.flatMap((x) => x.atualizacao?.linhas ?? []));
    const m = mineracao158({ semProveito: true });
    m.datas.inicioLavra = "2024-03-01";
    const cm = aplicarReferenciasMineracao(m, T);
    const rm = calcularMineracao(cm);
    const d = gerarMemoriaMineracao(cm, rm, META);
    const q = confere(d, rm.cenarios.flatMap((x) => x.atualizacao?.linhas ?? []));
    expect(q.linhas.map((l) => l[3])).toEqual(["0,3571", "0,3571", "0,2857"]);
    expect(q.linhas.map((l) => l[4])).toEqual(["18,9467%", "12,0399%", "3,9418%"]);
    const t = JSON.stringify(d.blocos);
    expect(t).toContain("= 12,1929%");
    expect(t).toContain("4,2 ÷ 16,733 hectares-ano = 25,10% de R$ 1.297,86");
    expect(t).toContain("R$ 325,76");
    expect(t).toContain("Se somarem menos que ela, conserva-se a ponderação (NT 028/2026, seção 3.6).");
  });
});

// ---------------------------------------------------------------- peças, soma parcial, fontes e entradas incoerentes
const texto = (d: Documento): string => JSON.stringify(d.blocos);
const clone = <X,>(x: X): X => JSON.parse(JSON.stringify(x)) as X;
const pecas = {
  desmatamento: (c: Caso) => {
    const r = calc(c);
    return { problemas: r.problemas, fechadas: [gerarResumoReuniao(c, r, META), gerarClausulas(c, r, META)], ficha: gerarFicha(c, r, META), memoria: gerarMemoria(c, r, META) };
  },
  incendio: (c: CasoIncendio) => {
    const r = calcularIncendio(c);
    return { problemas: r.problemas, fechadas: [gerarResumoReuniaoModulo(c, r, META), gerarPropostaIncendio(c, r, META)], ficha: gerarFichaModulo(c, r, META), memoria: gerarMemoriaIncendio(c, r, META) };
  },
  mineracao: (c: CasoMineracao) => {
    const r = calcularMineracao(c);
    return { problemas: r.problemas, fechadas: [gerarResumoReuniaoModulo(c, r, META), gerarPropostaMineracao(c, r, META)], ficha: gerarFichaModulo(c, r, META), memoria: gerarMemoriaMineracao(c, r, META) };
  },
};
type Saida = Omit<ReturnType<(typeof pecas)["desmatamento"]>, "problemas"> & { problemas: { nivel: string; passo: string; codigo: string; mensagem: string }[] };
const futuro = "2027-03-01";
const casosRuins: [string, () => Saida][] = [
  ["desmatamento, acordo anterior ao evento", () => pecas.desmatamento(caso91((c) => (c.marcos.t1 = "2020-01-01")))],
  ["desmatamento, d de 150%", () => pecas.desmatamento(caso91((c) => (c.perda.deficitInicial = 1.5)))],
  ["desmatamento, evento no futuro", () => pecas.desmatamento(caso91((c) => ((c.marcos.t0 = futuro), (c.marcos.t1 = "2028-03-01"))))],
  ["incêndio, acordo anterior ao fogo", () => { const c = incendio158(); c.datas.acordo = "2025-01-01"; return pecas.incendio(c); }],
  ["incêndio, d de 150%", () => { const c = incendio158(); c.estratos[0]!.d = 1.5; return pecas.incendio(c); }],
  ["incêndio, fogo no futuro", () => { const c = incendio158(); c.datas.fogo = futuro; c.datas.acordo = "2027-06-01"; return pecas.incendio(c); }],
  ["incêndio, T de zero ano com d maior que r", () => { const c = incendio158(); c.estratos[0]!.T = 0; return pecas.incendio(c); }],
  ["mineração, acordo anterior à lavra", () => { const c = mineracao158(); c.datas.acordo = "2024-01-01"; return pecas.mineracao(c); }],
  ["mineração, d de 150%", () => { const c = mineracao158(); c.linhas[0]!.d = 1.5; return pecas.mineracao(c); }],
  ["mineração, vegetação suprimida maior que a área", () => { const c = mineracao158(); c.componentes[0]!.vegetacaoSuprimidaHa = 9; return pecas.mineracao(c); }],
  ["mineração, início da lavra no futuro", () => { const c = mineracao158(); c.datas.inicioLavra = futuro; c.datas.acordo = "2027-06-01"; return pecas.mineracao(c); }],
  ["mineração, T de zero ano com d maior que r", () => { const c = mineracao158(); c.linhas[0]!.T = 0; return pecas.mineracao(c); }],
];

describe("1.5.11, itens A e E: peças com entrada incoerente", () => {
  it.each(casosRuins)("%s: Resumo e Proposta sem cifra, Ficha com o aviso, Memória disponível", (_n, montar) => {
    const s = montar();
    const b = bloqueioDasPecas(s.problemas)!;
    expect(b.mensagem.startsWith("Disponível depois de corrigir: ")).toBe(true);
    for (const d of s.fechadas) {
      expect(texto(d)).not.toMatch(/R\$|\d ha\b|tCO₂/);
      expect(texto(d)).toContain("Disponível depois de corrigir");
    }
    expect(JSON.stringify(s.ficha.blocos.slice(0, 3))).toContain("Cálculo incompleto");
    expect(s.memoria.blocos.length).toBeGreaterThan(10);
  });
  it("casos válidos seguem com as peças, sem aviso na ficha", () => {
    for (const s of [pecas.desmatamento(caso91()), pecas.incendio(incendio158()), pecas.mineracao(mineracao158())]) {
      expect(bloqueioDasPecas(s.problemas)).toBeNull();
      expect(texto(s.fechadas[0]!)).toMatch(/R\$/);
      expect(texto(s.ficha)).not.toContain("Cálculo incompleto");
    }
  });
  it("volume vendido maior que o extraído avisa, sem bloquear", () => {
    const c = mineracao158();
    c.volumes.movimentadoM3 = 5000;
    const s = pecas.mineracao(c);
    expect(s.problemas.find((x) => x.codigo === "volumes.vendidoMaior")?.nivel).toBe("aviso");
    expect(bloqueioDasPecas(s.problemas)).toBeNull();
  });
});

describe("1.5.11, item B: soma parcial", () => {
  const inc = aplicarReferenciasIncendio(exemploIncendioNT027(), T);
  inc.nexo = { ...inc.nexo, origem: "confirmada", fundamentacao: "Ponto de ignição na borda do imóvel (hipotético)." };
  const s = pecas.incendio(inc);
  it("incêndio com a recuperação pendente: soma das parcelas já apuradas, lista do que falta e nenhum R$ 0 em campo", () => {
    for (const d of [...s.fechadas, s.ficha]) {
      const t = texto(d);
      expect(t).not.toMatch(/esforço total/i);
      expect(t).toMatch(/soma das parcelas já apuradas/i);
      expect(t).toContain("Falta apurar: recuperação da área queimada, custos de combate e proveito econômico ilícito.");
      expect(t).toContain("a apurar");
      expect(t).not.toMatch(/R\$ 0 em campo|"R\$\s0",/);
    }
  });
  it("sem parcela pendente, o rótulo segue \"esforço total\"", () => {
    const v = pecas.mineracao(mineracao158());
    expect(texto(v.fechadas[1]!)).toContain("Esforço total");
    expect(texto(v.fechadas[1]!)).not.toContain("Falta apurar");
  });
});

describe("1.5.11, item D: fonte dos números", () => {
  const docs: [string, Documento][] = [
    ["incêndio, NT 027", pecas.incendio(aplicarReferenciasIncendio(exemploIncendioNT027(), T)).memoria],
    ["incêndio com residual", pecas.incendio(aplicarReferenciasIncendio(exemploIncendioResidual(), T)).memoria],
    ["incêndio 1.5.8", pecas.incendio(incendio158()).memoria],
    ["mineração, NT 028", pecas.mineracao(aplicarReferenciasMineracao(exemploMineracaoNT028(), T)).memoria],
    ["mineração com proveito", pecas.mineracao(aplicarReferenciasMineracao(exemploMineracaoComProveito(), T)).memoria],
    ["mineração 1.5.8", pecas.mineracao(mineracao158()).memoria],
    ["desmatamento 9.1", pecas.desmatamento(caso91()).memoria],
  ];
  it.each(docs)("%s: nenhum \"fonte não informada\", e o quadro citado existe", (_n, d) => {
    const t = texto(d);
    expect(t).not.toContain("fonte não informada");
    if (t.includes("resultado desta memória")) expect(tabelas(d).some((q) => (q.legenda ?? "").startsWith("Fórmula e conta de cada número"))).toBe(true);
  });
  it("na mineração, d, T e r herdam a fonte do bloco; entrada digitada sem fonte continua apontada", () => {
    const c = mineracao158();
    c.linhas[0]!.fonte = "";
    expect(texto(pecas.mineracao(c).memoria)).not.toContain("fonte não informada");
    expect(pecas.mineracao(c).problemas.some((x) => /informe a fonte de d, T e r/.test(x.mensagem))).toBe(false);
    const s = clone(c);
    s.componentes[0]!.fonte = "";
    expect(texto(pecas.mineracao(s).memoria)).toContain("fonte não informada");
  });
});
