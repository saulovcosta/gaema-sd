/**
 * Quadro "o que move o resultado": quanto cada indicador muda quando uma variável técnica do caso sobe
 * ou cai numa mesma porcentagem. Só recalcula com o próprio núcleo; não muda regra, fórmula nem valor do
 * caso. A porcentagem de teste é convenção de exibição da calculadora (AUTORAL), não parâmetro das notas.
 *
 * Só entram variáveis que medem o dano (área, déficit, horizonte, estoque, fatores, preço, câmbio, custo
 * por hectare). Conduta, colaboração e circunstâncias do dano moral coletivo não entram: as notas não
 * as deixam reduzir parcela material.
 */
import type { CalculoIncendio, CasoIncendio } from "./incendio";
import type { CalculoMineracao, CasoMineracao } from "./mineracao";
import type { Calculo, Caso, Numero, Parametro } from "./tipos";

/** Variação de teste padrão (10%). AUTORAL: convenção de exibição, editável na tela. */
export const VARIACAO_TESTE_PADRAO = 0.1;

export interface VariavelSensivel<C> {
  id: string;
  rotulo: string;
  /** Seção da nota em que o critério está. */
  secao: string;
  /** Há valor informado para testar? */
  presente: (c: C) => boolean;
  /** Multiplica a variável pelo fator, respeitando os limites (frações até 1; r até d). */
  escalar: (c: C, fator: number) => void;
}

export interface IndicadorSensivel<K> {
  id: string;
  rotulo: string;
  unidade: "ha-ano" | "ha" | "R$" | "tCO₂";
  ler: (k: K) => number | null;
}

export interface EfeitoSensibilidade {
  indicador: string;
  rotulo: string;
  unidade: IndicadorSensivel<unknown>["unidade"];
  base: number;
  /** Diferença em relação à base quando a variável cai (null = o cálculo não fecha). */
  menos: number | null;
  /** Diferença em relação à base quando a variável sobe. */
  mais: number | null;
}

export interface LinhaSensibilidade {
  variavel: string;
  rotulo: string;
  secao: string;
  efeitos: EfeitoSensibilidade[];
  /** Maior variação absoluta em reais entre as duas direções (para ordenar). */
  pesoReais: number;
}

export interface QuadroSensibilidade {
  variacao: number;
  linhas: LinhaSensibilidade[];
  /** Variáveis sem valor informado, que ficaram fora do quadro. */
  semValor: string[];
  nota: string;
}

const NOTA =
  "Quadro de sensibilidade: cada linha recalcula o caso com uma só variável alterada para cima e para baixo na porcentagem indicada, e mostra o valor que cada indicador teria, com a diferença por extenso. A porcentagem é convenção de exibição da calculadora, não parâmetro das notas; o valor do caso continua o informado. Só entram variáveis que medem o dano. Frações (déficit, fatores, ganho) não passam de 100%: quando a variável já está no limite, a subida aparece como “sem mudança”. Conduta, colaboração e circunstâncias do dano moral coletivo não reduzem parcela material (NT 026/2026, seção 2, i) e por isso não aparecem aqui.";

export function quadroSensibilidade<C, K>(
  caso: C,
  calcular: (c: C) => K,
  clonar: (c: C) => C,
  variaveis: VariavelSensivel<C>[],
  indicadores: IndicadorSensivel<K>[],
  variacao: number = VARIACAO_TESTE_PADRAO,
): QuadroSensibilidade {
  const v = Number.isFinite(variacao) && variacao > 0 && variacao < 1 ? variacao : VARIACAO_TESTE_PADRAO;
  const base = calcular(clonar(caso));
  const valoresBase = indicadores.map((i) => i.ler(base));
  const linhas: LinhaSensibilidade[] = [];
  const semValor: string[] = [];
  for (const x of variaveis) {
    if (!x.presente(caso)) {
      semValor.push(x.rotulo);
      continue;
    }
    const rodar = (fator: number): (number | null)[] => {
      const c = clonar(caso);
      x.escalar(c, fator);
      const k = calcular(c);
      return indicadores.map((i) => i.ler(k));
    };
    const menos = rodar(1 - v);
    const mais = rodar(1 + v);
    const efeitos: EfeitoSensibilidade[] = [];
    let pesoReais = 0;
    indicadores.forEach((ind, n) => {
      const b = valoresBase[n];
      if (b === null || b === undefined) return;
      const dm = menos[n] === null || menos[n] === undefined ? null : (menos[n] as number) - b;
      const dp = mais[n] === null || mais[n] === undefined ? null : (mais[n] as number) - b;
      if (Math.abs(dm ?? 0) < 1e-9 && Math.abs(dp ?? 0) < 1e-9 && dm !== null && dp !== null) return;
      efeitos.push({ indicador: ind.id, rotulo: ind.rotulo, unidade: ind.unidade, base: b, menos: dm, mais: dp });
      if (ind.unidade === "R$") pesoReais = Math.max(pesoReais, Math.abs(dm ?? 0), Math.abs(dp ?? 0));
    });
    if (efeitos.length > 0) linhas.push({ variavel: x.id, rotulo: x.rotulo, secao: x.secao, efeitos, pesoReais });
  }
  linhas.sort((a, b) => b.pesoReais - a.pesoReais);
  return { variacao: v, linhas, semValor, nota: NOTA };
}

