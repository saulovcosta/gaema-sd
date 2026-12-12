/**
 * Câmbio, correção monetária e juros da parcela climática (NT 026/2026, seções 3.5, 5.1 e 5.5).
 *
 * - Câmbio: PTAX de venda do Banco Central na data do evento; sem cotação no dia, a do último dia útil anterior.
 * - Correção: IPCA (número-índice, SIDRA 1737) do mês do câmbio até o mês da data-base, inclusive o mês inicial.
 * - Juros: taxa legal mensal (Código Civil, art. 406, §§ 1º e 3º; Resolução CMN nº 5.171/2024) em regime simples
 *   (Resolução, art. 6º), sobre o valor corrigido (art. 7º), do evento até o fim do mês da data-base; o mês do
 *   evento entra pela fração de dias corridos (art. 6º, parágrafo único). Antes de agosto de 2024 não há taxa
 *   legal divulgada: usa-se a Selic do mês menos o IPCA do mês, com resultado negativo igual a zero (art. 406, § 3º).
 *
 * As séries entram como dado (packages/params/tabelas/series.json): o núcleo não consulta rede nem relógio.
 */
import { dataBR, dataValida, partesDaData } from "./datas";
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
}

const vazio = (): Parametro => ({ valor: null, fonte: "", dataBase: null, tabela: null });

