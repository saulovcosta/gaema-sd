/**
 * Régua única da 1.5.14: 150 casos sorteados por módulo, com dados hipotéticos. Em cada um, a área de compensação do
 * incêndio e da mineração é refeita por fórmulas escritas aqui, as cinco saídas trazem os mesmos números e a
 * compensação em dinheiro, já com os juros, nunca fica abaixo do custo do projeto em espécie.
 */
import { describe, expect, it } from "vitest";
import * as k from "../src/index";
import { divergencias, casoExpresso, T as T0 } from "./apoio-coerencia";
import { divergenciasModulo } from "./apoio-cinco-saidas";
import { incendio158, mineracao158 } from "./apoio-modulos";

const T = { ...T0, series: { ...T0.series, hoje: "2026-12-22" } };
const Q = 1.03;
const sorteador = (semente: number) => {
  let s = semente;
  const rnd = (): number => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { rnd, inteiro: (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1)), um: <X,>(a: readonly X[]): X => a[Math.floor(rnd() * a.length)]! };
};
const dataSorteada = (inteiro: (a: number, b: number) => number, a: number, b: number): string =>
  `${inteiro(a, b)}-${String(inteiro(1, 12)).padStart(2, "0")}-${String(inteiro(1, 28)).padStart(2, "0")}`;
const DIA = 86_400_000;
/** Anos cheios de aniversário a aniversário, com a última fração em dias. */
function anos(a: string, b: string): number {
  const [y, m, d] = a.split("-").map(Number) as [number, number, number];
  const fim = Date.parse(b);
  const ani = (n: number): number => Date.UTC(y + n, m - 1, d);
  let n = Number(b.slice(0, 4)) - y;
  if (ani(n) > fim) n -= 1;
  return n + (fim - ani(n)) / DIA / ((ani(n + 1) - ani(n)) / DIA);
}
/** Soma de 1 hectare perdido por ano, do ano n em diante, trazida ao acordo. */
function perpetua(n: number): number {
  const c = Math.ceil(n - 1e-9);
  return (c - n > 1e-9 ? (c - n) * Q ** -((c + n) / 2) : 0) + Q ** -(c + 0.5) / (1 - 1 / Q);
}
let GANHO = (0.9 * Q ** -15.5) / (1 - 1 / Q);
for (let j = 1; j <= 15; j += 1) GANHO += ((0.9 * (j - 0.5)) / 15) * Q ** -(j - 0.5);
/** Perda de A hectares, ponderada a 3% ao ano: passada, futura e residual. */
function ponderada(A: number, d: number, r: number, espera: number, tR: number, ta: number): number {
  const fim = espera + tR;
  const area = (x: number): number => (x <= espera ? A * d * x : A * (d * espera + d * (x - espera) - ((d - r) * (x - espera) ** 2) / (2 * tR)));
  const soma = (de: number, ate: number): number => {
    let t = 0;
    for (let a = de; a < ate - 1e-9; a += 1) {
      const b = Math.min(ate, a + 1);
      t += (area(b) - area(a)) * Q ** (ta - (a + b) / 2);
    }
    return t;
  };
  let res = 0;
  if (r > 0) {
    if (fim >= ta) res = perpetua(fim - ta);
    else {
      res = perpetua(0);
      for (let a = fim; a < ta - 1e-9; ) { const b = Math.min(ta, Math.floor(a + 1 + 1e-9)); res += (b - a) * Q ** (ta - (a + b) / 2); a = b; }
    }
  }
  return soma(0, Math.min(ta, fim)) + (fim > ta ? soma(ta, fim) : 0) + A * r * res;
}
interface LinhaLida { parcela: string; valor: number; total: number }
/** Compensação em dinheiro com os juros, menos o custo do projeto. Nulo quando não há linha da perda passada. */
function sobraDoDinheiro(linhas: LinhaLida[]): number | null {
  const pp = linhas.find((l) => l.parcela === k.PARCELA_PERDA_PASSADA);
  if (!pp) return null;
  const po = linhas.find((l) => l.parcela === k.PARCELA_PONDERACAO);
  return pp.total + (po?.total ?? 0) - pp.valor - (po?.valor ?? 0);
}

