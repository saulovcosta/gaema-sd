/**
 * Fórmulas da NT 026/2026, em funções puras sobre números.
 * Este arquivo (com constantes.ts) é o único lugar onde existe conta.
 *
 * NÃO existem aqui, por decisão expressa da nota (seções 5.7, 7.2, 7.4 e 8.3):
 * redutor temporal do carbono, fator de abatimento por conduta e fração do
 * valor da terra.
 */
import {
  ACRESCIMO_DEMAIS_GASES,
  FATOR_C_PARA_CO2,
  GRAMAS_POR_QUILO_PARA_TONELADA,
  HORIZONTE_SIMPLES_ANOS,
  TAXA_DESCONTO,
} from "./constantes";

// ---------------------------------------------------------------------------
// 1. Perda em hectares-ano (seção 5.3)
// ---------------------------------------------------------------------------

/** Perda passada = A × d × (tA − tE). */
export function perdaPassada(areaHa: number, d: number, td: number): number {
  return areaHa * d * td;
}

export interface Intervalo {
  anos: number;
  deficitMedio: number;
}

/** Perda passada pela soma dos intervalos: PI = Σ (A × d × Δt). */
/**
 * Perda acumulada por hectare até t anos, pelos intervalos observados (versão 1.5.9): soma de déficit médio × duração,
 * com o último intervalo cortado em t.
 */
export function perdaAcumuladaIntervalos(intervalos: readonly Intervalo[], t: number): number {
  let acumulada = 0;
  let inicio = 0;
  for (const i of intervalos) {
    const fim = inicio + i.anos;
    if (t <= inicio) break;
    acumulada += i.deficitMedio * (Math.min(t, fim) - inicio);
    inicio = fim;
  }
  return acumulada;
}

export function perdaPassadaPorIntervalos(areaHa: number, intervalos: readonly Intervalo[]): number {
  return areaHa * intervalos.reduce((soma, i) => soma + i.deficitMedio * i.anos, 0);
}

/**
 * Perda futura = A × [d × D + (d − r) × Tr/2 + r × Tr] (seção 5.3).
 * D é o tempo de espera entre tA e o início efetivo da recuperação; Tr, a duração da recuperação.
 * Com D = 0, a expressão é a mesma coisa que A × (d + r)/2 × Tr.
 */
export function perdaFutura(areaHa: number, d: number, r: number, tR: number, espera = 0): number {
  return areaHa * (d * espera + ((d - r) * tR) / 2 + r * tR);
}

/**
 * Comparação entre a trajetória pactuada e o cenário de referência em horizonte comum (seção 9.1):
 * a curva que termina antes é estendida com o déficit residual até o fim da outra.
 * Só informa; não gera cobrança nem abatimento.
 */
export function comparacaoDeCenarios(e: {
  areaHa: number;
  deficitResidual: number;
  futuraPactuada: number;
  fimPactuada: number;
  futuraReferencia: number;
  fimReferencia: number;
}): { pactuadaEstendida: number; referenciaEstendida: number; diferenca: number } {
  const fim = Math.max(e.fimPactuada, e.fimReferencia);
  const pactuadaEstendida = e.futuraPactuada + e.areaHa * e.deficitResidual * (fim - e.fimPactuada);
  const referenciaEstendida = e.futuraReferencia + e.areaHa * e.deficitResidual * (fim - e.fimReferencia);
  return { pactuadaEstendida, referenciaEstendida, diferenca: referenciaEstendida - pactuadaEstendida };
}

// ---------------------------------------------------------------------------
// 2. Fator simples (seções 5.3 e 5.6; Quadro A10, última linha)
// ---------------------------------------------------------------------------

export interface EntradaFator {
  d: number;
  r: number;
  td: number;
  tR: number;
  g: number;
  tp: number;
  /** D: anos de espera entre tA e o início efetivo da recuperação (padrão: zero). */
  espera?: number;
  /** Se informado, substitui o déficit constante d na perda passada. Do evento para o acordo. */
  intervalosPassados?: readonly Intervalo[];
  /**
   * Déficit de partida da perda futura, quando difere de d: recuperação iniciada e comprovada antes do
   * acordo, com o déficit observado no acordo (NT 026/2026, seção 4). Padrão: d.
   */
  dFutura?: number;
}

export interface FatorSimples {
  /** Perda por hectare degradado: d × td + (d + r)/2 × tR. */
  perdaPorHa: number;
  /** Ganho por hectare de projeto em 30 anos: g × tp/2 + g × (30 − tp). */
  ganhoPorHa: number;
  interina: number;
  residuo: number;
  total: number;
}

