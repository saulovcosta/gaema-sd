/**
 * Câmbio, correção monetária e juros da parcela climática (NT 026/2026, seções 3.5, 5.1 e 5.5).
 *
 * - Câmbio: PTAX de venda do Banco Central na data do evento; sem cotação no dia, a do último dia útil anterior.
 * - Correção: IPCA (número-índice, SIDRA 1737) do mês do câmbio até o mês da data-base, inclusive o mês inicial.
 * - Corte entre regimes: 30/08/2024. A Lei nº 14.905/2024 (DOU de 1º/7/2024) produz efeitos, quanto ao art. 406,
 *   60 dias após a publicação (art. 5º, II); contados com a data da publicação (Lei Complementar nº 95/1998,
 *   art. 8º, § 1º), o prazo se consuma em 29/08/2024. A taxa legal de agosto de 2024 vale nos dias 30 e 31
 *   (Resolução CMN nº 5.171/2024, art. 8º, parágrafo único).
 * - Até 29/08/2024: Selic acumulada no mês (SGS, série 4390), em soma simples, que já abrange correção e juros, sem
 *   cumulação com o IPCA (STJ, Tema Repetitivo 1.368, REsp 2.199.164/PR, Corte Especial, julgado em 15/10/2025;
 *   antes, REsp 1.795.982/SP, julgado em 21/08/2024). Se o valor estiver em moeda de mês posterior ao evento, o
 *   intervalo entre o evento e esse mês recebe só juros: Selic do mês menos IPCA do mês, com piso zero
 *   (NT 026/2026, seção 3.5; NT 027/2026, seção 3.5; NT 028/2026, seção 3.6, com o AgInt no AREsp 2.059.743/RJ).
 * - A partir de 30/08/2024: correção pelo IPCA (Código Civil, art. 389, parágrafo único), de set/2024 (ou do mês da
 *   moeda do valor, se posterior) até a data-base, e juros pela taxa legal (art. 406), simples (Resolução, art. 6º),
 *   sobre o valor corrigido (art. 7º). O mês do evento entra pela fração de dias corridos.
 *
 * As séries entram como dado (packages/params/tabelas/series.json): o núcleo não consulta rede nem relógio.
 */
import { anosEntre, dataBR, dataValida, partesDaData } from "./datas";
import { num, numCurto, reaisCentavos } from "./formato";
import { ent, numero } from "./apoio";
import type { DataISO, Numero, Parametro } from "./tipos";

export interface SerieMensal {
  fonte: string;
  atualizadoAte: string;
  valores: Record<string, number>;
}

export interface SeriesEmbutidas {
  id: string;
  versao: string;
  extraidoEm: string;
  ptax: SerieMensal;
  ipcaIndice: SerieMensal;
  ipcaVariacao: SerieMensal;
  taxaLegal: SerieMensal;
  selic: SerieMensal;
  /** Data do cálculo, "AAAA-MM-DD", informada por quem chama (o núcleo não lê o relógio). Vazia = sem data do dia. */
  hoje?: string;
}

/** Limites das séries na hora do cálculo, gravados por `carregarAtualizacao` e recalculados a cada abertura do caso. */
export interface LimitesSeries {
  /** Data-base efetiva, "AAAA-MM". */
  mesBase: string;
  /** Último mês com IPCA e juros nas séries embutidas. */
  fimSeries: string;
  /** Última data da PTAX nas séries embutidas. */
  fimPtax: string;
  /** Data do cálculo recebida com as séries (versão 1.5.11), para recusar data de fato no futuro. */
  hoje?: string;
}

/** Atualização da parcela climática gravada no caso. Os parâmetros vêm das séries; no modo completo, podem ser substituídos com fonte. */
export interface AtualizacaoClima {
  /** Mês da data-base, "AAAA-MM". Vazio = último mês das séries. */
  mesBase: string | null;
  /** Fator de correção pelo IPCA (1,0 = sem correção). */
  fatorIpca: Parametro;
  /** Juros acumulados pela taxa legal, em % (regime simples). */
  jurosPercentual: Parametro;
  /** Fator do IPCA do proveito, da data-base do valor provado à data-base do cálculo (1,0 = já em moeda atual). */
  fatorIpcaProveito: Parametro;
  /** Selic acumulada (%) até 29/08/2024 sobre o clima, que já abrange correção e juros (0 = não se aplica). */
  selicPreCorte: Parametro;
  /** Selic acumulada (%) até 29/08/2024 sobre o proveito. */
  selicPreCorteProveito: Parametro;
  /** Juros acumulados (%) do proveito, quando a moeda do proveito difere da do clima. */
  jurosProveito: Parametro;
  /**
   * Custos de combate ao fogo pagos em dinheiro (NT 027/2026, seção 3.5): um conjunto por item. A correção corre da
   * data do desembolso (Súmula 43 do STJ) e os juros, do evento (Súmula 54 do STJ).
   */
  combate?: AtualizacaoCombate[];
  /** Derivado: limites das séries no último carregamento. Não é entrada do técnico. */
  limites?: LimitesSeries | null;
  /**
   * Derivado: juros de mora desde o evento sobre o dano moral coletivo, como se pediriam na ação civil pública
   * (Súmula 54 do STJ). Só informa a ficha e o resumo da reunião. Não é entrada do técnico.
   */
  jurosDmcAcao?: Parametro | null;
  /** Derivado (versão 1.5.8): data de início dos juros do clima (o evento) e do proveito (a data em que se realizou). */
  jurosDesde?: { clima: DataISO | null; proveito: DataISO | null } | null;
  /**
   * Derivado (versão 1.5.9): juros de cada ano do evento ao acordo, contados do meio do ano, para a parte da compensação
   * paga em dinheiro que corresponde à perda passada (NT 026/2026, seção 5.5). Não é entrada do técnico.
   */
  jurosAno?: { ini: number; fim: number; meio: DataISO; juros: number | null }[] | null;
  /**
   * Derivado (versão 1.5.14): para cada valor já pago em outra esfera, os juros (%) do evento até a data do pagamento.
   * `juros` nulo: falta a data, ou ela passa do fim das séries. Não é entrada do técnico.
   */
  jurosPagos?: JurosDoPago[] | null;
}