// ---------------------------------------------------------------------------
// Ajudantes
// ---------------------------------------------------------------------------

const ate1 = (x: number): number => Math.min(1, Math.max(0, x));
const temNum = (x: number | null | undefined): boolean => x !== null && x !== undefined && Number.isFinite(x) && x !== 0;
const temPar = (p: Parametro): boolean => temNum(p.valor);
function escPar(p: Parametro, f: number): void {
  if (p.valor !== null) p.valor = p.valor * f;
}
const num = (n: Numero | null | undefined): number | null => (n ? n.valor : null);

// ---------------------------------------------------------------------------
// Desmatamento (NT 026/2026)
// ---------------------------------------------------------------------------

export const VARIAVEIS_DESMATAMENTO: VariavelSensivel<Caso>[] = [
  { id: "area", rotulo: "Área atingida", secao: "NT 026/2026, seção 5.3", presente: (c) => temNum(c.area.hectares), escalar: (c, f) => void (c.area.hectares = (c.area.hectares ?? 0) * f) },
  {
    id: "deficit",
    rotulo: "Déficit inicial (dA)",
    secao: "NT 026/2026, seção 5.5",
    presente: (c) => temNum(c.perda.deficitInicial),
    escalar: (c, f) => {
      c.perda.deficitInicial = ate1((c.perda.deficitInicial ?? 0) * f);
      if (c.perda.deficitResidual !== null && c.perda.deficitResidual > c.perda.deficitInicial) c.perda.deficitResidual = c.perda.deficitInicial;
    },
  },
  {
    id: "residual",
    rotulo: "Déficit residual (r)",
    secao: "NT 026/2026, seção 5.6",
    presente: (c) => temNum(c.perda.deficitResidual),
    escalar: (c, f) => void (c.perda.deficitResidual = Math.min(c.perda.deficitInicial ?? 1, ate1((c.perda.deficitResidual ?? 0) * f))),
  },
  { id: "prazo", rotulo: "Horizonte de recuperação", secao: "NT 026/2026, seção 5.4", presente: (c) => temNum(c.perda.prazoRecuperacaoAnos), escalar: (c, f) => void (c.perda.prazoRecuperacaoAnos = (c.perda.prazoRecuperacaoAnos ?? 0) * f) },
  { id: "espera", rotulo: "Espera até o início da recuperação", secao: "NT 026/2026, seção 5.4", presente: (c) => temNum(c.perda.esperaAnos), escalar: (c, f) => void (c.perda.esperaAnos = c.perda.esperaAnos * f) },
  { id: "estoque", rotulo: "Estoque de carbono por hectare", secao: "NT 026/2026, seção 5.7 e Quadro A7", presente: (c) => temPar(c.clima.supressao.estoqueCarbono), escalar: (c, f) => escPar(c.clima.supressao.estoqueCarbono, f) },
  { id: "preco", rotulo: "Preço do carbono", secao: "NT 026/2026, seção 5.7", presente: (c) => temPar(c.clima.preco), escalar: (c, f) => escPar(c.clima.preco, f) },
  { id: "cambio", rotulo: "Câmbio", secao: "NT 026/2026, seção 5.7", presente: (c) => temPar(c.clima.cambio), escalar: (c, f) => escPar(c.clima.cambio, f) },
  { id: "custoRec", rotulo: "Custo por hectare da recuperação", secao: "NT 026/2026, seção 5.4 e Quadro A7", presente: (c) => temPar(c.recuperacao.custoPorHa), escalar: (c, f) => escPar(c.recuperacao.custoPorHa, f) },
  { id: "custoComp", rotulo: "Custo por hectare da restauração adicional", secao: "NT 026/2026, seção 5.5 e Quadro A7", presente: (c) => temPar(c.compensacao.custoPorHa), escalar: (c, f) => escPar(c.compensacao.custoPorHa, f) },
  { id: "ganho", rotulo: "Ganho do projeto de compensação (g)", secao: "NT 026/2026, seção 5.5", presente: (c) => temNum(c.compensacao.ganho), escalar: (c, f) => void (c.compensacao.ganho = ate1((c.compensacao.ganho ?? 0) * f)) },
  { id: "prazoProj", rotulo: "Prazo do projeto de compensação", secao: "NT 026/2026, seção 5.5", presente: (c) => temNum(c.compensacao.prazoAnos), escalar: (c, f) => void (c.compensacao.prazoAnos = (c.compensacao.prazoAnos ?? 0) * f) },
];