/**
 * Fator simples: [td + (1 + r)/2 × tR] ÷ [g × tp/2 + g × (30 − tp)], mais r ÷ g para o resíduo.
 * A expressão da nota supõe d = 1; aqui o déficit inicial entra como d, de modo que
 * a perda por hectare é d × td + (d + r)/2 × tR, igual à fórmula da perda dividida pela área.
 */
export function fatorSimples(e: EntradaFator): FatorSimples {
  const passadaPorHa = e.intervalosPassados?.length
    ? perdaPassadaPorIntervalos(1, e.intervalosPassados)
    : perdaPassada(1, e.d, e.td);
  const perdaPorHa = passadaPorHa + perdaFutura(1, e.dFutura ?? e.d, e.r, e.tR, e.espera ?? 0);
  const ganhoPorHa = (e.g * e.tp) / 2 + e.g * (HORIZONTE_SIMPLES_ANOS - e.tp);
  const interina = perdaPorHa / ganhoPorHa;
  const residuo = e.r / e.g;
  return { perdaPorHa, ganhoPorHa, interina, residuo, total: interina + residuo };
}

// ---------------------------------------------------------------------------
// 3. Fator com ponderação temporal de 3% ao ano (seção 5.5; Quadro A10)
// ---------------------------------------------------------------------------

interface Pedaco {
  meio: number;
  largura: number;
}

const EPS = 1e-9;

/**
 * Divide [a, b] em anos inteiros contados da data-base (e nos cortes dados) e devolve,
 * de cada pedaço, o ponto médio e a largura. Com prazos inteiros, cada pedaço é um ano
 * e o ponto médio é k − 0,5, como no Quadro A10. Com prazo fracionário, a fração de ano
 * que sobra é contada pelo ponto médio do próprio pedaço (extensão declarada no README).
 */
function pedacos(a: number, b: number, cortes: readonly number[] = []): Pedaco[] {
  if (b - a <= EPS) return [];
  const pontos = new Set<number>([a, b]);
  for (let k = Math.floor(a) + 1; k < b - EPS; k += 1) pontos.add(k);
  for (const c of cortes) if (c > a + EPS && c < b - EPS) pontos.add(c);
  const ordenados = [...pontos].sort((x, y) => x - y);
  const lista: Pedaco[] = [];
  for (let i = 0; i + 1 < ordenados.length; i += 1) {
    const ini = ordenados[i] as number;
    const fim = ordenados[i + 1] as number;
    if (fim - ini > EPS) lista.push({ meio: (ini + fim) / 2, largura: fim - ini });
  }
  return lista;
}

function integrar(a: number, b: number, f: (t: number) => number, cortes: readonly number[] = []): number {
  return pedacos(a, b, cortes).reduce((soma, p) => soma + p.largura * f(p.meio), 0);
}

/** Soma de (1 + taxa)^−(j − 0,5) para j > n, sem termo final. */
function caudaDescontada(n: number, taxa: number): number {
  const q = 1 / (1 + taxa);
  return Math.pow(q, n + 0.5) / (1 - q);
}

/** Soma de (1 + taxa)^−t de `inicio` em diante, sem termo final. */
function descontoAteInfinito(inicio: number, taxa: number): number {
  const teto = Math.ceil(inicio - EPS);
  const parcial = integrar(inicio, teto, (t) => Math.pow(1 + taxa, -t));
  return parcial + caudaDescontada(teto, taxa);
}

export interface FatorDesconto {
  /** Perda passada por hectare, capitalizada até tA. */
  passada: number;
  /** Perda futura por hectare, descontada até tA. */
  futura: number;
  /** Déficit residual a partir de tR, descontado, sem termo final. */
  residuoPerda: number;
  /** Ganho por hectare de projeto (permanente ou garantido por 30 anos). */
  ganho: number;
  /** Ganho por hectare de projeto permanente (referência para o resíduo). */
  ganhoPermanente: number;
  interina: number;
  /** Fator do resíduo, sempre medido contra projeto permanente. */
  residuo: number;
  total: number;
  /** Falso quando o projeto é garantido por 30 anos: o resíduo, que é permanente, fica sem satisfação por ele. */
  residuoSatisfeito: boolean;
}

/**
 * Contabilidade com ponderação temporal: data-base em tA, taxa de 3% ao ano, cada ano no ponto médio.
 *   passada = soma de 1,03^(k − 0,5), k = 1..td (vezes o déficit do ano)
 *   futura  = soma de [d − (d − r)(j − 0,5)/tR] × 1,03^−(j − 0,5), j = 1..tR
 *   resíduo = r × soma de 1,03^−(j − 0,5), j > tR
 *   ganho   = linear de 0 a g em tp anos e g depois (sem termo final se permanente; até 30 anos se não)
 */