export interface JurosDoPago {
  /** Identificador do pagamento no quadro do já pago em outra esfera. */
  id: string;
  data: DataISO | null;
  juros: number | null;
  /** Um percentual por ano da perda passada, para a compensação paga em dinheiro. */
  porAno: (number | null)[] | null;
}

/** Valor já pago que se abate de uma parcela, para a linha dos juros do evento ao pagamento (versão 1.5.14). */
export interface ValorPago {
  id: string;
  parcela: "clima" | "proveito" | "combate" | "compensacao";
  valor: number;
}

/**
 * Perda passada de cada módulo, para os juros por parcela anual (versão 1.5.9): P, perda passada; PI, perda interina;
 * R, dano residual em hectares equivalentes; ta, anos do evento ao acordo; cum, perda acumulada até τ anos pela
 * trajetória do módulo.
 */
export interface BasePerdaPassada {
  P: number;
  PI: number;
  R: number;
  ta: number;
  cum: (tau: number) => number;
  /**
   * Só com proteção permanente do projeto (NT 026/2026, seção 5.5; NT 027/2026, seção 3.5; NT 028/2026, seção 3.6), em hectares-ano: Pc, perda
   * passada capitalizada a 3% ao ano até o acordo; P0, a mesma perda sem capitalização; F, perda futura ponderada; R,
   * dano residual ponderado. Os juros entram no lugar da ponderação da perda passada (Pc − P0).
   */
  ponderada?: { Pc: number; P0: number; F: number; R: number } | null;
}

/** Um ano da perda passada na conta dos juros por parcela anual (versão 1.5.11). */
export interface JurosDoAno {
  /** Ordem do ano, a partir do evento. */
  ano: number;
  meio: DataISO;
  haAno: number;
  peso: number;
  juros: number;
}

/** Hectares-ano por hectare equivalente de dano residual na regra simples: 20,25 ÷ 0,9. */
export const HA_ANO_POR_HA_RESIDUAL = 22.5;

export interface AtualizacaoCombate {
  /** Identificador do item de combate no caso. */
  id: string;
  selic: Parametro;
  fator: Parametro;
  juros: Parametro;
}

/**
 * Endereços oficiais para conferir ou substituir os valores automáticos, abertos e conferidos em 13/12/2026
 * (complemento da 1.5.1, parte A). O SGS do Banco Central recusou o acesso na conferência e não entra como endereço.
 */
export const ENDERECOS_FONTES = {
  ptax: "https://www.bcb.gov.br/estabilidadefinanceira/historicocotacoes",
  calculadoraCidadaoIpca: "https://www3.bcb.gov.br/CALCIDADAO/publico/exibirFormCorrecaoValores.do?method=exibirFormCorrecaoValores&aba=1",
  sidraIpca: "https://sidra.ibge.gov.br/tabela/1737",
  taxaLegal: "https://www3.bcb.gov.br/CALCIDADAO/publico/exibirFormCorrecaoValores.do?method=exibirFormCorrecaoValores&aba=6",
  selic: "https://dadosabertos.bcb.gov.br/dataset/4390-taxa-de-juros---selic-acumulada-no-mes",
} as const;

/** Primeiro dia da taxa legal (Lei nº 14.905/2024, art. 5º, II; Lei Complementar nº 95/1998, art. 8º, § 1º). */
export const CORTE_TAXA_LEGAL = "2024-08-30";
const MES_CORTE = "2024-08";
const DIA_CORTE = 30;

/** Seção da nota de cada módulo que rege correção e juros (versão 1.5.14). */
export function secaoDosJuros(modulo: string | undefined): string {
  return modulo === "incendio" ? "NT 027/2026, seção 3.5" : modulo === "mineracao" ? "NT 028/2026, seção 3.6" : "NT 026/2026, seção 3.5";
}

const vazio = (): Parametro => ({ valor: null, fonte: "", dataBase: null, tabela: null });

export function atualizacaoVazia(): AtualizacaoClima {
  return { mesBase: null, fatorIpca: vazio(), jurosPercentual: vazio(), fatorIpcaProveito: vazio(), selicPreCorte: vazio(), selicPreCorteProveito: vazio(), jurosProveito: vazio(), combate: [] };
}

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function mesCurtoBR(mes: string): string {
  const [a, m] = mes.split("-");
  return `${MESES[Number(m) - 1] ?? m}/${a}`;
}

function mesAnterior(mes: string): string {
  let [a, m] = mes.split("-").map(Number) as [number, number];
  m -= 1;
  if (m === 0) {
    m = 12;
    a -= 1;
  }
  return `${a}-${String(m).padStart(2, "0")}`;
}

function mesSeguinte(mes: string): string {
  let [a, m] = mes.split("-").map(Number) as [number, number];
  m += 1;
  if (m === 13) {
    m = 1;
    a += 1;
  }
  return `${a}-${String(m).padStart(2, "0")}`;
}

function diasNoMes(mes: string): number {
  const [a, m] = mes.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(a, m, 0)).getUTCDate();
}

const extracao = (s: SeriesEmbutidas) => `séries extraídas em ${dataBR(s.extraidoEm)}`;

/** Último mês em que a correção e os juros podem ser calculados com as séries embutidas. */
export function mesFinalDasSeries(s: SeriesEmbutidas): string {
  const ipca = s.ipcaIndice.atualizadoAte;
  const juros = s.taxaLegal.atualizadoAte > s.selic.atualizadoAte ? s.taxaLegal.atualizadoAte : s.selic.atualizadoAte;
  return ipca < juros ? ipca : juros;
}

/**
 * Último mês de IPCA que já pode estar divulgado na data. O IBGE divulga o IPCA de um mês até o dia 12 do mês
 * seguinte: até o dia 12, o último possível é o do mês retrasado; depois, o do mês anterior.
 */
export function ultimoIpcaPossivel(hoje: DataISO): string {
  const mes = hoje.slice(0, 7);
  return Number(hoje.slice(8, 10)) <= 12 ? mesAnterior(mesAnterior(mes)) : mesAnterior(mes);
}

/** Data-base padrão: o mais recente entre o último mês das séries e o último IPCA que pode estar divulgado na data do cálculo. */
export function mesBasePadrao(s: SeriesEmbutidas): string {
  const fim = mesFinalDasSeries(s);
  if (!dataValida(s.hoje)) return fim;
  const possivel = ultimoIpcaPossivel(s.hoje);
  return possivel > fim ? possivel : fim;
}

