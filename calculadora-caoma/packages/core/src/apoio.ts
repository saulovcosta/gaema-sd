/**
 * Apoio comum aos módulos de incêndio e de mineração: números com proveniência,
 * pendências por passo, parcelas e trajetória da perda em hectares-ano.
 */
import { HA_ANO_POR_HA_PROJETO, GANHO_PROJETO, NOME_ESTADO, estadoEmAberto, type EstadoParcela } from "./comum";
import { haAno, hectares, num, numCurto, reais, reaisCentavos } from "./formato";
import type { Entrada, Numero, Parametro, Unidade } from "./tipos";

export function ent(nome: string, valor: string, fonte = "", dataBase: string | null = null, tabela: string | null = null): Entrada {
  return { nome, valor, fonte, dataBase, tabela };
}

export function entP(nome: string, p: Parametro, valor: string): Entrada {
  return ent(nome, valor, p.fonte, p.dataBase, p.tabela ? `${p.tabela.id} ${p.tabela.versao}` : null);
}

export function numero(
  id: string,
  rotulo: string,
  valor: number,
  unidade: Unidade,
  formula: string,
  conta: string,
  entradas: Entrada[],
  secao: string,
  observacao?: string,
): Numero {
  return observacao === undefined
    ? { id, rotulo, valor, unidade, formula, conta, entradas, secao }
    : { id, rotulo, valor, unidade, formula, conta, entradas, secao, observacao };
}

export function vazio(texto: string | null | undefined): boolean {
  return !texto || texto.trim() === "";
}

/** Pendência ou aviso, ligado ao passo em que se resolve. */
export interface Aviso {
  nivel: "erro" | "aviso" | "info";
  passo: string;
  codigo: string;
  mensagem: string;
  secao?: string;
}

export class Registro {
  readonly lista: Aviso[] = [];
  erro(passo: string, codigo: string, mensagem: string, secao?: string): void {
    this.lista.push(secao ? { nivel: "erro", passo, codigo, mensagem, secao } : { nivel: "erro", passo, codigo, mensagem });
  }
  aviso(passo: string, codigo: string, mensagem: string, secao?: string): void {
    this.lista.push(secao ? { nivel: "aviso", passo, codigo, mensagem, secao } : { nivel: "aviso", passo, codigo, mensagem });
  }
  info(passo: string, codigo: string, mensagem: string, secao?: string): void {
    this.lista.push(secao ? { nivel: "info", passo, codigo, mensagem, secao } : { nivel: "info", passo, codigo, mensagem });
  }
}

// ---------------------------------------------------------------------------
// Parcelas
// ---------------------------------------------------------------------------

export type Natureza = "fazer" | "dinheiro" | "registro";

export interface Parcela {
  id: string;
  nome: string;
  estado: EstadoParcela;
  /** Valor em reais, só quando quantificada (ou zero comprovado). */
  valor: Numero | null;
  /** Medida física, quando houver (ha-ano, ha, tCO2). */
  fisico: Numero[];
  natureza: Natureza;
  /** Por que está neste estado. */
  motivo: string;
  /** O que falta fazer, quando em aberto. */
  diligencia: string;
  secao: string;
}

export function rotuloParcela(p: Parcela): string {
  if (p.estado === "quantificada" && p.valor) return reais(p.valor.valor);
  if (p.estado === "zero_comprovado") return "R$ 0 (zero comprovado)";
  return NOME_ESTADO[p.estado];
}

export function parcial(parcelas: Parcela[]): Parcela[] {
  return parcelas.filter((p) => estadoEmAberto(p.estado));
}

// ---------------------------------------------------------------------------
// Trajetória da perda: déficit d durante a espera w, queda linear de d até r em T, resíduo r depois
// ---------------------------------------------------------------------------

export interface Trajeto {
  area: number;
  d: number;
  r: number;
  /** Anos com o déficit inteiro, do evento até o início efetivo da recuperação. */
  espera: number;
  /** Horizonte de recuperação depois da espera. */
  T: number;
}

/** Perda acumulada (ha-ano) do evento até o ano x, dentro do horizonte da perda interina. */
export function perdaAte(t: Trajeto, x: number): number {
  const fim = t.espera + t.T;
  const ate = Math.max(0, Math.min(x, fim));
  if (ate <= t.espera) return t.area * t.d * ate;
  const u = ate - t.espera;
  const linear = t.T > 0 ? t.d * u + ((t.r - t.d) * u * u) / (2 * t.T) : 0;
  return t.area * (t.d * t.espera + linear);
}

/**
 * Trajetória com intervalos antes da recuperação linear (fogos sucessivos ou trajetória não linear):
 * cada intervalo tem duração e déficit médio; depois, queda linear de d a r em T anos.
 */
