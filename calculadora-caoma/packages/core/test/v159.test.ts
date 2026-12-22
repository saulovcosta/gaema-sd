/**
 * Versão 1.5.9: juros da parte da compensação paga em dinheiro que corresponde à perda passada (NT 026/2026, seção 5.5:
 * "Para a conta, a perda passada reparte-se pelos hectares-ano de cada ano, e os juros de cada parcela anual contam do
 * meio do ano a que ela se refere [...]"). Os números esperados são os da versão publicada 1797629574-8903, conferidos
 * no navegador com os mesmos casos (memória em PDF igual, salvo a citação por módulo da nota do quadro).
 * Versão 1.5.14: esses números valem na conta simples, sem proteção permanente; na régua única, a fração é
 * V × P0 ÷ S, e os esperados vêm de conta feita à parte em Python (P0 ÷ 24,5948 × R$ 1.907,65).
 */
import { describe, expect, it } from "vitest";
import {
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  calcularCaso,
  calcularIncendio,
  calcularMineracao,
  aplicarPadroesDasNotas,
  carregarAtualizacao,
  carregarQuadroA5,
  type Caso,
  exemploIncendioNT027,
  exemploMineracaoNT028,
  exemploSupressao91,
  gerarMemoria,
  gerarMemoriaIncendio,
  gerarMemoriaMineracao,
  importarQualquer,
  precoMinimoDaTabela,
  type LinhaAtualizacao,
} from "../src/index";
import { T } from "./apoio-coerencia";
import { incendio158, mineracao158 } from "./apoio-modulos";

const PP = "Compensação paga em dinheiro: parte da perda anterior ao acordo";
const linhasDe = (cens: { atualizacao?: { linhas: LinhaAtualizacao[] } | null }[]): LinhaAtualizacao[] => cens.flatMap((c) => c.atualizacao?.linhas ?? []);
const perdaPassadaDe = (cens: { atualizacao?: { linhas: LinhaAtualizacao[] } | null }[]) => linhasDe(cens).filter((l) => l.parcela === PP);
/** Peso do primeiro ano, recuperado da média de dois anos: J = w1 j1 + (1 − w1) j2. */
const pesoPrimeiro = (J: number, j1: number, j2: number) => (J - j2) / (j1 - j2);

/** O caso como a tela o prepara ao abrir (apps/web/src/App.tsx, `preparar`). */
const preparar = (c: Caso): Caso =>
  c.modo === "triagem" ? aplicarPadroesDasNotas(c, T) : carregarAtualizacao(carregarQuadroA5(c, T), c.marcos.t0, T.series, c.proveito.rendaPorHaAno.dataBase, undefined, c.proveito.dataRealizacao);
const supressao91Dinheiro = (): Caso => {
  const c = exemploSupressao91();
  c.compensacao.forma = "dinheiro";
  return preparar(c);
};

function incendio40(): ReturnType<typeof incendio158> {
  const c = incendio158();
  c.datas.fogo = "2025-09-15";
  return aplicarReferenciasIncendio(c, T);
}

