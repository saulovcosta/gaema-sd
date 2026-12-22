/**
 * Modo de triagem: aplica ao caso os padrões das tabelas versionadas (packages/params).
 * O núcleo só conhece o FORMATO das tabelas; trocar a tabela não exige mexer no código.
 */
import { carregarAtualizacao } from "./atualizacao";
import { custoCombinado, custoPortariaCorrigido, type CorrecaoIpca, type ParteTecnica, type TabelaCustosIpca } from "./apoio";
import { classesNaoFecham } from "./desmatamento";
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

/** Tabela de Valores de Terra Nua (Receita Federal), na forma usada pelo núcleo. */
export interface TabelaVtnTriagem {
  id: string;
  versao: string;
  dataBase: string;
  fonte: string;
  mediaEstadualNt026: { pastagem_plantada: number; preservacao: number; lavoura_boa: number; fonte: string };
  linhas: ({ municipio: string } & Record<string, number | null | string>)[];
}

export interface TabelasTriagem {
  /** Séries de câmbio, IPCA e taxa legal (packages/params/tabelas/series.json). */
  series?: import("./atualizacao").SeriesEmbutidas;
  quadroA5?: Tabela;
  vtn?: TabelaVtnTriagem;
  custos: Tabela;
  estoques: Tabela;
  preco: Tabela;
  fogo: Tabela;
  premissas: Tabela;
  /** Nomes oficiais dos municípios do IBGE, só para exibição (versão 1.5.5). */
  municipios?: { fonte: string; versao: string; apelidos: Record<string, number>; municipios: { codigo: number; nome: string }[] };
}

