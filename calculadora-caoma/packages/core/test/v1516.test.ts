/** Versão 1.5.16: peça gerada com cálculo incompleto não traz valor calculado, e os dados informados ficam. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as k from "../src/index";
import { T as T0 } from "./apoio-coerencia";

const T = { ...T0, series: { ...T0.series, hoje: "2026-12-22" } };
const META = { dataEmissao: "2026-12-22", versaoAplicativo: "1.5.16" };
const CASOS = JSON.parse(readFileSync(new URL("./bateria/casos.json", import.meta.url), "utf8").replace(/^\uFEFF/, "")) as Record<string, unknown>;

function pecas(id: string, mexer?: (c: any) => void) {
  const c0 = k.importarQualquer(JSON.stringify(CASOS[id])).caso as any;
  mexer?.(c0);
  if (c0.modulo !== "incendio" && c0.modulo !== "mineracao") {
    const c = c0.modo === "triagem" ? k.aplicarPadroesDasNotas(c0, T) : k.carregarAtualizacao(k.carregarQuadroA5(c0, T), c0.marcos.t0, T.series, c0.proveito.rendaPorHaAno.dataBase, undefined, c0.proveito.dataRealizacao);
    const calc = k.calcularCaso(c, { precoMinimoUSD: k.precoMinimoDaTabela(T) });
    const bloqueio = k.bloqueioDasPecas(calc.problemas, k.calcularExtrasDesmatamento(c, calc).problemas);
    return { c, bloqueio, docs: { memoria: k.gerarMemoria(c, calc, META), ficha: k.gerarFicha(c, calc, META, { sensibilidade: true }), resumo: k.gerarResumoReuniao(c, calc, META), clausulas: k.gerarClausulas(c, calc, META) } as Record<string, k.Documento> };
  }
  const inc = c0.modulo === "incendio";
  const c = (inc ? k.aplicarReferenciasIncendio(c0, T) : k.aplicarReferenciasMineracao(c0, T)) as any;
  const calc = (inc ? k.calcularIncendio(c) : k.calcularMineracao(c)) as any;
  const docs: Record<string, k.Documento> = { memoria: inc ? k.gerarMemoriaIncendio(c, calc, META, { coerencia: k.coerenciaIncendioSupressao(c, calc, T) }) : k.gerarMemoriaMineracao(c, calc, META), ficha: k.gerarFichaModulo(c, calc, META), resumo: k.gerarResumoReuniaoModulo(c, calc, META), proposta: k.gerarPropostaModulo(c, calc, META), quesitos: k.gerarQuesitos(c.modulo, c, META) };
  if (!inc) docs.comunicacao = k.gerarComunicacaoMineracao(c, calc, META);
  return { c, bloqueio: k.bloqueioDasPecas(calc.problemas), docs };
}
const texto = (d: k.Documento): string => d.blocos.flatMap((b) => (b.tipo === "lista" ? b.itens : b.tipo === "tabela" ? [b.legenda, ...b.linhas.map((l) => l.join(" | "))] : [b.texto])).join("\n");
/** Valores que podem ficar: os escritos no caso (parâmetros com fonte) e o custo de origem da Portaria citado na fonte. */
function permitidos(c: unknown): Set<string> {
  const s = new Set<string>(["0", "1.580,50"]);
  const anda = (x: unknown): void => {
    if (typeof x === "number") for (const d of [0, 2]) s.add(k.num(x, d));
    else if (typeof x === "string") for (const m of x.matchAll(/R\$ ?(\d(?:[\d.]*\d)?(?:,\d+)?)/g)) s.add(m[1]!);
    else if (x && typeof x === "object") Object.values(x).forEach(anda);
  };
  anda(c);
  for (const l of T.vtn.linhas as unknown[]) anda(l);
  return s;
}

const BLOQUEADOS = ["D21", "D23", "D28", "D29", "D30", "D31", "D32", "D33", "D34", "I11", "I13", "I17", "M16", "M17"];