describe("1.5.9: juros da perda passada na compensação paga em dinheiro", () => {
  it("incêndio de 40 ha (fogo em 15/09/2025, acordo em 18/12/2026): R$ 1.850,29 (R$ 2.247,28 na conta simples), 5,1404%, meios em 16/03 e 01/11/2026, pesos 20,00 e 3,86", () => {
    const c = incendio40();
    const anos = c.atualizacao!.jurosAno!;
    expect(anos.map((x) => x.meio)).toEqual(["2026-03-16", "2026-11-01"]);
    expect(anos[0]!.juros!).toBeCloseTo(5.986831, 5);
    expect(anos[1]!.juros!).toBeCloseTo(0.749583, 5);
    const r = calcularIncendio(c);
    const ls = perdaPassadaDe(r.cenarios);
    expect(ls.length).toBeGreaterThan(0);
    for (const l of ls) {
      expect(Math.abs(l.valor - 1850.29)).toBeLessThanOrEqual(0.01);
      expect(l.jurosPercentual).toBeCloseTo(5.140438, 6);
      expect(l.fatorIpca).toBe(1);
      expect(l.jurosDesdeTexto).toBe("meio de cada ano da perda");
      expect(l.fontes).toContain("23,86 ÷ 36,23 hectares-ano");
      // Pesos: 20,00 hectares-ano no primeiro ano e 3,86 no segundo.
      expect(pesoPrimeiro(l.jurosPercentual, anos[0]!.juros!, anos[1]!.juros!)).toBeCloseTo(20 / 23.86, 3);
    }
    const simples = incendio40();
    simples.compensacao.permanencia = "trinta_anos";
    const ss = perdaPassadaDe(calcularIncendio(simples).cenarios);
    expect(ss.length).toBeGreaterThan(0);
    for (const l of ss) {
      expect(Math.abs(l.valor - 2247.28)).toBeLessThanOrEqual(0.01);
      expect(l.jurosPercentual).toBeCloseTo(5.140438, 6);
      expect(l.fontes).toContain("23,86 ÷ 36,00 hectares-ano");
    }
    // Só na forma em que a compensação é paga em dinheiro.
    for (const cen of r.cenarios) expect(perdaPassadaDe([cen]).length > 0).toBe(cen.id === "tudo_dinheiro");
  });

  it("incêndio com intervalos (fogo em 20/08/2024): pesos pela perda acumulada dos intervalos; R$ 3.811,68 (R$ 4.629,51 na conta simples) a 10,3355%", () => {
    const c = incendio158();
    c.datas.fogo = "2024-08-20";
    c.estratos[0]!.esperaAnos = 1.5;
    c.estratos[0]!.intervalos = [
      { anos: 1, deficitMedio: 0.6, fonte: "x" },
      { anos: 0.5, deficitMedio: 0.4, fonte: "x" },
    ];
    const ci = aplicarReferenciasIncendio(c, T);
    for (const [permanencia, valor] of [["permanente", 3811.68], ["trinta_anos", 4629.51]] as const) {
      ci.compensacao.permanencia = permanencia;
      const ls = perdaPassadaDe(calcularIncendio(ci).cenarios);
      expect(ls.length).toBeGreaterThan(0);
      for (const l of ls) {
        expect(Math.abs(l.valor - valor)).toBeLessThanOrEqual(0.01);
        expect(l.jurosPercentual).toBeCloseTo(10.3355, 4);
      }
    }
  });

  it("mineração: lavra desde 01/03/2024, sem proveito (R$ 325,76 a 12,1929%) e lavra desde 10/05/2023 com compensação em dinheiro (R$ 419,80 a 14,5862%); na conta simples, R$ 395,66 e R$ 509,87", () => {
    for (const [permanencia, v1, v2] of [["permanente", 325.76, 419.8], ["trinta_anos", 395.66, 509.87]] as const) {
    const m1 = mineracao158({ semProveito: true });
    m1.compensacao.permanencia = permanencia;
    m1.datas.inicioLavra = "2024-03-01";
    const l1 = perdaPassadaDe(calcularMineracao(aplicarReferenciasMineracao(m1, T)).cenarios);
    expect(l1.length).toBeGreaterThan(0);
    for (const l of l1) {
      expect(Math.abs(l.valor - v1)).toBeLessThanOrEqual(0.01);
      expect(l.jurosPercentual).toBeCloseTo(12.1929, 4);
    }
    const m2 = mineracao158();
    m2.compensacao.permanencia = permanencia;
    m2.datas.inicioLavra = "2023-05-10";
    m2.compensacao.forma = "dinheiro";
    const l2 = perdaPassadaDe(calcularMineracao(aplicarReferenciasMineracao(m2, T)).cenarios);
    expect(l2.length).toBeGreaterThan(0);
    for (const l of l2) {
      expect(Math.abs(l.valor - v2)).toBeLessThanOrEqual(0.01);
      expect(l.jurosPercentual).toBeCloseTo(14.5862, 4);
    }
    }
  });

  it("desmatamento 9.1 com compensação em dinheiro: três anos com 10, 10 e 10 hectares-ano (média simples); 13,2882% sobre R$ 2.303,64, parte da perda passada sem a ponderação de 3% ao ano (1.5.11)", () => {
    const c = supressao91Dinheiro();
    const anos = c.atualizacao!.jurosAno!;
    expect(anos.length).toBe(3);
    const media = anos.reduce((s, x) => s + x.juros!, 0) / 3;
    const calc = calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(T) });
    const ls = perdaPassadaDe(calc.cenarios!.lista);
    expect(ls.length).toBeGreaterThan(0);
    for (const l of ls) {
      expect(Math.abs(l.valor - 2303.64)).toBeLessThanOrEqual(0.01);
      expect(l.jurosPercentual).toBeCloseTo(13.2882, 4);
      expect(l.jurosPercentual).toBeCloseTo(media, 5);
    }
  });

  it("desmatamento com compensação em dinheiro e isolamento antes do acordo: a linha continua a contar do evento ao acordo", () => {
    const c = supressao91Dinheiro();
    const base = perdaPassadaDe(calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(T) }).cenarios!.lista);
    const d = exemploSupressao91();
    d.compensacao.forma = "dinheiro";
    d.pacote.isolamento = { data: "2025-06-30", naoIsolada: false, prova: "imagem datada hipotética", inicioRecuperacao: { resposta: "sim", evidencia: "vistoria hipotética" } };
    const dd = preparar(d);
    const outra = perdaPassadaDe(calcularCaso(dd, { precoMinimoUSD: precoMinimoDaTabela(T) }).cenarios!.lista);
    expect(outra.length).toBe(base.length);
    for (const l of outra) {
      expect(l.valor).toBeGreaterThan(0);
      expect(l.jurosDesdeTexto).toBe("meio de cada ano da perda");
      expect(dd.atualizacao!.jurosAno!.length).toBe(3);
    }
  });

  it("exemplos das NT sem compensação em dinheiro ficam sem a linha nova", () => {
    const c = preparar(exemploSupressao91());
    expect(perdaPassadaDe(calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(T) }).cenarios!.lista)).toEqual([]);
    const i = aplicarReferenciasIncendio(exemploIncendioNT027(), T);
    const ri = calcularIncendio(i);
    for (const cen of ri.cenarios.filter((x) => x.id !== "tudo_dinheiro")) expect(perdaPassadaDe([cen])).toEqual([]);
    const m = aplicarReferenciasMineracao(exemploMineracaoNT028(), T);
    const rm = calcularMineracao(m);
    expect(rm.cenarios.length).toBeGreaterThan(0);
  });

  it("memórias: coluna \"Juros desde\" com \"meio de cada ano da perda\"; incêndio e mineração não citam a NT 026", () => {
    const c = incendio40();
    const ti = JSON.stringify(gerarMemoriaIncendio(c, calcularIncendio(c), { dataEmissao: "2026-12-18", versaoAplicativo: "teste" }).blocos);
    expect(ti).toContain(PP);
    expect(ti).toContain("meio de cada ano da perda");
    expect(ti).not.toContain("NT 026");
    const m = mineracao158({ semProveito: true });
    m.datas.inicioLavra = "2024-03-01";
    const mm = aplicarReferenciasMineracao(m, T);
    const tm = JSON.stringify(gerarMemoriaMineracao(mm, calcularMineracao(mm), { dataEmissao: "2026-12-18", versaoAplicativo: "teste" }).blocos);
    expect(tm).toContain(PP);
    expect(tm).not.toContain("NT 026");
    const d = supressao91Dinheiro();
    const td = JSON.stringify(gerarMemoria(d, calcularCaso(d, { precoMinimoUSD: precoMinimoDaTabela(T) }), { dataEmissao: "2026-12-18", versaoAplicativo: "teste" }).blocos);
    expect(td).toContain("NT 026/2026, seção 5.5");
  });

  it("importação: os campos derivados da atualização (jurosAno e afins) não geram aviso de campo desconhecido", () => {
    const c = incendio40();
    expect(c.atualizacao!.jurosAno!.length).toBe(2);
    const r = importarQualquer(JSON.stringify({ aplicativo: "calculadora-caoma-dano-ambiental", schemaVersion: c.schemaVersion, caso: c }));
    expect(r.caso.modulo).toBe("incendio");
    const avisos = JSON.stringify(r.avisos);
    expect(avisos).not.toContain("jurosAno");
    expect(avisos).not.toContain("Campo desconhecido");
  });
});