/** Chave sem acento, em maiúsculas, para comparar nomes de município com a tabela da Receita. */
export function chaveMunicipio(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

/**
 * Nome oficial do IBGE para o município (com acentos e maiúsculas iniciais). A chave da Receita continua servindo à
 * busca do Valor da Terra Nua; sem a tabela do IBGE, devolve o nome recebido.
 */
export function nomeOficialMunicipio(tabelas: TabelasTriagem, municipio: string | null): string | null {
  if (!municipio) return null;
  const t = tabelas.municipios;
  if (!t) return municipio;
  const k = chaveMunicipio(municipio);
  const cod = t.apelidos[k];
  const m = cod !== undefined ? t.municipios.find((x) => x.codigo === cod) : t.municipios.find((x) => chaveMunicipio(x.nome) === k);
  return m?.nome ?? municipio;
}

/** Linha da tabela da Receita para o município, pela chave sem acento (aceita o nome do IBGE ou a chave antiga). */
function linhaVtn(tabelas: TabelasTriagem, municipio: string | null): TabelaVtnTriagem["linhas"][number] | undefined {
  const t = tabelas.vtn;
  if (!t || !municipio) return undefined;
  const k = chaveMunicipio(municipio);
  const direto = t.linhas.find((l) => chaveMunicipio(l.municipio) === k);
  if (direto) return direto;
  // Nome do IBGE diferente do da Receita (Tabocão × FORTALEZA DO TABOCAO): pelo código do apelido.
  const ap = tabelas.municipios?.apelidos ?? {};
  const cod = tabelas.municipios?.municipios.find((x) => chaveMunicipio(x.nome) === k)?.codigo;
  const chaveReceita = Object.keys(ap).find((a) => ap[a] === cod);
  return chaveReceita ? t.linhas.find((l) => chaveMunicipio(l.municipio) === chaveReceita) : undefined;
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
  carregarAtualizacao(c, c.marcos.t0, tabelas.series, c.proveito.rendaPorHaAno.dataBase, undefined, c.proveito.dataRealizacao);
  const formacao = c.fitofisionomia.formacao;

  const cr = c.correcaoCustos ?? null;
  const custoOuCombinado = (tecnica: Tecnica | null, partes: ParteTecnica[] | undefined): Parametro | null =>
    (partes ?? []).length >= 2 ? custoCombinado(tabelas.custos as unknown as TabelaCustosIpca, formacao, partes ?? [], cr).param : custo(tabelas, formacao, tecnica, cr);
  c.recuperacao.custoPorHa = aplicar(c.recuperacao.custoPorHa, custoOuCombinado(c.recuperacao.tecnica, c.recuperacao.tecnicas));
  c.compensacao.custoPorHa = aplicar(c.compensacao.custoPorHa, custoOuCombinado(c.compensacao.tecnica, c.compensacao.tecnicas));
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
    // 1.5.4, rito expresso: sem prazo informado, a recuperação dura o que o pacote pactua (coluna do Quadro A5).
    if (c.perda.prazoRecuperacaoAnos === null && c.pacote?.recuperacaoPactuada) c.perda.prazoRecuperacaoAnos = c.pacote.recuperacaoPactuada;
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

/** Municípios da tabela de Valores de Terra Nua, com o nome oficial do IBGE, na ordem alfabética. */
export function municipiosVtn(tabelas: TabelasTriagem): string[] {
  return (tabelas.vtn?.linhas ?? []).map((l) => nomeOficialMunicipio(tabelas, l.municipio) ?? l.municipio).sort((a, b) => a.localeCompare(b, "pt-BR"));
}

/** Valor da Terra Nua do município na aptidão escolhida; fora da tabela, a média estadual da NT 026/2026 (seção 7.2). */
export function valorTerraDoMunicipio(tabelas: TabelasTriagem, municipio: string | null, aptidao: string): { param: Parametro; foraDaTabela: boolean } | null {
  const t = tabelas.vtn;
  if (!t) return null;
  const linha = linhaVtn(tabelas, municipio);
  const v = linha ? linha[aptidao] : undefined;
  if (linha && typeof v === "number") return { param: { valor: v, fonte: `${t.fonte}; ${nomeOficialMunicipio(tabelas, linha.municipio)}, aptidão ${NOME_APTIDAO[aptidao] ?? aptidao}`, dataBase: t.dataBase, tabela: { id: t.id, versao: t.versao, item: `${linha.municipio}.${aptidao}` } }, foraDaTabela: false };
  const media = (t.mediaEstadualNt026 as Record<string, number | string>)[aptidao];
  const m = typeof media === "number" ? media : t.mediaEstadualNt026.pastagem_plantada;
  return {
    param: { valor: m, fonte: `Média estadual citada pela NT 026/2026, seção 7.2 (${typeof media === "number" ? NOME_APTIDAO[aptidao] : "pastagem plantada, por falta da aptidão escolhida"}), porque o município ${municipio ? "não consta" : "não foi informado"} da tabela de 2026 da Receita Federal`, dataBase: null, tabela: { id: t.id, versao: t.versao, item: `media-nt026.${aptidao}` } },
    foraDaTabela: true,
  };
}

export const NOME_APTIDAO: Record<string, string> = {
  pastagem_plantada: "pastagem plantada",
  lavoura_boa: "lavoura de aptidão boa",
  lavoura_regular: "lavoura de aptidão regular",
  lavoura_restrita: "lavoura de aptidão restrita",
  silvicultura_pastagem_natural: "silvicultura ou pastagem natural",
  preservacao: "preservação da fauna e da flora",
};

/**
 * Botão "Usar padrões das notas" (desmatamento): aplica os padrões de triagem e preenche o que a NT 026/2026
 * tabela para o pacote da faixa 1: Quadro A5, Valor da Terra Nua do município, câmbio de referência, condução
 * da regeneração (salvo lavoura), projeto permanente e fatores neutros do dano moral coletivo. Não troca valor
 * digitado pelo usuário.
 */
export function aplicarPadroesDasNotas(caso: Caso, tabelas: TabelasTriagem): Caso {
  const c = clonarCaso(caso);
  // Na área de preservação permanente, a técnica vem do diagnóstico: a calculadora não presume a condução (NT 026/2026, seção 5.1).
  const comApp = (c.rito?.areaAppHa ?? 0) > 0;
  if (c.recuperacao.tecnica === null) c.recuperacao.tecnica = c.pacote?.usoAtual === "lavoura" || comApp ? null : "conducao";
  if (c.compensacao.tecnica === null) c.compensacao.tecnica = "conducao";
  c.compensacao.permanencia = c.compensacao.permanencia ?? "permanente";
  c.compensacao.contabilidade = c.compensacao.permanencia === "permanente" ? "desconto" : "simples";
  c.compensacao.forma = c.compensacao.forma ?? "especie";
  carregarQuadroA5(c, tabelas);
  if (c.pacote) {
    c.pacote.municipio = nomeOficialMunicipio(tabelas, c.pacote.municipio);
    const vtn = valorTerraDoMunicipio(tabelas, c.pacote.municipio, c.pacote.aptidao);
    if (vtn) c.conferencia.valorTerra = aplicar(c.conferencia.valorTerra, vtn.param);
  }
  const ref = c.danoMoral.referencia;
  if (ref.fv === null) ref.fv = 1;
  if (ref.fi === null) ref.fi = 1;
  // Classes montadas pela calculadora (ids "fora", "rl" e "app") refazem-se enquanto incompletas ou com outra área:
  // o caso novo informa as áreas antes do uso e da vegetação (rito expresso, versão 1.5.4).
  const automaticas = ref.classes.length > 0 && ref.classes.every((k) => ["fora", "rl", "app"].includes(k.id));
  const refazer = automaticas && (ref.classes.some((k) => k.fg === null || k.ff === null) || classesNaoFecham(c) !== null);
  if ((ref.classes.length === 0 || refazer) && c.area.hectares !== null) {
    // 1.5.14: área por regime alterada refaz as classes e conserva os fatores que o técnico já tinha escolhido.
    const antes = new Map(ref.classes.map((x) => [x.id, x]));
    const fg = c.pacote?.usoAtual === "pastagem" || c.pacote?.usoAtual === "lavoura" ? 1 : null;
    const ff = c.fitofisionomia.formacao === "savanica" ? 1 : c.fitofisionomia.formacao === "florestal" ? 1.5 : null;
    const app = c.rito.areaAppHa ?? 0;
    const rl = c.rito.areaReservaLegalHa ?? 0;
    const fora = Math.max(0, c.area.hectares - app - rl);
    const k = (id: string, areaHa: number, regime: "fora" | "reserva_legal" | "app") => ({ id, areaHa, regime, fg: antes.get(id)?.fg ?? fg, ff: antes.get(id)?.ff ?? ff });
    ref.classes = [...(fora > 0 ? [k("fora", fora, "fora")] : []), ...(rl > 0 ? [k("rl", rl, "reserva_legal")] : []), ...(app > 0 ? [k("app", app, "app")] : [])];
  }
  return aplicarTriagem(c, tabelas);
}

/** Copia para o caso o Quadro A5 da NT 026/2026 (tabela fixa da nota, nos dois modos). */
export function carregarQuadroA5<T extends Caso>(c: T, tabelas: TabelasTriagem): T {
  if (!c.pacote || !tabelas.quadroA5) return c;
  const a5 = tabelas.quadroA5;
  const linhas = ([1, 3, 5, 10] as const).map((l) => {
    const v = (col: 10 | 15 | 25, simples: boolean): number => {
      const it = itemDaTabela(a5, `t${l}.r${col}`) as (ItemTabela & { valorSimples?: number }) | null;
      return (simples ? it?.valorSimples : it?.valor) ?? NaN;
    };
    return { linha: l, desconto: { 10: v(10, false), 15: v(15, false), 25: v(25, false) }, simples: { 10: v(10, true), 15: v(15, true), 25: v(25, true) } };
  });
  c.pacote.quadroA5 = { linhas, fonte: a5.fonte, versao: `${a5.id} ${a5.versao}` };
  return c;
}
