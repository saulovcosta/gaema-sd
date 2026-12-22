/**
 * Fonte do orçamento da recuperação e da compensação (NT 026/2026, seção 5.4; NT 027/2026, seção 3.2; NT 028/2026,
 * seção 3.2). Ordem: projeto aprovado, orçamento local com responsável técnico e ART, referência regional e, na falta
 * deles, a tabela da nota: o Quadro A7 no desmatamento e a Portaria Ibama nº 118/2022 no incêndio e na mineração.
 * As três primeiras exigem valor, prazo e confirmação de que o preço inclui manutenção e monitoramento.
 */
import type { Parametro } from "./tipos";

export const FONTES_ORCAMENTO = ["projeto_aprovado", "orcamento_local", "referencia_regional", "quadro_a7"] as const;
export type FonteOrcamento = (typeof FONTES_ORCAMENTO)[number] | "";

export const ROTULO_FONTE_ORCAMENTO: Record<(typeof FONTES_ORCAMENTO)[number], string> = {
  projeto_aprovado: "Projeto aprovado pelo órgão ambiental",
  orcamento_local: "Orçamento local, com responsável técnico e ART",
  referencia_regional: "Referência regional de preços",
  quadro_a7: "Quadro A7 (custos de referência corrigidos pelo IPCA)",
};

/** Nota e tabela de cada módulo (versão 1.5.14): cada documento cita só a nota do próprio módulo. */
export interface ContextoOrcamento {
  secao: string;
  /** Nome curto da tabela que vale na falta das outras fontes. */
  tabela: string;
  rotuloTabela: string;
}
export const ORCAMENTO_DESMATAMENTO: ContextoOrcamento = { secao: "NT 026/2026, seção 5.4", tabela: "Quadro A7", rotuloTabela: ROTULO_FONTE_ORCAMENTO.quadro_a7 };
export const ORCAMENTO_INCENDIO: ContextoOrcamento = { secao: "NT 027/2026, seção 3.2", tabela: "Portaria Ibama nº 118/2022", rotuloTabela: "Portaria Ibama nº 118/2022 (custos corrigidos pelo IPCA)" };
export const ORCAMENTO_MINERACAO: ContextoOrcamento = { secao: "NT 028/2026, seção 3.2", tabela: "Portaria Ibama nº 118/2022", rotuloTabela: "Portaria Ibama nº 118/2022 (só revegetação e compensação, corrigida pelo IPCA)" };

export function rotuloFonteOrcamento(f: (typeof FONTES_ORCAMENTO)[number], ctx: ContextoOrcamento): string {
  return f === "quadro_a7" ? ctx.rotuloTabela : ROTULO_FONTE_ORCAMENTO[f];
}

/** Fontes dos dois orçamentos do caso, nos módulos de incêndio e de mineração (versão 1.5.14). */
export interface OrcamentosDoCaso {
  recuperacao: OrcamentoFonte;
  compensacao: OrcamentoFonte;
}

export interface OrcamentoFonte {
  fonte: FonteOrcamento;
  /** Prazo de execução do orçamento, em anos. */
  prazoAnos: number | null;
  /** Confirmação de que o preço inclui manutenção e monitoramento. */
  incluiManutencaoMonitoramento: boolean;
  responsavelTecnico: string;
  art: string;
  /** O orçamento parte de insumos ou mão de obra do próprio responsável (não vale como custo de execução por terceiro). */
  insumosProprios: boolean;
  /** Orçamento de terceiro para a mesma execução, por hectare. */
  orcamentoTerceiro: Parametro;
  /** Referência regional de preços, por hectare. */
  referenciaRegional: Parametro;
  /** Custo por hectare do Quadro A7 para a mesma técnica (a interface copia da tabela). */
  quadroA7PorHa: Parametro;
}

const vazioP = (): Parametro => ({ valor: null, fonte: "", dataBase: null, tabela: null });

export function orcamentoFonteVazio(): OrcamentoFonte {
  return {
    fonte: "",
    prazoAnos: null,
    incluiManutencaoMonitoramento: false,
    responsavelTecnico: "",
    art: "",
    insumosProprios: false,
    orcamentoTerceiro: vazioP(),
    referenciaRegional: vazioP(),
    quadroA7PorHa: vazioP(),
  };
}

const temValor = (p: Parametro): p is Parametro & { valor: number } => p.valor !== null && Number.isFinite(p.valor) && p.valor >= 0;