export function perdaAteComIntervalos(area: number, intervalos: readonly { anos: number; deficitMedio: number }[], d: number, r: number, T: number, x: number): number {
  let acumulado = 0;
  let inicio = 0;
  for (const i of intervalos) {
    const fim = inicio + i.anos;
    if (x <= inicio) return area * acumulado;
    acumulado += i.deficitMedio * (Math.min(x, fim) - inicio);
    inicio = fim;
  }
  const u = Math.max(0, Math.min(x - inicio, T));
  const linear = T > 0 ? d * u + ((r - d) * u * u) / (2 * T) : 0;
  return area * (acumulado + linear);
}

/** Perda interina total: A × d × espera + A × (d + r) ÷ 2 × T. */
export function perdaInterina(t: Trajeto): number {
  return t.area * t.d * t.espera + (t.area * (t.d + t.r) * t.T) / 2;
}

/** Área de projeto para a perda interina: perda ÷ 20,25. */
export function areaParaPerda(perdaHaAno: number): number {
  return perdaHaAno / HA_ANO_POR_HA_PROJETO;
}

/** Área de projeto permanente para o resíduo: área equivalente ÷ 0,9. */
export function areaParaResiduo(areaEquivalente: number): number {
  return areaEquivalente / GANHO_PROJETO;
}

export { haAno, hectares, num, numCurto, reais };

// ---------------------------------------------------------------------------
// Custo da compensação nos módulos de incêndio e de mineração (Portaria Ibama nº 118/2022)
// ---------------------------------------------------------------------------

export type TecnicaRef = "conducao" | "plantio" | "semeadura" | "outra";

/**
 * Data-base dos custos da Portaria Ibama nº 118/2022 corrigidos pelo IPCA. Vazio = a da tabela
 * (setembro de 2026). Para outra data, informam-se o mês e o número-índice do IPCA do mês.
 */
export interface CorrecaoIpca {
  /** Mês final da correção, "AAAA-MM". */
  mesFinal: string | null;
  /** Número-índice do IPCA no mês final (IBGE, SIDRA, tabela 1737). */
  indiceFinal: number | null;
}

export function correcaoIpcaVazia(): CorrecaoIpca {
  return { mesFinal: null, indiceFinal: null };
}

export interface CompensacaoModulo {
  forma: "especie" | "dinheiro";
  tecnica: TecnicaRef | null;
  formacao: "savanica" | "florestal" | null;
  custoPorHa: Parametro;
  correcao: CorrecaoIpca;
}

export const ROTULO_PORTARIA_118 = "Portaria Ibama nº 118/2022, corrigida pelo IPCA; o orçamento do caso prevalece";
export const TABELA_PORTARIA_118 = "custos-portaria-118-ipca";

export const NOME_TECNICA_REF: Record<TecnicaRef, string> = {
  conducao: "condução da regeneração natural",
  plantio: "plantio total de mudas",
  semeadura: "semeadura direta",
  outra: "outra técnica",
};

export function compensacaoVazia(): CompensacaoModulo {
  return { forma: "especie", tecnica: null, formacao: null, custoPorHa: { valor: null, fonte: "", dataBase: null, tabela: null }, correcao: correcaoIpcaVazia() };
}

/** Item da tabela da Portaria para a técnica e a formação escolhidas ("conducao.savanica"). */
export function itemPortaria(c: { tecnica: string | null; formacao: string | null }): string | null {
  return c.tecnica && c.tecnica !== "outra" && c.formacao ? `${c.tecnica}.${c.formacao}` : null;
}

/** Forma mínima da tabela de custos corrigidos (o pacote de tabelas a fornece). */
export interface TabelaCustosIpca {
  id: string;
  versao: string;
  dataBase: string | null;
  itens: { id: string; valor: number | null; valorPortaria?: number; fonte: string; dataBase: string | null }[];
  correcao?: { indice: string; fonte: string; mesInicial: string; indiceInicial: number; mesFinal: string; indiceFinal: number };
}

function mesBR(m: string): string {
  const [a, mm] = m.split("-");
  const nomes = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  return `${nomes[Number(mm) - 1] ?? mm} de ${a}`;
}

function ultimoDia(m: string): string {
  const [a, mm] = m.split("-").map(Number) as [number, number];
  const d = new Date(Date.UTC(a, mm, 0)).getUTCDate();
  return `${m}-${String(d).padStart(2, "0")}`;
}

/**
 * Custo por hectare da Portaria corrigido pelo IPCA: valor da Portaria × (índice do mês final ÷ índice de
 * outubro de 2022), em centavos. Sem correção informada, usa o mês final da tabela. Devolve null se o item
 * não existir ou se a correção informada estiver incompleta.
 */