/** Data-base efetiva: a informada ou, na falta, a padrão. */
export function mesBaseEfetivo(a: AtualizacaoClima | undefined, s: SeriesEmbutidas): string {
  const m = a?.mesBase;
  return typeof m === "string" && /^\d{4}-\d{2}$/.test(m) ? m : mesBasePadrao(s);
}

/** PTAX de venda na data, ou no último dia útil anterior com cotação. */
export function cambioPtax(s: SeriesEmbutidas, data: DataISO | null | undefined): Parametro | null {
  if (!dataValida(data)) return null;
  if (data > s.ptax.atualizadoAte) return null;
  const v = s.ptax.valores;
  let dia: string | null = null;
  if (v[data] !== undefined) dia = data;
  else {
    for (const k of Object.keys(v)) if (k < data && (dia === null || k > dia)) dia = k;
  }
  if (dia === null) return null;
  const valor = v[dia] as number;
  const obs = dia === data ? "" : ` (sem cotação em ${dataBR(data)}; último dia útil anterior)`;
  return {
    valor,
    fonte: `Banco Central do Brasil, PTAX de venda de ${dataBR(dia)}${obs}; SGS, série 1; ${extracao(s)}`,
    dataBase: dia,
    tabela: { id: s.id, versao: s.versao, item: `ptax.${dia}` },
  };
}

/** Fator do IPCA do mês inicial ao mês final, inclusive o inicial: I(final) / I(mês anterior ao inicial). */
export function fatorIpcaDasSeries(s: SeriesEmbutidas, mesInicial: string, mesFinal: string): Parametro | null {
  const ant = mesAnterior(mesInicial);
  const i0 = s.ipcaIndice.valores[ant];
  const i1 = s.ipcaIndice.valores[mesFinal];
  if (i0 === undefined || i1 === undefined) return null;
  if (mesFinal < mesInicial) return null;
  const fator = i1 / i0;
  return {
    valor: Math.round(fator * 1e6) / 1e6,
    fonte: `IPCA de ${mesCurtoBR(mesInicial)} a ${mesCurtoBR(mesFinal)}: número-índice ${num(i1, 2)} (${mesCurtoBR(mesFinal)}) ÷ ${num(i0, 2)} (${mesCurtoBR(ant)}) = ${numCurto(fator, 6)}; IBGE, SIDRA, tabela 1737; ${extracao(s)}`,
    dataBase: `${mesFinal}-${String(diasNoMes(mesFinal)).padStart(2, "0")}`,
    tabela: { id: s.id, versao: s.versao, item: `ipca.${mesInicial}.${mesFinal}` },
  };
}

/** Partes do mês dentro de cada regime: dias até 29/08/2024 e dias a partir de 30/08/2024, do dia inicial ao fim do mês. */
function partesDoMes(m: string, diaInicial: number): { antes: number; depois: number } {
  const dias = diasNoMes(m);
  if (m < MES_CORTE) return { antes: (dias - diaInicial + 1) / dias, depois: 0 };
  if (m > MES_CORTE) return { antes: 0, depois: (dias - diaInicial + 1) / dias };
  const antes = Math.max(0, DIA_CORTE - 1 - diaInicial + 1) / dias;
  const depois = (dias - Math.max(DIA_CORTE, diaInicial) + 1) / dias;
  return { antes, depois };
}

export interface RegimesAtualizacao {
  /** Selic acumulada até 29/08/2024 (%), que já abrange correção e juros. */
  selic: Parametro;
  /** Fator do IPCA a partir de set/2024 (ou do mês da moeda do valor). */
  fator: Parametro;
  /** Juros (%): taxa legal desde 30/08/2024 e, antes, só a convenção do CAOMA no intervalo em que o valor já estava em moeda posterior ao evento. */
  juros: Parametro;
}

/**
 * Atualização de um valor em moeda do mês `mesMoeda` (inclusive a inflação desse mês, como no fator do IPCA), devido
 * desde o `evento`, até o fim do mês `fim`, pelos dois regimes do art. 406 do Código Civil (corte em 30/08/2024).
 */