/** Faltas do orçamento, em frases que a tela mostra como erro bloqueante. Fonte vazia não bloqueia (vale o Quadro A7). */
export function faltasDoOrcamento(o: OrcamentoFonte, etapa: string, valorPorHa: Parametro, projetoOrcamentoInformado: boolean, ctx: ContextoOrcamento = ORCAMENTO_DESMATAMENTO): string[] {
  const f: string[] = [];
  if (o.fonte === "" || o.fonte === "quadro_a7") return f;
  const nome = ROTULO_FONTE_ORCAMENTO[o.fonte];
  if (o.fonte === "projeto_aprovado") {
    if (!projetoOrcamentoInformado) f.push(`${etapa}: ${nome}: informe o orçamento do projeto aprovado.`);
  } else if (!temValor(valorPorHa)) f.push(`${etapa}: ${nome}: informe o valor por hectare.`);
  if (o.prazoAnos === null || !Number.isFinite(o.prazoAnos) || o.prazoAnos <= 0) f.push(`${etapa}: ${nome}: informe o prazo, em anos.`);
  if (o.fonte === "orcamento_local" && (!o.responsavelTecnico.trim() || !o.art.trim())) f.push(`${etapa}: ${nome}: informe o responsável técnico e o número da ART.`);
  if (!o.incluiManutencaoMonitoramento) f.push(`${etapa}: ${nome}: sem a confirmação de que o preço inclui manutenção e monitoramento, o orçamento não vale (${ctx.secao}).`);
  return f;
}

export interface CustoEmDinheiro {
  /** Custo por hectare que vale na forma em dinheiro (execução por terceiro). */
  porHa: number;
  origem: string;
  /** Houve troca do custo próprio por custo de terceiro ou pelo maior entre referência regional e Quadro A7. */
  substituiu: boolean;
  /** Parâmetros que sustentam o valor, para a memória mostrar fonte e data-base. */
  base: { nome: string; p: Parametro }[];
}

/**
 * "Quem não executa não paga menos" (NT 026/2026, seção 5.4): em dinheiro, vale o custo da execução por terceiro,
 * sem abatimento de insumos próprios. Com orçamento de insumos próprios, vale o orçamento de terceiro ou o maior
 * entre a referência regional e o Quadro A7.
 */
export function custoEmDinheiro(o: OrcamentoFonte, custoProprioPorHa: number, ctx: ContextoOrcamento = ORCAMENTO_DESMATAMENTO): { custo: CustoEmDinheiro | null; falta: string | null } {
  if (!o.insumosProprios) return { custo: { porHa: custoProprioPorHa, origem: "custo informado para a execução", substituiu: false, base: [] }, falta: null };
  if (temValor(o.orcamentoTerceiro)) return { custo: { porHa: o.orcamentoTerceiro.valor, origem: "orçamento de terceiro", substituiu: true, base: [{ nome: "Orçamento de terceiro", p: o.orcamentoTerceiro }] }, falta: null };
  const rotulados = [{ nome: "Referência regional", p: o.referenciaRegional }, { nome: ctx.tabela, p: o.quadroA7PorHa }].filter((x) => temValor(x.p));
  const candidatos = rotulados.map((x) => x.p as Parametro & { valor: number });
  if (candidatos.length === 0) return { custo: null, falta: `O orçamento parte de insumos próprios: informe o orçamento de terceiro ou, na falta dele, a referência regional e o custo da tabela (${ctx.tabela}; ${ctx.secao}).` };
  const maior = Math.max(...candidatos.map((p) => p.valor));
  return { custo: { porHa: maior, origem: candidatos.length === 2 ? `maior entre a referência regional e ${ctx.tabela === "Quadro A7" ? "o Quadro A7" : `a ${ctx.tabela}`}` : "referência informada", substituiu: true, base: rotulados }, falta: null };
}

export function orcamentosVazios(): OrcamentosDoCaso {
  return { recuperacao: orcamentoFonteVazio(), compensacao: orcamentoFonteVazio() };
}

export function normalizarOrcamentoFonte(x: unknown): OrcamentoFonte {
  const v = orcamentoFonteVazio();
  if (typeof x !== "object" || x === null) return v;
  const o = x as Record<string, unknown>;
  const par = (y: unknown): Parametro => {
    if (typeof y !== "object" || y === null) return vazioP();
    const p = y as Record<string, unknown>;
    return { valor: typeof p.valor === "number" && Number.isFinite(p.valor) ? p.valor : null, fonte: typeof p.fonte === "string" ? p.fonte : "", dataBase: typeof p.dataBase === "string" ? p.dataBase : null, tabela: (p.tabela as Parametro["tabela"]) ?? null };
  };
  return {
    fonte: (FONTES_ORCAMENTO as readonly string[]).includes(o.fonte as string) ? (o.fonte as FonteOrcamento) : "",
    prazoAnos: typeof o.prazoAnos === "number" && Number.isFinite(o.prazoAnos) ? o.prazoAnos : null,
    incluiManutencaoMonitoramento: o.incluiManutencaoMonitoramento === true,
    responsavelTecnico: typeof o.responsavelTecnico === "string" ? o.responsavelTecnico : "",
    art: typeof o.art === "string" ? o.art : "",
    insumosProprios: o.insumosProprios === true,
    orcamentoTerceiro: par(o.orcamentoTerceiro),
    referenciaRegional: par(o.referenciaRegional),
    quadroA7PorHa: par(o.quadroA7PorHa),
  };
}
