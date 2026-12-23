/**
 * Bateria permanente (versão 1.5.14): os 71 casos simulados, com dados hipotéticos, lidos do arquivo do caso.
 * Os esperados do incêndio e da mineração vêm de `bateria/esperados.py`, conta escrita fora do motor. Os do
 * desmatamento vêm da tela da 1.5.13, com as mudanças pedidas na 1.5.14 (`bateria/mudancas-1514.json`).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as k from "../src/index";
import { divergencias, T as T0 } from "./apoio-coerencia";
import { divergenciasModulo } from "./apoio-cinco-saidas";

type Forma = [number, number, number];
interface Esperado { origem: string; calcula: boolean; bloqueia?: boolean; formas: Forma[]; compensacaoHa?: number; compensacao?: number; clima?: number }
const ler = (n: string): string => readFileSync(new URL(`./bateria/${n}`, import.meta.url), "utf8").replace(/^\uFEFF/, "");
const CASOS = JSON.parse(ler("casos.json")) as Record<string, unknown>;
const ESPERADOS = JSON.parse(ler("esperados.json")) as Record<string, Esperado>;
const T = { ...T0, series: { ...T0.series, hoje: "2026-12-22" } };
const META = { dataEmissao: "2026-12-22", versaoAplicativo: "1.5.14" };
const txt = (d: k.Documento): string => JSON.stringify(d.blocos);
const ids = (l: string): string[] => Object.keys(CASOS).filter((x) => x.startsWith(l));
const formas = (a: { pecunia: number; campo: number; esforco: number }[] | undefined): number[][] => (a ?? []).map((x) => [x.pecunia, x.campo, x.esforco]);
const perto = (a: number[][], b: number[][]): void => {
  expect(a.length).toBe(b.length);
  a.forEach((l, i) => l.forEach((v, j) => expect(Math.abs(v - b[i]![j]!), `forma ${i + 1}, coluna ${j + 1}: ${v} × ${b[i]![j]}`).toBeLessThanOrEqual(1)));
};

function desmatamento(id: string) {
  const c0 = k.importarQualquer(JSON.stringify(CASOS[id])).caso as k.Caso;
  const c = c0.modo === "triagem" ? k.aplicarPadroesDasNotas(c0, T) : k.carregarAtualizacao(k.carregarQuadroA5(c0, T), c0.marcos.t0, T.series, c0.proveito.rendaPorHaAno.dataBase, undefined, c0.proveito.dataRealizacao);
  const calc = k.calcularCaso(c, { precoMinimoUSD: k.precoMinimoDaTabela(T) });
  const ex = k.calcularExtrasDesmatamento(c, calc);
  return { c, calc, ex, bloqueio: k.bloqueioDasPecas(calc.problemas, ex.problemas), r: k.dadosReuniao(c, calc, ex, false) };
}
function modulo(id: string, mexer?: (c: k.CasoIncendio | k.CasoMineracao) => void) {
  const c0 = k.importarQualquer(JSON.stringify(CASOS[id])).caso as k.CasoIncendio | k.CasoMineracao;
  mexer?.(c0);
  const c = c0.modulo === "incendio" ? k.aplicarReferenciasIncendio(c0, T) : k.aplicarReferenciasMineracao(c0, T);
  const calc = c.modulo === "incendio" ? k.calcularIncendio(c) : k.calcularMineracao(c);
  return { c, calc, r: k.dadosReuniaoModulo(c, calc), bloqueio: k.bloqueioDasPecas(calc.problemas) };
}

/** Mineração: quanto o proveito cresce sem o desconto do custo operacional (versão 1.5.18), pelos dados do arquivo da bateria. */
function custoQueSaiaDoProveito(id: string): number {
  const c = (CASOS[id] as { caso: { modulo?: string; volumes?: { vendidoM3: number | null }; proveito?: { estado: string; precoPorM3: { valor: number | null }; custoPorM3?: { valor: number | null }; pagamentosFederais: { valor: number | null; tipo: string; identidadeReconhecida: boolean; decisao: string; situacao: string }[] } } }).caso;
  if (c.modulo !== "mineracao" || c.proveito?.estado !== "comprovado") return 0;
  const vol = c.volumes?.vendidoM3 ?? 0;
  const preco = c.proveito.precoPorM3.valor ?? 0;
  const custo = c.proveito.custoPorM3?.valor ?? 0;
  const restituido = c.proveito.pagamentosFederais.filter((f) => f.identidadeReconhecida && f.tipo === "restituicao" && f.decisao && f.situacao === "recolhido").reduce((s, f) => s + (f.valor ?? 0), 0);
  const exigivel = (bruto: number): number => bruto - Math.min(bruto, restituido);
  return exigivel(vol * preco) - exigivel(vol * (preco - custo));
}