export function regimesDasSeries(s: SeriesEmbutidas, evento: DataISO, mesMoeda: string, fim: string, secao = "NT 026/2026, seção 3.5"): RegimesAtualizacao | null {
  const p = partesDaData(evento);
  if (!p) return null;
  const me = evento.slice(0, 7);
  if (fim < me) return null;
  const M = mesMoeda > me ? mesMoeda : me;
  let selic = 0;
  let conv = 0;
  let tl = 0;
  let mesesSelic = 0;
  let mesesConv = 0;
  let mesesTl = 0;
  for (let m = me; m <= fim; m = mesSeguinte(m)) {
    const { antes, depois } = partesDoMes(m, m === me ? p.dia : 1);
    if (antes > 0) {
      const sm = s.selic.valores[m];
      if (sm === undefined) return null;
      if (m >= M) {
        selic += sm * antes;
        mesesSelic += 1;
      } else {
        const im = s.ipcaVariacao.valores[m];
        if (im === undefined) return null;
        conv += Math.max(0, sm - im) * antes;
        mesesConv += 1;
      }
    }
    if (depois > 0) {
      const tm = s.taxaLegal.valores[m];
      if (tm === undefined) return null;
      tl += tm * depois;
      mesesTl += 1;
    }
  }
  const dataFim = `${fim}-${String(diasNoMes(fim)).padStart(2, "0")}`;
  const tab = (item: string) => ({ id: s.id, versao: s.versao, item });
  const selicP: Parametro = {
    valor: Math.round(selic * 1e6) / 1e6,
    fonte: mesesSelic
      ? `Selic acumulada no mês (SGS, série 4390), soma simples de ${M > me ? mesCurtoBR(M) : dataBR(evento)} a 29/08/2024: ${num(selic, 4)}%, que abrange correção e juros, sem cumulação com o IPCA (STJ, Tema Repetitivo 1.368); ${extracao(s)}`
      : "Sem Selic: o valor está em moeda posterior a 29/08/2024, ou o evento é posterior ao corte em 30/08/2024 (Lei nº 14.905/2024, art. 5º, II)",
    dataBase: mesesSelic ? "2024-08-29" : dataFim,
    tabela: tab(`selic.${evento}.${M}`),
  };
  const inicioIpca = M > MES_CORTE ? M : "2024-09";
  const fatorP: Parametro | null =
    inicioIpca > fim || (M > MES_CORTE && M >= fim)
      ? { valor: 1, fonte: `Sem correção pelo IPCA: o valor está em moeda de ${mesCurtoBR(M)}, no mês da data-base (${mesCurtoBR(fim)}) ou depois${M <= MES_CORTE ? ", e a Selic cobre o período até 29/08/2024" : ""}`, dataBase: dataFim, tabela: tab(`ipca.${inicioIpca}.${fim}`) }
      : fatorIpcaDasSeries(s, inicioIpca, fim);
  if (!fatorP) return null;
  if (inicioIpca === "2024-09" && fatorP.valor !== 1) fatorP.fonte = `${fatorP.fonte}; de set/2024 em diante, porque até 29/08/2024 a Selic já abrange a correção`;
  const partes: string[] = [];
  if (mesesConv) partes.push(`${num(conv, 4)}% de ${dataBR(evento)} até ${M <= MES_CORTE ? `o fim de ${mesCurtoBR(mesAnterior(M))}` : "29/08/2024"}, só juros, conforme a ${secao} (STJ, AgInt no AREsp 2.059.743/RJ, Quarta Turma, rel. Min. Antonio Carlos Ferreira, julgado em 11/02/2025, unânime, DJEN de 20/02/2025): Selic menos IPCA do mês (SGS, séries 4390 e 433), negativo igual a zero, conforme o art. 406, § 3º, do Código Civil`);
  if (mesesTl) partes.push(`${num(tl, 4)}% pela taxa legal desde ${me > MES_CORTE ? dataBR(evento) : "30/08/2024"} (SGS, série 29543)${me <= MES_CORTE ? ", a de ago/2024 só em 30 e 31" : ""}`);
  const juros = conv + tl;
  const jurosP: Parametro = {
    valor: Math.round(juros * 1e6) / 1e6,
    fonte: `Juros simples desde o evento até o fim de ${mesCurtoBR(fim)} (mês do evento pela fração de dias): ${partes.join("; ") || "nenhum período"}; total ${num(juros, 4)}%; ${extracao(s)}`,
    dataBase: dataFim,
    tabela: tab(`juros.${evento}.${M}.${fim}`),
  };
  return { selic: selicP, fator: fatorP, juros: jurosP };
}

/**
 * Juros simples (%) de `inicio` até a véspera de `data`, para valor em moeda da própria data: Selic menos IPCA do mês
 * até 29/08/2024, com piso zero, e taxa legal desde 30/08/2024. Nulo quando as séries não alcançam a data.
 */
export function jurosAteAData(s: SeriesEmbutidas, inicio: DataISO, data: DataISO): number | null {
  if (data <= inicio) return 0;
  const pi = partesDaData(inicio);
  const pf = partesDaData(data);
  if (!pi || !pf) return null;
  const mi = inicio.slice(0, 7);
  const mf = data.slice(0, 7);
  let j = 0;
  for (let m = mi; m <= mf; m = mesSeguinte(m)) {
    const total = partesDoMes(m, m === mi ? pi.dia : 1);
    // No mês do pagamento, retira-se o que vai do dia do pagamento ao fim do mês.
    const fora = m === mf ? partesDoMes(m, pf.dia) : { antes: 0, depois: 0 };
    const antes = Math.max(0, total.antes - fora.antes);
    const depois = Math.max(0, total.depois - fora.depois);
    if (antes > 1e-12) {
      const sm = s.selic.valores[m];
      const im = s.ipcaVariacao.valores[m];
      if (sm === undefined || im === undefined) return null;
      j += Math.max(0, sm - im) * antes;
    }
    if (depois > 1e-12) {
      const tm = s.taxaLegal.valores[m];
      if (tm === undefined) return null;
      j += tm * depois;
    }
  }
  return Math.round(j * 1e6) / 1e6;
}

/** Valor vindo das séries é trocado quando o item muda (outra data); valor digitado à mão nunca é trocado. */
function trocar(atual: Parametro, novo: Parametro | null): Parametro {
  if (atual.valor !== null && atual.tabela === null) return atual;
  if (!novo) return atual.tabela ? vazio() : atual;
  if (atual.valor !== null && atual.tabela && atual.tabela.item === novo.tabela?.item && atual.fonte === novo.fonte) return atual;
  return novo;
}

/**
 * Preenche câmbio, fator do IPCA e juros a partir das séries, sem trocar o que o usuário informou à mão.
 * A correção começa no mês do câmbio (o valor convertido está em moeda dessa data); os juros, no evento.
 */
