/**
 * Apoio comum aos módulos de incêndio e de mineração: números com proveniência,
 * pendências por passo, parcelas e trajetória da perda em hectares-ano.
 */
import { HA_ANO_POR_HA_PERMANENTE, HA_ANO_POR_HA_PROJETO, GANHO_PROJETO, NOME_ESTADO, estadoEmAberto, type EstadoParcela } from "./comum";
import { haAno, hectares, num, numCurto, reais, reaisCentavos } from "./formato";
import type { Entrada, Numero, Parametro, Permanencia, Unidade } from "./tipos";
import type { PerdaPonderada } from "./regua";
import type { ValorPago } from "./atualizacao";
import { custoEmDinheiro, faltasDoOrcamento, type ContextoOrcamento, type OrcamentoFonte } from "./orcamento";

export function ent(nome: string, valor: string, fonte = "", dataBase: string | null = null, tabela: string | null = null): Entrada {
  return { nome, valor, fonte, dataBase, tabela };
}

/** Fonte da entrada que é resultado da própria memória, com o quadro onde está a conta (versão 1.5.11). */
export const FONTE_RESULTADO = 'resultado desta memória, com a conta no quadro "Fórmula e conta de cada número"';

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
 * (último IPCA divulgado antes do cálculo). Para outra data, informam-se o mês e o número-índice do IPCA do mês.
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
  /** Técnicas combinadas, cada uma com a fração da área (versão 1.4.0); vazio = técnica única. */
  tecnicas: ParteTecnica[];
  /** Proteção permanente do projeto (padrão) ou a declaração de que ela não haverá, que leva à conta simples (versão 1.5.14). */
  permanencia: Permanencia;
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
  return { forma: "especie", tecnica: null, formacao: null, custoPorHa: { valor: null, fonte: "", dataBase: null, tabela: null }, correcao: correcaoIpcaVazia(), tecnicas: [], permanencia: "permanente" };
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

/** Áreas da compensação do incêndio e da mineração, pela régua única (versão 1.5.14). */
export interface AreasDaCompensacao {
  areaPerda: Numero;
  areaResiduo: Numero;
  areaTotal: Numero;
  /** Perda ponderada e quadro ano a ano, só com proteção permanente. */
  ponderada: PerdaPonderada | null;
  /** A conta em uma frase, que abre a memória. */
  frase: string;
}

const haAnoT = (v: number): string => `${num(v, 2)} hectares-ano`;

/** A conta da compensação em uma frase: perda, valor na data do acordo e área. */
export function fraseDaCompensacao(o: { PI: number; residuo: number; ponderada: { Pc: number; F: number; R: number } | null; area: number; marco?: string }): string {
  const marco = o.marco ?? "data do acordo";
  if (o.ponderada) {
    const S = o.ponderada.Pc + o.ponderada.F + o.ponderada.R;
    return o.residuo > 0
      ? `A perda de ${haAnoT(o.PI)}, somada ao déficit permanente de ${num(o.residuo, 2)} hectares equivalentes e trazida à ${marco} a 3% ao ano, vale ${haAnoT(S)}. Cada hectare de projeto permanente devolve 24,59. Por isso, a compensação é de ${hectares(o.area)}.`
      : `A perda de ${haAnoT(o.PI)}, trazida à ${marco} a 3% ao ano, vale ${haAnoT(S)}. Cada hectare de projeto permanente devolve 24,59. Por isso, a compensação é de ${hectares(o.area)}.`;
  }
  return `A perda soma ${haAnoT(o.PI)}. Sem proteção permanente, cada hectare de projeto devolve 20,25 em 30 anos${o.residuo > 0 ? `, e o déficit permanente de ${num(o.residuo, 2)} hectares equivalentes divide-se por 0,9` : ""}. Por isso, a compensação é de ${hectares(o.area)}.`;
}

/**
 * Com proteção permanente, área = (perda passada capitalizada + perda futura descontada + déficit permanente) ÷ 24,59.
 * Sem ela, conta simples: perda ÷ 20,25 + déficit ÷ 0,9 (NT 027/2026 e NT 028/2026, seções 3.3 e 3.4).
 */