export function custoPortariaCorrigido(tabela: TabelaCustosIpca, itemId: string, correcao: CorrecaoIpca | null): Parametro | null {
  const item = tabela.itens.find((i) => i.id === itemId);
  if (!item || item.valor === null) return null;
  const cr = tabela.correcao;
  const outra = correcao && correcao.mesFinal && correcao.indiceFinal !== null && cr && (correcao.mesFinal !== cr.mesFinal || correcao.indiceFinal !== cr.indiceFinal);
  if (!cr || item.valorPortaria === undefined || !outra) {
    return { valor: item.valor, fonte: item.fonte, dataBase: item.dataBase ?? tabela.dataBase, tabela: { id: tabela.id, versao: tabela.versao, item: item.id } };
  }
  const mes = correcao.mesFinal as string;
  const indice = correcao.indiceFinal as number;
  const fator = indice / cr.indiceInicial;
  const valor = Math.round(item.valorPortaria * fator * 100 + 1e-9) / 100;
  return {
    valor,
    fonte: `Portaria Ibama nº 118/2022, Tabela 3, Cerrado: ${reaisCentavos(item.valorPortaria)}/ha, corrigida pelo ${cr.indice} de ${mesBR(cr.mesInicial)} (${num(cr.indiceInicial, 2)}) a ${mesBR(mes)} (${num(indice, 2)}): fator ${numCurto(fator, 5)} (${cr.fonte})`,
    dataBase: ultimoDia(mes),
    tabela: { id: tabela.id, versao: `${tabela.versao}; IPCA até ${mes}`, item: item.id },
  };
}

/** Confere a correção informada: mês e índice juntos, índice positivo. */
export function conferirCorrecao(L: { erro(passo: never, codigo: string, mensagem: string, secao?: string): void }, passo: string, secao: string, c: CorrecaoIpca | null | undefined): void {
  if (!c) return;
  const algum = c.mesFinal !== null || c.indiceFinal !== null;
  if (!algum) return;
  if (!c.mesFinal || !/^\d{4}-\d{2}$/.test(c.mesFinal) || c.indiceFinal === null || !(c.indiceFinal > 0)) {
    L.erro(passo as never, "correcao.incompleta", "Para corrigir os custos da Portaria até outra data, informe o mês e o número-índice do IPCA desse mês (IBGE, SIDRA, tabela 1737).", secao);
  }
}

/** Custo do projeto: área × custo por hectare. A correção monetária já vem no custo por hectare. */
export function custoDaCompensacao(L: Registro, passo: string, secao: string, area: number, c: CompensacaoModulo): Numero | null {
  const cph = c.custoPorHa;
  if (cph.valor === null) {
    L.erro(passo, "comp.custo", "Informe o custo por hectare do projeto de compensação. Escolha a técnica e a formação para usar a referência da Portaria Ibama nº 118/2022, corrigida pelo IPCA, ou informe o orçamento do caso.", secao);
    return null;
  }
  const daPortaria = cph.tabela?.id === TABELA_PORTARIA_118;
  if (daPortaria) L.info(passo, "comp.portaria", `Custo por hectare da ${ROTULO_PORTARIA_118}.`, secao);
  if (cph.tabela === null && vazio(cph.fonte)) L.aviso(passo, "comp.fonte", "Informe a fonte do custo por hectare do projeto de compensação.", secao);
  const v = area * cph.valor;
  return numero(
    "comp.custo",
    "Custo do projeto de compensação",
    v,
    "R$",
    "Área de compensação × custo por hectare",
    `${num(area, 4)} ha × ${reaisCentavos(cph.valor)} = ${reais(v)}`,
    [ent("Área de compensação", hectares(area, 4)), entP("Custo por hectare", cph, reaisCentavos(cph.valor))],
    secao,
    daPortaria ? `${ROTULO_PORTARIA_118}.` : undefined,
  );
}

// ---------------------------------------------------------------------------
// Deduções por pagamento ou execução em outra esfera (NT 026/2026, seção 7.1 e Quadro 2;
// NT 027/2026, seção 2.3)
// ---------------------------------------------------------------------------

export type EsferaDeducao = "administrativa" | "penal" | "civel";

export const NOME_ESFERA: Record<EsferaDeducao, string> = {
  administrativa: "via administrativa (órgão ambiental)",
  penal: "prestação pecuniária penal",
  civel: "outra ação ou acordo cível",
};