export function carregarAtualizacao<C extends { clima: { cambio: Parametro }; atualizacao?: AtualizacaoClima; danoMoral?: { dataBase: string | null }; datas?: { acordo?: string | null }; marcos?: { t1?: string | null }; modulo?: string; deducoes?: { id: string; parcela: string; dataPagamento: string | null }[] }>(
  c: C,
  evento: DataISO | null | undefined,
  s: SeriesEmbutidas | undefined,
  inicioProveito?: DataISO | null,
  itensCombate?: { id: string; data: DataISO | null }[],
  realizacaoProveito?: DataISO | null,
): C {
  if (!s) return c;
  const a = c.atualizacao ?? atualizacaoVazia();
  c.atualizacao = a;
  const secao = secaoDosJuros(c.modulo);
  c.clima.cambio = trocar(c.clima.cambio, cambioPtax(s, evento));
  const base = mesBaseEfetivo(a, s);
  a.limites = { mesBase: base, fimSeries: mesFinalDasSeries(s), fimPtax: s.ptax.atualizadoAte, ...(dataValida(s.hoje) ? { hoje: s.hoje } : {}) };
  const fim = base > mesFinalDasSeries(s) ? mesFinalDasSeries(s) : base;
  // Clima: moeda do mês do câmbio (o valor convertido está em moeda dessa data); juros desde o evento.
  const moedaClima = dataValida(c.clima.cambio.dataBase) ? c.clima.cambio.dataBase.slice(0, 7) : dataValida(evento) ? evento.slice(0, 7) : null;
  const rc = dataValida(evento) && moedaClima ? regimesDasSeries(s, evento, moedaClima, fim, secao) : null;
  a.selicPreCorte = trocar(a.selicPreCorte ?? vazio(), rc?.selic ?? null);
  a.fatorIpca = trocar(a.fatorIpca, rc?.fator ?? null);
  a.jurosPercentual = trocar(a.jurosPercentual, rc?.juros ?? null);
  // Proveito: moeda da data-base do valor provado (ou do evento, na falta dela).
  const moedaP = dataValida(inicioProveito) ? inicioProveito.slice(0, 7) : dataValida(evento) ? evento.slice(0, 7) : null;
  // Juros do proveito desde a data em que se realizou (versão 1.5.8); sem ela, ou antes do evento, desde o evento.
  const desdeP = dataValida(realizacaoProveito) && dataValida(evento) && realizacaoProveito > evento ? realizacaoProveito : dataValida(evento) ? evento : null;
  const rp = desdeP && moedaP ? regimesDasSeries(s, desdeP, moedaP, fim, secao) : null;
  a.jurosDesde = { clima: dataValida(evento) ? evento : null, proveito: desdeP };
  a.selicPreCorteProveito = trocar(a.selicPreCorteProveito ?? vazio(), rp?.selic ?? null);
  a.fatorIpcaProveito = trocar(a.fatorIpcaProveito ?? vazio(), rp?.fator ?? null);
  a.jurosProveito = trocar(a.jurosProveito ?? vazio(), rp?.juros ?? null);
  // Dano moral coletivo na ação civil pública: só juros desde o evento, sobre o valor em moeda do arbitramento.
  const dmb = c.danoMoral?.dataBase;
  const moedaDmc = dataValida(dmb) ? dmb.slice(0, 7) : fim;
  const rd = dataValida(evento) ? regimesDasSeries(s, evento, moedaDmc > fim ? fim : moedaDmc, fim, secao) : null;
  a.jurosDmcAcao = rd ? rd.juros : null;
  // Combate: correção desde o mês de cada desembolso, juros desde o evento.
  if (itensCombate) {
    const antes = new Map((a.combate ?? []).map((x) => [x.id, x]));
    a.combate = itensCombate.map((it) => {
      const moeda = dataValida(it.data) ? it.data.slice(0, 7) : dataValida(evento) ? evento.slice(0, 7) : null;
      const r = dataValida(evento) && moeda ? regimesDasSeries(s, evento, moeda, fim, secao) : null;
      const x = antes.get(it.id);
      return {
        id: it.id,
        selic: trocar(x?.selic ?? vazio(), r?.selic ?? null),
        fator: trocar(x?.fator ?? vazio(), r?.fator ?? null),
        juros: trocar(x?.juros ?? vazio(), r?.juros ?? null),
      };
    });
  }
  // Juros por parcela anual (versão 1.5.9): um ano por vez, do evento ao acordo, com juros desde o meio do ano.
  a.jurosAno = null;
  const acordo = c.datas?.acordo ?? c.marcos?.t1 ?? null;
  const ta = dataValida(evento) && dataValida(acordo) ? anosEntre(evento, acordo) : null;
  if (ta !== null && ta > 0) {
    const lista: NonNullable<AtualizacaoClima["jurosAno"]> = [];
    const d0 = Date.parse(`${evento}T00:00:00Z`);
    for (let k = 0; k < ta; k++) {
      const f = Math.min(k + 1, ta);
      const meio = new Date(d0 + ((k + f) / 2) * 365.25 * 864e5).toISOString().slice(0, 10);
      // 1.5.11: ano cujo meio cai depois do mês da data-base ainda não rendeu juros. Vale zero, e os outros anos seguem.
      if (meio.slice(0, 7) > fim) {
        lista.push({ ini: k, fim: f, meio, juros: 0 });
        continue;
      }
      const g = regimesDasSeries(s, meio, fim, fim, secao);
      lista.push({ ini: k, fim: f, meio, juros: g ? g.juros.valor : null });
    }
    a.jurosAno = lista;
  }
  // Valor já pago em outra esfera (versão 1.5.14): juros do termo inicial da parcela até a data do pagamento.
  a.jurosPagos = null;
  if (c.deducoes?.length) {
    a.jurosPagos = c.deducoes.map((d) => {
      const data = dataValida(d.dataPagamento) ? d.dataPagamento : null;
      const desde = d.parcela === "proveito" ? desdeP : dataValida(evento) ? evento : null;
      return {
        id: d.id,
        data,
        juros: data && desde ? jurosAteAData(s, desde, data) : null,
        porAno: data && a.jurosAno ? a.jurosAno.map((x) => jurosAteAData(s, x.meio, data)) : null,
      };
    });
  }
  return c;
}

/**
 * Pendência quando a data-base passa do fim das séries embutidas e o fator do IPCA ou os juros ainda vêm delas.
 * Some quando o técnico informa os dois à mão, com a fonte.
 */
export function pendenciaSeries(a: AtualizacaoClima | undefined): string | null {
  const l = a?.limites;
  if (!a || !l || l.mesBase <= l.fimSeries) return null;
  const aMao = (p: Parametro) => p.valor !== null && !p.tabela;
  if (aMao(a.fatorIpca) && aMao(a.jurosPercentual)) return null;
  return `As séries da calculadora vão até ${mesCurtoBR(l.fimSeries)}. Para atualizar até ${mesCurtoBR(l.mesBase)}, informe o fator do IPCA e os juros da taxa legal pelos botões do Banco Central e do IBGE, ou escolha a data-base ${mesCurtoBR(l.fimSeries)} e registre o motivo.`;
}

/** Pendência da PTAX quando a data do evento passa do fim da série e o câmbio ainda não foi informado. */
export function pendenciaPtax(a: AtualizacaoClima | undefined, cambio: Parametro, evento: DataISO | null | undefined): string | null {
  const l = a?.limites;
  if (!l || !dataValida(evento) || evento <= l.fimPtax || cambio.valor !== null) return null;
  return `A série de câmbio da calculadora vai até ${dataBR(l.fimPtax)}. Informe a cotação de venda (PTAX) de ${dataBR(evento)}, ou do último dia útil anterior, pelo botão do Banco Central.`;
}