export function fatorComDesconto(e: EntradaFator & { permanente: boolean; taxa?: number }): FatorDesconto {
  const taxa = e.taxa ?? TAXA_DESCONTO;
  const capitalizar = (s: number): number => Math.pow(1 + taxa, s);
  const descontar = (t: number): number => Math.pow(1 + taxa, -t);

  // Perda passada: s = anos antes de tA.
  let passada: number;
  if (e.intervalosPassados?.length) {
    // Intervalos informados do evento para o acordo; converte para "anos antes de tA".
    const limites: { ini: number; fim: number; d: number }[] = [];
    let cursor = e.td;
    for (const i of e.intervalosPassados) {
      const fim = cursor;
      const ini = Math.max(0, cursor - i.anos);
      limites.push({ ini, fim, d: i.deficitMedio });
      cursor = ini;
    }
    passada = limites.reduce((soma, l) => soma + integrar(l.ini, l.fim, (s) => l.d * capitalizar(s)), 0);
  } else {
    passada = integrar(0, e.td, (s) => e.d * capitalizar(s));
  }

  // Perda futura: o déficit fica em d durante a espera (D) e cai de d a r, de modo uniforme, em tR anos.
  const espera = e.espera ?? 0;
  const dF = e.dFutura ?? e.d;
  const deficitEm = (t: number): number => (t <= espera || e.tR <= EPS ? dF : dF - ((dF - e.r) * (t - espera)) / e.tR);
  const futura = espera + e.tR > EPS ? integrar(0, espera + e.tR, (t) => deficitEm(t) * descontar(t), [espera]) : 0;
  const residuoPerda = e.r * descontoAteInfinito(espera + e.tR, taxa);

  const ganhoEm = (t: number): number => (e.tp > EPS ? e.g * Math.min(1, t / e.tp) : e.g);
  const ganhoAte = (fim: number): number => integrar(0, fim, (t) => ganhoEm(t) * descontar(t), [e.tp]);
  const ganhoPermanente = ganhoAte(Math.ceil(e.tp - EPS)) + e.g * caudaDescontada(Math.ceil(e.tp - EPS), taxa);
  const ganho30 = ganhoAte(HORIZONTE_SIMPLES_ANOS);
  const ganho = e.permanente ? ganhoPermanente : ganho30;

  const interina = (passada + futura) / ganho;
  const residuo = residuoPerda / ganhoPermanente;
  return {
    passada,
    futura,
    residuoPerda,
    ganho,
    ganhoPermanente,
    interina,
    residuo,
    total: interina + residuo,
    residuoSatisfeito: e.permanente,
  };
}

/** Área de projeto = área degradada × fator de compensação. */
export function areaExigida(areaHa: number, fator: number): number {
  return areaHa * fator;
}

// ---------------------------------------------------------------------------
// 4. Conversão (seção 5.5): projeto em área; custo do projeto; valor dos serviços só como conferência
// ---------------------------------------------------------------------------

/** Custo do projeto = área de projeto × custo por hectare da técnica. */
export function custoDoProjeto(areaProjetoHa: number, custoPorHa: number): number {
  return areaProjetoHa * custoPorHa;
}

/** V = PI × v. Na nota, via subsidiária e de conferência; nesta calculadora, só conferência (não entra no total). */
export function valorDosServicos(perdaHaAno: number, v: number): number {
  return perdaHaAno * v;
}

// ---------------------------------------------------------------------------
// 5. Clima (seção 5.7)
// ---------------------------------------------------------------------------

/** Supressão: emissão = A × C × 3,67 (tCO2). */
export function emissaoSupressao(areaHa: number, estoqueCarbonoTCHa: number): number {
  return areaHa * estoqueCarbonoTCHa * FATOR_C_PARA_CO2;
}

export interface EmissaoIncendio {
  /** Emissão de CO2 do evento. */
  co2: number;
  /** Com o acréscimo de 6%, em CO2 equivalente; sem o acréscimo, igual a co2. */
  co2e: number;
  /** Parcela dos demais gases (co2e − co2). */
  demaisGases: number;
}