export const INDICADORES_DESMATAMENTO: IndicadorSensivel<Calculo>[] = [
  { id: "perda", rotulo: "Perda interina", unidade: "ha-ano", ler: (k) => num(k.perda?.total) },
  { id: "areaComp", rotulo: "Área de restauração adicional", unidade: "ha", ler: (k) => num(k.compensacao?.areaExigida) },
  { id: "custoComp", rotulo: "Custo da restauração adicional", unidade: "R$", ler: (k) => num(k.compensacao?.custoProjeto) },
  { id: "clima", rotulo: "Dano climático", unidade: "R$", ler: (k) => num(k.clima?.valorIntegral) },
];

// ---------------------------------------------------------------------------
// Incêndio (NT 027/2026)
// ---------------------------------------------------------------------------

function estratos(c: CasoIncendio, f: (e: CasoIncendio["estratos"][number]) => void): void {
  c.estratos.forEach(f);
}

export const VARIAVEIS_INCENDIO: VariavelSensivel<CasoIncendio>[] = [
  { id: "area", rotulo: "Área queimada (todos os estratos)", secao: "NT 027/2026, seção 3.3", presente: (c) => c.estratos.some((e) => temNum(e.areaHa)), escalar: (c, f) => estratos(c, (e) => void (e.areaHa = e.areaHa === null ? null : e.areaHa * f)) },
  {
    id: "d",
    rotulo: "Fração perdida d (todos os estratos)",
    secao: "NT 027/2026, seção 3.3",
    presente: (c) => c.estratos.some((e) => temNum(e.d)),
    escalar: (c, f) =>
      estratos(c, (e) => {
        if (e.d === null) return;
        e.d = ate1(e.d * f);
        if (e.r !== null && e.r > e.d) e.r = e.d;
      }),
  },
  { id: "r", rotulo: "Fração que não volta r (todos os estratos)", secao: "NT 027/2026, seção 3.3", presente: (c) => c.estratos.some((e) => temNum(e.r)), escalar: (c, f) => estratos(c, (e) => void (e.r = e.r === null ? null : Math.min(e.d ?? 1, ate1(e.r * f)))) },
  { id: "T", rotulo: "Horizonte de regeneração T (todos os estratos)", secao: "NT 027/2026, seção 3.3", presente: (c) => c.estratos.some((e) => temNum(e.T)), escalar: (c, f) => estratos(c, (e) => void (e.T = e.T === null ? null : e.T * f)) },
  { id: "M", rotulo: "Material combustível M (todos os estratos)", secao: "NT 027/2026, seção 3.5", presente: (c) => c.estratos.some((e) => temPar(e.material)), escalar: (c, f) => estratos(c, (e) => escPar(e.material, f)) },
  { id: "FC", rotulo: "Fator de combustão FC (todos os estratos)", secao: "NT 027/2026, seção 3.5", presente: (c) => c.estratos.some((e) => temPar(e.fatorCombustao)), escalar: (c, f) => estratos(c, (e) => void (e.fatorCombustao.valor = e.fatorCombustao.valor === null ? null : ate1(e.fatorCombustao.valor * f))) },
  { id: "FE", rotulo: "Fator de emissão FE (todos os estratos)", secao: "NT 027/2026, seção 3.5", presente: (c) => c.estratos.some((e) => temPar(e.fatorEmissao)), escalar: (c, f) => estratos(c, (e) => escPar(e.fatorEmissao, f)) },
  { id: "preco", rotulo: "Preço do carbono", secao: "NT 027/2026, seção 3.5", presente: (c) => temPar(c.clima.preco), escalar: (c, f) => escPar(c.clima.preco, f) },
  { id: "cambio", rotulo: "Câmbio", secao: "NT 027/2026, seção 3.5", presente: (c) => temPar(c.clima.cambio), escalar: (c, f) => escPar(c.clima.cambio, f) },
  { id: "custoComp", rotulo: "Custo por hectare da compensação", secao: "NT 027/2026, seções 3.2 e 3.3", presente: (c) => temPar(c.compensacao.custoPorHa), escalar: (c, f) => escPar(c.compensacao.custoPorHa, f) },
];

export const INDICADORES_INCENDIO: IndicadorSensivel<CalculoIncendio>[] = [
  { id: "perda", rotulo: "Perda interina", unidade: "ha-ano", ler: (k) => num(k.perda?.interina) },
  { id: "areaComp", rotulo: "Área de compensação", unidade: "ha", ler: (k) => num(k.compensacao?.areaTotal) },
  { id: "custoComp", rotulo: "Custo da compensação", unidade: "R$", ler: (k) => num(k.compensacao?.custo) },
  { id: "clima", rotulo: "Dano climático", unidade: "R$", ler: (k) => num(k.clima?.valorIntegral) },
];