/** Erro da data de fato (evento, fogo ou início da lavra) posterior ao dia do cálculo (versão 1.5.11). */
export function erroDataFutura(a: AtualizacaoClima | undefined, data: DataISO | null | undefined, nome: string): string | null {
  const hoje = a?.limites?.hoje;
  if (!dataValida(hoje) || !dataValida(data) || data <= hoje) return null;
  return `${nome} (${dataBR(data)}) é posterior à data de hoje (${dataBR(hoje)}). Corrija a data.`;
}

/** Frase em destaque da memória e da ficha: até quando a pecúnia foi atualizada. */
export function linhaAtualizadaAte(a: AtualizacaoClima | undefined): string | null {
  const l = a?.limites;
  if (!a || !l) return null;
  const ate = l.mesBase > l.fimSeries && pendenciaSeries(a) ? l.fimSeries : l.mesBase;
  const falta = pendenciaSeries(a);
  return falta
    ? `A pecúnia está atualizada até ${mesCurtoBR(ate)}. A data-base é ${mesCurtoBR(l.mesBase)}: faltam o fator do IPCA e os juros dos meses seguintes, que as séries da calculadora não trazem.`
    : `A pecúnia está atualizada até ${mesCurtoBR(ate)}.`;
}

/** Entrada de parâmetro vindo das séries: a origem traz o item (a data ou o período usado). */
export function entS(nome: string, p: Parametro, valor: string) {
  const fonte = !p.tabela && p.fonte.trim() && !/informado pelo técnico/i.test(p.fonte) ? `${p.fonte.trim()} (informado pelo técnico)` : p.fonte;
  return ent(nome, valor, fonte, p.dataBase, p.tabela ? `${p.tabela.id} ${p.tabela.versao} (${p.tabela.item})` : null);
}

/** Uma parcela paga em dinheiro, atualizada (item B.6 do complemento da 1.5.1). */
export interface LinhaAtualizacao {
  parcela: string;
  valor: number;
  selicPercentual: number;
  fatorIpca: number;
  jurosPercentual: number;
  total: number;
  fontes: string;
  /** Data de início dos juros desta parcela (versão 1.5.8). */
  jurosDesde: DataISO | null;
  /** Texto da coluna "Juros desde" quando não há uma data só (versão 1.5.9: "meio de cada ano da perda"). */
  jurosDesdeTexto?: string;
  /** Conta da taxa ponderada, ano a ano (versão 1.5.11). */
  porAno?: JurosDoAno[];
  /** Fração do valor em dinheiro que corresponde à perda passada: numerador e denominador em hectares-ano. */
  fracao?: { num: number; den: number; de: number; ponderada: boolean };
  /** Ponderação de 3% ao ano retirada da perda passada, em reais (só com proteção permanente do projeto). */
  ponderacaoRetirada?: number;
  /** Linha que não pôde ser calculada: sai "a apurar", com o motivo (versão 1.5.14). */
  aApurar?: string;
  /** Linha só de juros: o valor já foi pago, e ao total só se somam os juros (versão 1.5.14). */
  soJuros?: boolean;
}

export const PARCELA_JUROS_PAGO = "Juros sobre o valor já pago, do evento ao pagamento";

export const PARCELA_PERDA_PASSADA = "Compensação paga em dinheiro: parte da perda anterior ao acordo";
export const PARCELA_PONDERACAO = "Compensação paga em dinheiro: ponderação de 3% ao ano da perda passada, que dá lugar aos juros";

/**
 * Linha da compensação paga em dinheiro que corresponde à perda passada (NT 026/2026, seção 5.5; NT 027/2026, seção
 * 3.5; NT 028/2026, seção 3.6). Com proteção permanente, valor = V × P0 ÷ (Pc + F + R); na conta simples, V × P ÷ (PI + 22,5 × R); juros = média dos juros de cada ano, desde o meio do ano, ponderada
 * pela perda acumulada em cada ano. Sem correção à parte: o custo já está em moeda da data-base.
 */
function linhaPerdaPassada(semAtualizacao: number, a: AtualizacaoClima, g: BasePerdaPassada | null | undefined): LinhaAtualizacao | null {
  if (!(semAtualizacao > 0) || !g || !a.jurosAno || !a.jurosAno.length || !(g.P > 0) || !(g.PI > 0)) return null;
  const w = g.ponderada && g.ponderada.P0 > 0 ? g.ponderada : null;
  const tot = w ? w.Pc + w.F + w.R : g.PI + (g.R || 0) * HA_ANO_POR_HA_RESIDUAL;
  const cT = g.cum(g.ta);
  if (!(tot > 0) || !(cT > 0)) return null;
  let J = 0;
  const porAno: JurosDoAno[] = [];
  for (const x of a.jurosAno) {
    if (x.juros === null || x.juros === undefined) return null;
    const haAno = g.cum(x.fim) - g.cum(x.ini);
    J += (haAno / cT) * x.juros;
    porAno.push({ ano: porAno.length + 1, meio: x.meio, haAno, peso: haAno / cT, juros: x.juros });
  }
  J = Math.round(J * 1e6) / 1e6;
  const parte = w ? w.P0 : g.P;
  const valor = semAtualizacao * Math.min(1, parte / tot);
  return {
    parcela: PARCELA_PERDA_PASSADA,
    valor,
    selicPercentual: 0,
    fatorIpca: 1,
    jurosPercentual: J,
    total: valor * (1 + J / 100),
    fontes: `Juros por parcela anual, do meio de cada ano da perda, com peso igual aos hectares-ano de cada ano (${a.jurosAno.map((x) => `${dataBR(x.meio)}: ${num(x.juros ?? 0, 4)}%`).join("; ")}); a fração da compensação em dinheiro que corresponde à perda passada é ${num(parte, 2)} ÷ ${num(tot, 2)} hectares-ano, ${w ? "com a perda passada sem capitalização no numerador e a soma ponderada a 3% ao ano no denominador" : "com o dano residual convertido pela razão 20,25 ÷ 0,9"}`,
    jurosDesde: null,
    jurosDesdeTexto: "meio de cada ano da perda",
    porAno,
    fracao: { num: parte, den: tot, de: semAtualizacao, ponderada: !!w },
    ...(w ? { ponderacaoRetirada: Math.max(0, (semAtualizacao * (w.Pc - w.P0)) / tot) } : {}),
  };
}