/** Incêndio: E = A × M × FC × FE × 10^−3, com M em toneladas de matéria seca por hectare. */
export function emissaoIncendio(e: {
  areaHa: number;
  materialSecoTHa: number;
  fatorCombustao: number;
  fatorEmissao: number;
  acrescimoDemaisGases: boolean;
}): EmissaoIncendio {
  const co2 = e.areaHa * e.materialSecoTHa * e.fatorCombustao * e.fatorEmissao * GRAMAS_POR_QUILO_PARA_TONELADA;
  const demaisGases = e.acrescimoDemaisGases ? co2 * ACRESCIMO_DEMAIS_GASES : 0;
  return { co2, co2e: co2 + demaisGases, demaisGases };
}

/** Valor = toneladas × preço (US$/t) × câmbio (R$/US$). */
export function valorClima(toneladas: number, precoUSD: number, cambio: number): number {
  return toneladas * precoUSD * cambio;
}

// ---------------------------------------------------------------------------
// 6. Conta de carbono (seção 5.7; Quadro A11)
// ---------------------------------------------------------------------------

/**
 * Fixação PREVISTA (projeção): projeto = área × tCO2/ha; área recuperada = fração do
 * estoque que ela recompõe × emissão. Projeção nunca conta como cumprimento.
 */
export function creditosPrevistos(e: {
  areaProjetoHa: number;
  fixacaoProjetoTCO2PorHa: number;
  fracaoEstoqueRecomposta: number;
  emissaoCO2: number;
}): { projeto: number; areaRecuperada: number } {
  return {
    projeto: e.areaProjetoHa * e.fixacaoProjetoTCO2PorHa,
    areaRecuperada: e.fracaoEstoqueRecomposta * e.emissaoCO2,
  };
}

/** Toneladas MEDIDAS além da linha de base (nunca negativas). */
export function fixadoAlemDaLinhaDeBase(estoqueMedidoTCO2: number, linhaDeBaseTCO2: number): number {
  return Math.max(0, estoqueMedidoTCO2 - linhaDeBaseTCO2);
}

/** Saldo = débito − créditos aceitos; o que passar do débito é excedente. */
export function saldoDaConta(debito: number, creditosAceitos: number): { saldo: number; excedente: number } {
  const diferenca = debito - creditosAceitos;
  return { saldo: Math.max(0, diferenca), excedente: Math.max(0, -diferenca) };
}

/**
 * Preço do saldo no marco: o maior entre o preço do Protocolo vigente na data do marco
 * e o preço inicial fixado no termo, atualizado pelo índice pactuado.
 */
export function precoDoSaldoNoMarco(e: {
  precoInicialReaisPorT: number;
  fatorAtualizacao: number | null;
  precoProtocoloUSDNoMarco: number | null;
  cambioNoMarco: number | null;
}): { preco: number; criterio: string } {
  const inicialAtualizado = e.precoInicialReaisPorT * (e.fatorAtualizacao ?? 1);
  const protocolo =
    e.precoProtocoloUSDNoMarco !== null && e.cambioNoMarco !== null ? e.precoProtocoloUSDNoMarco * e.cambioNoMarco : null;
  if (protocolo !== null && protocolo > inicialAtualizado) {
    return { preco: protocolo, criterio: "preço de referência do Protocolo do CNJ vigente na data do marco" };
  }
  return {
    preco: inicialAtualizado,
    criterio:
      e.fatorAtualizacao === null
        ? "preço inicial do termo, ainda sem atualização informada"
        : "preço inicial do termo, atualizado pelo índice pactuado",
  };
}

/**
 * SIMULAÇÃO (indicador opcional): toneladas-ano de defasagem entre a emissão e a remoção,
 * pela convenção de somar o saldo líquido de cada ano, no ponto médio, com fixação linear.
 * Informa a memória e não fixa data de quitação.
 */
export function simulacaoDefasagem(e: {
  debitoCO2: number;
  anosAteAcordo: number;
  prazoRecuperacaoAnos: number;
  prazoProjetoAnos: number;
  creditoProjeto: number;
  creditoAreaRecuperada: number;
  /** D: anos de espera até o início da recuperação (padrão: zero). */
  esperaAnos?: number;
}): { antesDoAcordo: number; duranteRecuperacao: number; excedente: number; anosParaIgualar: number | null } {
  const antesDoAcordo = e.debitoCO2 * e.anosAteAcordo;
  const espera = e.esperaAnos ?? 0;
  const fixadoEm = (t: number): number => {
    const projeto = e.prazoProjetoAnos > EPS ? e.creditoProjeto * Math.min(1, t / e.prazoProjetoAnos) : e.creditoProjeto;
    const area =
      e.prazoRecuperacaoAnos > EPS
        ? e.creditoAreaRecuperada * Math.min(1, Math.max(0, t - espera) / e.prazoRecuperacaoAnos)
        : t >= espera
          ? e.creditoAreaRecuperada
          : 0;
    return projeto + area;
  };
  const duranteRecuperacao = integrar(0, espera + e.prazoRecuperacaoAnos, (t) => e.debitoCO2 - fixadoEm(t), [e.prazoProjetoAnos, espera]);
  const excedente = Math.max(0, e.creditoProjeto + e.creditoAreaRecuperada - e.debitoCO2);
  const anosParaIgualar = excedente > EPS ? (antesDoAcordo + duranteRecuperacao) / excedente : null;
  return { antesDoAcordo, duranteRecuperacao, excedente, anosParaIgualar };
}