export function dimensionarCompensacao(o: { PI: number; residuo: number; perda: PerdaPonderada; permanencia: Permanencia; secaoPerda: string; secaoResiduo: string }): AreasDaCompensacao {
  const { PI, residuo, perda: w } = o;
  const G = HA_ANO_POR_HA_PERMANENTE;
  if (o.permanencia === "permanente") {
    const aP = (w.Pc + w.F) / G;
    const aR = w.R / G;
    const eGanho = ent("Ganho por hectare de projeto permanente", "24,59 ha-ano, a 3% ao ano", o.secaoPerda);
    return {
      areaPerda: numero("comp.perda", "Projeto para a perda interina", aP, "ha", "(Perda passada capitalizada + perda futura descontada) ÷ 24,59 ha-ano por hectare de projeto permanente", `(${num(w.Pc, 4)} + ${num(w.F, 4)}) ÷ ${num(G, 4)} = ${num(aP, 4)} ha`, [ent("Perda passada, capitalizada até o acordo a 3% ao ano", haAno(w.Pc, 4), FONTE_RESULTADO), ent("Perda futura, descontada até o acordo a 3% ao ano", haAno(w.F, 4), FONTE_RESULTADO), eGanho], o.secaoPerda),
      areaResiduo: numero("comp.residuo", "Projeto permanente para o dano residual", aR, "ha", "Déficit permanente descontado ÷ 24,59 ha-ano por hectare de projeto permanente", `${num(w.R, 4)} ÷ ${num(G, 4)} = ${num(aR, 4)} ha`, [ent("Dano residual", `${num(residuo, 2)} ha equivalentes`, FONTE_RESULTADO), ent("Déficit permanente, desde o fim da recuperação, descontado até o acordo", haAno(w.R, 4), FONTE_RESULTADO), eGanho], o.secaoResiduo),
      areaTotal: numero("comp.total", "Compensação total", aP + aR, "ha", "Projeto da perda interina + projeto do residual", `${num(aP, 4)} + ${num(aR, 4)} = ${num(aP + aR, 4)} ha`, [], o.secaoPerda),
      ponderada: w,
      frase: fraseDaCompensacao({ PI, residuo, ponderada: w, area: aP + aR }),
    };
  }
  const aP = areaParaPerda(PI);
  const aR = areaParaResiduo(residuo);
  return {
    areaPerda: numero("comp.perda", "Projeto para a perda interina", aP, "ha", "Perda interina ÷ 20,25 ha-ano por hectare de projeto", `${num(PI, 2)} ÷ ${num(HA_ANO_POR_HA_PROJETO, 2)} = ${num(aP, 4)} ha`, [ent("Perda interina", haAno(PI, 2), FONTE_RESULTADO), ent("Ganho por hectare de projeto, sem proteção permanente", `${num(HA_ANO_POR_HA_PROJETO, 2)} ha-ano`, o.secaoPerda)], o.secaoPerda),
    areaResiduo: numero("comp.residuo", "Projeto permanente para o dano residual", aR, "ha", "Área equivalente ÷ 0,9", `${num(residuo, 2)} ÷ ${numCurto(GANHO_PROJETO, 2)} = ${num(aR, 4)} ha`, [ent("Dano residual", `${num(residuo, 2)} ha equivalentes`, FONTE_RESULTADO), ent("Ganho permanente", "90%", o.secaoResiduo)], o.secaoResiduo),
    areaTotal: numero("comp.total", "Compensação total", aP + aR, "ha", "Projeto da perda interina + projeto do residual", `${num(aP, 4)} + ${num(aR, 4)} = ${num(aP + aR, 4)} ha`, [], o.secaoPerda),
    ponderada: null,
    frase: fraseDaCompensacao({ PI, residuo, ponderada: null, area: aP + aR }),
  };
}

/** Aviso do dano residual quando o técnico declara que não haverá proteção permanente. */
export function avisoResidualSemPermanencia(areaResiduo: number, secao: string): string {
  return `Sem proteção permanente, o dano residual não fica satisfeito. A compensação dele pede sempre projeto permanente, de cerca de ${hectares(areaResiduo)}, ou o pagamento do custo dessa área (${secao}).`;
}

/** Referência de custo da compensação: técnicas combinadas, se marcadas, ou a técnica única. */
export function referenciaDaCompensacao(tabela: TabelaCustosIpca, c: CompensacaoModulo): Parametro | null {
  if ((c.tecnicas ?? []).length >= 2) return custoCombinado(tabela, c.formacao, c.tecnicas, c.correcao ?? null).param;
  const item = itemPortaria(c);
  return item ? custoPortariaCorrigido(tabela, item, c.correcao ?? null) : null;
}