/**
 * Juros do valor já pago (versão 1.5.14; NT 026/2026, seção 7.1; NT 027/2026, seção 2.2; NT 028/2026, seção 3.9): os
 * juros da parcela correm sobre o total até o pagamento e, depois, só sobre o saldo. O valor pago está em moeda da
 * data do pagamento, e por isso recebe só juros. Na compensação, contam os hectares-ano de cada ano da perda passada,
 * e os juros entram no lugar da ponderação de 3% que o valor pago já trazia.
 */
function linhasDosPagos(pagos: ValorPago[], a: AtualizacaoClima, g: BasePerdaPassada | null | undefined): LinhaAtualizacao[] {
  const nomes: Record<ValorPago["parcela"], string> = { clima: "clima", proveito: "proveito", combate: "combate ao fogo", compensacao: "compensação" };
  return pagos.filter((x) => x.valor > 0.005).map((x) => {
    const j = (a.jurosPagos ?? []).find((y) => y.id === x.id);
    const base = { parcela: `${PARCELA_JUROS_PAGO} (${nomes[x.parcela]})`, valor: x.valor, selicPercentual: 0, fatorIpca: 1, soJuros: true as const, jurosDesde: x.parcela === "proveito" ? a.jurosDesde?.proveito ?? null : a.jurosDesde?.clima ?? null };
    const pendente = (motivo: string): LinhaAtualizacao => ({ ...base, jurosPercentual: 0, total: 0, fontes: motivo, aApurar: motivo });
    if (!j || !j.data) return pendente("a apurar: informe a data do pagamento");
    let pct = j.juros;
    let valorJuros = pct === null ? null : (x.valor * pct) / 100;
    if (x.parcela === "compensacao") {
      const l = g && j.porAno && a.jurosAno && j.porAno.every((v) => v !== null) ? linhaPerdaPassada(x.valor, { ...a, jurosAno: a.jurosAno.map((y, i) => ({ ...y, juros: j.porAno![i] as number })) }, g) : null;
      if (!l) valorJuros = null;
      else {
        valorJuros = Math.max(0, l.total - l.valor - (l.ponderacaoRetirada ?? 0));
        pct = (valorJuros / x.valor) * 100;
      }
    }
    if (valorJuros === null || pct === null) return pendente(`a apurar: as séries da calculadora não alcançam a data do pagamento (${dataBR(j.data)})`);
    return { ...base, jurosPercentual: pct, total: valorJuros, fontes: `Juros simples até ${dataBR(j.data)}, data do pagamento, sobre o valor pago; dali em diante, os juros correm só sobre o saldo`, ...(x.parcela === "compensacao" ? { jurosDesde: null, jurosDesdeTexto: "meio de cada ano da perda" } : {}) };
  });
}

/** Atualização da pecúnia de uma forma de cumprir: só o que é pago em dinheiro (proveito e saldo climático). */
export interface NumerosAtualizacao {
  base: Numero;
  correcao: Numero;
  juros: Numero;
  atualizada: Numero;
  linhas: LinhaAtualizacao[];
  /** Total em dinheiro na data-base, antes de correção, juros e troca da ponderação (versão 1.5.11). */
  naDataBase: number;
}

function linha(parcela: string, valor: number, selic: Parametro, fator: Parametro, juros: Parametro, jurosDesde: DataISO | null = null): LinhaAtualizacao | null {
  if (fator.valor === null || juros.valor === null) return null;
  const sP = selic.valor ?? 0;
  const corrigido = valor * (1 + sP / 100) * fator.valor;
  const total = corrigido * (1 + juros.valor / 100);
  const fontes = [sP > 0 ? `Selic: ${selic.fonte}` : "", `IPCA: ${fator.fonte}`, `Juros: ${juros.fonte}`].filter(Boolean).join(" | ");
  return { parcela, valor, selicPercentual: sP, fatorIpca: fator.valor, jurosPercentual: juros.valor, total, fontes, jurosDesde };
}

/**
 * Correção e juros só sobre o que for pago em dinheiro (NT 026/2026, seção 3.5 e Quadro A13; NT 027/2026, seção 3.5;
 * NT 028/2026, seção 3.6): o saldo climático pago em dinheiro, o proveito e, no incêndio, os custos de combate pagos em dinheiro. A parcela cumprida em espécie e as
 * obrigações de fazer (recuperação, compensação), orçadas na data-base, não os recebem. Cada parcela: valor ×
 * (1 + Selic até 29/08/2024) × fator do IPCA desde set/2024 × (1 + juros pela taxa legal). A pecúnia atualizada fica
 * fora dos totais, que seguem sem atualização. Devolve null quando falta o fator ou os juros.
 */