describe("1.5.16: cálculo incompleto sem valor calculado nas peças", () => {
  it("os casos bloqueados da bateria são estes, e as peças dos demais não mudam", () => {
    expect(Object.keys(CASOS).filter((id) => pecas(id).bloqueio)).toEqual(BLOQUEADOS);
    const doc = pecas("D01").docs.memoria!;
    expect(k.reterValores(doc, null, {})).toBe(doc);
  });

  it.each(BLOQUEADOS)("%s: nenhuma cifra, área em hectares-ano, emissão nem conta em nenhuma peça", (id) => {
    const { c, docs } = pecas(id);
    const livres = permitidos(c);
    for (const [nome, d] of Object.entries(docs)) {
      const t = texto(d);
      const cifras = [...t.matchAll(/(?<!US|não vale )(?<!U)R\$ ?[−-]?(\d(?:[\d.]*\d)?(?:,\d+)?)/g)].map((m) => m[1]!).filter((v) => !livres.has(v));
      expect(cifras, `${id} ${nome}`).toEqual([]);
      expect(t.match(/(?<!24,59 )(?<!\d)(?!24,59)\d[\d.]*,\d+ (?:ha-ano|hectares-ano|toneladas)/g), `${id} ${nome}`).toBeNull();
      expect(t, `${id} ${nome}`).not.toMatch(/quantificada: (?!a apurar)|toneladas-ano|÷ \(|\d \+ \d|undefined|null|NaN/);
    }
  });

  it.each(BLOQUEADOS)("%s: memória e ficha avisam que o cálculo está incompleto; as demais peças seguem retidas", (id) => {
    const { docs } = pecas(id);
    for (const n of ["memoria", "ficha", "comunicacao"]) if (docs[n]) expect(texto(docs[n]!)).toContain("os valores calculados saem como “a apurar” até a correção");
    for (const n of ["resumo", "clausulas", "proposta"]) if (docs[n]) expect(texto(docs[n]!)).not.toMatch(/(?<!US)\$ ?\d(?!,00, abaixo)/);
  });

  it.each(Object.keys(CASOS).filter((x) => !BLOQUEADOS.includes(x)))("%s com o acordo antes do evento: as peças também saem sem valor calculado", (id) => {
    const antes = (d: string): string => `${Number(d.slice(0, 4)) - 1}${d.slice(4)}`;
    const { c, docs, bloqueio } = pecas(id, (x) => {
      if (x.marcos) x.marcos.t1 = antes(x.marcos.t0);
      else x.datas.acordo = antes(x.datas.fogo ?? x.datas.inicioLavra);
    });
    expect(bloqueio).not.toBeNull();
    const livres = permitidos(c);
    for (const [nome, d] of Object.entries(docs)) {
      const t = texto(d);
      expect([...t.matchAll(/(?<!US|não vale )(?<!U)R\$ ?[−-]?(\d(?:[\d.]*\d)?(?:,\d+)?)/g)].map((m) => m[1]!).filter((v) => !livres.has(v)), `${id} ${nome}`).toEqual([]);
      expect(t.match(/(?<!\d)(?!24,59|20,25)\d[\d.]*,\d+ (?:ha-ano|hectares-ano|toneladas)/g), `${id} ${nome}`).toBeNull();
      expect(t, `${id} ${nome}`).not.toMatch(/quantificada: (?!a apurar)|toneladas-ano|÷ \(|\d \+ \d|undefined|null|NaN/);
    }
  });

  it("D34: a ficha troca R$ 8.756 por a apurar; a área informada fica na memória", () => {
    const { docs } = pecas("D34");
    expect(texto(docs.ficha!)).not.toContain("8.756");
    expect(texto(docs.ficha!)).toContain("Desembolso em dinheiro, com o dano moral coletivo, referência a arbitrar | a apurar");
    expect(texto(docs.memoria!)).toContain("−10,00 ha");
  });

  it("dados informados ficam: identificação, estrato, volume, rito e atribuição", () => {
    const i = texto(pecas("I11").docs.memoria!);
    expect(i).toContain("40,00 ha queimados");
    expect(i).toContain("40 | 0 | 60,0% | 0 | 3 | 0,0%");
    expect(i).toContain("d = 60,0%");
    expect(i).toContain("O fogo atingiu vereda? | sim");
    const m = pecas("M16").docs;
    expect(texto(m.comunicacao!)).toContain("vendido 6.000 m³");
    expect(texto(m.comunicacao!)).toContain("Proveito apurado na reparação ambiental: a apurar.");
    expect(texto(pecas("D21").docs.memoria!)).toContain("Araguaína; uso atual: pastagem");
  });

  it("corrigida a entrada, os valores voltam", () => {
    const { docs, bloqueio } = pecas("D34", (c) => {
      c.area.hectares = Math.abs(c.area.hectares);
      for (const a of ["areaAppHa", "areaReservaLegalHa", "areaSemAutorizacaoHa"]) if (c.rito[a] !== null) c.rito[a] = Math.abs(c.rito[a]);
      if (c.compensacao.areaProjetoHa) c.compensacao.areaProjetoHa = Math.abs(c.compensacao.areaProjetoHa);
    });
    expect(bloqueio).toBeNull();
    expect(texto(docs.ficha!)).toMatch(/Desembolso em dinheiro[^\n]*\| R\$ \d/);
  });
});

describe("1.5.16: total em destaque na tela da proposta", () => {
  it("sem arbitramento, o destaque é o desembolso da memória e do resumo; arbitrado ou afastado, há um só total", () => {
    let comReferencia = 0;
    for (const id of Object.keys(CASOS).filter((x) => x.startsWith("D"))) {
      const { c, bloqueio } = pecas(id);
      if (bloqueio) continue;
      const calc = k.calcularCaso(c as k.Caso, { precoMinimoUSD: k.precoMinimoDaTabela(T) });
      const ex = k.calcularExtrasDesmatamento(c as k.Caso, calc);
      const tela = k.dadosReuniao(c as k.Caso, calc, ex, false);
      const pdf = k.dadosReuniao(c as k.Caso, calc, ex, true);
      expect(pdf.pagar.antesDmc, id).toBeUndefined();
      if (tela.dmc.origem !== "referencia") {
        expect(tela.pagar.antesDmc, id).toBeUndefined();
        expect(tela.pagar.total?.valor, id).toBe(pdf.pagar.total?.valor);
        continue;
      }
      comReferencia += 1;
      expect(tela.pagar.antesDmc?.valor, id).toBe(pdf.pagar.total?.valor);
      expect(tela.pagar.total!.valor, id).toBeCloseTo(tela.pagar.antesDmc!.valor + tela.dmc.valor!.valor, 6);
    }
    expect(comReferencia).toBeGreaterThan(5);
  });
});