export function custoDaCompensacao(L: Registro, passo: string, secao: string, area: number, c: CompensacaoModulo, orc?: { fonte: OrcamentoFonte; ctx: ContextoOrcamento }): Numero | null {
  if ((c.tecnicas ?? []).length >= 2) {
    const soma = somaTecnicas(c.tecnicas);
    if (c.tecnicas.some((x) => x.fracao === null) || Math.abs(soma - 1) > 1e-6) {
      L.erro(passo, "comp.tecnicas", `As técnicas marcadas somam ${num(soma * 100, 1)}% da área: a soma precisa dar 100%.`, secao);
      return null;
    }
  }
  const cph = c.custoPorHa;
  if (cph.valor === null) {
    L.erro(passo, "comp.custo", "Informe o custo por hectare do projeto de compensação. Escolha a técnica e a formação para usar a referência da Portaria Ibama nº 118/2022, corrigida pelo IPCA, ou informe o orçamento do caso.", secao);
    return null;
  }
  const daPortaria = cph.tabela?.id === TABELA_PORTARIA_118;
  if (daPortaria) L.info(passo, "comp.portaria", `Custo por hectare da ${ROTULO_PORTARIA_118}.`, secao);
  if (cph.tabela === null && vazio(cph.fonte)) L.aviso(passo, "comp.fonte", "Informe a fonte do custo por hectare do projeto de compensação.", secao);
  if (orc) for (const m of faltasDoOrcamento(orc.fonte, "Compensação", cph, orc.fonte.fonte === "projeto_aprovado", orc.ctx)) L.erro(passo, "orcamento.compensacao", m, orc.ctx.secao);
  // Em dinheiro vale o custo da execução por terceiro, nunca abaixo do custo de quem executa.
  if (orc && c.forma === "dinheiro" && orc.fonte.insumosProprios) {
    const cd = custoEmDinheiro(orc.fonte, cph.valor, orc.ctx);
    if (cd.falta) L.erro(passo, "orcamento.terceiro", cd.falta, orc.ctx.secao);
    if (cd.custo) {
      if (cd.custo.porHa + 0.005 < cph.valor) L.erro(passo, "esforco.dinheiro", `O valor em dinheiro (${reais(area * cd.custo.porHa)} = ${num(area, 4)} × ${reaisCentavos(cd.custo.porHa)}) fica abaixo do custo de quem executa (${reais(area * cph.valor)} = ${num(area, 4)} × ${reaisCentavos(cph.valor)}). Quem paga não desembolsa menos do que quem executa (${orc.ctx.secao}).`, orc.ctx.secao);
      const vd = area * cd.custo.porHa;
      return numero("comp.custo", "Custo do projeto de compensação", vd, "R$", "Área de compensação × custo por hectare da execução por terceiro", `${num(area, 4)} ha × ${reaisCentavos(cd.custo.porHa)} = ${reais(vd)}`, [ent("Área de compensação", hectares(area, 4), FONTE_RESULTADO), ent("Custo por hectare da execução por terceiro", reaisCentavos(cd.custo.porHa), cd.custo.origem), ...cd.custo.base.map((x) => entP(x.nome, x.p, reaisCentavos(x.p.valor ?? 0)))], secao, `Quem paga não desembolsa menos do que quem executa: vale o custo da execução por terceiro, sem abatimento de insumos próprios (${orc.ctx.secao}).`);
    }
  }
  const v = area * cph.valor;
  return numero(
    "comp.custo",
    "Custo do projeto de compensação",
    v,
    "R$",
    "Área de compensação × custo por hectare",
    `${num(area, 4)} ha × ${reaisCentavos(cph.valor)} = ${reais(v)}`,
    [ent("Área de compensação", hectares(area, 4), FONTE_RESULTADO), entP("Custo por hectare", cph, reaisCentavos(cph.valor))],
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

/**
 * Tipo do pagamento ou da execução em outra esfera (versão 1.3.1). As sanções nunca se abatem; os tipos
 * reparatórios abatem-se pelo mesmo objeto, na extensão demonstrada e até a parcela (NT 026/2026, seção 7.1).
 */
export type TipoDeducao =
  | "prestacao_pecuniaria"
  | "composicao_transacao"
  | "reparacao_suspensao"
  | "valor_minimo_sentenca"
  | "projeto_orgao_ambiental"
  | "multa_administrativa"
  | "multa_convertida"
  | "multa_penal"
  | "servicos_comunidade";

export interface InfoTipoDeducao {
  nome: string;
  esfera: EsferaDeducao;
  base: string;
  /** Sanção: nunca se abate; a mensagem diz por quê. */
  bloqueio: string | null;
}

export const TIPOS_DEDUCAO: Record<TipoDeducao, InfoTipoDeducao> = {
  prestacao_pecuniaria: { nome: "Prestação pecuniária penal", esfera: "penal", base: "Lei nº 9.605/1998, art. 12", bloqueio: null },
  composicao_transacao: { nome: "Composição do dano para a transação penal", esfera: "penal", base: "Lei nº 9.605/1998, art. 27", bloqueio: null },
  reparacao_suspensao: { nome: "Reparação comprovada na suspensão condicional do processo", esfera: "penal", base: "Lei nº 9.605/1998, art. 28, I", bloqueio: null },
  valor_minimo_sentenca: { nome: "Valor mínimo de reparação fixado na sentença penal e pago", esfera: "penal", base: "Lei nº 9.605/1998, art. 20", bloqueio: null },
  projeto_orgao_ambiental: { nome: "Reparação executada em projeto aprovado pelo órgão ambiental", esfera: "administrativa", base: "NT 026/2026, seção 7.1", bloqueio: null },
  multa_administrativa: { nome: "Multa administrativa", esfera: "administrativa", base: "CF, art. 225, § 3º", bloqueio: "A multa administrativa é sanção: não mede o dano e não se abate da reparação (CF, art. 225, § 3º; NT 026/2026, seção 7.1)." },
  multa_convertida: { nome: "Multa convertida em serviços ambientais", esfera: "administrativa", base: "Decreto nº 6.514/2008, arts. 141 e 143", bloqueio: "A multa convertida em serviços ambientais continua sanção: a conversão não recai sobre a reparação do dano da própria infração, e o autuado continua obrigado a repará-lo (Decreto nº 6.514/2008, arts. 141 e 143)." },
  multa_penal: { nome: "Multa penal", esfera: "penal", base: "NT 026/2026, seção 7.1", bloqueio: "A multa penal é sanção penal propriamente dita e não se abate da reparação (NT 026/2026, seção 7.1)." },
  servicos_comunidade: { nome: "Prestação de serviços à comunidade", esfera: "penal", base: "NT 026/2026, seção 7.1", bloqueio: "A prestação de serviços à comunidade é sanção penal propriamente dita e não se abate da reparação (NT 026/2026, seção 7.1)." },
};

/**
 * Tipo com a citação da nota do módulo em uso. A regra é a mesma nas notas (NT 026/2026, seção 7.1; NT 027/2026,
 * seção 2.2), e cada módulo cita a própria.
 */
export function infoDeducao(tipo: TipoDeducao, secaoNota?: string): InfoTipoDeducao {
  const i = TIPOS_DEDUCAO[tipo];
  if (!secaoNota) return i;
  const trocar = (t: string): string => t.replace("NT 026/2026, seção 7.1", secaoNota);
  return { ...i, base: trocar(i.base), bloqueio: i.bloqueio === null ? null : trocar(i.bloqueio) };
}

/** Rótulo do tipo para quadros e listas. */
export function nomeDeducao(d: DeducaoOutraEsfera, secaoNota?: string): string {
  if (!d.tipo) return "tipo não escolhido";
  const i = infoDeducao(d.tipo, secaoNota);
  return `${i.nome} (${i.base})`;
}

export interface DeducaoOutraEsfera {
  id: string;
  /** Tipo do pagamento ou da execução; define a esfera e se pode ser abatido. */
  tipo: TipoDeducao | null;
  esfera: EsferaDeducao;
  /** Id da parcela do mesmo objeto (recuperação, compensação, clima, proveito...). */
  parcela: string;
  descricao: string;
  valor: number | null;
  /** Comprovante do pagamento ou da execução. */
  prova: string;
  /** Multa, ainda que convertida em serviços ambientais: é sanção e nunca se abate. */
  multa: boolean;
  /** Data do pagamento ou da execução (versão 1.5.14): até ela, os juros da parcela correm sobre o total. */
  dataPagamento: string | null;
}

export function deducaoVazia(id: string): DeducaoOutraEsfera {
  return { id, tipo: null, esfera: "administrativa", parcela: "", descricao: "", valor: null, prova: "", multa: false, dataPagamento: null };
}

export interface ResultadoDeducoes {
  aceitas: { deducao: DeducaoOutraEsfera; abatido: number; parcela: string }[];
  recusadas: { deducao: DeducaoOutraEsfera; motivo: string }[];
  /** Total abatido, em reais; null quando nada foi abatido. */
  total: Numero | null;
  /** Abatido por parcela (id → reais). */
  porParcela: Record<string, number>;
}

/** Saldo da parcela depois do que já foi pago ou executado em outra esfera, sem valor negativo. */
export function saldoDaParcela(valor: number, abatido: number | undefined): number {
  return Math.max(0, valor - (abatido ?? 0));
}

/** Valores já pagos nas parcelas que a forma de cumprir paga em dinheiro, para os juros até o pagamento (versão 1.5.14). */
export function valoresPagos(aceitas: ResultadoDeducoes["aceitas"], emDinheiro: Record<ValorPago["parcela"], boolean>): ValorPago[] {
  const alvo: Record<string, ValorPago["parcela"]> = { clima: "clima", proveito: "proveito", combate: "combate", compensacao: "compensacao", restauracao: "compensacao" };
  return aceitas.flatMap((x) => {
    const p = alvo[x.parcela];
    return p && emDinheiro[p] ? [{ id: x.deducao.id, parcela: p, valor: x.abatido }] : [];
  });
}

/** Nota dos números que já saem líquidos (versão 1.5.12). */
export function notaAbatido(valor: number): string | undefined {
  return valor > 0.005 ? `Já descontados ${reais(valor)} pagos ou executados pelo mesmo objeto em outra esfera.` : undefined;
}

/** Frase única dos documentos e da tela: quanto já foi pago ou executado, por parcela (versão 1.5.12). */
export function textoAbatido(r: ResultadoDeducoes, parcelas: { id: string; nome: string }[]): string | null {
  const l = Object.entries(r.porParcela).filter(([, v]) => v > 0.005);
  if (!l.length) return null;
  const itens = l.map(([id, v]) => `${reais(v)} na parcela “${parcelas.find((x) => x.id === id)?.nome ?? id}”`);
  return `Já pago ou executado em outra esfera, pelo mesmo objeto: ${itens.length === 1 ? itens[0] : `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`}. O valor do dano fica inteiro na memória, e os valores a executar e a pagar trazem só o saldo.`;
}

/** A mesma frase, para o quadro cuja linha já traz o rótulo "Já pago ou executado em outra esfera". */
export function semRotuloAbatido(t: string): string {
  return t.replace(/^Já pago ou executado em outra esfera, pelo mesmo objeto: /, "Pelo mesmo objeto: ");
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
  secaoNota?: string,
): ResultadoDeducoes {
  const aceitas: ResultadoDeducoes["aceitas"] = [];
  const recusadas: ResultadoDeducoes["recusadas"] = [];
  const porParcela: Record<string, number> = {};
  for (const x of lista) {
    const p = parcelas.find((k) => k.id === x.parcela);
    let motivo = "";
    const info = x.tipo ? infoDeducao(x.tipo, secaoNota) : null;
    if (info?.bloqueio) motivo = info.bloqueio;
    else if (x.multa) motivo = `A multa, ainda que convertida em serviços ambientais, é sanção e não se abate (${secaoMulta}).`;
    else if (!info) motivo = "Escolha o tipo do pagamento ou da execução: só os tipos reparatórios se abatem.";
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
          aceitas.map((a) => ent(`${nomeDeducao(a.deducao, secaoNota)}: ${a.deducao.descricao || a.deducao.id}`, `${reais(a.abatido)} na parcela ${parcelas.find((k) => k.id === a.parcela)?.nome ?? a.parcela}`, a.deducao.prova)),
          secao,
          "O que a outra esfera não alcançou continua exigível. Não muda o valor do dano: abate o que já foi pago ou executado.",
        )
      : null;
  if (total) L.info(passo, "deducoes.aceitas", `Abatidos ${reais(soma)} já pagos ou executados pelo mesmo objeto em outra esfera.`, secao);
  return { aceitas, recusadas, total, porParcela };
}

// ---------------------------------------------------------------------------
// Restauração ativa (NT 026/2026, seção 5.4; NT 027/2026 e NT 028/2026, seção 3.2)
// ---------------------------------------------------------------------------

export type TecnicaAtiva = "plantio" | "semeadura" | "enriquecimento";

export const NOME_TECNICA_ATIVA: Record<TecnicaAtiva, string> = { plantio: "plantio total de mudas", semeadura: "semeadura direta", enriquecimento: "enriquecimento" };

export interface RestauracaoAtiva {
  tecnica: TecnicaAtiva | null;
  /** Área restaurada na própria área atingida (ha). */
  areaLesadaHa: number | null;
  /** Área restaurada em área receptora adicional (ha). */
  areaReceptoraHa: number | null;
  /** Custo comprovado do investimento (R$ total, com data-base e fonte). */
  custoComprovado: Parametro;
  /** Diagnóstico da área receptora e se ele indica intervenção ativa (regeneração insuficiente). */
  diagnosticoReceptora: string;
  receptoraPedeIntervencao: import("./comum").Circunstancia;
  /** Marcos de verificação do projeto. */
  marcos: string;
  /** Ganho do projeto maior que o da conta, demonstrado em parecer (1,25 = 25% maior). */
  ganhoRelativo: number | null;
  parecerGanho: string;
}

export function restauracaoAtivaVazia(): RestauracaoAtiva {
  return {
    tecnica: null,
    areaLesadaHa: null,
    areaReceptoraHa: null,
    custoComprovado: { valor: null, fonte: "", dataBase: null, tabela: null },
    diagnosticoReceptora: "",
    receptoraPedeIntervencao: { resposta: "nao_apurado", evidencia: "" },
    marcos: "",
    ganhoRelativo: null,
    parecerGanho: "",
  };
}

export interface QuitacaoEmEspecie {
  parcela: string;
  situacao: "quitado em espécie" | "quitado em parte" | "pendente de prova" | "a verificar nos marcos" | "não alcançada";
  detalhe: string;
}

export interface ResultadoRestauracao {
  /** O que o investimento cumpre em espécie, na ordem da nota. Nunca abate a medida do dano. */
  quitacao: QuitacaoEmEspecie[];
  /** Divisor da área exigida da compensação (1 = sem efeito). */
  fatorGanho: number;
  custo: Numero | null;
}

/** Há restauração ativa informada? */
export function temRestauracaoAtiva(r: RestauracaoAtiva | null | undefined): boolean {
  return !!r && (r.tecnica !== null || r.areaLesadaHa !== null || r.areaReceptoraHa !== null);
}

/**
 * Avalia a restauração ativa: o que ela cumpre em espécie (recuperação, compensação em área receptora
 * adicional e clima por medição nos marcos) e, com parecer, o ganho maior que reduz a área exigida.
 */
type RegistroQualquer = {
  erro(passo: never, codigo: string, mensagem: string, secao?: string): void;
  aviso(passo: never, codigo: string, mensagem: string, secao?: string): void;
  info(passo: never, codigo: string, mensagem: string, secao?: string): void;
};

export function avaliarRestauracaoAtiva(
  L0: RegistroQualquer,
  passo: string,
  secao: string,
  r: RestauracaoAtiva | null | undefined,
  e: { areaRecuperar: number | null; areaCompensacao: number | null; tecnicaCompensacao: string | null; climaSoCo2Adicional: boolean },
): ResultadoRestauracao {
  const L = L0 as unknown as Registro;
  const vazioR: ResultadoRestauracao = { quitacao: [], fatorGanho: 1, custo: null };
  if (!r || !temRestauracaoAtiva(r)) return vazioR;
  if (r.tecnica === null) L.aviso(passo, "restauracao.tecnica", "Restauração ativa: escolha a técnica (plantio, semeadura ou enriquecimento).", secao);
  if (vazio(r.marcos)) L.aviso(passo, "restauracao.marcos", "Restauração ativa: informe os marcos de verificação; o cumprimento em espécie se confirma neles.", secao);
  const custoV = r.custoComprovado.valor;
  let custo: Numero | null = null;
  if (custoV !== null) {
    if (vazio(r.custoComprovado.fonte)) L.aviso(passo, "restauracao.custoFonte", "Restauração ativa: informe a comprovação do custo (notas, contratos, relatório).", secao);
    if (r.custoComprovado.dataBase === null) L.aviso(passo, "restauracao.custoData", "Restauração ativa: informe a data-base do custo comprovado.", secao);
    custo = numero("restauracao.custo", "Investimento comprovado em restauração ativa", custoV, "R$", "Custo comprovado", reais(custoV), [entP("Custo comprovado", r.custoComprovado, reais(custoV))], secao, "Cumpre em espécie as parcelas a que corresponde; não reduz a medida do dano.");
  }
  // Ganho maior demonstrado em parecer: a área de projeto exigida diminui na proporção (NT 026/2026, seção 5.4).
  let fatorGanho = 1;
  if (r.ganhoRelativo !== null) {
    if (!(r.ganhoRelativo > 0)) L.aviso(passo, "restauracao.ganho", "Restauração ativa: o ganho relativo deve ser positivo (1,25 = 25% maior que o da conta). O valor foi desconsiderado.", secao);
    else if (vazio(r.parecerGanho)) L.aviso(passo, "restauracao.parecer", "Restauração ativa: o ganho maior só vale com parecer que o demonstre. Sem o parecer, o ganho foi desconsiderado e a área exigida não muda.", secao);
    else {
      fatorGanho = r.ganhoRelativo;
      if (fatorGanho < 1) L.aviso(passo, "restauracao.ganhoMenor", "Restauração ativa: ganho relativo menor que 1 aumenta a área exigida; confira o parecer.", secao);
    }
  } else if (r.receptoraPedeIntervencao.resposta === "nao") {
    L.info(passo, "restauracao.semCredito", "A área receptora não pede intervenção ativa: plantio onde a regeneração bastaria não aumenta os hectares de crédito, salvo parecer que demonstre ganho mais rápido ou maior.", secao);
  }
  if (r.receptoraPedeIntervencao.resposta === "sim" && e.tecnicaCompensacao === "conducao") {
    L.aviso(passo, "restauracao.orcamento", "O diagnóstico da área receptora indica intervenção ativa: a compensação é orçada pelo custo da técnica indicada, e não pela condução da regeneração natural.", secao);
  }
  const quitacao: QuitacaoEmEspecie[] = [];
  const lesada = r.areaLesadaHa ?? 0;
  if (e.areaRecuperar !== null && lesada > 0) {
    const ok = lesada + 1e-9 >= e.areaRecuperar;
    quitacao.push({ parcela: "Recuperação da área atingida", situacao: ok ? "quitado em espécie" : "quitado em parte", detalhe: ok ? `${hectares(lesada)} restaurados na própria área.` : `${hectares(lesada)} de ${hectares(e.areaRecuperar)}; faltam ${hectares(e.areaRecuperar - lesada)}.` });
  } else quitacao.push({ parcela: "Recuperação da área atingida", situacao: "não alcançada", detalhe: "Sem restauração informada na própria área." });
  const receptora = r.areaReceptoraHa ?? 0;
  if (e.areaCompensacao !== null && receptora > 0) {
    const exigida = e.areaCompensacao / fatorGanho;
    const ok = receptora + 1e-9 >= exigida;
    quitacao.push({ parcela: "Compensação (área receptora adicional)", situacao: ok ? "quitado em espécie" : "quitado em parte", detalhe: (ok ? `${hectares(receptora)} em área receptora adicional, para ${hectares(exigida)} exigidos` : `${hectares(receptora)} de ${hectares(exigida)} exigidos; faltam ${hectares(exigida - receptora)}`) + (fatorGanho !== 1 ? ` (área da conta, ${hectares(e.areaCompensacao)}, ÷ ganho demonstrado em parecer, ${num(fatorGanho, 2)}).` : ".") });
    if (vazio(r.diagnosticoReceptora)) L.aviso(passo, "restauracao.diagnostico", "Restauração ativa: informe o diagnóstico da área receptora (potencial de regeneração).", secao);
  } else quitacao.push({ parcela: "Compensação (área receptora adicional)", situacao: "não alcançada", detalhe: "Sem restauração informada em área receptora adicional." });
  quitacao.push({
    parcela: "Dano climático",
    situacao: "a verificar nos marcos",
    detalhe: e.climaSoCo2Adicional ? "Só o ganho de CO₂ adicional à rebrota, medido nos marcos, com parecer (NT 027/2026, seção 3.5)." : "Na medida do carbono fixado e verificado nos marcos.",
  });
  // Campos obrigatórios (versão 1.3.1): sem eles, o que seria quitado fica pendente de prova.
  const faltam: string[] = [];
  if (r.tecnica === null) faltam.push("técnica");
  if (r.custoComprovado.valor === null || vazio(r.custoComprovado.fonte) || r.custoComprovado.dataBase === null) faltam.push("custo comprovado, com fonte e data-base");
  if (vazio(r.marcos)) faltam.push("marcos de verificação");
  if (receptora > 0 && vazio(r.diagnosticoReceptora)) faltam.push("diagnóstico da área receptora");
  if (faltam.length) {
    for (const q of quitacao)
      if (q.situacao === "quitado em espécie" || q.situacao === "quitado em parte") {
        q.situacao = "pendente de prova";
        q.detalhe = `${q.detalhe} Falta: ${faltam.join("; ")}.`;
      }
    L.aviso(passo, "restauracao.obrigatorios", `Restauração ativa pendente de prova: falta ${faltam.join("; ")}.`, secao);
  }
  L.info(passo, "restauracao.naoAbate", "A restauração ativa cumpre em espécie, mas não reduz a medida do dano: nunca abate a perda passada, as sanções nem o dano moral coletivo.", secao);
  return { quitacao, fatorGanho, custo };
}


// ---------------------------------------------------------------------------
// Técnicas combinadas (NT 026/2026, seção 5.4; NT 027/2026 e NT 028/2026, parágrafo de custos)
// ---------------------------------------------------------------------------

export type TecnicaCusto = "conducao" | "semeadura" | "plantio";

export const NOME_TECNICA_CUSTO: Record<TecnicaCusto, string> = { conducao: "condução da regeneração natural", semeadura: "semeadura direta", plantio: "plantio total de mudas" };

/** Parte da área tratada por uma técnica (fração de 0 a 1). */
export interface ParteTecnica {
  tecnica: TecnicaCusto;
  fracao: number | null;
}

/** Soma das frações marcadas; a conta exige 100%. */
export function somaTecnicas(partes: ParteTecnica[]): number {
  return partes.reduce((a, x) => a + (x.fracao ?? 0), 0);
}

/**
 * Custo por hectare de técnicas combinadas: Σ fração × custo unitário da técnica, pela Portaria Ibama nº 118/2022
 * corrigida pelo IPCA. Devolve erro se as frações não somarem 100%.
 */
export function custoCombinado(tabela: TabelaCustosIpca, formacao: string | null, partes: ParteTecnica[], correcao: CorrecaoIpca | null): { param: Parametro | null; erro: string | null } {
  if (partes.length < 2) return { param: null, erro: null };
  const soma = somaTecnicas(partes);
  if (partes.some((x) => x.fracao === null || !(x.fracao > 0))) return { param: null, erro: "Informe o percentual da área de cada técnica marcada." };
  if (Math.abs(soma - 1) > 1e-6) return { param: null, erro: `As técnicas marcadas somam ${num(soma * 100, 1)}% da área: a soma precisa dar 100%.` };
  if (!formacao) return { param: null, erro: "Escolha a formação (savânica ou florestal) para buscar o custo de cada técnica." };
  let valor = 0;
  const partesTexto: string[] = [];
  for (const x of partes) {
    const c = custoPortariaCorrigido(tabela, `${x.tecnica}.${formacao}`, correcao);
    if (!c || c.valor === null) return { param: null, erro: `Sem custo de referência para ${NOME_TECNICA_CUSTO[x.tecnica]}.` };
    valor += (x.fracao as number) * c.valor;
    partesTexto.push(`${num((x.fracao as number) * 100, 0)}% × ${reaisCentavos(c.valor)} (${NOME_TECNICA_CUSTO[x.tecnica]})`);
  }
  const base = custoPortariaCorrigido(tabela, `${partes[0]!.tecnica}.${formacao}`, correcao);
  return {
    param: {
      valor: Math.round(valor * 100) / 100,
      fonte: `Técnicas combinadas: ${partesTexto.join(" + ")} = ${reaisCentavos(valor)} por hectare (${ROTULO_PORTARIA_118})`,
      dataBase: base?.dataBase ?? null,
      tabela: { id: tabela.id, versao: base?.tabela?.versao ?? tabela.versao, item: `combinacao:${partes.map((x) => `${x.tecnica}=${num((x.fracao as number) * 100, 0)}`).join(",")}` },
    },
    erro: null,
  };
}

/**
 * Projeto de recuperação aprovado pelo órgão ambiental (NT 026/2026, seção 2; NT 027/2026, seção 3.2): o compromisso
 * manda cumpri-lo, o orçamento dele substitui o custo de referência da recuperação e os indicadores dele são os marcos.
 */
export interface ProjetoAprovado {
  existe: import("./comum").Resposta;
  processo: string;
  orgao: string;
  orcamento: Parametro;
  prazoAnos: number | null;
}

export function projetoAprovadoVazio(): ProjetoAprovado {
  return { existe: "nao_apurado", processo: "", orgao: "", orcamento: { valor: null, fonte: "", dataBase: null, tabela: null }, prazoAnos: null };
}

/** Projeto aprovado com orçamento: substitui o custo de referência da recuperação. */
export function usaProjetoAprovado(p: ProjetoAprovado | undefined): p is ProjetoAprovado & { orcamento: Parametro & { valor: number } } {
  return !!p && p.existe === "sim" && p.orcamento.valor !== null && Number.isFinite(p.orcamento.valor);
}
