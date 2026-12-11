/**
 * Modo de triagem: aplica ao caso os padrões das tabelas versionadas (packages/params).
 * O núcleo só conhece o FORMATO das tabelas; trocar a tabela não exige mexer no código.
 */
import { custoPortariaCorrigido, type CorrecaoIpca, type TabelaCustosIpca } from "./apoio";
import type { Caso, Formacao, Parametro, Tecnica } from "./tipos";

export interface ItemTabela {
  id: string;
  rotulo: string;
  valor: number | null;
  unidade: string;
  fonte: string;
  dataBase: string | null;
  nota?: string;
  /** Só na tabela de estoques: formação sugerida para o custo (sugestão do aplicativo). */
  formacaoSugerida?: Formacao | null;
}

export interface Tabela {
  id: string;
  titulo: string;
  versao: string;
  dataBase: string | null;
  fonte: string;
  observacoes: string;
  itens: ItemTabela[];
}

export interface TabelasTriagem {
  custos: Tabela;
  estoques: Tabela;
  preco: Tabela;
  fogo: Tabela;
  premissas: Tabela;
}

export function itemDaTabela(tabela: Tabela, itemId: string): ItemTabela | null {
  return tabela.itens.find((i) => i.id === itemId) ?? null;
}

/** Valor de tabela como parâmetro, com fonte, data-base e versão. */
export function parametroDaTabela(tabela: Tabela, itemId: string): Parametro | null {
  const item = itemDaTabela(tabela, itemId);
  if (!item || item.valor === null) return null;
  return {
    valor: item.valor,
    fonte: item.fonte,
    dataBase: item.dataBase ?? tabela.dataBase,
    tabela: { id: tabela.id, versao: tabela.versao, item: item.id },
  };
}

/** Cópia profunda do caso (o caso é JSON puro). */
export function clonarCaso(caso: Caso): Caso {
  return JSON.parse(JSON.stringify(caso)) as Caso;
}

function custo(tabelas: TabelasTriagem, formacao: Formacao | null, tecnica: Tecnica | null, correcao: CorrecaoIpca | null): Parametro | null {
  if (!formacao || !tecnica) return null;
  return custoPortariaCorrigido(tabelas.custos as unknown as TabelaCustosIpca, `${tecnica}.${formacao}`, correcao);
}

/** Um parâmetro só é sobrescrito pela tabela se estiver vazio ou se já tiver vindo de tabela. */
function substituivel(p: Parametro): boolean {
  return p.valor === null || p.tabela !== null;
}

function aplicar(atual: Parametro, novo: Parametro | null): Parametro {
  if (!novo) return atual.tabela ? { valor: null, fonte: "", dataBase: null, tabela: null } : atual;
  return substituivel(atual) ? novo : atual;
}

/**
 * Devolve cópia do caso com os padrões de triagem aplicados. Valores digitados pelo
 * usuário (sem origem de tabela) são preservados.
 */
export function aplicarTriagem(caso: Caso, tabelas: TabelasTriagem): Caso {
  const c = clonarCaso(caso);
  const formacao = c.fitofisionomia.formacao;

  const cr = c.correcaoCustos ?? null;
  c.recuperacao.custoPorHa = aplicar(c.recuperacao.custoPorHa, custo(tabelas, formacao, c.recuperacao.tecnica, cr));
  c.compensacao.custoPorHa = aplicar(c.compensacao.custoPorHa, custo(tabelas, formacao, c.compensacao.tecnica, cr));
  c.conferencia.custoPlantioPorHa = aplicar(c.conferencia.custoPlantioPorHa, custo(tabelas, formacao, "plantio", cr));

  c.clima.preco = aplicar(c.clima.preco, parametroDaTabela(tabelas.preco, "preco_minimo_usd"));

  if (c.evento === "supressao") {
    const estoque = c.fitofisionomia.id ? parametroDaTabela(tabelas.estoques, c.fitofisionomia.id) : null;
    c.clima.supressao.estoqueCarbono = aplicar(c.clima.supressao.estoqueCarbono, estoque);

    // Premissas declaradas do Quadro A5 (supressão total, resíduo de 10%, projeto de 90% em 15 anos, permanente).
    const d = itemDaTabela(tabelas.premissas, "deficit_inicial");
    const r = itemDaTabela(tabelas.premissas, "deficit_residual");
    const g = itemDaTabela(tabelas.premissas, "ganho_projeto");
    const tp = itemDaTabela(tabelas.premissas, "prazo_projeto");
    const rotulo = `${tabelas.premissas.fonte} (tabela ${tabelas.premissas.id} ${tabelas.premissas.versao})`;
    if (c.perda.deficitInicial === null && d?.valor != null) c.perda.deficitInicial = d.valor;
    if (c.perda.deficitResidual === null && r?.valor != null) c.perda.deficitResidual = r.valor;
    if (c.perda.fonte.trim() === "") c.perda.fonte = rotulo;
    if (c.compensacao.ganho === null && g?.valor != null) c.compensacao.ganho = g.valor;
    if (c.compensacao.prazoAnos === null && tp?.valor != null) c.compensacao.prazoAnos = tp.valor;
    if (c.compensacao.fonte.trim() === "") c.compensacao.fonte = rotulo;
  } else {
    const inc = c.clima.incendio;
    inc.fatorCombustao = aplicar(inc.fatorCombustao, formacao ? parametroDaTabela(tabelas.fogo, `fc.${formacao}`) : null);
    inc.fatorEmissao = aplicar(inc.fatorEmissao, formacao ? parametroDaTabela(tabelas.fogo, `fe.${formacao}`) : null);
  }
  return c;
}

/** Preço mínimo de referência da tabela vigente, para o aviso de preço inferior. */
export function precoMinimoDaTabela(tabelas: TabelasTriagem): number | null {
  return itemDaTabela(tabelas.preco, "preco_minimo_usd")?.valor ?? null;
}

/** Edição manual de um parâmetro: o valor deixa de ser "da tabela" e passa a exigir fonte própria. */
export function editarParametro(atual: Parametro, mudanca: Partial<Pick<Parametro, "valor" | "fonte" | "dataBase">>): Parametro {
  const mudouValor = mudanca.valor !== undefined && mudanca.valor !== atual.valor;
  if (mudouValor && atual.tabela) {
    return { valor: mudanca.valor ?? null, fonte: mudanca.fonte ?? "", dataBase: mudanca.dataBase ?? atual.dataBase, tabela: null };
  }
  return { ...atual, ...mudanca };
}