export function numerosAtualizacao(
  id: string,
  forma: string,
  partes: { clima: number; proveito: number; semAtualizacao: number; combate?: { id: string; nome: string; valor: number }[] },
  a: AtualizacaoClima | undefined,
  secao: string,
  perdaPassada?: BasePerdaPassada | null,
  pagos: ValorPago[] = [],
): NumerosAtualizacao | null {
  if (!a) return null;
  const sel = (p: Parametro | undefined) => p ?? vazio();
  const lc = partes.clima > 0 ? linha("Parcela climática paga em dinheiro", partes.clima, sel(a.selicPreCorte), a.fatorIpca, a.jurosPercentual, a.jurosDesde?.clima ?? null) : null;
  const jP = a.jurosProveito && a.jurosProveito.valor !== null ? a.jurosProveito : a.jurosPercentual;
  const lp = partes.proveito > 0 ? linha("Proveito econômico", partes.proveito, sel(a.selicPreCorteProveito), a.fatorIpcaProveito ?? vazio(), jP, a.jurosDesde?.proveito ?? null) : null;
  const itensCombate = (partes.combate ?? []).filter((x) => x.valor > 0);
  const lcs = itensCombate.map((x) => {
    const c = (a.combate ?? []).find((y) => y.id === x.id);
    return { x, c, l: c ? linha(`Custo de combate: ${x.nome}`, x.valor, c.selic, c.fator, c.juros, a.jurosDesde?.clima ?? null) : null };
  });
  if ((partes.clima > 0 && !lc) || (partes.proveito > 0 && !lp) || lcs.some((k) => !k.l)) return null;
  if (partes.clima <= 0 && partes.proveito <= 0 && itensCombate.length === 0 && a.jurosPercentual.valor === null) return null;
  const lpp = linhaPerdaPassada(partes.semAtualizacao, a, perdaPassada);
  // 1.5.11 (NT 026/2026, seção 5.5): os juros entram no lugar da ponderação de 3% ao ano da perda passada; se somarem
  // menos que ela, a diferença conserva-se, e o dinheiro nunca fica abaixo do custo do projeto em espécie.
  const retirada = lpp?.ponderacaoRetirada ?? 0;
  const conservada = Math.max(0, retirada - (lpp ? lpp.total - lpp.valor : 0));
  const lpond: LinhaAtualizacao | null = lpp && retirada > 0
    ? { parcela: PARCELA_PONDERACAO, valor: retirada, selicPercentual: 0, fatorIpca: 1, jurosPercentual: 0, total: conservada, fontes: `Ponderação da perda passada (${secao.includes("NT 026") ? "NT 026/2026, seção 5.5" : secao})`, jurosDesde: null, jurosDesdeTexto: "não se aplica" }
    : null;
  const semAtualizacao = partes.semAtualizacao - (lpp ? lpp.valor : 0);
  const troca = conservada - retirada;
  const linhas = [lc, lp, ...lcs.map((k) => k.l), lpp].filter((x): x is LinhaAtualizacao => x !== null);
  const jaPagos = linhasDosPagos(pagos, a, perdaPassada);
  const jurosPagos = jaPagos.reduce((s, l) => s + l.total, 0);
  const base = partes.clima + partes.proveito + itensCombate.reduce((s, x) => s + x.valor, 0) + (lpp ? lpp.valor : 0);
  const corr = (l: LinhaAtualizacao) => l.valor * (1 + l.selicPercentual / 100) * l.fatorIpca;
  const correcao = linhas.reduce((s, l) => s + corr(l) - l.valor, 0);
  const juros = linhas.reduce((s, l) => s + l.total - corr(l), 0) + jurosPagos;
  const ate = a.jurosPercentual.dataBase ? mesCurtoBR(a.jurosPercentual.dataBase.slice(0, 7)) : "a data-base";
  const entradasDe = (nome: string, s: Parametro, f: Parametro, j: Parametro) => [
    ...((s.valor ?? 0) > 0 ? [entS(`${nome}: Selic até 29/08/2024`, s, `${num(s.valor ?? 0, 4)}%`)] : []),
    entS(`${nome}: fator do IPCA`, f, numCurto(f.valor ?? 1, 6)),
    entS(`${nome}: juros`, j, `${num(j.valor ?? 0, 4)}%`),
  ];
  const entradas = [
    ...(lc ? entradasDe("Clima", sel(a.selicPreCorte), a.fatorIpca, a.jurosPercentual) : []),
    ...(lp ? entradasDe("Proveito", sel(a.selicPreCorteProveito), a.fatorIpcaProveito ?? vazio(), jP) : []),
    ...lcs.flatMap((k) => (k.c ? entradasDe(`Combate, ${k.x.nome}`, k.c.selic, k.c.fator, k.c.juros) : [])),
  ];
  const regra = `Só o que é pago em dinheiro recebe correção e juros; a parcela cumprida em espécie e as obrigações de fazer não os recebem (${secao}).`;
  const contaBase = linhas.map((l) => `${reaisCentavos(l.valor)} (${l.parcela.toLowerCase()})`).join(" + ") || "R$ 0,00";
  const contaCorr = linhas.map((l) => `${reaisCentavos(l.valor)} × (1 + ${num(l.selicPercentual, 4)}%) × ${numCurto(l.fatorIpca, 6)} − ${reaisCentavos(l.valor)}`).join(" + ") || "R$ 0,00";
  const contaJur = [...linhas.map((l) => `${reaisCentavos(corr(l))} × ${num(l.jurosPercentual, 4)}%`), ...jaPagos.map((l) => (l.aApurar ? "juros do valor já pago, a apurar" : `${reaisCentavos(l.valor)} × ${num(l.jurosPercentual, 4)}% (já pago)`))].join(" + ") || "R$ 0,00";
  return {
    base: numero(`${id}.atualizacao.base`, `Pecúnia sujeita a correção e juros (${forma})`, base, "R$", "saldo climático pago em dinheiro + proveito + custos de combate pagos em dinheiro + parte da compensação em dinheiro que corresponde à perda passada", contaBase, [], secao, regra),
    correcao: numero(`${id}.atualizacao.correcao`, `Correção até ${ate} (${forma})`, correcao, "R$", "valor × (1 + Selic até 29/08/2024) × fator do IPCA desde set/2024 − valor", contaCorr, entradas, secao, "Até 29/08/2024, a Selic, que já abrange correção e juros, sem cumulação com o IPCA; depois, o IPCA (Código Civil, arts. 389 e 406)."),
    juros: numero(`${id}.atualizacao.juros`, `Juros de mora pela taxa legal até ${ate} (${forma})`, juros, "R$", "valor corrigido × juros acumulados", contaJur, entradas, secao, `Juros simples sobre o valor corrigido (Resolução CMN nº 5.171/2024, arts. 6º e 7º), desde o evento (Súmula 54 do STJ).${jaPagos.some((l) => l.aApurar) ? " Os juros do valor já pago ficam a apurar, por falta da data do pagamento ou das séries, e não estão somados." : ""}`),
    atualizada: numero(`${id}.atualizacao.total`, `Pecúnia atualizada até ${ate} (${forma})`, base + correcao + juros + semAtualizacao + troca, "R$", lpond ? "pecúnia + correção + juros − ponderação da perda passada que dá lugar aos juros" : "pecúnia + correção + juros", `${reaisCentavos(base + semAtualizacao)} + ${reaisCentavos(correcao)} + ${reaisCentavos(juros)}${lpond ? ` − ${reaisCentavos(-troca)}` : ""}`, entradas, secao, "Fora dos totais, que seguem sem atualização."),
    linhas: [...linhas, ...(lpond ? [lpond] : []), ...jaPagos],
    naDataBase: base + semAtualizacao,
  };
}
