/**
 * Casos sorteados com entradas estranhas nos três módulos (versão 1.5.11): nenhum cálculo ou documento falha, nenhum
 * texto traz "NaN" ou "undefined", peça com erro sai sem valor do caso, cada módulo cita a própria nota e o arquivo
 * salvo reabre com a mesma memória. A segunda parte refaz as contas principais por fórmulas escritas aqui.
 */
import { describe, expect, it } from "vitest";
import * as k from "../src/index";
import { T as T0 } from "./apoio-coerencia";
import { incendio158, mineracao158 } from "./apoio-modulos";

/* eslint-disable @typescript-eslint/no-explicit-any */
const T = { ...T0, series: { ...T0.series, hoje: "2026-12-21" } };
const META = { dataEmissao: "2026-12-21", versaoAplicativo: "1.5.11" };
const sorteador = (semente: number) => {
  // mulberry32: gerador simples, com a mesma sequência a cada execução e sem repetição de casos.
  let s = semente;
  const rnd = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { rnd, um: <X,>(a: readonly X[]): X => a[Math.floor(rnd() * a.length)]!, inteiro: (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1)) };
};
const folhas = (o: any, p: string[] = [], out: string[][] = []): string[][] => {
  if (o !== null && typeof o === "object") for (const c of Object.keys(o)) folhas(o[c], [...p, c], out);
  else out.push(p);
  return out;
};
const ler = (o: any, p: string[]) => p.reduce((x, c) => x?.[c], o);
const texto = (d: k.Documento) => JSON.stringify(d.blocos);
const RUIM = /\bNaN\b|\bundefined\b|\[object |Infinity/;

const preparar = (c: any): any =>
  c.modulo === "incendio"
    ? k.aplicarReferenciasIncendio(c, T)
    : c.modulo === "mineracao"
      ? k.aplicarReferenciasMineracao(c, T)
      : c.modo === "triagem"
        ? k.aplicarPadroesDasNotas(c, T)
        : k.carregarAtualizacao(k.carregarQuadroA5(c, T), c.marcos.t0, T.series, c.proveito.rendaPorHaAno.dataBase, undefined, c.proveito.dataRealizacao);
function documentos(c: any): { erro: boolean; memoria: k.Documento; ficha: k.Documento; fechadas: k.Documento[]; outros: k.Documento[] } {
  if (c.modulo === "incendio") {
    const r = k.calcularIncendio(c);
    return { erro: r.problemas.some((p) => p.nivel === "erro"), memoria: k.gerarMemoriaIncendio(c, r, META), ficha: k.gerarFichaModulo(c, r, META), fechadas: [k.gerarResumoReuniaoModulo(c, r, META), k.gerarPropostaIncendio(c, r, META)], outros: [k.gerarQuesitos("incendio", c, META)] };
  }
  if (c.modulo === "mineracao") {
    const r = k.calcularMineracao(c);
    return { erro: r.problemas.some((p) => p.nivel === "erro"), memoria: k.gerarMemoriaMineracao(c, r, META), ficha: k.gerarFichaModulo(c, r, META), fechadas: [k.gerarResumoReuniaoModulo(c, r, META), k.gerarPropostaMineracao(c, r, META)], outros: [k.gerarQuesitos("mineracao", c, META), k.gerarComunicacaoMineracao(c, r, META)] };
  }
  const r = k.calcularCaso(c, { precoMinimoUSD: k.precoMinimoDaTabela(T) });
  const e = k.calcularExtrasDesmatamento(c, r);
  return { erro: [...r.problemas, ...e.problemas].some((p) => p.nivel === "erro"), memoria: k.gerarMemoria(c, r, META), ficha: k.gerarFicha(c, r, META, { sensibilidade: true }), fechadas: [k.gerarResumoReuniao(c, r, META), k.gerarClausulas(c, r, META)], outros: [] };
}

describe("casos sorteados com entradas estranhas", () => {
  const { rnd, um } = sorteador(1511);
  const bases = [k.exemploSupressao91, k.exemploRevisao92, k.exemploIncendioNT027, k.exemploIncendioResidual, () => incendio158(), () => k.casoIncendioVazio("v"), k.exemploMineracaoNT028, k.exemploMineracaoComProveito, () => mineracao158(), () => mineracao158({ garimpo: true }), () => k.casoMineracaoVazio("v")];
  const outro = (v: unknown): unknown => {
    if (typeof v === "number") return um([0, -1, v * 2, v / 3, 1e9, 1e-9, 0.5, null]);
    if (typeof v === "boolean") return !v;
    if (v === null) return um([0, 1, 25, "2025-01-10"]);
    if (/^\d{4}-\d\d-\d\d$/.test(String(v))) return um(["2008-07-22", "2020-02-29", "2024-08-29", "2024-08-30", "2027-05-01", "", "2026-13-45"]);
    if (["sim", "nao", "nao_apurado"].includes(String(v))) return um(["sim", "nao", "nao_apurado"]);
    if (["especie", "dinheiro"].includes(String(v))) return um(["especie", "dinheiro"]);
    return um([v, "texto <b>&\"'", ""]);
  };
  it("400 casos: cálculo e documentos sem falha, peças com erro sem valor, citação da própria nota, ida e volta do arquivo", () => {
    for (let i = 0; i < 400; i += 1) {
      const c: any = JSON.parse(JSON.stringify(um<() => unknown>(bases)()));
      const mud: string[] = [];
      for (let j = Math.floor(rnd() * 4); j > 0; j -= 1) {
        const f = um(folhas(c).filter((p) => !["schemaVersion", "modulo", "id", "tabela"].includes(p.at(-1)!)));
        const v = outro(ler(c, f));
        mud.push(`${f.join(".")} = ${JSON.stringify(v)}`);
        const pai = ler(c, f.slice(0, -1));
        if (pai) pai[f.at(-1)!] = v;
      }
      if (rnd() < 0.5 && c.deducoes) {
        const tipo = um(Object.keys(k.TIPOS_DEDUCAO) as k.TipoDeducao[]);
        mud.push(`dedução ${tipo}`);
        c.deducoes.push({ ...k.deducaoVazia("d1"), tipo, esfera: k.TIPOS_DEDUCAO[tipo].esfera, parcela: um(["recuperacao", "compensacao", "clima", ""]), descricao: "pagamento hipotético", valor: um([100, 1e7, null]), prova: um(["comprovante hipotético", ""]) });
      }
      if (rnd() < 0.4) Object.assign(c.restauracaoAtiva, { areaReceptoraHa: um([1, 50]), ganhoRelativo: um([null, 1.25, -1]), receptoraPedeIntervencao: { resposta: um(["sim", "nao"]), evidencia: "parecer hipotético" } });
      const rotulo = `${i}: ${mud.join("; ")}`;
      const caso = preparar(k.importarQualquer(k.exportarQualquer(c)).caso);
      const d = documentos(caso);
      for (const x of [d.memoria, d.ficha, ...d.fechadas, ...d.outros]) {
        expect(texto(x), rotulo).not.toMatch(RUIM);
        if (caso.modulo !== "desmatamento") expect(texto(x), rotulo).not.toMatch(/NT 026|módulo de desmatamento/);
      }
      // A mensagem do preço abaixo da referência cita "US$ 5,00 por tCO₂e": é a referência, e não valor do caso.
      if (d.erro) for (const x of d.fechadas) expect(texto(x).replace(/US\$ [\d,]+ por tCO₂e/g, ""), rotulo).not.toMatch(/R\$|tCO₂/);
      expect(texto(d.ficha).includes("Cálculo incompleto"), rotulo).toBe(d.erro);
      expect(texto(documentos(preparar(k.importarQualquer(k.exportarQualquer(caso)).caso)).memoria), rotulo).toBe(texto(d.memoria));
    }
  }, 60_000);
  it("prazo digitado com zeros a mais vira erro, sem travar a conta", () => {
    for (const mexer of [(c: k.Caso) => (c.perda.prazoRecuperacaoAnos = 1e9), (c: k.Caso) => (c.perda.esperaAnos = 1e9), (c: k.Caso) => (c.compensacao.prazoAnos = 1e9)]) {
      const c = k.exemploSupressao91();
      mexer(c);
      expect(k.calcularCaso(preparar(c)).problemas.some((p) => p.nivel === "erro" && p.codigo.endsWith(".digitacao"))).toBe(true);
    }
  });
});

describe("contas refeitas por fórmulas escritas à parte", () => {
  /** Juros simples até nov/2026: Selic menos IPCA do mês (piso zero) até 29/08/2024; taxa legal depois. */
  const juros = (desde: string): number => {
    const [ano, mes, dia] = desde.split("-").map(Number) as [number, number, number];
    let t = 0;
    for (let y = ano, m = mes; y < 2026 || (y === 2026 && m <= 11); m === 12 ? ((y += 1), (m = 1)) : (m += 1)) {
      const chave = `${y}-${String(m).padStart(2, "0")}`;
      const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
      const ini = y === ano && m === mes ? dia : 1;
      const s = T.series;
      const real = () => Math.max(0, s.selic.valores[chave]! - s.ipcaVariacao.valores[chave]!);
      if (chave < "2024-08") t += (real() * (n - ini + 1)) / n;
      else if (chave === "2024-08") t += (real() * Math.max(0, 30 - ini) + s.taxaLegal.valores[chave]! * Math.min(2, 32 - ini)) / 31;
      else t += (s.taxaLegal.valores[chave]! * (n - ini + 1)) / n;
    }
    return t;
  };
  const linha = (cen: any[], nome: string) => cen.flatMap((c) => c.atualizacao?.linhas ?? []).find((l: any) => l.parcela === nome);
  it("desmatamento: 60 casos, compensação em dinheiro com os juros no lugar da ponderação", () => {
    const { rnd, inteiro } = sorteador(26);
    for (let i = 0; i < 60; i += 1) {
      const c = k.exemploSupressao91();
      const A = 1 + Math.round(rnd() * 60);
      const d = 0.4 + Math.round(rnd() * 60) / 100;
      const r = Math.round(rnd() * 30 * d) / 100;
      const tR = inteiro(3, 30);
      const td = inteiro(1, 10);
      const md = `${String(inteiro(1, 12)).padStart(2, "0")}-${String(inteiro(1, 28)).padStart(2, "0")}`;
      const fim = md > "12-20" ? 2025 : 2026;
      c.area.hectares = A;
      Object.assign(c.perda, { deficitInicial: d, deficitResidual: r, prazoRecuperacaoAnos: tR });
      c.marcos.t0 = `${fim - td}-${md}`;
      c.marcos.t1 = `${fim}-${md}`;
      c.compensacao.forma = "dinheiro";
      c.pacote.isolamento = { ...c.pacote.isolamento, data: null, naoIsolada: true };
      const res = k.calcularCaso(preparar(c));
      const q = 1.03;
      let cap = 0;
      for (let j = 1; j <= td; j += 1) cap += d * q ** (j - 0.5);
      let fut = 0;
      for (let j = 1; j <= tR; j += 1) fut += (d - ((d - r) * (j - 0.5)) / tR) * q ** -(j - 0.5);
      let resid = 0;
      for (let j = tR + 1; j < 2000; j += 1) resid += r * q ** -(j - 0.5);
      const soma = A * (cap + fut + resid);
      const V = res.compensacao!.custoProjeto!.valor;
      const pp = linha(res.cenarios!.lista, k.PARCELA_PERDA_PASSADA);
      expect(res.perda!.passada!.valor).toBeCloseTo(A * d * td, 6);
      expect(pp.valor).toBeCloseTo((V * A * d * td) / soma, 4);
      expect(pp.ponderacaoRetirada).toBeCloseTo((V * (A * cap - A * d * td)) / soma, 4);
      const J = pp.porAno.reduce((s: number, x: any) => s + juros(x.meio) / td, 0);
      expect(pp.jurosPercentual).toBeCloseTo(J, 4);
      const ganho = (pp.valor * J) / 100;
      const conservada = linha(res.cenarios!.lista, k.PARCELA_PONDERACAO)?.total ?? 0;
      expect(conservada).toBeCloseTo(Math.max(0, pp.ponderacaoRetirada - ganho), 2);
    }
  });
  it("lavra ou incêndio com o último ano parcial depois da data-base: a linha dos juros continua, com zero nesse ano", () => {
    const m = mineracao158();
    m.datas.inicioLavra = "2023-11-22";
    m.compensacao.forma = "dinheiro";
    const rm = k.calcularMineracao(preparar(m));
    const i = incendio158();
    i.datas.fogo = "2024-12-10";
    i.compensacao.forma = "dinheiro";
    const ri = k.calcularIncendio(preparar(i));
    for (const [l, custo] of [[linha(rm.cenarios!, k.PARCELA_PERDA_PASSADA), rm.compensacao!.custo!.valor], [linha(ri.cenarios!, k.PARCELA_PERDA_PASSADA), ri.compensacao!.custo!.valor]] as const) {
      expect(l).toBeTruthy();
      expect(l.porAno.at(-1).juros).toBe(0);
      expect(l.valor).toBeGreaterThan(0);
      expect(l.valor).toBeLessThan(custo);
      const J = l.porAno.reduce((s: number, x: any) => s + x.peso * juros(x.meio), 0);
      expect(l.jurosPercentual).toBeCloseTo(J, 4);
    }
    expect(texto(k.gerarMemoriaMineracao(preparar(m), rm, META))).toContain("meio do ano depois da data-base");
  });
});