// ---------------------------------------------------------------------------
// 7. Proveito econômico (seção 5.8)
// ---------------------------------------------------------------------------

/** Proveito = A × renda provada × anos. */
export function proveitoEconomico(areaHa: number, rendaPorHaAno: number, anos: number): number {
  return areaHa * rendaPorHaAno * anos;
}

// ---------------------------------------------------------------------------
// 8. Revisão no marco (seção 8.2; exemplo da seção 9.2)
// ---------------------------------------------------------------------------

export interface EntradaRevisao {
  areaHa: number;
  deficitInicial: number;
  deficitResidual: number;
  prazoRecuperacaoAnos: number;
  anosDesdeAcordo: number;
  deficitMedioObservado: number;
  deficitNoMarco: number;
  deficitResidualProjetado: number;
  prazoRestanteAnos: number;
  compensacaoSatisfeitaHaAno: number;
  /** D: anos de espera até o início da recuperação na trajetória pactuada (padrão: zero). */
  esperaAnos?: number;
}

export interface SaidaRevisao {
  /** Déficit que a trajetória pactuada previa para a data do marco. */
  deficitPrevistoNoMarco: number;
  /** Perda que a trajetória pactuada previa acumular até o marco. */
  perdaPrevistaAteMarco: number;
  perdaObservada: number;
  perdaProjetada: number;
  /** Perda observada + perda projetada. */
  perdaRevista: number;
  /** Perda futura estimada no acordo. */
  perdaFuturaEstimada: number;
  /** Perda revista − perda futura estimada (positivo = acréscimo). */
  variacao: number;
  /** Saldo = perda observada + perda projetada − compensação já satisfeita. */
  saldo: number;
}

/**
 * Saldo revisto = perda observada desde o acordo + perda projetada depois do marco
 * − compensação já satisfeita pelo mesmo objeto. A função não recebe nem devolve a
 * perda anterior a t1: a revisão nunca a alcança.
 */
export function revisaoNoMarco(e: EntradaRevisao): SaidaRevisao {
  const espera = e.esperaAnos ?? 0;
  const anosNaRampa = Math.max(0, Math.min(e.anosDesdeAcordo - espera, e.prazoRecuperacaoAnos));
  const fracao = e.prazoRecuperacaoAnos > EPS ? anosNaRampa / e.prazoRecuperacaoAnos : e.anosDesdeAcordo >= espera ? 1 : 0;
  const deficitPrevistoNoMarco = e.deficitInicial - (e.deficitInicial - e.deficitResidual) * fracao;
  const perdaPrevistaAteMarco =
    e.areaHa * e.deficitInicial * Math.min(e.anosDesdeAcordo, espera) +
    perdaFutura(e.areaHa, e.deficitInicial, deficitPrevistoNoMarco, anosNaRampa) +
    e.areaHa * e.deficitResidual * Math.max(0, e.anosDesdeAcordo - espera - e.prazoRecuperacaoAnos);
  const perdaObservada = e.areaHa * e.deficitMedioObservado * e.anosDesdeAcordo;
  const perdaProjetada = perdaFutura(e.areaHa, e.deficitNoMarco, e.deficitResidualProjetado, e.prazoRestanteAnos);
  const perdaRevista = perdaObservada + perdaProjetada;
  const perdaFuturaEstimada = perdaFutura(e.areaHa, e.deficitInicial, e.deficitResidual, e.prazoRecuperacaoAnos, espera);
  return {
    deficitPrevistoNoMarco,
    perdaPrevistaAteMarco,
    perdaObservada,
    perdaProjetada,
    perdaRevista,
    perdaFuturaEstimada,
    variacao: perdaRevista - perdaFuturaEstimada,
    saldo: perdaRevista - e.compensacaoSatisfeitaHaAno,
  };
}
