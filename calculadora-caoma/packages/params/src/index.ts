/**
 * Tabelas de triagem versionadas. Cada valor traz fonte, data-base (quando a fonte a
 * informa) e a versão da tabela. Para atualizar um número, edita-se o JSON e sobe-se a
 * versão: o código de cálculo não muda.
 */
import custos from "../tabelas/custos-portaria-118-ipca.json";
import estoques from "../tabelas/estoques-carbono.json";
import fogo from "../tabelas/fatores-fogo.json";
import preco from "../tabelas/preco-carbono.json";
import premissas from "../tabelas/premissas-triagem.json";
import quadroA5 from "../tabelas/quadro-a5.json";
import vtn from "../tabelas/vtn-receita-2026-to.json";
import series from "../tabelas/series.json";
import municipios from "../tabelas/municipios-ibge-to.json";

export interface ItemTabela {
  id: string;
  rotulo: string;
  valor: number | null;
  unidade: string;
  fonte: string;
  dataBase: string | null;
  nota?: string;
  formacaoSugerida?: "savanica" | "florestal" | null;
  /** Valor original da fonte, quando o item traz valor corrigido. */
  valorPortaria?: number;
  /** Quadro A5: fator pela contabilidade simples (entre parênteses na nota). */
  valorSimples?: number;
}

/** Correção monetária aplicada a uma tabela (custos da Portaria Ibama nº 118/2022 pelo IPCA). */
export interface CorrecaoTabela {
  indice: string;
  fonte: string;
  mesInicial: string;
  indiceInicial: number;
  mesFinal: string;
  indiceFinal: number;
}

export interface Tabela {
  id: string;
  titulo: string;
  versao: string;
  dataBase: string | null;
  fonte: string;
  observacoes: string;
  itens: ItemTabela[];
  correcao?: CorrecaoTabela;
}

/** Nomes oficiais dos municípios (IBGE), só para exibição (versão 1.5.5). */
export interface TabelaMunicipios {
  id: string;
  titulo: string;
  versao: string;
  dataBase: string | null;
  fonte: string;
  observacoes: string;
  apelidos: Record<string, number>;
  municipios: { codigo: number; nome: string }[];
}

/** Aptidões da tabela de Valores de Terra Nua da Receita Federal. */
export type AptidaoVtn = "lavoura_boa" | "lavoura_regular" | "lavoura_restrita" | "pastagem_plantada" | "silvicultura_pastagem_natural" | "preservacao";

export interface TabelaVtn {
  id: string;
  titulo: string;
  versao: string;
  dataBase: string;
  fonte: string;
  sha256: string;
  observacoes: string;
  mediaEstadualNt026: { pastagem_plantada: number; preservacao: number; lavoura_boa: number; fonte: string };
  linhas: ({ municipio: string } & Record<AptidaoVtn, number | null>)[];
}

export interface Tabelas {
  quadroA5: Tabela;
  vtn: TabelaVtn;
  custos: Tabela;
  estoques: Tabela;
  preco: Tabela;
  fogo: Tabela;
  premissas: Tabela;
  series: SeriesEmbutidas;
  municipios: TabelaMunicipios;
}

/** Séries diárias e mensais (PTAX, IPCA, taxa legal, Selic), cada uma com fonte e "atualizado até". */
export interface SerieMensal {
  fonte: string;
  atualizadoAte: string;
  valores: Record<string, number>;
}

export interface SeriesEmbutidas {
  id: string;
  titulo: string;
  versao: string;
  extraidoEm: string;
  observacoes: string;
  ptax: SerieMensal;
  ipcaIndice: SerieMensal;
  ipcaVariacao: SerieMensal;
  taxaLegal: SerieMensal;
  selic: SerieMensal;
  /** Data do cálculo, informada por quem chama. */
  hoje?: string;
}

export const TABELAS: Tabelas = {
  quadroA5: quadroA5 as Tabela,
  vtn: vtn as TabelaVtn,
  custos: custos as Tabela,
  estoques: estoques as Tabela,
  preco: preco as Tabela,
  fogo: fogo as Tabela,
  premissas: premissas as Tabela,
  series: series as SeriesEmbutidas,
  municipios: municipios as TabelaMunicipios,
};

export const LISTA_DE_TABELAS: Tabela[] = [TABELAS.quadroA5, TABELAS.custos, TABELAS.estoques, TABELAS.preco, TABELAS.fogo, TABELAS.premissas];

/** Confere a forma de uma tabela. Devolve a lista de defeitos (vazia = tabela válida). */
export function validarTabela(t: unknown): string[] {
  const erros: string[] = [];
  if (typeof t !== "object" || t === null) return ["a tabela não é um objeto"];
  const tab = t as Record<string, unknown>;
  for (const campo of ["id", "titulo", "versao", "fonte", "observacoes"]) {
    if (typeof tab[campo] !== "string" || (tab[campo] as string).trim() === "") erros.push(`campo obrigatório ausente: ${campo}`);
  }
  if (!("dataBase" in tab) || !(tab.dataBase === null || /^\d{4}-\d{2}-\d{2}$/.test(String(tab.dataBase)))) {
    erros.push("dataBase deve ser AAAA-MM-DD ou null (quando a fonte não a informa)");
  }
  if (!Array.isArray(tab.itens) || tab.itens.length === 0) {
    erros.push("a tabela não tem itens");
    return erros;
  }
  const ids = new Set<string>();
  for (const bruto of tab.itens as unknown[]) {
    const i = bruto as Record<string, unknown>;
    const id = typeof i.id === "string" ? i.id : "(sem id)";
    if (typeof i.id !== "string" || i.id === "") erros.push("item sem id");
    if (ids.has(id)) erros.push(`id repetido: ${id}`);
    ids.add(id);
    if (typeof i.rotulo !== "string" || i.rotulo === "") erros.push(`${id}: sem rótulo`);
    if (!(i.valor === null || (typeof i.valor === "number" && Number.isFinite(i.valor)))) erros.push(`${id}: valor deve ser número ou null`);
    if (typeof i.unidade !== "string" || i.unidade === "") erros.push(`${id}: sem unidade`);
    if (typeof i.fonte !== "string" || i.fonte.trim() === "") erros.push(`${id}: sem fonte`);
    if (!("dataBase" in i) || !(i.dataBase === null || /^\d{4}-\d{2}-\d{2}$/.test(String(i.dataBase)))) erros.push(`${id}: dataBase deve ser AAAA-MM-DD ou null`);
  }
  return erros;
}