// ---------------------------------------------------------------------------
// Mineração (NT 028/2026)
// ---------------------------------------------------------------------------

function linhas(c: CasoMineracao, f: (l: CasoMineracao["linhas"][number]) => void): void {
  c.linhas.forEach(f);
}

export const VARIAVEIS_MINERACAO: VariavelSensivel<CasoMineracao>[] = [
  { id: "area", rotulo: "Área dos componentes da lavra", secao: "NT 028/2026, seção 3.3", presente: (c) => c.componentes.some((k) => temNum(k.areaHa)), escalar: (c, f) => c.componentes.forEach((k) => void (k.areaHa = k.areaHa === null ? null : k.areaHa * f)) },
  { id: "suprimida", rotulo: "Vegetação suprimida", secao: "NT 028/2026, seção 3.6", presente: (c) => c.componentes.some((k) => temNum(k.vegetacaoSuprimidaHa)), escalar: (c, f) => c.componentes.forEach((k) => void (k.vegetacaoSuprimidaHa = k.vegetacaoSuprimidaHa === null ? null : k.vegetacaoSuprimidaHa * f)) },
  {
    id: "d",
    rotulo: "Fração perdida d (todas as linhas)",
    secao: "NT 028/2026, seção 3.3",
    presente: (c) => c.linhas.some((l) => temNum(l.d)),
    escalar: (c, f) =>
      linhas(c, (l) => {
        if (l.d === null) return;
        l.d = ate1(l.d * f);
        if (l.r !== null && l.r > l.d) l.r = l.d;
      }),
  },
  { id: "r", rotulo: "Fração que não volta r (todas as linhas)", secao: "NT 028/2026, seção 3.3", presente: (c) => c.linhas.some((l) => temNum(l.r)), escalar: (c, f) => linhas(c, (l) => void (l.r = l.r === null ? null : Math.min(l.d ?? 1, ate1(l.r * f)))) },
  { id: "T", rotulo: "Horizonte de recuperação T (todas as linhas)", secao: "NT 028/2026, seção 3.3", presente: (c) => c.linhas.some((l) => temNum(l.T)), escalar: (c, f) => linhas(c, (l) => void (l.T = l.T === null ? null : l.T * f)) },
  { id: "D", rotulo: "Espera até a reconformação (D)", secao: "NT 028/2026, seção 3.3", presente: (c) => temNum(c.reconformacao.DAnos), escalar: (c, f) => void (c.reconformacao.DAnos = (c.reconformacao.DAnos ?? 0) * f) },
  { id: "estoque", rotulo: "Estoque de carbono por hectare (C)", secao: "NT 028/2026, seção 3.6", presente: (c) => temPar(c.clima.estoqueC), escalar: (c, f) => escPar(c.clima.estoqueC, f) },
  { id: "preco", rotulo: "Preço do carbono", secao: "NT 028/2026, seção 3.6", presente: (c) => temPar(c.clima.preco), escalar: (c, f) => escPar(c.clima.preco, f) },
  { id: "cambio", rotulo: "Câmbio", secao: "NT 028/2026, seção 3.6", presente: (c) => temPar(c.clima.cambio), escalar: (c, f) => escPar(c.clima.cambio, f) },
  { id: "custoComp", rotulo: "Custo por hectare da compensação", secao: "NT 028/2026, seção 3.3", presente: (c) => temPar(c.compensacao.custoPorHa), escalar: (c, f) => escPar(c.compensacao.custoPorHa, f) },
  { id: "orcamento", rotulo: "Orçamento por hectare do plano de recuperação", secao: "NT 028/2026, seção 3.2", presente: (c) => temPar(c.recuperacao.orcamentoPorHa), escalar: (c, f) => escPar(c.recuperacao.orcamentoPorHa, f) },
];

export const INDICADORES_MINERACAO: IndicadorSensivel<CalculoMineracao>[] = [
  { id: "perda", rotulo: "Perda interina", unidade: "ha-ano", ler: (k) => num(k.perda?.interina) },
  { id: "areaComp", rotulo: "Área de compensação", unidade: "ha", ler: (k) => num(k.compensacao?.areaTotal) },
  { id: "custoComp", rotulo: "Custo da compensação", unidade: "R$", ler: (k) => num(k.compensacao?.custo) },
  { id: "recuperacao", rotulo: "Plano de recuperação (obrigação de fazer)", unidade: "R$", ler: (k) => num(k.recuperacao) },
  { id: "clima", rotulo: "Dano climático", unidade: "R$", ler: (k) => num(k.clima?.valorIntegral) },
];