describe("150 casos sorteados por módulo", () => {
  it("desmatamento", () => {
    const { rnd, inteiro, um } = sorteador(26_14);
    let comLinha = 0;
    for (let i = 0; i < 150; i += 1) {
      const t0 = dataSorteada(inteiro, 2012, 2025);
      const isol = `${Math.min(2026, Number(t0.slice(0, 4)) + inteiro(0, 5))}${t0.slice(4)}`;
      let c = casoExpresso({ id: `s${i}`, ha: Math.round((0.5 + rnd() * 60) * 100) / 100, t0, t1: "2026-12-18", isolamento: rnd() < 0.5 && isol < "2026-12-18" ? isol : null, inicio: um(["sim", "nao", "nao_apurado"] as const), col: um([10, 15, 25] as const), fito: um(["cerrado_denso_tipico_ralo", "mata_ciliar_galeria"]) });
      c.compensacao.forma = um(["especie", "dinheiro"] as const);
      c = k.aplicarPadroesDasNotas(c, T);
      const calc = k.calcularCaso(c);
      const ex = k.calcularExtrasDesmatamento(c, calc);
      const rotulo = `${i}: ${c.area.hectares} ha, ${t0}, ${c.compensacao.forma}`;
      if (k.bloqueioDasPecas(calc.problemas, ex.problemas)) continue;
      expect(divergencias(c), rotulo).toEqual([]);
      for (const x of calc.cenarios?.lista ?? []) {
        const s = sobraDoDinheiro(x.atualizacao?.linhas ?? []);
        if (s === null) continue;
        comLinha += 1;
        expect(s, rotulo).toBeGreaterThanOrEqual(-0.02);
      }
    }
    expect(comLinha).toBeGreaterThan(100);
  }, 60_000);

  it("incêndio", () => {
    const { rnd, inteiro, um } = sorteador(27_14);
    let comLinha = 0;
    for (let i = 0; i < 150; i += 1) {
      const c0 = incendio158();
      c0.datas.fogo = dataSorteada(inteiro, 2014, 2026) > "2026-12-10" ? "2026-06-10" : dataSorteada(inteiro, 2014, 2025);
      const e = c0.estratos[0]!;
      e.areaHa = Math.round((1 + rnd() * 900) * 100) / 100;
      c0.rito.areaCumulativaHa = e.areaHa;
      e.d = inteiro(10, 100) / 100;
      e.r = rnd() < 0.5 ? 0 : Math.round(e.d * rnd() * 40) / 100;
      e.T = inteiro(1, 25);
      e.esperaAnos = um([0, 0, 1, 2]);
      c0.compensacao.forma = um(["especie", "dinheiro"] as const);
      const c = k.aplicarReferenciasIncendio(c0, T);
      const r = k.calcularIncendio(c);
      const rotulo = `${i}: ${e.areaHa} ha, d ${e.d}, r ${e.r}, T ${e.T}, D ${e.esperaAnos}, fogo ${c.datas.fogo}`;
      expect(r.problemas.filter((x) => x.nivel === "erro"), rotulo).toEqual([]);
      const S = ponderada(e.areaHa, e.d, e.r, e.esperaAnos, e.T, anos(c.datas.fogo!, c.datas.acordo!));
      expect(r.compensacao!.areaTotal.valor, rotulo).toBeCloseTo(S / GANHO, 4);
      expect(divergenciasModulo(c), rotulo).toEqual([]);
      const s = sobraDoDinheiro(r.cenarios!.find((x) => x.id === "tudo_dinheiro")!.atualizacao?.linhas ?? []);
      expect(s, rotulo).not.toBeNull();
      expect(s!, rotulo).toBeGreaterThanOrEqual(-0.02);
      comLinha += 1;
    }
    expect(comLinha).toBe(150);
  }, 60_000);

  it("mineração", () => {
    const { rnd, inteiro, um } = sorteador(28_14);
    for (let i = 0; i < 150; i += 1) {
      const c0 = mineracao158({ semProveito: rnd() < 0.5 });
      c0.datas.inicioLavra = dataSorteada(inteiro, 2014, 2025);
      const A = Math.round((0.1 + rnd() * 1.8) * 100) / 100;
      Object.assign(c0.componentes[0]!, { areaHa: A, vegetacaoSuprimidaHa: A });
      const l = c0.linhas[0]!;
      Object.assign(l, { d: 1, T: inteiro(2, 30), r: um([0, 0.1, 0.25, 0.5]) });
      c0.reconformacao.DAnos = um([0, 0.5, 1, 2]);
      c0.compensacao.forma = um(["especie", "dinheiro"] as const);
      const c = k.aplicarReferenciasMineracao(c0, T);
      const r = k.calcularMineracao(c);
      const rotulo = `${i}: ${A} ha, r ${l.r}, T ${l.T}, D ${c.reconformacao.DAnos}, lavra ${c.datas.inicioLavra}`;
      expect(r.problemas.filter((x) => x.nivel === "erro"), rotulo).toEqual([]);
      const ta = anos(c.datas.inicioLavra!, c.datas.acordo!);
      expect(r.compensacao!.areaTotal.valor, rotulo).toBeCloseTo(ponderada(A, 1, l.r!, ta + c.reconformacao.DAnos!, l.T!, ta) / GANHO, 4);
      expect(divergenciasModulo(c), rotulo).toEqual([]);
      const s = sobraDoDinheiro(r.cenarios!.find((x) => x.id === "tudo_dinheiro")!.atualizacao?.linhas ?? []);
      expect(s, rotulo).not.toBeNull();
      expect(s!, rotulo).toBeGreaterThanOrEqual(-0.02);
    }
  }, 60_000);
});

describe("prazo com erro de digitação", () => {
  it("999.999.999 anos é recusado sem travar, no incêndio e na mineração", () => {
    const i1 = incendio158();
    i1.estratos[0]!.T = 999_999_999;
    const i2 = incendio158();
    i2.estratos[0]!.esperaAnos = 999_999_999;
    for (const c of [i1, i2]) expect(k.calcularIncendio(k.aplicarReferenciasIncendio(c, T)).problemas.some((p) => p.codigo.endsWith(".prazoDigitado"))).toBe(true);
    const m1 = mineracao158();
    m1.linhas[0]!.T = 999_999_999;
    const m2 = mineracao158();
    m2.reconformacao.DAnos = 999_999_999;
    for (const c of [m1, m2]) expect(k.calcularMineracao(k.aplicarReferenciasMineracao(c, T)).problemas.some((p) => p.codigo.endsWith(".prazoDigitado"))).toBe(true);
  });
});