describe("Bateria de casos simulados", () => {
  it("tem os 71 casos, cada um com o esperado", () => {
    expect(Object.keys(CASOS)).toHaveLength(71);
    expect(Object.keys(ESPERADOS).sort()).toEqual(Object.keys(CASOS).sort());
  });

  it.each(ids("D"))("%s: formas de cumprir e coerência das saídas", (id) => {
    const e = ESPERADOS[id]!;
    const x = desmatamento(id);
    if (e.bloqueia || !e.calcula) expect(x.bloqueio, "as peças ficam retidas").not.toBeNull();
    if (!e.calcula) return;
    perto(formas(x.r.alternativas), e.formas);
    if (e.bloqueia) return;
    expect(x.bloqueio).toBeNull();
    expect(divergencias(x.c)).toEqual([]);
    const falta = x.ex.pacote.clima.aApurar;
    // Faixas 2 e 3 em espécie: sem o parecer sobre a fixação, o clima sai "a apurar" nas quatro peças, nunca R$ 0.
    expect(falta !== null).toBe(x.ex.rito.faixa > 1);
    if (!falta) return;
    for (const d of [k.gerarMemoria(x.c, x.calc, META), k.gerarClausulas(x.c, x.calc, META), k.gerarResumoReuniao(x.c, x.calc, META), k.gerarFicha(x.c, x.calc, META)]) {
      const t = txt(d);
      expect(t, d.titulo).toMatch(/a apurar/i);
      expect(t, d.titulo).toContain(k.reais(falta.valor));
      expect(t.replace(/excedente de R\$ 0|Parcela sem prova não vale R\$ 0/g, ""), d.titulo).not.toMatch(/R\$ 0(?![\d.,])/);
    }
  });

  it.each([...ids("I"), ...ids("M")])("%s: compensação, formas de cumprir e coerência das saídas", (id) => {
    const e = ESPERADOS[id]!;
    const x = modulo(id);
    if (!e.calcula) {
      expect(x.calc.compensacao?.areaTotal ?? null).toBeNull();
      return;
    }
    expect(x.calc.compensacao?.areaTotal.valor ?? 0).toBeCloseTo(e.compensacaoHa!, 4);
    expect(Math.abs((x.calc.compensacao?.custo?.valor ?? 0) - e.compensacao!)).toBeLessThanOrEqual(1);
    if (x.r.alternativas) perto(formas(x.r.alternativas), e.formas);
    else expect(Math.abs((x.r.pagar.total?.valor ?? 0) - e.formas[0]![0])).toBeLessThanOrEqual(1);
    if (!x.bloqueio && k.bloqueioParaResponsavel(x.calc)) {
      // 1.5.17: sem nexo, o resumo sai bloqueado. Os números seguem conferidos nas cinco saídas com um nexo hipotético.
      expect(txt(k.gerarResumoReuniaoModulo(x.c, x.calc, META))).not.toMatch(/R\$ \d/);
      (x.c as k.CasoIncendio).nexo = { ...(x.c as k.CasoIncendio).nexo, origem: "confirmada", fundamentacao: "Hipotético, só para o teste." };
    }
    if (!x.bloqueio) expect(divergenciasModulo(x.c)).toEqual([]);
  });

  it("sem proteção permanente, a compensação volta aos valores da 1.5.13", () => {
    const linhas = ler("tela-1513.csv").trim().split("\n").slice(1).map((l) => l.split(";"));
    const n = (t: string): number => Number(t.replace(/[R$.\s]/g, ""));
    let conferidos = 0;
    for (const l of linhas) {
      // A I11 saiu na bateria com as colunas deslocadas pela linha do dano moral coletivo afastado.
      if (!/^[IM]/.test(l[0]!) || l[0] === "I11" || !l[7]) continue;
      const x = modulo(l[0]!, (c) => void (c.compensacao.permanencia = "trinta_anos"));
      // 1.5.18 (NT 028/2026, seção 3.7): o proveito da mineração é a receita da venda. A tela da 1.5.13 descontava o custo
      // operacional, e a diferença, refeita aqui pelos dados do arquivo, entra no dinheiro e na soma das duas formas.
      const mais = custoQueSaiaDoProveito(l[0]!);
      perto(formas(x.r.alternativas), [[l[7], l[8], l[9]], [l[10], l[11], l[12]]].map((f) => f.map((t, j) => n(t!) + (j === 1 ? 0 : mais))));
      conferidos += 1;
    }
    expect(conferidos).toBeGreaterThanOrEqual(27);
  });
});