export interface DeducaoOutraEsfera {
  id: string;
  esfera: EsferaDeducao;
  /** Id da parcela do mesmo objeto (recuperação, compensação, clima, proveito...). */
  parcela: string;
  descricao: string;
  valor: number | null;
  /** Comprovante do pagamento ou da execução. */
  prova: string;
  /** Multa, ainda que convertida em serviços ambientais: é sanção e nunca se abate. */
  multa: boolean;
}

export function deducaoVazia(id: string): DeducaoOutraEsfera {
  return { id, esfera: "administrativa", parcela: "", descricao: "", valor: null, prova: "", multa: false };
}

export interface ResultadoDeducoes {
  aceitas: { deducao: DeducaoOutraEsfera; abatido: number; parcela: string }[];
  recusadas: { deducao: DeducaoOutraEsfera; motivo: string }[];
  /** Total abatido, em reais; null quando nada foi abatido. */
  total: Numero | null;
  /** Abatido por parcela (id → reais). */
  porParcela: Record<string, number>;
}

/**
 * Abate o que já foi pago ou executado pelo mesmo objeto, na extensão demonstrada, até o valor da
 * parcela; a multa nunca se abate; o que a outra esfera não alcançou continua exigível.
 */
export function conciliarDeducoes(
  L: Registro,
  passo: string,
  secao: string,
  lista: DeducaoOutraEsfera[],
  parcelas: { id: string; nome: string; valor: number | null }[],
  secaoMulta: string,
): ResultadoDeducoes {
  const aceitas: ResultadoDeducoes["aceitas"] = [];
  const recusadas: ResultadoDeducoes["recusadas"] = [];
  const porParcela: Record<string, number> = {};
  for (const x of lista) {
    const p = parcelas.find((k) => k.id === x.parcela);
    let motivo = "";
    if (x.multa) motivo = `A multa, ainda que convertida em serviços ambientais, é sanção e não se abate (${secaoMulta}).`;
    else if (x.valor === null || !Number.isFinite(x.valor) || x.valor <= 0) motivo = "Sem valor informado.";
    else if (vazio(x.prova)) motivo = "Sem prova do pagamento ou da execução: o abatimento só vale na extensão demonstrada.";
    else if (!p) motivo = "Escolha a parcela do mesmo objeto.";
    else if (p.valor === null) motivo = `A parcela “${p.nome}” não tem valor calculado: não há o que abater.`;
    if (motivo) {
      recusadas.push({ deducao: x, motivo });
      continue;
    }
    const parcela = p as { id: string; nome: string; valor: number };
    const usado = porParcela[parcela.id] ?? 0;
    const cabe = Math.max(0, parcela.valor - usado);
    const abatido = Math.min(cabe, x.valor as number);
    if (abatido <= 0) {
      recusadas.push({ deducao: x, motivo: `A parcela “${parcela.nome}” já foi abatida até o seu valor.` });
      continue;
    }
    porParcela[parcela.id] = usado + abatido;
    aceitas.push({ deducao: x, abatido, parcela: parcela.id });
    if (abatido < (x.valor as number)) {
      L.aviso(passo, `deducao.${x.id}.limite`, `Dedução “${x.descricao || x.id}”: abatidos ${reais(abatido)} de ${reais(x.valor as number)}, até o valor da parcela “${parcela.nome}”. O excedente não alcança outra parcela.`, secao);
    }
  }
  for (const r of recusadas) L.aviso(passo, `deducao.${r.deducao.id}.recusada`, `Dedução “${r.deducao.descricao || r.deducao.id}” não abatida: ${r.motivo}`, secao);
  const soma = aceitas.reduce((s, a) => s + a.abatido, 0);
  const total =
    aceitas.length > 0
      ? numero(
          "deducoes.total",
          "Pagamentos ou execuções em outra esfera abatidos pelo mesmo objeto",
          soma,
          "R$",
          "Σ min(valor comprovado, saldo da parcela do mesmo objeto)",
          aceitas.map((a) => reais(a.abatido)).join(" + ") + ` = ${reais(soma)}`,
          aceitas.map((a) => ent(`${NOME_ESFERA[a.deducao.esfera]}: ${a.deducao.descricao || a.deducao.id}`, `${reais(a.abatido)} na parcela ${parcelas.find((k) => k.id === a.parcela)?.nome ?? a.parcela}`, a.deducao.prova)),
          secao,
          "O que a outra esfera não alcançou continua exigível. Não muda o valor do dano: abate o que já foi pago ou executado.",
        )
      : null;
  if (total) L.info(passo, "deducoes.aceitas", `Abatidos ${reais(soma)} já pagos ou executados pelo mesmo objeto em outra esfera.`, secao);
  return { aceitas, recusadas, total, porParcela };
}