export function atualizacaoVazia(): AtualizacaoClima {
  return { mesBase: null, fatorIpca: vazio(), jurosPercentual: vazio(), fatorIpcaProveito: vazio() };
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

/** Data-base efetiva: a informada ou, na falta, o último mês das séries. */
export function mesBaseEfetivo(a: AtualizacaoClima | undefined, s: SeriesEmbutidas): string {
  const m = a?.mesBase;
  return typeof m === "string" && /^\d{4}-\d{2}$/.test(m) ? m : mesFinalDasSeries(s);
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

/** Taxa de juros do mês (%), pela taxa legal ou, antes dela, pela Selic menos o IPCA do mês, com piso zero. */
export function taxaJurosDoMes(s: SeriesEmbutidas, mes: string): { taxa: number; origem: "taxa_legal" | "selic_menos_ipca" } | null {
  const tl = s.taxaLegal.valores[mes];
  if (tl !== undefined) return { taxa: tl, origem: "taxa_legal" };
  const selic = s.selic.valores[mes];
  const ipca = s.ipcaVariacao.valores[mes];
  if (selic === undefined || ipca === undefined) return null;
  return { taxa: Math.max(0, Math.round((selic - ipca) * 1e6) / 1e6), origem: "selic_menos_ipca" };
}

/** Juros simples acumulados do evento ao fim do mês final, em %. */
export function jurosDasSeries(s: SeriesEmbutidas, evento: DataISO, mesFinal: string): Parametro | null {
  const p = partesDaData(evento);
  if (!p) return null;
  const mesEvento = evento.slice(0, 7);
  if (mesFinal < mesEvento) return null;
  let total = 0;
  let mesesTL = 0;
  let mesesSelic = 0;
  let zerados = 0;
  let somaTL = 0;
  let somaSelic = 0;
  for (let m = mesEvento; m <= mesFinal; m = mesSeguinte(m)) {
    const t = taxaJurosDoMes(s, m);
    if (!t) return null;
    const dias = diasNoMes(m);
    const fracao = m === mesEvento ? (dias - p.dia + 1) / dias : 1;
    const parcela = t.taxa * fracao;
    total += parcela;
    if (t.origem === "taxa_legal") {
      mesesTL += 1;
      somaTL += parcela;
    } else {
      mesesSelic += 1;
      somaSelic += parcela;
      if (t.taxa === 0) zerados += 1;
    }
  }
  const dias = diasNoMes(mesEvento);
  const partes: string[] = [];
  if (mesesSelic > 0)
    partes.push(
      `${mesesSelic} ${mesesSelic === 1 ? "mês" : "meses"} antes de ago/2024 pela convenção do CAOMA (NT 026/2026, seção 3.5): Selic do mês (SGS, série 4390) menos o IPCA do mês (SGS, série 433), com resultado negativo igual a zero${zerados ? `, ${zerados} ${zerados === 1 ? "mês zerado" : "meses zerados"}` : ""}: ${num(somaSelic, 4)}%`,
    );
  if (mesesTL > 0) partes.push(`${mesesTL} ${mesesTL === 1 ? "mês" : "meses"} pela taxa legal (SGS, série 29543; Resolução CMN nº 5.171/2024): ${num(somaTL, 4)}%`);
  return {
    valor: Math.round(total * 1e6) / 1e6,
    fonte: `Juros simples de ${dataBR(evento)} ao fim de ${mesCurtoBR(mesFinal)} (Resolução CMN nº 5.171/2024, art. 6º); mês do evento pela fração de ${dias - p.dia + 1}/${dias} dias; ${partes.join("; ")}; total ${num(total, 4)}%; ${extracao(s)}`,
    dataBase: `${mesFinal}-${String(diasNoMes(mesFinal)).padStart(2, "0")}`,
    tabela: { id: s.id, versao: s.versao, item: `juros.${evento}.${mesFinal}` },
  };
}

/** Valor vindo das séries é trocado quando o item muda (outra data); valor digitado à mão nunca é trocado. */
function trocar(atual: Parametro, novo: Parametro | null): Parametro {
  if (atual.valor !== null && atual.tabela === null) return atual;
  if (!novo) return atual.tabela ? vazio() : atual;
  if (atual.valor !== null && atual.tabela && atual.tabela.item === novo.tabela?.item) return atual;
  return novo;
}

/**
 * Preenche câmbio, fator do IPCA e juros a partir das séries, sem trocar o que o usuário informou à mão.
 * A correção começa no mês do câmbio (o valor convertido está em moeda dessa data); os juros, no evento.
 */
export function carregarAtualizacao<C extends { clima: { cambio: Parametro }; atualizacao?: AtualizacaoClima }>(
  c: C,
  evento: DataISO | null | undefined,
  s: SeriesEmbutidas | undefined,
  inicioProveito?: DataISO | null,
): C {
  if (!s) return c;
  const a = c.atualizacao ?? atualizacaoVazia();
  c.atualizacao = a;
  c.clima.cambio = trocar(c.clima.cambio, cambioPtax(s, evento));
  const base = mesBaseEfetivo(a, s);
  const inicioCorrecao = dataValida(c.clima.cambio.dataBase) ? c.clima.cambio.dataBase.slice(0, 7) : dataValida(evento) ? evento.slice(0, 7) : null;
  const fim = base > mesFinalDasSeries(s) ? mesFinalDasSeries(s) : base;
  const semCorrecao: Parametro | null =
    inicioCorrecao && inicioCorrecao >= fim
      ? { valor: 1, fonte: `Sem correção: o câmbio é de ${mesCurtoBR(inicioCorrecao)}, no mês da data-base (${mesCurtoBR(fim)}) ou depois, e já está em moeda atual (NT 026/2026, seção 3.5)`, dataBase: `${fim}-${String(diasNoMes(fim)).padStart(2, "0")}`, tabela: { id: s.id, versao: s.versao, item: `ipca.${inicioCorrecao}.${fim}` } }
      : null;
  a.fatorIpca = trocar(a.fatorIpca, semCorrecao ?? ((inicioCorrecao && fatorIpcaDasSeries(s, inicioCorrecao, fim)) || null));
  a.jurosPercentual = trocar(a.jurosPercentual, (dataValida(evento) && jurosDasSeries(s, evento, fim)) || null);
  // Proveito: corrige-se da data-base do valor provado (ou do evento, na falta dela) até a data-base do cálculo.
  const inicioP = dataValida(inicioProveito) ? inicioProveito.slice(0, 7) : dataValida(evento) ? evento.slice(0, 7) : null;
  const semCorrecaoP: Parametro | null =
    inicioP && inicioP >= fim
      ? { valor: 1, fonte: `Sem correção: o proveito está em moeda de ${mesCurtoBR(inicioP)}, no mês da data-base (${mesCurtoBR(fim)}) ou depois`, dataBase: `${fim}-${String(diasNoMes(fim)).padStart(2, "0")}`, tabela: { id: s.id, versao: s.versao, item: `ipca.proveito.${inicioP}.${fim}` } }
      : null;
  a.fatorIpcaProveito = trocar(a.fatorIpcaProveito ?? vazio(), semCorrecaoP ?? ((inicioP && fatorIpcaDasSeries(s, inicioP, fim)) || null));
  return c;
}

/** Aviso quando a data-base informada passa do fim das séries embutidas (o fator calculado para antes). */
export function avisoDataBase(a: AtualizacaoClima | undefined): string | null {
  const m = typeof a?.mesBase === "string" ? a.mesBase : null;
  const ate = a?.fatorIpca.tabela && a.fatorIpca.dataBase ? a.fatorIpca.dataBase.slice(0, 7) : null;
  if (!m || !ate || m <= ate) return null;
  return `A data-base (${mesCurtoBR(m)}) passa do fim das séries embutidas na calculadora (${mesCurtoBR(ate)}). A correção e os juros foram calculados só até ${mesCurtoBR(ate)}; para ir além, informe o fator e os juros, com a fonte, no modo completo.`;
}

/** Entrada de parâmetro vindo das séries: a origem traz o item (a data ou o período usado). */
export function entS(nome: string, p: Parametro, valor: string) {
  return ent(nome, valor, p.fonte, p.dataBase, p.tabela ? `${p.tabela.id} ${p.tabela.versao} (${p.tabela.item})` : null);
}

/** Atualização da pecúnia de uma forma de cumprir: só o que é pago em dinheiro (proveito e saldo climático). */
export interface NumerosAtualizacao {
  base: Numero;
  correcao: Numero;
  juros: Numero;
  atualizada: Numero;
}

/**
 * Correção e juros só sobre o que for pago em dinheiro (NT 026/2026, seção 3.5 e Quadro A13; NT 027/2026, seção 3.5;
 * NT 028/2026, seção 3.6): o saldo climático pago em dinheiro e o proveito. A parcela cumprida em espécie e as
 * obrigações de fazer (recuperação, compensação), orçadas na data-base, não os recebem. A pecúnia atualizada fica fora
 * dos totais, que seguem sem atualização. Devolve null quando falta o fator ou os juros.
 */
export function numerosAtualizacao(
  id: string,
  forma: string,
  partes: { clima: number; proveito: number; semAtualizacao: number },
  a: AtualizacaoClima | undefined,
  secao: string,
): NumerosAtualizacao | null {
  if (!a || a.jurosPercentual.valor === null) return null;
  const fC = partes.clima > 0 ? a.fatorIpca.valor : 1;
  const fP = partes.proveito > 0 ? (a.fatorIpcaProveito?.valor ?? null) : 1;
  if (fC === null || fP === null) return null;
  const j = a.jurosPercentual.valor;
  const base = partes.clima + partes.proveito;
  const correcao = partes.clima * (fC - 1) + partes.proveito * (fP - 1);
  const corrigido = base + correcao;
  const juros = (corrigido * j) / 100;
  const ate = a.jurosPercentual.dataBase ? mesCurtoBR(a.jurosPercentual.dataBase.slice(0, 7)) : "a data-base";
  const entF = [...(partes.clima > 0 ? [entS("Fator do IPCA do clima", a.fatorIpca, numCurto(fC, 6))] : []), ...(partes.proveito > 0 && a.fatorIpcaProveito ? [entS("Fator do IPCA do proveito", a.fatorIpcaProveito, numCurto(fP, 6))] : [])];
  const entJ = entS("Juros acumulados", a.jurosPercentual, `${num(j, 4)}%`);
  const regra = `Só o que é pago em dinheiro recebe correção e juros; a parcela cumprida em espécie e as obrigações de fazer não os recebem (${secao}).`;
  const contaBase = [partes.clima > 0 ? `${reaisCentavos(partes.clima)} (clima em dinheiro)` : "", partes.proveito > 0 ? `${reaisCentavos(partes.proveito)} (proveito)` : ""].filter(Boolean).join(" + ") || "R$ 0,00";
  return {
    base: numero(`${id}.atualizacao.base`, `Pecúnia sujeita a correção e juros (${forma})`, base, "R$", "saldo climático pago em dinheiro + proveito", contaBase, [], secao, regra),
    correcao: numero(`${id}.atualizacao.correcao`, `Correção monetária pelo IPCA até ${ate} (${forma})`, correcao, "R$", "clima × (fator do IPCA − 1) + proveito × (fator do proveito − 1)", `${reaisCentavos(partes.clima)} × (${numCurto(fC, 6)} − 1) + ${reaisCentavos(partes.proveito)} × (${numCurto(fP, 6)} − 1)`, entF, secao),
    juros: numero(`${id}.atualizacao.juros`, `Juros de mora pela taxa legal até ${ate} (${forma})`, juros, "R$", "pecúnia corrigida × juros acumulados", `${reaisCentavos(corrigido)} × ${num(j, 4)}%`, [entJ], secao, "Juros simples sobre o valor corrigido (Resolução CMN nº 5.171/2024, arts. 6º e 7º), desde o evento (Súmula 54 do STJ)."),
    atualizada: numero(`${id}.atualizacao.total`, `Pecúnia atualizada até ${ate} (${forma})`, base + correcao + juros + partes.semAtualizacao, "R$", "pecúnia + correção + juros", `${reaisCentavos(base + partes.semAtualizacao)} + ${reaisCentavos(correcao)} + ${reaisCentavos(juros)}`, [...entF, entJ], secao, "Fora dos totais, que seguem sem atualização."),
  };
}
