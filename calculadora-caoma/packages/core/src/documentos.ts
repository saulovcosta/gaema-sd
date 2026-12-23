/**
 * Textos de saída: memória de cálculo (Anexo I), ficha de negociação (Anexo III) e
 * cláusulas de referência (Anexo IV), preenchidas com os números do caso.
 *
 * O núcleo devolve um documento estruturado (títulos, parágrafos, listas e tabelas).
 * A interface só o desenha na tela, em PDF e em DOCX: nenhum texto ou número nasce lá.
 * A data de emissão entra como parâmetro: o núcleo não lê o relógio.
 */
import { reterValores } from "./retencao";
import { blocosCalculoIncompleto, blocosPecaBloqueada, bloqueioDoDesmatamento, faltasDoDesmatamento, valorOuAApurar, rotuloDaSoma, textoFaltaApurar } from "./pecas";
import { ORCAMENTO_DESMATAMENTO, rotuloFonteOrcamento, type ContextoOrcamento, type OrcamentoFonte } from "./orcamento";
import { ENDERECOS_FONTES, linhaAtualizadaAte, type LinhaAtualizacao } from "./atualizacao";
import { avaliarAfastamento, avaliarReducao, CRITERIOS_REDUCAO, FRASE_CORRECAO_DMC } from "./danoMoral";
import { AVISO_SUBTOTAL, calcularCaso, nomeRegime, nomeTecnica } from "./calculo";
import { INDICADORES_DESMATAMENTO, quadroSensibilidade, VARIACAO_TESTE_PADRAO, VARIAVEIS_DESMATAMENTO } from "./sensibilidade";
import { clonarCaso } from "./triagem";
import { SECOES, TAXA_DESCONTO } from "./constantes";
import { dataBR } from "./datas";
import { haAno, hectares, num, numCurto, porcento, reais, reaisCentavos, reaisUnitario } from "./formato";
import type { Calculo, Caso, DataISO, Numero, Parametro } from "./tipos";
import { NOTA_DESMATAMENTO } from "./tipos";
import { blocosAvisosAnexo, blocosEntradas, blocosRestauracao, blocosRitoCriterios, blocosSintese } from "./docmodulos";
import { AJUDA_RESTAURACAO, calcularExtrasDesmatamento, NOME_USO, REGRA_FAIXA3_REFERENCIA, TEXTO_FI_FAIXA3, ROTULO_RECOMPOSICAO, ROTULO_RESTAURACAO, textoEmBloco, type ExtrasDesmatamento } from "./desmatamento";
import { casasDoFator, COMPONENTES_CONDUTA, FONTE_LEVADO_AO_ACORDO, FRASE_PACOTE_TRAJETORIA, REGRA_INTERPOLACAO_A5 } from "./pacote";
import { dmcNaAcao, PENDENCIA_ARBITRAR, TEXTO_JUROS_DMC, type DmcNasContas } from "./dmcContas";
import { blocosLinguagemSimples } from "./simplesmemoria";
import { blocosPaginaDeRosto } from "./reuniao";
import { NOME_APTIDAO } from "./triagem";
import { NOME_RESPOSTA } from "./comum";
import { nomeDeducao, semRotuloAbatido, textoAbatido, usaProjetoAprovado, NOME_TECNICA_CUSTO } from "./apoio";

/** Origem dos custos de referência do desmatamento (versão 1.0.0). */
export function textoFonteOrcamento(o: OrcamentoFonte, ctx: ContextoOrcamento = ORCAMENTO_DESMATAMENTO): string {
  const f = o.fonte === "" ? "" : rotuloFonteOrcamento(o.fonte, ctx);
  if (o.fonte === "quadro_a7") return f;
  return [
    f,
    o.prazoAnos !== null ? `prazo de ${numCurto(o.prazoAnos, 2)} anos` : "prazo não informado",
    o.incluiManutencaoMonitoramento ? "preço com manutenção e monitoramento" : "SEM a confirmação de manutenção e monitoramento",
    ...(o.responsavelTecnico.trim() ? [`responsável técnico ${o.responsavelTecnico.trim()}`] : []),
    ...(o.art.trim() ? [`ART ${o.art.trim()}`] : []),
    ...(o.insumosProprios ? ["orçamento de insumos próprios, sem valer como custo de execução por terceiro"] : []),
  ].join(", ");
}

export const NOTA_CUSTOS_DESMATAMENTO =
  "Custos de referência: Portaria Ibama nº 118/2022 (Tabela 3, Cerrado), corrigida pelo IPCA de outubro de 2022, mês da publicação, até o último IPCA divulgado antes do cálculo (IBGE, SIDRA, tabela 1737). O mês, o número-índice e o fator constam da fonte de cada custo. Para outra data-base, informa-se o número-índice do IPCA do mês. O orçamento do caso prevalece.";

export interface LigacaoDoTexto {
  nome: string;
  url: string;
}

/** Divide o texto nos nomes com ligação, para o PDF, o Word e a tela. */
export function trechosComLigacao(texto: string, ligacoes: LigacaoDoTexto[] | undefined): { texto: string; url: string | null }[] {
  let partes: { texto: string; url: string | null }[] = [{ texto, url: null }];
  for (const l of ligacoes ?? [])
    partes = partes.flatMap((x) => {
      const i = x.url ? -1 : x.texto.indexOf(l.nome);
      if (i < 0) return [x];
      return [{ texto: x.texto.slice(0, i), url: null }, { texto: l.nome, url: l.url }, { texto: x.texto.slice(i + l.nome.length), url: null }].filter((y) => y.texto);
    });
  return partes;
}

export type Bloco =
  | { tipo: "titulo"; nivel: 1 | 2 | 3; texto: string }
  // ligacoes (versão 1.5.11): nomes que, no texto, levam ao endereço completo por link, sem escrever o endereço.
  | { tipo: "paragrafo"; texto: string; destaque?: boolean; ligacoes?: LigacaoDoTexto[] }
  | { tipo: "lista"; itens: string[] }
  | { tipo: "tabela"; legenda: string; cabecalho: string[]; linhas: string[][] }
  | { tipo: "aviso"; texto: string };

export interface Documento {
  id: "memoria" | "ficha" | "clausulas" | "quesitos" | "proposta" | "comunicacao" | "resumo";
  titulo: string;
  subtitulo: string;
  rodape: string;
  blocos: Bloco[];
  /** Marca repetida no pé de cada página, ao lado do número (a ficha sai como "CONFIDENCIAL"). */
  marca?: string;
  /** Linhas do rodapé: o órgão de execução e o endereço, ou o nome e a versão da calculadora. */
  rodapeLinhas?: string[];
}

export interface MetaDocumento {
  /** Data em que o documento é emitido (AAAA-MM-DD), informada por quem chama. */
  dataEmissao: DataISO;
  versaoAplicativo: string;
  /** Órgão de execução e endereço (linhas), informados em "Meus casos"; vão ao cabeçalho e ao rodapé. */
  orgao?: string;
}

const NOME_APLICATIVO = "Calculadora CAOMA de Dano Ambiental";
const NAO_COLETADO = "A calculadora não coleta este dado. Ele consta do parecer técnico ou dos autos.";

export function valorFormatado(n: Numero): string {
  switch (n.unidade) {
    case "R$":
      return reais(n.valor);
    case "R$/ha":
      return `${reaisUnitario(n.valor)} por hectare`;
    case "R$/t":
      return `${reaisCentavos(n.valor)} por tonelada`;
    case "ha-ano":
      return haAno(n.valor);
    case "ha-ano/ha":
      return `${num(n.valor, 2)} ha-ano por hectare`;
    case "ha":
      return hectares(n.valor);
    case "tCO2":
      return `${num(n.valor, n.valor < 1000 && !Number.isInteger(n.valor) ? 1 : 0)} tCO₂`;
    case "tCO2e":
      return `${num(n.valor, 1)} tCO₂e`;
    case "anos":
      return `${numCurto(n.valor, 2)} anos`;
    case "fator":
      return num(n.valor, 3);
    case "razão":
      return num(n.valor, 2);
    case "t-ano":
      return `${num(n.valor, 0)} toneladas-ano`;
  }
}

/**
 * Fonte repetida (versão 1.3.1): nas colunas de fonte e de justificativa, a fonte longa aparece por extenso
 * uma vez; nas outras linhas, remete ao quadro em que apareceu ("premissas do Quadro A5 (ver Quadro 5)").
 * A numeração dos quadros é a mesma do Word e do PDF (um número por quadro, na ordem).
 */
export function remeterFontesRepetidas(blocos: Bloco[]): Bloco[] {
  const vistas = new Map<string, number>();
  let n = 0;
  return blocos.map((b) => {
    if (b.tipo !== "tabela") return b;
    n += 1;
    const cols = b.cabecalho.map((c, j) => (/^(Fonte|Justificativa)/.test(c) ? j : -1)).filter((j) => j >= 0);
    if (!cols.length) return b;
    const linhas = b.linhas.map((l) =>
      l.map((cel, j) => {
        if (!cols.includes(j) || cel.trim().length < 50) return cel;
        const k = cel.trim();
        const q = vistas.get(k);
        if (q === undefined) {
          vistas.set(k, n);
          return cel;
        }
        return /Quadro A5/.test(k) ? `premissas do Quadro A5 (ver Quadro ${q})` : `mesma fonte do Quadro ${q}`;
      }),
    );
    return { ...b, linhas };
  });
}

/** Aviso que antes ia no rodapé (versão 1.3.1): sai uma vez no "Em resumo" e no Encerramento. */
export function avisoDoDocumento(rodape: string, versao: string): string {
  return `${rodape} Documento de apoio gerado pela Calculadora CAOMA de Dano Ambiental, versão ${versao}.`;
}

/**
 * Encerramento (versão 1.3.1): todo documento termina em prosa, com a versão, a data de emissão e o aviso
 * e do aviso de que a nota não tem caráter normativo. Nunca termina em quadro ou título.
 */
export function fechar(doc: Documento, meta: MetaDocumento, opcoes: { curto?: boolean } = {}): Documento {
  const linhas = (meta.orgao ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  // Resumo da reunião (versão 1.5.5): encerramento curto, para caber numa página.
  const texto = opcoes.curto
    ? `Documento emitido em ${dataBR(meta.dataEmissao)}. ${doc.rodape}`
    : `Documento emitido em ${dataBR(meta.dataEmissao)}. ${avisoDoDocumento(doc.rodape, meta.versaoAplicativo)} Salvo indicação própria, os quadros foram elaborados pela calculadora com os dados do caso.`;
  return {
    ...doc,
    subtitulo: linhas[0] ? `${linhas[0]} · ${doc.subtitulo}` : doc.subtitulo,
    rodapeLinhas: linhas.length ? linhas : [`${NOME_APLICATIVO}, versão ${meta.versaoAplicativo}`],
    blocos: [...doc.blocos, h(2, "Encerramento"), p(texto)],
  };
}

function p(texto: string): Bloco {
  return { tipo: "paragrafo", texto };
}
function h(nivel: 1 | 2 | 3, texto: string): Bloco {
  return { tipo: "titulo", nivel, texto };
}
function tabela(legenda: string, cabecalho: string[], linhas: string[][]): Bloco {
  return { tipo: "tabela", legenda, cabecalho, linhas };
}

/** Fonte do parâmetro; a data-base só aparece em valor em reais (com "não informada" quando falta). */
function fonteDe(par: Parametro, emReais = true): string {
  const partes: string[] = [];
  // Fonte que termina em ponto, seguida de "; ...": sem pontuação dupla (versão 1.5.5).
  if (par.fonte) partes.push(par.fonte.replace(/\.\s*$/, ""));
  if (par.tabela) partes.push(`tabela ${par.tabela.id}, versão ${par.tabela.versao}`);
  if (emReais) partes.push(`data-base: ${par.dataBase ? dataBR(par.dataBase) : "não informada"}`);
  return partes.join("; ");
}

function linhaNumero(n: Numero): string[] {
  const entradas = n.entradas.length
    ? n.entradas
        .map((e) => {
          const extras = [e.fonte ? `fonte: ${e.fonte.replace(/\.\s*$/, "")}` : "fonte não informada", e.dataBase ? `data-base: ${dataBR(e.dataBase)}` : "", e.tabela ? `tabela: ${e.tabela}` : ""].filter(Boolean);
          return `${e.nome} = ${e.valor} (${extras.join("; ")})`;
        })
        .join("\n")
    : "Resultado de linhas anteriores.";
  return [n.rotulo, valorFormatado(n), `${n.formula}\n${n.conta}`, entradas, n.secao];
}

/** Todos os números da memória do desmatamento (para conferência em teste). */
export function numerosDaMemoria(c: Calculo): Numero[] {
  return todosOsNumeros(c);
}

function todosOsNumeros(c: Calculo): Numero[] {
  const lista: Numero[] = [];
  if (c.perda) lista.push(c.perda.td, c.perda.passada, c.perda.futura, c.perda.total, c.perda.residualHaEquivalente);
  if (c.compensacao) {
    // Só a contabilidade adotada; a outra é comparação de margem (Quadro A13) e vai à ficha.
    const f = c.compensacao.adotada === "desconto" ? c.compensacao.desconto : c.compensacao.simples;
    lista.push(...f.memoria, f.fatorInterina, f.fatorResiduo, f.fatorTotal, f.areaInterina, f.areaResiduo, f.areaTotal);
    lista.push(c.compensacao.areaExigida);
    if (c.compensacao.custoProjeto) lista.push(c.compensacao.custoProjeto);
  }
  if (c.clima) {
    lista.push(c.clima.emissaoCO2);
    if (c.clima.demaisGases) lista.push(c.clima.demaisGases, c.clima.emissaoTotal);
    lista.push(c.clima.precoReaisPorT, c.clima.valorIntegral);
    if (c.clima.valorDemaisGases) lista.push(c.clima.valorDemaisGases);
    if (c.clima.projetoAdicionalHa) lista.push(c.clima.projetoAdicionalHa);
  }
  if (c.contaCarbono) {
    const cc = c.contaCarbono;
    lista.push(cc.debito, cc.projeto.previsto, cc.projeto.aceitoPrevisto, cc.areaRecuperada.previsto, cc.areaRecuperada.aceitoPrevisto, cc.saldoPrevistoDuasAreas, cc.excedentePrevistoDuasAreas, cc.saldoPrevistoSoProjeto, cc.emissaoNaoCreditada);
  }
  if (c.proveito) lista.push(c.proveito);
  if (c.cenarios) {
    lista.push(...c.cenarios.fazerParcelas.filter((n) => !lista.includes(n)), c.cenarios.fazer, ...c.cenarios.abatidos.map((x) => x.numero));
    for (const cen of c.cenarios.lista) {
      lista.push(cen.saldoClimaTCO2, cen.saldoClimaReais, cen.pecunia, cen.esforcoTotal, cen.esforcoPorHa);
      if (cen.atualizacao) lista.push(cen.atualizacao.base, cen.atualizacao.correcao, cen.atualizacao.juros, cen.atualizacao.atualizada);
    }
  }
  if (c.conferencia?.valorServicos) lista.push(c.conferencia.valorServicos);
  for (const rv of c.revisoes) if (rv.custoConcluir) lista.push(rv.custoConcluir);
  return lista;
}

function tabelasUsadas(c: Calculo): string[] {
  const usadas = new Set<string>();
  for (const n of todosOsNumeros(c)) for (const e of n.entradas) if (e.tabela) usadas.add(e.tabela);
  return [...usadas].sort();
}

function cabecalho(caso: Caso, meta: MetaDocumento): string {
  return `Procedimento ${caso.identificacao.procedimento || "(não informado)"} · Polígono ${caso.identificacao.poligono || "(não informado)"} · Versão do cálculo ${caso.identificacao.versaoCalculo || "1"} · Emitido em ${dataBR(meta.dataEmissao)}`;
}

function rodape(meta: MetaDocumento): string {
  return `${NOME_APLICATIVO}, versão ${meta.versaoAplicativo}, conforme a ${NOTA_DESMATAMENTO} (dano por desmatamento ilegal). A nota não tem caráter normativo ou vinculante; os números dependem do diagnóstico de cada caso.`;
}

function blocoProblemas(c: Calculo): Bloco[] {
  const erros = c.problemas.filter((x) => x.nivel === "erro");
  const avisos = c.problemas.filter((x) => x.nivel !== "erro");
  const blocos: Bloco[] = [];
  if (erros.length) {
    blocos.push({ tipo: "aviso", texto: "Há pendências que impedem parte do cálculo. O documento está incompleto e não deve instruir peça ou termo." });
    blocos.push({ tipo: "lista", itens: erros.map((e) => e.mensagem) });
  }
  if (avisos.length) {
    blocos.push(h(3, "Avisos"));
    blocos.push({ tipo: "lista", itens: avisos.map((a) => (a.secao ? `${a.mensagem} (${a.secao})` : a.mensagem)) });
  }
  return blocos;
}

/**
 * Quadro único das formas de cumprir: cada linha traz a fórmula e, em cada forma, a conta e o valor (sem repetir o
 * quadro no anexo). Os números mostrados entram em `marcar`, para não voltarem em "Demais números".
 */
function tabelaCenarios(c: Calculo, marcar?: Set<Numero>): Bloco[] {
  if (!c.cenarios) return [p("Cenários não calculados: há entradas pendentes.")];
  const cen = c.cenarios;
  const itens: ((x: (typeof cen.lista)[number]) => Numero)[] = [(x) => x.saldoClimaTCO2, (x) => x.saldoClimaReais, (x) => x.pecunia, (x) => x.esforcoTotal, (x) => x.esforcoPorHa];
  // As parcelas em dinheiro ficam cheias, com o já pago em linha própria; as obrigações de fazer já saem líquidas.
  const linhas: string[][] = [["Obrigações de fazer", ...cen.lista.map(() => reais(cen.fazer.valor))], ...cen.pecuniaComum.map((n) => [n.rotulo, ...cen.lista.map(() => reais(n.valor))])];
  for (const x of cen.abatidos) if (x.onde !== "clima") linhas.push([x.numero.rotulo, ...cen.lista.map(() => `− ${reais(x.numero.valor)}`)]);
  const obs = new Set<string>();
  for (const f of itens) {
    const ns = cen.lista.map(f);
    const n0 = ns[0] as Numero;
    const mesma = ns.every((n) => n.formula === n0.formula);
    linhas.push([mesma ? `${n0.rotulo}: ${n0.formula}` : n0.rotulo, ...ns.map((n, i) => (cen.lista[i]?.pendente ? (n0.id.endsWith(".saldoR") ? `a apurar, com ${reais(c.clima?.valorIntegral.valor ?? 0)} pela emissão integral` : "a apurar, por falta do parecer sobre a fixação de carbono") : `${mesma ? "" : `${n.formula}\n`}${n.conta} = ${valorFormatado(n)}`))]);
    for (const n of ns) {
      marcar?.add(n);
      if (n.observacao) obs.add(n.observacao);
    }
  }
  if (cen.lista.some((x) => x.pendenteMedicao)) {
    linhas.push(["Pendente até a medição nos marcos", ...cen.lista.map((x) => (x.pendenteMedicao ? `${reais(x.pendenteMedicao.valor)} (${x.pendenteMedicao.conta.split(" × ")[0]} tCO₂ ainda não creditados)` : "não se aplica"))]);
    for (const x of cen.lista) if (x.pendenteMedicao) marcar?.add(x.pendenteMedicao);
  }
  return [
    tabela("Três cenários sobre a mesma memória", ["Item", ...cen.lista.map((x) => x.titulo)], linhas),
    ...(marcar && [...obs].some((o) => o !== AVISO_SUBTOTAL) ? [p([...obs].filter((o) => o !== AVISO_SUBTOTAL).join(" "))] : []),
    { tipo: "aviso", texto: `${AVISO_SUBTOTAL} O custo da recuperação e da compensação executadas pelo responsável é obrigação de fazer, serve de base para a garantia e não se soma à pecúnia como se fosse pagamento. As três formas mostram o subtotal antes do dano moral coletivo, como a seção 9.1 da nota. O dano moral coletivo arbitrado soma-se ao desembolso no quadro "Pacote e desembolso".` },
  ];
}

/** Avisos que tratam de margem de negociação: vão à ficha, nunca à memória. */
export function avisoDeMargem(codigo: string): boolean {
  return /^(dmc\.|viab\.|pacote\.excedente|pacote\.caixa)/.test(codigo);
}

/**
 * Dano moral coletivo na memória: o valor arbitrado, com a motivação, ou a pendência de arbitramento. A referência da
 * seção 5.9 orienta o arbitramento e fica na ficha interna (NT 026/2026, seção 8.1 e Quadro A13).
 */
export function dmcNaMemoria(dm: { valorArbitrado: number | null; dataBase: string | null; contribuicaoCausal: string; situacaoSocioeconomica: string; extensaoPerenidade: string; gravidadeCulpa: string; proveitoObtido: string; afastamento?: { afastar: boolean } }, afastadoFundamento?: string): string {
  if (afastadoFundamento) return `afastado com decisão motivada: ${afastadoFundamento}. Entra nos totais com R$ 0`;
  if (dm.valorArbitrado === null) return "pendente de arbitramento pelo órgão de execução, com motivação. A referência da seção 5.9 orienta o arbitramento e consta da ficha interna";
  const m = [dm.contribuicaoCausal, dm.situacaoSocioeconomica, dm.extensaoPerenidade, dm.gravidadeCulpa, dm.proveitoObtido].map((x) => x.trim()).filter(Boolean);
  return `valor arbitrado: ${reais(dm.valorArbitrado)}${dm.dataBase ? ` (data-base ${dataBR(dm.dataBase)})` : ""}; motivação: ${m.length ? m.join("; ") : "a registrar"}`;
}

/**
 * Totais que vão aos autos: com o dano moral coletivo arbitrado ou afastado; sem arbitramento, o subtotal antes dele
 * e a parcela pendente (a referência fica na ficha interna). NT 026/2026, seções 7.2, 8.1 e 5.9.
 */
export function totaisDaMemoria(pk: ExtrasDesmatamento["pacote"]): { desembolso: Numero | null; esforco: Numero | null; desembolsoClimaDinheiro: Numero | null; esforcoClimaDinheiro: Numero | null; doisDesembolsos: { dinheiro: Numero; especie: Numero } | null; com: string; pendente: boolean } {
  const o = pk.dmc.contas.origem;
  if (o === "arbitrado" || o === "afastado")
    return { desembolso: pk.desembolso, esforco: pk.esforco, desembolsoClimaDinheiro: pk.desembolsoClimaDinheiro, esforcoClimaDinheiro: pk.esforcoClimaDinheiro, doisDesembolsos: pk.doisDesembolsos, com: pk.dmc.contas.com, pendente: false };
  const a = pk.antesDmc;
  return { desembolso: a.desembolso, esforco: a.esforco, desembolsoClimaDinheiro: a.desembolsoClimaDinheiro, esforcoClimaDinheiro: a.esforcoClimaDinheiro, doisDesembolsos: a.doisDesembolsos, com: "antes do dano moral coletivo, pendente de arbitramento", pendente: true };
}

/**
 * Composição do desembolso sem a conta repetida (versão 1.5.5): "R$ 0 (proveito) = R$ 0" vira "proveito: R$ 0".
 * A conta do número é "R$ x (nome) + R$ y (nome) = R$ total".
 */
export function composicaoDoDesembolso(n: Numero): string {
  const partes = n.conta.split(" = ")[0]!.split(" + ").map((t) => /^(R\$ [\d.,]+) \((.+)\)$/.exec(t.trim()));
  return partes.every((m) => m) ? partes.map((m) => `${m![2]}: ${m![1]}`).join("; ") : n.conta;
}

/** Linha do desembolso antes do dano moral coletivo, sem conta repetida (versão 1.5.5). */
/** Seção da regra dos juros por parcela anual da perda passada, na nota do próprio módulo (NT 026, seção 5.5; NT 027, seção 3.5; NT 028, seção 3.6). */
function secaoJurosPerdaPassada(secao: string): string {
  if (/NT 027\/2026/.test(secao)) return "NT 027/2026, seção 3.5";
  if (/NT 028\/2026/.test(secao)) return "NT 028/2026, seção 3.6";
  return "NT 026/2026, seção 5.5";
}

export function desembolsoSemDmc(n: Numero, secao?: string): string {
  return `${reais(n.valor)} (${composicaoDoDesembolso(n)}${secao ? `; ${secao}` : ""}). O dano moral coletivo falta arbitrar.`;
}

/**
 * Parcela climática em quatro linhas (versão 1.5.8): emissão, remoção prevista, remoção verificada (zero na data do
 * acordo) e saldo garantido, para que a remoção prevista não pareça quitação.
 */
export function blocoClimaQuatroLinhas(o: { emissaoT: number | null; emissaoR: number | null; previstaT: number | null; notaPrevista: string; saldo: string; nota?: string }): Bloco[] {
  const t = (v: number | null) => (v === null ? "não calculada" : `${num(v, 1)} tCO₂`);
  return [
    tabela("Parcela climática em quatro linhas", ["Linha", "Valor"], [
      ["Emissão", `${t(o.emissaoT)}${o.emissaoR !== null ? `, ${reais(o.emissaoR)}` : ""}`],
      ["Remoção prevista", o.previstaT !== null && o.previstaT > 0 ? `${t(o.previstaT)}, ${o.notaPrevista}` : o.notaPrevista],
      ["Remoção verificada", "zero na data do acordo. Mede-se nos marcos, com prova."],
      ["Saldo garantido", o.saldo],
    ]),
    ...(o.nota ? [p(o.nota)] : []),
  ];
}

/** Quadro do pacote na síntese (NT 026/2026, seções 5.1, 8.1 e 8.2): totais com o dano moral coletivo arbitrado. */
function blocosPacoteSintese(caso: Caso, ex: ReturnType<typeof calcularExtrasDesmatamento>): Bloco[] {
  const pk = ex.pacote;
  const s = totaisDaMemoria(pk);
  const jaPago = textoAbatido(ex.deducoes, ex.parcelas);
  if (!pk.desembolso || !s.desembolso) return [];
  const afast = pk.dmc.contas.origem === "afastado" ? pk.dmc.contas.fundamentoAfastamento : undefined;
  const linhas: string[][] = [
    ["Faixa e forma de cálculo", `Faixa ${pk.faixa}${pk.faixaDefinitiva ? "" : " (provisória)"}; ${pk.tabelado ? "pacote tabelado: Quadro A5 e saldo garantido" : "fatores calculados pela memória (faixas 2 e 3)"}`],
    ["Compensação", pk.compensacaoHa ? `${valorFormatado(pk.compensacaoHa)}${pk.fator ? ` (fator ${num(pk.fator.valor, casasDoFator(pk))}, ${pk.fatorA5?.descricao ?? `linha de ${pk.linha} anos`} até o início da recuperação, recuperação em ${pk.coluna} anos${pk.levado ? `, levado à data do acordo: ${pk.levado.conta}` : ""})` : ""}${pk.compensacaoReais ? `; ${reais(pk.compensacaoReais.valor)}` : ""}${caso.compensacao.forma === "dinheiro" ? ", paga em dinheiro pelo custo do projeto" : ""}` : "não calculada"],
    ...(jaPago ? [["Já pago ou executado em outra esfera", semRotuloAbatido(jaPago)]] : []),
    ["Parcela climática", pk.clima.aApurar ? `a apurar, com ${reais(pk.clima.aApurar.valor)} pela emissão integral. Falta o parecer sobre a fixação de carbono do projeto, e o valor fica fora do desembolso e da soma` : pk.clima.emEspecie ? `em espécie, pela conta de carbono: ${pk.clima.creditaveis ? `${num(pk.clima.creditaveis.valor, 0)} tCO₂ creditáveis previstas (projeção)` : "créditos a medir nos marcos"} contra ${pk.clima.debito ? `${num(pk.clima.debito.valor, 0)} tCO₂` : "débito não calculado"}` : "em dinheiro, pela emissão integral"],
    ...(pk.clima.pendente ? [["Saldo climático pendente", `${reais(pk.clima.pendente.valor)} de satisfação em espécie, exigível em dinheiro se o marco falhar; não vale R$ 0 nem está quitado`]] : []),
    ["Dano moral coletivo", dmcNaMemoria(caso.danoMoral, afast)],
    s.pendente ? ["Desembolso em dinheiro, antes do dano moral coletivo", Math.abs(s.desembolso.valor) < 0.005 && faltasDoDesmatamento(ex).length ? "a apurar" : desembolsoSemDmc(s.desembolso)] : [`Desembolso em dinheiro, ${s.com}`, Math.abs(s.desembolso.valor) < 0.005 && faltasDoDesmatamento(ex).length ? "a apurar" : `${reais(s.desembolso.valor)} (${s.desembolso.conta})`],
    [`${rotuloDaSoma(faltasDoDesmatamento(ex))} (executar + pagar), ${s.com}`, s.esforco ? `${reais(s.esforco.valor)}${faltasDoDesmatamento(ex).length ? `. ${textoFaltaApurar(faltasDoDesmatamento(ex))}` : ""}` : "não calculado"],
    ...(s.desembolsoClimaDinheiro && pk.clima.emEspecie ? [[`Com o clima em dinheiro, ${s.com}`, `desembolso de ${reais(s.desembolsoClimaDinheiro.valor)}${s.esforcoClimaDinheiro ? `, esforço de ${reais(s.esforcoClimaDinheiro.valor)}` : ""}`]] : []),
    ...(s.doisDesembolsos ? [[`Dois desembolsos (seção 8.1), ${s.com}`, `${reais(s.doisDesembolsos.dinheiro.valor)} com as parcelas que admitem espécie convertidas em dinheiro (${s.doisDesembolsos.dinheiro.conta}), contra ${valorOuAApurar(s.doisDesembolsos.especie.valor, faltasDoDesmatamento(ex))} com elas em espécie; a recomposição da própria área (${ex.hectaresFazer.recomposicao === null ? "área não informada" : hectares(ex.hectaresFazer.recomposicao)}) é sempre obrigação de fazer`]] : []),
    ...(pk.saldoGarantido ? [["Compensação mínima e saldo garantido", `${hectares(pk.saldoGarantido.minimoHa.valor)} desde logo; saldo garantido de ${hectares(pk.saldoGarantido.saldoHa.valor)}${pk.saldoGarantido.saldoReais ? ` (${reais(pk.saldoGarantido.saldoReais.valor)})` : ""}`]] : []),
    ...(pk.tabelado ? [["Garantia e monitoramento", "Natureza propter rem, servidão ambiental averbada e vencimento antecipado do saldo, sem garantia financeira (seção 8.4); monitoramento remoto, com vistoria amostral (seção 8.2)"]] : []),
  ];
  return [tabela("Pacote e desembolso", ["Item", "Resultado"], linhas), ...climaQuatroDesmatamento(ex)];
}

function climaQuatroDesmatamento(ex: ReturnType<typeof calcularExtrasDesmatamento>): Bloco[] {
  const pk = ex.pacote;
  const abClima = ex.deducoes.porParcela["clima"] ?? 0;
  // A emissão fica pelo valor integral, mesmo com parte já paga ou já no desembolso.
  const integral = pk.clima.pendente || pk.clima.aApurar || abClima > 0 || pk.clima.saldoNoDesembolso > 0 ? ex.parcelas.find((x) => x.id === "clima")?.valor?.valor ?? null : null;
  const ja = abClima > 0.005 ? `${reais(abClima)} já pagos em outra esfera; ` : "";
  const noDesembolso = pk.clima.saldoNoDesembolso > 0.005 ? `${reais(pk.clima.saldoNoDesembolso)} de saldo previsto, em dinheiro, já no desembolso; ` : "";
  return blocoClimaQuatroLinhas({
    emissaoT: pk.clima.debito?.valor ?? null,
    emissaoR: integral,
    previstaT: pk.clima.emEspecie && !pk.clima.aApurar ? pk.clima.creditaveis?.valor ?? null : null,
    notaPrevista: pk.clima.aApurar ? "a apurar, por falta de parecer sobre a fixação de carbono do projeto" : pk.clima.emEspecie ? "pela conta de carbono, só se confirma pela medição nos marcos" : "nenhuma: a parcela climática vai em dinheiro, pela emissão integral",
    saldo: pk.clima.aApurar ? `${ja}a apurar, até ${reais(pk.clima.aApurar.valor)} pela emissão integral` : pk.clima.emEspecie ? (pk.clima.pendente ? `${ja}${noDesembolso}${reais(pk.clima.pendente.valor)}, exigível em dinheiro se o marco falhar` : ja || noDesembolso ? `${ja}${noDesembolso}sem saldo pendente` : "a medir nos marcos") : ja ? `${ja}o saldo é pago em dinheiro` : "a parcela climática paga em dinheiro, sem saldo a garantir",
  });
}

/** Notas dos cenários, no anexo, sem repetir o quadro da síntese. */
function notasCenarios(c: Calculo): Bloco[] {
  if (!c.cenarios) return [];
  const blocos: Bloco[] = [p("O quadro das formas de cumprir está no item 3 da síntese. Nos dois cenários com conta de carbono, a fixação é PREVISTA: o crédito só se confirma pela medição nos marcos de verificação, e o que faltar é pago em dinheiro.")];
  return blocos;
}

// ---------------------------------------------------------------------------
// Memória de cálculo (Anexo I, Quadro A1)
// ---------------------------------------------------------------------------

export function gerarMemoria(caso: Caso, c: Calculo, meta: MetaDocumento): Documento {
  const b: Bloco[] = [];
  const usadas = tabelasUsadas(c);
  const ex = calcularExtrasDesmatamento(caso, c);
  const pk = ex.pacote;
  const vs = caso.conferencia.valorServicos;
  const comp = c.compensacao;
  /** Números já mostrados com fórmula e conta no corpo; os demais vão ao quadro final, uma só vez. */
  const mostrados = new Set<Numero>();
  /** Valor com fórmula e conta numa célula; o número conta como já mostrado. */
  const comConta = (n: Numero): string => (mostrados.add(n), `${valorFormatado(n)} = ${n.formula}: ${n.conta}${n.observacao ? `. ${n.observacao}` : ""}`);
  const linhasConta = (ns: Numero[]): string[][] => ns.map((n) => (mostrados.add(n), [n.rotulo, n.formula, n.conta, valorFormatado(n)]));

  // Página de rosto (versão 1.5.4): o caso em uma página, para o promotor ler em dois minutos.
  b.push(...blocosPaginaDeRosto(caso, c, ex));
  // Síntese (até três páginas)
  b.push(
    ...blocosSintese({
      identificacao: [
        ["Procedimento", caso.identificacao.procedimento || "não informado"],
        ["Polígono e área", `${caso.identificacao.poligono || "não informado"}; ${caso.area.hectares !== null ? `${hectares(caso.area.hectares)} (fonte: ${caso.area.fonte || "não informada"})` : "área não informada"}`],
        ["Evento e fitofisionomia", `${caso.evento === "supressao" ? "Supressão de vegetação" : "Incêndio"}; ${caso.fitofisionomia.descricao || "fitofisionomia não informada"}`],
        ["Marcos", `tE (evento): ${dataBR(caso.marcos.t0)}; tA (${caso.marcos.tipoT1 === "acordo" ? "acordo" : "ajuizamento"}): ${dataBR(caso.marcos.t1)}`],
        ["Município, uso atual e Valor da Terra Nua", `${caso.pacote.municipio ?? "município não informado"}; uso atual: ${caso.pacote.usoAtual ? NOME_USO[caso.pacote.usoAtual] : "não informado"}; aptidão ${NOME_APTIDAO[caso.pacote.aptidao] ?? caso.pacote.aptidao}: ${caso.conferencia.valorTerra.valor !== null ? `${reais(caso.conferencia.valorTerra.valor)}/ha (${caso.conferencia.valorTerra.fonte || "fonte não informada"})` : "não informado"}`],
        ["Modo de cálculo", caso.modo === "triagem" ? "Triagem (padrões das tabelas de referência)" : "Completo (valores do caso, com fonte)"],
        ["Método", `${NOTA_DESMATAMENTO}, quantificação do dano ambiental por desmatamento ilegal`],
        ["Ferramenta", `${NOME_APLICATIVO}, versão ${meta.versaoAplicativo}; documento emitido em ${dataBR(meta.dataEmissao)}; versão do cálculo ${caso.identificacao.versaoCalculo || "1"}`],
        ["Observações", caso.identificacao.observacoes || "sem observações"],
      ],
      parcelas: ex.parcelas,
      erros: c.problemas.filter((x) => x.nivel === "erro").map((x) => x.mensagem),
      cenarios: tabelaCenarios(c, mostrados),
      rito: ex.rito,
      atribuicao: ex.atribuicao,
      aviso: avisoDoDocumento(rodape(meta), meta.versaoAplicativo),
      extraCumprir: blocosPacoteSintese(caso, ex),
      simples: blocosLinguagemSimples(caso, c, ex),
    }),
  );
  b.push(...blocosAvisosAnexo(c.problemas.filter((x) => !avisoDeMargem(x.codigo))));

  b.push(h(3, "A.1. Polígono e marcos"));
  b.push(
    tabela("Polígono", ["Campo", "Conteúdo"], [
      ["Regime de proteção da área recuperada", nomeRegime(caso.contaCarbono.areaRecuperada.regimeProtecao)],
      ["Tabelas de triagem usadas", usadas.length ? usadas.join("; ") : c.problemas.some((x) => x.nivel === "erro") ? "nenhuma ainda: faltam as entradas do item 3" : "Nenhuma: todos os valores foram informados no caso"],
      ["Área bruta e líquida, demais regimes incidentes e exclusões; incerteza da data do evento", NAO_COLETADO],
      ["Imóvel, CAR, matrícula e responsáveis", "A calculadora não guarda dado pessoal: o caso se identifica por procedimento e polígono. Esses dados constam dos autos."],
    ]),
  );
  const ini = c.perda?.inicio ?? null;
  b.push(
    tabela("Marcos temporais", ["Marco", "Data", "Fonte"], [
      ["tE (evento)", dataBR(caso.marcos.t0), caso.marcos.fonteT0 || "não informada"],
      [`tA (${caso.marcos.tipoT1 === "acordo" ? "acordo" : "ajuizamento"})`, dataBR(caso.marcos.t1), caso.marcos.fonteT1 || "não informada"],
      ...(ini
        ? [
            [ini.origem === "isolamento" ? "tI, isolamento comprovado" : "tI, início comprovado da recuperação", dataBR(ini.data), ini.origem === "isolamento" ? caso.pacote?.isolamento.prova || "não informada" : caso.perda.inicioAntecipado.prova || "não informada"],
            ["tR (fim da recuperação, estimado)", caso.perda.prazoRecuperacaoAnos !== null ? `${numCurto(caso.perda.prazoRecuperacaoAnos, 2)} anos depois de tI (duração da recuperação, Tr, contada do isolamento: NT 026/2026, seção 5.3)` : "não informado", caso.perda.fonte || "não informada"],
          ]
        : [
            ["Espera até o início da recuperação (D)", `${numCurto(caso.perda.esperaAnos ?? 0, 2)} anos depois de tA`, caso.perda.fonte || "não informada"],
            ["tR (fim da recuperação, estimado)", caso.perda.prazoRecuperacaoAnos !== null ? `${numCurto((caso.perda.esperaAnos ?? 0) + caso.perda.prazoRecuperacaoAnos, 2)} anos depois de tA (duração da recuperação, Tr: ${numCurto(caso.perda.prazoRecuperacaoAnos, 2)} anos)` : "não informado", caso.perda.fonte || "não informada"],
          ]),
    ]),
  );

  b.push(h(3, "A.2. Referência, meta, atributo e indicador"));
  b.push(p(`Trajetória provável sem o evento, condição anterior e meta tecnicamente exigível do projeto (Anexo II, quesitos "c", "f" e "h"); atributo medido, indicador em unidade original, valor de referência, valor observado, método de normalização e incerteza (quesito "e"): ${NAO_COLETADO} O cálculo usa um atributo por caso, o mais lento.`));

  b.push(h(3, "A.3. Déficit"));
  b.push(
    tabela("Déficit", ["Campo", "Valor", "Justificativa"], [
      ["Déficit inicial (d)", caso.perda.deficitInicial !== null ? porcento(caso.perda.deficitInicial) : "não informado", caso.perda.fonte || "não informada"],
      [
        "Trajetória adotada",
        caso.perda.intervalosPassados.length
          ? "Perda passada pela soma dos intervalos informados; depois do acordo, queda uniforme até o déficit residual"
          : ini
            ? `Déficit constante entre o evento e ${ini.origem === "isolamento" ? "o isolamento comprovado" : "o início comprovado da recuperação"} (${dataBR(ini.data)}); daí em diante, queda uniforme até o déficit residual, com ${porcento(ini.deficitNoAcordo)} na data do acordo`
            : "Déficit constante entre o evento e o acordo; depois do acordo, queda uniforme até o déficit residual, com início em tA",
        SECOES.perda,
      ],
      ["Déficit residual (r)", caso.perda.deficitResidual !== null ? porcento(caso.perda.deficitResidual) : "não informado", caso.perda.fonte || "não informada"],
    ]),
  );
  if (caso.perda.intervalosPassados.length) {
    b.push(tabela("Intervalos da perda passada", ["Intervalo", "Duração", "Déficit médio", "Fonte"], caso.perda.intervalosPassados.map((i, idx) => [String(idx + 1), i.anos !== null ? `${numCurto(i.anos, 2)} anos` : "", i.deficitMedio !== null ? porcento(i.deficitMedio) : "", i.fonte || "não informada"])));
  }


  b.push(h(3, "A.4. Hectares-ano"));
  if (c.perda) {
    b.push(
      tabela("Perda em hectares-ano", ["Linha", "Fórmula", "Conta", "Resultado"], [c.perda.passada, c.perda.futura, c.perda.total, ...(c.perda.referencia ? [c.perda.referencia] : []), ...(c.perda.diferencaReferencia ? [c.perda.diferencaReferencia] : [])].map((n) => (mostrados.add(n), [n.rotulo, n.formula, n.conta, valorFormatado(n)]))),
    );
    b.push(
      p(
        `A perda passada é definitiva e a revisão não a alcança, ressalvada a correção de erro material de área, data ou unidade. A perda futura é estimativa, sujeita a revisão nos marcos de verificação. ${
          c.perda.referencia
            ? "A linha do cenário de referência só informa."
            : "Perda no cenário de recuperação de referência (informativa): não informada no caso."
        }`,
      ),
    );
  } else {
    b.push(p("Não calculado: há entradas pendentes."));
  }


  b.push(h(3, "A.5. Dano residual"));
  if (c.perda) {
    b.push(tabela("Dano residual", ["Linha", "Fórmula", "Conta", "Resultado"], linhasConta([c.perda.residualHaEquivalente])));
    b.push(p("O dano residual conta-se a partir do fim da recuperação e é confirmado no marco de resultado; a área de projeto que lhe corresponde está no item A.7. Parcela já comprovada: a indicar no termo, conforme a prova. Forma preferencial: compensação ecológica em área equivalente."));
  } else {
    b.push(p("Não calculado: há entradas pendentes."));
  }

  b.push(h(3, "A.6. Recuperação"));
  b.push(
    tabela("Recuperação em espécie", ["Campo", "Conteúdo"], [
      ["Técnica", nomeTecnica(caso.recuperacao.tecnica)],
      ...((caso.recuperacao.tecnicas ?? []).length >= 2 && caso.area.hectares !== null
        ? [["Trechos por técnica", caso.recuperacao.tecnicas.map((x) => `${NOME_TECNICA_CUSTO[x.tecnica]}: ${numCurto((x.fracao ?? 0) * (caso.area.hectares as number), 4)} ha (${numCurto((x.fracao ?? 0) * 100, 2)}% de ${numCurto(caso.area.hectares as number, 4)} ha)`).join("; ")]]
        : []),
      usaProjetoAprovado(caso.recuperacao.projetoAprovado)
        ? ["Projeto de recuperação aprovado", `processo ${caso.recuperacao.projetoAprovado.processo || "não informado"}, ${caso.recuperacao.projetoAprovado.orgao || "órgão não informado"}${caso.recuperacao.projetoAprovado.prazoAnos !== null ? `, prazo de ${numCurto(caso.recuperacao.projetoAprovado.prazoAnos, 2)} anos` : ""}; orçamento de ${reais(caso.recuperacao.projetoAprovado.orcamento.valor)} (${fonteDe(caso.recuperacao.projetoAprovado.orcamento)}), no lugar do custo de referência (NT 026/2026, seção 2)`]
        : ["Custo por hectare", caso.recuperacao.custoPorHa.valor !== null ? `${reaisUnitario(caso.recuperacao.custoPorHa.valor)} (${fonteDe(caso.recuperacao.custoPorHa)})` : "não informado"],
      ...(caso.orcamentos?.recuperacao.fonte ? [["Fonte do orçamento da recuperação", textoFonteOrcamento(caso.orcamentos.recuperacao)]] : []),
      ...(caso.orcamentos?.compensacao.fonte ? [["Fonte do orçamento da compensação", textoFonteOrcamento(caso.orcamentos.compensacao)]] : []),
      ["Orçamento (base da execução e da garantia)", c.cenarios?.fazerParcelas[0] ? comConta(c.cenarios.fazerParcelas[0]) : "não calculado"],
      ["Cronograma, indicadores e marcos", usaProjetoAprovado(caso.recuperacao.projetoAprovado) ? "Os indicadores do projeto aprovado servem de marcos de verificação (NT 026/2026, seção 2)." : "Fixados no plano aprovado no marco M0 (seção 8.2). A calculadora registra os marcos de carbono e as revisões de trajetória lançados no caso."],
    ]),
  );
  b.push(p("O orçamento da recuperação dimensiona a execução e a garantia. A recuperação da área atingida não se substitui por dinheiro."));
  b.push(p(NOTA_CUSTOS_DESMATAMENTO));


  b.push(h(3, "A.7. Compensação da perda interina e do dano residual"));
  if (comp) {
    const adot = comp.adotada === "desconto" ? comp.desconto : comp.simples;
    const outra = comp.adotada === "desconto" ? comp.simples : comp.desconto;
    const linhasFator = (f: typeof comp.simples): Numero[] => [...f.memoria, f.fatorInterina, f.fatorResiduo, f.fatorTotal, f.areaInterina, f.areaResiduo, f.areaTotal];
    b.push(p(ex.pacote.convencao));
    b.push(p(`Detalhe da convenção: ${comp.adotada === "desconto" ? `contabilidade com ponderação temporal de ${porcento(TAXA_DESCONTO)} ao ano, data-base na data do acordo, cada ano contado pelo ponto médio, projeto ${caso.compensacao.permanencia === "permanente" ? "permanente" : "garantido por 30 anos"}` : "contabilidade simples, sem ponderação temporal, com o ganho do projeto contado por 30 anos"}.`));
    b.push(tabela(comp.adotada === "desconto" ? "Fator de compensação com ponderação temporal (contabilidade adotada, como no Quadro A10)" : "Fator de compensação pela regra simples (contabilidade adotada)", ["Linha", "Fórmula", "Conta", "Resultado"], linhasConta(linhasFator(adot))));
    b.push(
      tabela("Projeto de compensação", ["Campo", "Conteúdo"], [
        ["Forma", caso.compensacao.forma === "especie" ? "Em espécie: projeto em área equivalente, executado ou custeado pelo responsável" : "Convertida em dinheiro, pelo custo do projeto equivalente"],
        ["Área exigida (contabilidade adotada)", comConta(comp.areaExigida)],
        ["Área do projeto informada", caso.compensacao.areaProjetoHa !== null ? hectares(caso.compensacao.areaProjetoHa) : "não se aplica"],
        ["Ganho (g) e prazo (tp)", `${caso.compensacao.ganho !== null ? porcento(caso.compensacao.ganho) : "?"} em ${caso.compensacao.prazoAnos !== null ? numCurto(caso.compensacao.prazoAnos, 2) : "?"} anos (fonte: ${caso.compensacao.fonte || "não informada"})`],
        ["Técnica e custo por hectare", `${nomeTecnica(caso.compensacao.tecnica)}; ${caso.compensacao.custoPorHa.valor !== null ? `${reaisUnitario(caso.compensacao.custoPorHa.valor)} (${fonteDe(caso.compensacao.custoPorHa)})` : "não informado"}`],
        [comp.custoProjeto?.rotulo ?? "Custo do projeto", comp.custoProjeto ? comConta(comp.custoProjeto) : "não calculado"],
      ]),
    );
    b.push(p("Ordem de conversão da perda (seção 5.5): primeiro, projeto em área equivalente; segundo, custo desse projeto, quando a obrigação for convertida em dinheiro; por último, valor dos serviços, que a nota trata como via subsidiária e de conferência."));
  } else {
    b.push(p("Não calculado: há entradas pendentes."));
  }

  b.push(h(3, "A.8. Valor monetário"));
  if (vs.valor !== null) {
    b.push(
      tabela("Valor dos serviços (via subsidiária e de conferência)", ["Campo", "Conteúdo"], [
        ["Valor v", `${reais(vs.valor)} por hectare por ano`],
        ["Fonte, unidade e data-base", fonteDe(vs)],
        ["Serviços incluídos e excluídos", `O valor v exclui a emissão do evento, já cobrada como dano climático (declarado no caso). Demais serviços incluídos e excluídos: ${NAO_COLETADO}`],
        ["Resultado da conferência", c.conferencia?.valorServicos ? comConta(c.conferencia.valorServicos) : "não calculado"],
      ]),
    );
  } else {
    b.push(p("Valor dos serviços (via subsidiária e de conferência): não usado. A memória conserva a medida física e usa a compensação ou o seu custo."));
  }
  b.push(p("Na via do valor dos serviços, o CAOMA não aplica ponderação temporal, por convenção declarada (seção 5.5). Formas de cumprir: no item 3 da síntese; outras variações pedem novo cálculo, com versão própria."));

  b.push(h(3, "A.9. Dano climático"));
  if (c.clima) {
    const cl = c.clima;
    const linhas = [cl.emissaoCO2, ...(cl.demaisGases ? [cl.demaisGases, cl.emissaoTotal] : []), cl.precoReaisPorT, cl.valorIntegral, ...(cl.valorDemaisGases ? [cl.valorDemaisGases] : []), ...(cl.projetoAdicionalHa ? [cl.projetoAdicionalHa] : [])];
    b.push(tabela("Emissão e valor", ["Linha", "Fórmula", "Conta", "Resultado"], linhasConta(linhas)));
    if (caso.evento === "supressao") {
      b.push(p(`Estoque de carbono: ${numCurto(caso.clima.supressao.estoqueCarbono.valor ?? 0)} tC/ha (${fonteDe(caso.clima.supressao.estoqueCarbono, false)}). Reservatórios considerados: conforme a fonte do estoque.`));
    } else {
      b.push(p(`Material combustível, em matéria seca: ${numCurto(caso.clima.incendio.materialCombustivel.valor ?? 0)} t/ha (${fonteDe(caso.clima.incendio.materialCombustivel, false)}). Fator de combustão: ${numCurto(caso.clima.incendio.fatorCombustao.valor ?? 0)} (${fonteDe(caso.clima.incendio.fatorCombustao, false)}). Fator de emissão: ${numCurto(caso.clima.incendio.fatorEmissao.valor ?? 0)} g/kg (${fonteDe(caso.clima.incendio.fatorEmissao, false)}).`));
    }
    b.push(p(`Preço: US$ ${num(caso.clima.preco.valor ?? 0, 2)} por tonelada (${fonteDe(caso.clima.preco, false)}). Câmbio: ${reaisCentavos(caso.clima.cambio.valor ?? 0)} por dólar (${fonteDe(caso.clima.cambio)}).`));
    b.push(p("A parcela climática corresponde à emissão integral. Não se aplica fator de redução da massa precificada em razão do tempo ou da recuperação esperada (seção 5.7)."));
  } else {
    b.push(p("Não calculado: há entradas pendentes."));
  }
  if (c.contaCarbono) {
    const cc = c.contaCarbono;
    b.push(p("Conta de carbono:"));
    b.push(
      tabela("Conta de carbono: débito e créditos PREVISTOS", ["Linha", "Fórmula", "Conta", "Resultado"], linhasConta([cc.debito, cc.projeto.previsto, cc.projeto.aceitoPrevisto, cc.areaRecuperada.previsto, cc.areaRecuperada.aceitoPrevisto, cc.saldoPrevistoDuasAreas, cc.excedentePrevistoDuasAreas, cc.saldoPrevistoSoProjeto, cc.emissaoNaoCreditada])),
    );
    b.push(
      tabela("Áreas da conta de carbono", ["Área", "Regime de proteção", "Uso na data do acordo (linha de base)", "Estoque na data do acordo", "Declaração de não comercialização"], [
        ["Projeto de compensação", nomeRegime(caso.contaCarbono.projeto.regimeProtecao), caso.contaCarbono.projeto.usoNaDataDoAcordo || "não informado", caso.contaCarbono.projeto.linhaDeBaseTCO2 !== null ? `${num(caso.contaCarbono.projeto.linhaDeBaseTCO2, 0)} tCO₂` : "não informado", caso.contaCarbono.projeto.declaracaoNaoComercializacao ? "Sim" : "Não"],
        ["Área recuperada", nomeRegime(caso.contaCarbono.areaRecuperada.regimeProtecao), caso.contaCarbono.areaRecuperada.usoNaDataDoAcordo || "não informado", caso.contaCarbono.areaRecuperada.linhaDeBaseTCO2 !== null ? `${num(caso.contaCarbono.areaRecuperada.linhaDeBaseTCO2, 0)} tCO₂` : "não informado", caso.contaCarbono.areaRecuperada.declaracaoNaoComercializacao ? "Sim" : "Não"],
      ]),
    );
    const motivos = [...cc.projeto.motivos, ...cc.areaRecuperada.motivos];
    if (motivos.length) b.push({ tipo: "lista", itens: motivos });
    if (cc.marcos.length) {
      b.push(
        tabela("Marcos da conta de carbono (em tCO₂)", ["Marco", "Data", "Previsto", "Medido", "Aceito", "Saldo", "Saldo em dinheiro", "Fonte da medição"], cc.marcos.map((m) => [`${m.rotulo || "sem nome"} (${m.tipo === "resultado" ? "resultado" : "trajetória"})`, dataBR(m.data), num(m.previsto, 0), m.medido === null ? "sem medição" : num(m.medido, 0), num(m.aceito, 0), num(m.saldoTCO2, 0), `${reais(m.saldoReais)} a ${reaisCentavos(m.precoReaisPorT)}/t (${m.criterioPreco})`, m.fonte || "não informada"])),
      );
      const notas = cc.marcos.flatMap((m) => m.notas.map((n) => `${m.rotulo || "Marco"}: ${n}`));
      if (notas.length) b.push({ tipo: "lista", itens: notas });
    } else {
      b.push(p("Ainda não há marco lançado. Remoções projetadas não equivalem a prestações cumpridas: os créditos só se confirmam pela medição nos marcos."));
    }
    if (cc.simulacao) {
      b.push(p(`SIMULAÇÃO (indicador opcional, não fixa data de quitação): somado o saldo líquido de cada ano, a defasagem entre a emissão e a remoção soma ${num(cc.simulacao.antesDoAcordo, 0)} toneladas-ano antes do acordo e ${num(cc.simulacao.duranteRecuperacao, 0)} durante a recuperação.${cc.simulacao.anosParaIgualar !== null ? ` O excedente de ${num(cc.simulacao.excedente, 0)} tCO₂, mantido de forma permanente, iguala essa soma cerca de ${num(cc.simulacao.anosParaIgualar, 1)} anos depois do fim da recuperação.` : " Não há excedente previsto: a parcela não se quita apenas com a fixação prevista, e a diferença é paga em dinheiro."}`));
    }
  }


  b.push(h(3, "A.10. Proveito econômico"));
  if (c.proveito) {
    b.push(tabela("Proveito econômico ilícito", ["Campo", "Conteúdo"], [["Medida adotada", caso.proveito.medida || "não informada"], ["Período", `${numCurto(caso.proveito.anos ?? 0, 2)} anos`], ["Prova", caso.proveito.prova], ["Conta", comConta(c.proveito)], ["Fonte e data-base da renda", fonteDe(caso.proveito.rendaPorHaAno)]]));
  } else {
    b.push(p("Sem proveito lançado. O proveito exige prova da vantagem e de sua relação com a conduta; sem prova, não se presume."));
  }


  b.push(h(3, "A.11. Dano moral coletivo"));
  const dm = caso.danoMoral;
  b.push(
    tabela("Critérios do voto no REsp 2.200.069/MT e motivação", ["Critério", "Motivação"], [
      ["Contribuição causal", dm.contribuicaoCausal || "a preencher"],
      ["Situação socioeconômica", dm.situacaoSocioeconomica || "a preencher"],
      ["Extensão e perenidade do dano", dm.extensaoPerenidade || "a preencher"],
      ["Gravidade da culpa", dm.gravidadeCulpa || "a preencher"],
      ["Proveito obtido", dm.proveitoObtido || "a preencher"],
      ["Valor", dmcNaMemoria(dm, pk.dmc.contas.origem === "afastado" ? pk.dmc.contas.fundamentoAfastamento : undefined)],
    ]),
  );
  b.push(p(`O dano moral coletivo é arbitrado pelo órgão de execução, com motivação própria, sem fórmula, sem fração automática das demais parcelas e sem métrica em hectares-ano. O valor arbitrado entra no desembolso e no esforço total do quadro "Pacote e desembolso". ${TEXTO_JUROS_DMC}`));
  b.push(h(3, "A.12. Conciliação (Quadro 2)"));
  b.push(
    tabela("Não duplicidade: pares do Quadro 2 conferidos pela calculadora", ["Par de parcelas", "Conferência"], [
      ["Recuperação em espécie e indenização", "O custo da recuperação executada ficou nas obrigações de fazer e não foi somado à pecúnia."],
      ["Perda interina e dano climático", vs.valor !== null ? "O valor v foi declarado sem a emissão do evento e só serve de conferência." : "O valor dos serviços não foi usado."],
      ["Dano residual e dano climático", caso.perda.residualIncluiCarbono ? "PENDENTE: o déficit residual foi marcado como contendo carbono." : "O déficit residual foi declarado sem o atributo carbono."],
      ["Recuperação em espécie e dano climático", "A emissão é devida por inteiro; a remoção só cumpre a parcela pela conta de carbono, medida nos marcos, com proteção permanente e declaração de que as toneladas não entram em outro compromisso nem são vendidas como crédito."],
      ["Perda interina e proveito econômico", "O proveito foi calculado em separado, pela vantagem provada."],
      ["Dano moral coletivo e demais parcelas", "Arbitramento motivado, sem fração das outras parcelas."],
      ["Ponderação de 3% ao ano e juros de mora", "Na parte paga em dinheiro, os juros por parcela anual substituem a ponderação da perda passada; em espécie, a ponderação permanece e não há juros (seção 5.5)"],
      ["Esferas penal, administrativa e cível", `Multa não abate a reparação nem lhe serve de teto${caso.conferencia.multaInformada ? ` (multa registrada só como informação: ${reais(caso.conferencia.multaInformada)})` : ""}; o que foi pago ou executado como reparação do mesmo dano em outra esfera aparece no item A.15, só pelo mesmo objeto e até a parcela.`],
      ["Os outros treze pares", "Dependem de conferência nos autos: recuperação e custo evitado; perda interina e dano residual; emissão e perda de remoção; fogo e supressão posterior; serviços intermediários e finais; polígonos e proteção legal; acordo, projeto ou cota anterior e nova prestação; perda interina e dano residual no projeto permanente; perda passada, correção e juros; proveito por valorização e recuperação; responsáveis solidários; reparação no órgão ambiental e compromisso ou sentença; compensação do SNUC e reparação. Créditos já verificados pelo mesmo objeto: registrar com a prova."],
    ]),
  );

  b.push(h(3, "A.13. Forma de reparação e hipóteses de revisão"));
  b.push(...notasCenarios(c));
  if (c.cenarios?.lista.some((x) => x.atualizacao)) {
    for (const x of c.cenarios.lista) if (x.atualizacao) for (const k of ["base", "correcao", "juros", "atualizada"] as const) mostrados.add(x.atualizacao[k]);
    b.push(...blocosAtualizacaoPorParcela(c.cenarios.lista.map((x) => ({ titulo: tituloComClima(x), atualizacao: x.atualizacao })), "NT 026/2026, seção 3.5 e Quadro A13", caso.atualizacao));
  }
  b.push(...blocosRestauracao(caso.restauracaoAtiva, c.restauracao, "NT 026/2026, seção 5.4"));
  if (c.revisoes.length) {
    b.push(p("Revisões nos marcos de trajetória:"));
    b.push(
      tabela("Revisão do saldo da perda futura (em ha-ano)", ["Marco", "Data", "Perda observada", "Perda projetada", "Soma", "Estimada no acordo", "Variação", "Já satisfeita", "Saldo"], c.revisoes.map((r) => [r.rotulo || "sem nome", dataBR(r.data), num(r.perdaObservada, 1), num(r.perdaProjetada, 1), num(r.perdaRevista, 1), num(r.perdaFuturaEstimada, 1), num(r.variacao, 1), num(r.compensacaoSatisfeita, 1), num(r.saldo, 1)])),
    );
    b.push(p("Saldo revisto = perda observada desde o acordo + perda projetada depois do marco − compensação já satisfeita pelo mesmo objeto. A revisão nunca alcança a perda anterior ao acordo."));
  } else {
    b.push(p("Hipóteses de revisão: a perda futura é revista nos marcos de trajetória, para mais ou para menos; o dano residual é confirmado no marco de resultado; os créditos de carbono só se confirmam pela medição. A revisão não alcança a perda anterior ao acordo."));
  }


  if (pk.saldoGarantido) {
    const sg = pk.saldoGarantido;
    b.push(
      tabela("Compensação mínima e saldo garantido da trajetória (seção 8.2)", ["Linha", "Conteúdo"], [
        ["Quadro A5 usado", caso.pacote.quadroA5 ? `${caso.pacote.quadroA5.fonte} (${caso.pacote.quadroA5.versao}); ${pk.permanente ? "ponderação temporal de 3% ao ano e projeto permanente" : "contabilidade simples"}` : "não carregado"],
        ["Linha do Quadro A5 (tempo entre o evento e o início da recuperação)", pk.tempoIsolamento ? `${pk.fatorA5 ? pk.fatorA5.descricao : pk.linha !== null ? `linha de ${pk.linha} ${pk.linha === 1 ? "ano" : "anos"}` : "fora do quadro"} (${comConta(pk.tempoIsolamento)})` : "não calculada"],
        ...(pk.fatorA5?.interpolado ? [["Interpolação (NT 026/2026, nota do Quadro A5)", `${REGRA_INTERPOLACAO_A5} Coluna de ${pk.coluna} anos: ${pk.fatorA5.conta}.`]] : []),
        ...(pk.levado ? [[`Isolamento anterior ao acordo (${FONTE_LEVADO_AO_ACORDO})`, `${pk.levado.frase} Fator da coluna de ${pk.coluna} anos: ${pk.levado.conta}. Os fatores das colunas de 10 e de 25 anos recebem o mesmo multiplicador.`]] : []),
        ["Compensação mínima, implantada desde logo", comConta(sg.minimoHa)],
        ["Saldo garantido", `${comConta(sg.saldoHa)}${sg.saldoReais ? `; ${comConta(sg.saldoReais)}` : ""}`],
        ["Se a trajetória for lenta (coluna de 25 anos)", comConta(sg.lentaHa)],
        ["Marco de cobertura", sg.leitura],
        ["Trajetória do pacote (seção 8.2)", FRASE_PACOTE_TRAJETORIA],
        ...(caso.pacote.marcosCobertura ?? []).map((m, i) => [
          `Marco de cobertura ${i + 1} (Anexo IV)`,
          `data: ${m.data ? dataBR(m.data) : "a fixar"}; indicador: ${m.indicador || "a fixar"}; limiar: ${m.limiar || "a fixar"}; método de aferição: ${m.metodo || "a fixar"}; responsável técnico habilitado: ${m.responsavelTecnico || "a indicar"}`,
        ]),
        ...(pk.faixa === 1 ? [["Monitoramento na faixa 1", "Remoto, com as fotografias georreferenciadas de cada marco. Vistoria de campo amostral, ou motivada por impugnação ou por marco não atingido, à custa do responsável (seção 8.2)."]] : []),
      ]),
    );
  }
  b.push(h(3, "A.14. Rito e atribuição (NT 026/2026, seções 5.1 e 8.7)"));
  b.push(...blocosRitoCriterios(ex.rito));
  { const eb = textoEmBloco(caso); if (eb) b.push(p(eb)); }
  b.push(p(`A atribuição sugerida está no Quadro 5 da síntese. ${ex.atribuicao.observacoes.join(" ")}`));
  b.push(
    tabela("Circunstâncias registradas", ["Circunstância", "Resposta e evidência"], [
      ["Supressão posterior a 22/7/2008", NOME_RESPOSTA[ex.posterior2008] + (ex.posterior2008 === "sim" ? ": recomposição no próprio local obrigatória; a compensação de reserva legal do art. 66 não a substitui" : "")],
      ["Supressão em mais de uma comarca", `${NOME_RESPOSTA[caso.rito.maisDeUmaComarca.resposta]} ${caso.rito.maisDeUmaComarca.evidencia}`.trim()],
      ["Fogo associado nas mesmas poligonais", `${NOME_RESPOSTA[caso.rito.fogoAssociado.resposta]} ${caso.rito.fogoAssociado.evidencia}`.trim()],
      ["Fogo de limpeza (integra o evento; carbono uma só vez)", `${NOME_RESPOSTA[caso.rito.fogoLimpeza.resposta]} ${caso.rito.fogoLimpeza.evidencia}`.trim()],
      ["Fogo que escapou do polígono (dano próprio, módulo de incêndio)", `${NOME_RESPOSTA[caso.rito.fogoEscapou.resposta]} ${caso.rito.fogoEscapou.evidencia}`.trim()],
    ]),
  );

  b.push(h(3, "A.15. Situações particulares e deduções"));
  const ia = caso.perda.inicioAntecipado;
  const au = caso.autorizacaoPosterior;
  const sn = caso.compensacao.snuc;
  const iniP = c.perda?.inicio?.origem === "isolamento" ? c.perda.inicio : null;
  if (caso.area.jaDegradadaHa === null && !ia.data && !iniP && !au.data && sn.areaCumpridaHa === null) {
    b.push(p("Situações particulares (área já degradada antes do evento, isolamento antes do acordo, autorização posterior e compensação do SNUC já cumprida): nenhuma informada (NT 026/2026, seções 3.7, 4, 5.1, 5.2 e 8.1)."));
  } else {
    b.push(
    tabela("Situações particulares da área e do tempo", ["Situação", "Registro"], [
      ["Área já degradada antes do evento (seção 5.1)", caso.area.jaDegradadaHa !== null ? `${hectares(caso.area.jaDegradadaHa)}; não se valora como intacta. Obrigações preexistentes, em separado: ${caso.area.obrigacoesPreexistentes || "não registradas"}` : "não informada"],
      ["Isolamento e início da recuperação antes do acordo (seções 4, 5.3 e 8.1, i)", ia.data ? `desde ${dataBR(ia.data)}; déficit observado no acordo: ${ia.deficitNoAcordo !== null ? porcento(ia.deficitNoAcordo) : "não informado"}; prova: ${ia.prova || "não informada"}` : iniP ? `isolamento comprovado em ${dataBR(iniP.data)} (pacote da faixa 1); déficit no acordo pela premissa do Quadro A5, conferida no marco de cobertura: ${porcento(iniP.deficitNoAcordo)}; prova: ${caso.pacote?.isolamento.prova || "não informada"}` : "não informado"],
      ["Autorização válida posterior (seção 5.2)", au.data ? `${dataBR(au.data)}; área coberta: ${au.areaCobertaHa !== null ? hectares(au.areaCobertaHa) : "não informada"}; polígono, conversão, condições e compensações conferidos: ${NOME_RESPOSTA[au.conferida.resposta]} (${au.conferida.evidencia || "sem evidência"}); documento: ${au.documento || "não informado"}` : "não informada"],
      ["Compensação do SNUC já cumprida (seção 3.7)", sn.areaCumpridaHa !== null ? `${hectares(sn.areaCumpridaHa)} de projeto; perda que satisfez: ${sn.perdaSatisfeita || "não informada"}; prova: ${sn.prova || "não informada"}` : "não informada"],
    ]),
  );
  }
  b.push(p("A independência das instâncias separa as sanções e não multiplica a reparação; os critérios de medida são os mesmos em todas as esferas (CF, art. 225, § 3º; NT 026/2026, seção 7.1)."));
  const dd = ex.deducoes;
  if (caso.deducoes.length > 0) {
    b.push(
      tabela("Pagamentos ou execuções em outra esfera (seção 7.1 e Quadro 2)", ["Tipo e base", "Descrição", "Parcela", "Valor", "Abatido", "Motivo"], [
        ...dd.aceitas.map((a) => [nomeDeducao(a.deducao), a.deducao.descricao || "sem descrição", ex.parcelas.find((x) => x.id === a.parcela)?.nome ?? a.parcela, a.deducao.valor !== null ? reais(a.deducao.valor) : "não informado", reais(a.abatido), `prova: ${a.deducao.prova}`]),
        ...dd.recusadas.map((r) => [nomeDeducao(r.deducao), r.deducao.descricao || "sem descrição", ex.parcelas.find((x) => x.id === r.deducao.parcela)?.nome ?? (r.deducao.parcela || "não escolhida"), r.deducao.valor !== null ? reais(r.deducao.valor) : "não informado", "R$ 0", r.motivo]),
      ]),
    );
    b.push(p("O que foi pago ou executado pelo mesmo objeto abate-se na extensão demonstrada. O que a via administrativa não alcançou, como a perda interina, o dano climático, o proveito econômico ou o dano moral coletivo, continua exigível; a multa, ainda que convertida em serviços ambientais, é sanção e não se abate (NT 026/2026, seção 7.1). As deduções não mudam o valor do dano: abatem o que já foi cumprido."));
  } else {
    b.push(p("Nenhum pagamento ou execução em outra esfera foi informado."));
  }


  b.push(h(3, "A.16. Demais números e entradas"));
  const todos = todosOsNumeros(c);
  const demais = todos.filter((n) => !mostrados.has(n));
  if (demais.length) b.push(tabela("Demais números: fórmula, conta e seção", ["Número", "Valor", "Fórmula e conta", "Na nota"], demais.map((n) => [n.rotulo, valorFormatado(n), `${n.formula}\n${n.conta}${n.observacao ? `\n${n.observacao}` : ""}`, n.secao])));
  // Só o que não apareceu antes: entrada cujo valor e fonte já estão no corpo não se repete.
  const corpo = JSON.stringify(b);
  const esc = (t: string): string => JSON.stringify(t).slice(1, -1);
  const entradas = blocosEntradas([...demais, ...todos], "Entradas ainda não registradas: fonte, data-base e tabela", (valor, fonte) => corpo.includes(esc(valor)) && (fonte === "" || corpo.includes(esc(fonte))));
  b.push(...entradas);
  if (!demais.length && !entradas.length) b.push(p("Nenhuma entrada adicional além das registradas nos itens anteriores."));

  return reterValores(fechar({ id: "memoria", titulo: "Memória de cálculo", subtitulo: cabecalho(caso, meta), rodape: rodape(meta), blocos: remeterFontesRepetidas(b) }, meta), bloqueioDoDesmatamento(c, ex), caso);
}

// ---------------------------------------------------------------------------
// Ficha de negociação (Anexo III)
// ---------------------------------------------------------------------------

/** O que a memória não traz: referência do dano moral coletivo, limite de viabilidade, R1 e R2, outras referências e Quadro A13. */
function blocosMargensDesmatamento(caso: Caso, c: Calculo, ex: ExtrasDesmatamento, sensibilidade: boolean): Bloco[] {
  const b: Bloco[] = [];
  const pk = ex.pacote;
  b.push(h(2, "7. Dano moral coletivo: referência de arbitramento (seção 5.9)"));
  if (ex.referenciaDmc) {
    const r = ex.referenciaDmc;
    const cd = caso.danoMoral.referencia.conduta;
    const afastamentoFicha = avaliarAfastamento(caso.danoMoral.afastamento, ex.rito.faixa === 3);
    b.push(
      tabela("Referência de arbitramento do dano moral coletivo", ["Campo", "Conteúdo"], [
        ["Fórmula", r.valor.formula],
        ["Conta", r.valor.conta],
        ["Referência", reais(r.semAjusteConduta)],
        ["Integridade do imóvel (Fi)", caso.danoMoral.referencia.fi !== null ? `${num(caso.danoMoral.referencia.fi, 2)}${r.fiAplicado !== r.fiInformado ? `, informada. ${TEXTO_FI_FAIXA3}` : ""}` : "não informada"],
        ["Valor com conduta e integridade", reais(r.comConduta)],
        ["Piso de metade da referência", `${reais(r.pisoMetade)}${r.trava ? "; alcançado: Fi e r, somados, não reduzem a referência em mais da metade" : "; não alcançado"}`],
        ["Piso em reais", r.piso !== null ? `${reais(r.piso)}, valor fixo em reais na data-base, corrigido por índice de preços, sem vínculo com o salário mínimo; vale o maior dos dois pisos` : "não informado"],
        ["Faixa 3", r.semAjustesDeConduta ? REGRA_FAIXA3_REFERENCIA.replace(/^Faixa 3: a/, "A") : "não se aplica"],
        ["Valor da referência de arbitramento", reais(r.valor.valor)],
        ["Valor arbitrado", afastamentoFicha.estado === "afastado" ? `afastado motivadamente: ${afastamentoFicha.fundamento}` : caso.danoMoral.valorArbitrado !== null ? reais(caso.danoMoral.valorArbitrado) : "a arbitrar pelo órgão de execução"],
      ]),
    );
    b.push(
      tabela("Componentes de conduta (r) e situação", ["Componente", "Peso", "Situação"], [
        ...COMPONENTES_CONDUTA.map((k) => [k.rotulo, num(k.peso, 2), ex.rito.faixaMinima === 3 ? "faixa 3: não se aplica" : cd?.[k.id] ? (k.provisorio ? "marcado; exigível no marco se não confirmado" : "marcado") : "não marcado"]),
        ...pk.dmc.provisorios.map((x) => [x.rotulo, "", `diferença de ${reais(x.diferenca)}`]),
      ]),
    );
    const red = avaliarReducao(caso.danoMoral.referencia.reducao, ex.rito.faixaMinima === 3);
    b.push(
      tabela("Redução motivada e afastamento (REsp 2.200.069/MT)", ["Campo", "Conteúdo"], [
        ["Redução motivada (até 0,15)", red.estado === "aplicada" ? `${num(red.valor, 2)}; critérios: ${CRITERIOS_REDUCAO.filter((k) => caso.danoMoral.referencia.reducao.criterios.includes(k.id)).map((k) => k.rotulo.toLocaleLowerCase("pt-BR")).join("; ")}; motivação: ${caso.danoMoral.referencia.reducao.motivacao.trim()}` : red.estado === "faixa3" ? "faixa 3: não se aplica" : red.estado === "recusada" ? `recusada: ${red.faltas.join(" ")}` : "sem redução"],
        ["Afastamento da parcela", afastamentoFicha.estado === "afastado" ? `afastado: ${afastamentoFicha.fundamento}; documento técnico: ${caso.danoMoral.afastamento.documento.trim()}; motivação: ${caso.danoMoral.afastamento.motivacao.trim()}` : afastamentoFicha.estado === "recusado" ? `recusado: ${afastamentoFicha.faltas.join(" ")}` : "não pedido"],
      ]),
    );
    b.push(p("A referência orienta o arbitramento e não o substitui: o órgão de execução motiva o valor e pode afastar-se dela. Nenhum fator ou ajuste desta referência se aplica a parcela material."));
    b.push(p(FRASE_CORRECAO_DMC));
  } else b.push(p("Referência não calculada: faltam o Valor da Terra Nua ou as classes de área."));
  b.push(...blocosDmcNaAcao(pk.dmc.contas, caso.atualizacao?.jurosDmcAcao, caso.marcos.t0, "NT 026/2026, seção 5.9"));

  b.push(h(2, "8. Limite de viabilidade, R1 e R2 (seção 7.2)"));
  const vt = pk.valorTerraArea;
  const razao = (n: Numero | null): string[][] => (n ? [[n.rotulo, `${num(n.valor, 2)} (${n.conta})`]] : []);
  b.push(
    tabela("Limite de viabilidade, R1 e R2", ["Campo", "Conteúdo"], [
      ["Valor da Terra Nua da área afetada", vt ? `${valorFormatado(vt)} = ${vt.formula}: ${vt.conta}` : "não informado"],
      ["Responsável alega incapacidade", caso.pacote.alegaIncapacidade ? `sim; caixa documentado: ${ex.viabilidade.caixa ? reais(ex.viabilidade.caixa.valor) : "não informado"}` : "não: o limite é o Valor da Terra Nua da área"],
      ["Limite adotado", pk.limite ? (pk.limite === vt ? "o próprio Valor da Terra Nua da área" : reais(pk.limite.valor)) : "não calculado"],
      ["Alteração do limite", ex.viabilidade.alterado ? `alterado; valor original ${ex.viabilidade.limitePadrao ? reais(ex.viabilidade.limitePadrao.valor) : "não calculado"}; justificativa: ${ex.viabilidade.justificativa || "NÃO REGISTRADA"}` : "sem alteração"],
      [pk.desembolso ? pk.desembolso.rotulo : "Desembolso em dinheiro", pk.desembolso ? reais(pk.desembolso.valor) : "não calculado"],
      ...(pk.r1 ? razao(pk.r1) : [["R1", "não calculado"]]),
      ...razao(pk.r2),
      ...razao(pk.r1ClimaDinheiro),
      ...razao(pk.r2ClimaDinheiro),
      ["Excedente convertido em hectares de restauração (decisão motivada por parcela)", pk.excedente ? pk.excedente.conta : "não há: o desembolso cabe no limite"],
      ...(["dano_moral", "compensacao", "clima"] as const).filter((k) => caso.viabilidade.conversao?.[k]?.converter).map((k) => [`Motivação da conversão: ${({ dano_moral: "dano moral coletivo", compensacao: "compensação", clima: "clima" })[k]}`, caso.viabilidade.conversao?.[k]?.motivacao.trim() || "NÃO REGISTRADA"]),
    ]),
  );
  b.push(p("O valor da terra serve de referência para avaliar o desembolso em dinheiro e não limita a reparação. O excedente acima do limite pode converter-se em hectares de restauração pelo mesmo custo unitário, por decisão motivada para cada parcela, começando pelo dano moral coletivo; o proveito provado não se converte. A conversão nunca reduz nem renuncia parcela."));

  b.push(h(2, "9. Outras referências e configurações (Quadros A8, A9 e A12)"));
  const ah = caso.area.hectares;
  b.push(
    tabela("Leitura ao lado de outras referências (base e composição diferentes; nada se soma)", ["Ferramenta ou método", "Valor por hectare", "Quadro da NT 026/2026"], [
      [`Este caso: ${pk.clima.aApurar ? "soma das parcelas já apuradas" : "esforço total"} por hectare, com o dano moral coletivo`, pk.esforco && ah ? `${reais(pk.esforco.valor / ah)}/ha` : "não calculado", "seção 9.1"],
      [`Este caso: ${pk.clima.aApurar ? "soma parcial do desembolso" : "desembolso"} por hectare, com o dano moral coletivo`, pk.desembolso && ah ? `${reais(pk.desembolso.valor / ah)}/ha` : "não calculado", "seção 7.2"],
      ...pk.outrasReferencias.map((x) => [x.ferramenta, x.porHa, x.quadro]),
    ]),
  );
  if (c.cenarios?.maisOneroso) b.push(p(`Configuração mais onerosa, só para comparação: ${valorFormatado(c.cenarios.maisOneroso)} (${c.cenarios.maisOneroso.formula}: ${c.cenarios.maisOneroso.conta}). A diferença vem da técnica, da via de conversão e da forma de cumprir cada parcela, sem redução do dano.`));
  if (pk.quadroA12.length) {
    const lin = (l: number): string[] => [`${l} ${l === 1 ? "ano" : "anos"}`, ...pk.quadroA12.filter((x) => x.linha === l).map((x) => `${num(x.hectares, 1)} ha${x.reais !== null ? `; ${reais(x.reais)}` : ""}${pk.levado && pk.compensacaoHa && pk.linha === l && pk.coluna === x.coluna ? ` (no caso, levado ao acordo: ${hectares(pk.compensacaoHa.valor)})` : ""}`)];
    b.push(tabela("Quadro A12 do caso: compensação por tempo até o isolamento (linhas) e recuperação pactuada (colunas)", ["Tempo até o isolamento", "10 anos", "15 anos", "25 anos"], [1, 3, 5, 10].map(lin)));
    if (pk.levado) b.push(p(`O Quadro A12 mostra os fatores do Quadro A5 com o acordo na data do isolamento. Neste caso, o acordo vem ${numCurto(pk.levado.anos, 2)} ${Math.abs(pk.levado.anos - 1) < 0.005 ? "ano" : "anos"} depois, e a compensação do caso multiplica o fator por ${num(pk.levado.multiplicador, 4)} (${FONTE_LEVADO_AO_ACORDO}).`));
  }
  if (pk.comparacaoAcp) b.push(p(`Acordo e ação civil pública em horizonte comum (seções 5.2 e 9.1): ${valorFormatado(pk.comparacaoAcp.diferencaHaAno)}${pk.comparacaoAcp.diferencaReais ? `; ${valorFormatado(pk.comparacaoAcp.diferencaReais)}` : ""}. Só informa: não gera cobrança nem abatimento.`));

  if (c.compensacao) {
    const comp = c.compensacao;
    const outra = comp.adotada === "desconto" ? comp.simples : comp.desconto;
    b.push(h(2, "10. Contabilidade da compensação não adotada (seção 5.5)"));
    b.push(p(`${comp.adotada === "desconto" ? "A regra simples, sem ponderação temporal," : "A contabilidade com ponderação temporal de 3% ao ano"} pediria ${valorFormatado(outra.areaTotal)} (fator ${num(outra.fatorTotal.valor, 3)}: ${outra.fatorTotal.formula}; ${outra.fatorTotal.conta}), contra ${valorFormatado(comp.areaExigida)} da contabilidade adotada. Só comparação: não entra em parcela.`));
  }

  b.push(h(2, "11. Efeito dissuasório (seção 5.8)"));
  const dis = efeitoDissuasorio(caso, pk);
  if (dis) {
    b.push(
      tabela("Vantagem estimada pelo arrendamento regional, ao lado do esforço total", ["Linha", "Conteúdo"], [
        ["Estimativa", `${reais(dis.estimativa)} = ${reais(dis.porHaAno)} por hectare por ano × ${numCurto(dis.anos, 2)} anos × ${hectares(dis.area)} (${fonteDe(caso.dissuasao.arrendamentoPorHaAno)})`],
        ["Esforço total do acordo, com o dano moral coletivo", reais(dis.esforco)],
        ["Leitura", dis.texto],
      ]),
    );
    b.push(p("A estimativa só compara. Fica fora das parcelas, não se soma ao acordo, não se abate dele e não entra na memória. O proveito demonstrado é exigido por inteiro."));
  } else b.push(p(c.proveito ? "Proveito demonstrado: exigido por inteiro, na memória." : "Proveito não provado e estimativa pelo arrendamento regional não informada (passo do proveito, modo completo)."));

  b.push(h(2, "12. O que move o resultado"));
  const q = sensibilidade ? quadroSensibilidade(caso, (x: Caso) => calcularCaso(x), clonarCaso, VARIAVEIS_DESMATAMENTO, INDICADORES_DESMATAMENTO, VARIACAO_TESTE_PADRAO) : null;
  if (!q) b.push(p("Quadro de sensibilidade: na tela de resultado, bloco \"O que move o resultado\"."));
  else if (q.linhas.length) {
    const fmt = (u: string, v: number | null): string => (v === null ? "não fecha" : Math.abs(v) < 0.005 ? "sem mudança" : `${v > 0 ? "+" : "−"}${u === "R$" ? reais(Math.abs(v)) : `${num(Math.abs(v), 2)} ${u}`}`);
    b.push(
      tabela(`Variação de ${porcento(q.variacao)} em cada variável, uma de cada vez`, ["Variável (seção)", "Efeito se cair", "Efeito se subir"], q.linhas.map((l) => [`${l.rotulo} (${l.secao})`, l.efeitos.map((e) => `${e.rotulo}: ${fmt(e.unidade, e.menos)}`).join("; "), l.efeitos.map((e) => `${e.rotulo}: ${fmt(e.unidade, e.mais)}`).join("; ")])),
    );
    b.push(p("A variação do quadro de sensibilidade é convenção da calculadora, não parâmetro das notas, e não muda o caso. Só entram variáveis que medem o dano."));
  } else b.push(p("Ainda não há variável com valor informado para testar."));

  b.push(h(2, "13. Margens de negociação e seus limites (NT 026/2026, Anexo IV, Quadro A13)"));
  b.push(tabela("Margens de negociação e seus limites (NT 026/2026, Quadro A13)", ["Margem", "O que admite", "Limite", "Seção"], QUADRO_A13));
  b.push(p("Fonte: NT 026/2026, Anexo IV, Quadro A13, transcrito."));
  return b;
}

/** Comparação do esforço total com a vantagem estimada pelo arrendamento regional (NT 026/2026, seção 5.8). */
export function efeitoDissuasorio(caso: Caso, pk: ExtrasDesmatamento["pacote"]): { estimativa: number; porHaAno: number; anos: number; area: number; esforco: number; supera: boolean; texto: string } | null {
  const v = caso.dissuasao?.arrendamentoPorHaAno.valor ?? null;
  const anos = caso.dissuasao?.anos ?? null;
  const A = caso.area.hectares;
  const esforco = pk.esforco?.valor ?? null;
  if (v === null || anos === null || A === null || esforco === null || v <= 0 || anos <= 0) return null;
  const estimativa = v * anos * A;
  const supera = esforco >= estimativa;
  return {
    estimativa,
    porHaAno: v,
    anos,
    area: A,
    esforco,
    supera,
    texto: supera ? "O acordo supera a vantagem estimada." : "O acordo fica abaixo da vantagem estimada: rever premissas e motivar o valor (NT 026/2026, seção 5.8).",
  };
}

/** Fecho da ficha interna (NT 026/2026, seção 8.1). */
export const FRASE_FICHA_AUTOS = "Documento de trabalho do órgão de execução, com as margens do Quadro A13. Fica fora dos autos até a celebração do termo. Celebrado o compromisso, a ficha da versão usada na decisão, com a motivação da alternativa escolhida, junta-se ao procedimento e acompanha os autos no controle do Conselho Superior do Ministério Público.";
/** Campo vazio da alternativa escolhida (versão 1.5.6). */
export const ALTERNATIVA_A_PREENCHER = "A preencher antes da juntada (NT 026/2026, seção 8.1)";

/** Linha da ação civil pública na ficha e no resumo da reunião: informativa, fora da memória do compromisso. */
export function blocosDmcNaAcao(d: DmcNasContas, juros: Parametro | null | undefined, evento: DataISO | null | undefined, secao: string): Bloco[] {
  const a = dmcNaAcao(d, juros, evento, secao);
  if (!a) return d.valor && d.valor.valor > 0 ? [p("Na ação civil pública, o dano moral coletivo com juros desde o evento: não calculado. Faltam a data do evento ou os juros das séries.")] : [];
  return [
    tabela("Se não houver acordo: dano moral coletivo na ação civil pública (informativo)", ["Linha", "Valor"], [
      [`No compromisso: ${d.nome.toLowerCase()}, corrigido desde o arbitramento`, reais(a.valor.valor)],
      [a.acao.rotulo, reais(a.acao.valor)],
      [a.diferenca.rotulo, reais(a.diferenca.valor)],
    ]),
    p(`${a.passos.join(" ")} ${FRASE_CORRECAO_DMC} A linha fica fora da memória do compromisso.`),
  ];
}

/** Forma de cumprir com o clima a apurar, por falta do parecer sobre a fixação. */
export const tituloComClima = (x: { titulo: string; pendente?: string }): string => (x.pendente ? `${x.titulo}, sem o clima, que falta apurar` : x.titulo);

/** Aviso do topo da ficha (Lei nº 12.527/2011, art. 7º, § 3º). */
export const AVISO_FICHA = "CONFIDENCIAL. Documento de trabalho do órgão de execução, preparatório da decisão. Não juntar aos autos antes da celebração do compromisso (Lei nº 12.527/2011, art. 7º, § 3º).";

/** Quadro A13 da NT 026/2026 (Anexo IV), transcrito. */
export const QUADRO_A13: string[][] = [
  ["Técnica e orçamento", "Técnica por trecho; projeto aprovado ou orçamento local com responsável técnico no lugar das referências", "Orçamento com manutenção e monitoramento; referências só na falta de projeto; o pagamento em dinheiro não custa menos que a execução", "5.4"],
  ["Forma de cumprir", "Compensação ecológica e parcela climática em espécie ou em dinheiro; a parcela climática em espécie depende de área com proteção permanente", "A recuperação da área continua obrigação de fazer, e a medida do dano não muda (Resolução CNMP nº 179/2017, art. 1º, § 1º)", "5.1 e 8.1"],
  ["Fator de compensação", "Convenção com desconto de 3% ao ano, que reduz a área de projeto", "Só com proteção permanente da área compensatória; sem ela, a regra simples", "5.5"],
  ["Isolamento e velocidade", "Linha do Quadro A12 conforme o isolamento comprovado e a recuperação pactuada", "Saldo garantido até a coluna pactuada, revisto nos marcos", "8.2"],
  ["Atualização e juros", "Incidem só sobre o que for pago em dinheiro; a parcela cumprida em espécie não os recebe", "Saldo pago em dinheiro atualizado desde o evento, e proveito, desde a data em que a vantagem foi obtida ou, sem prova dela, desde o evento; no compromisso, dano moral coletivo corrigido só desde o arbitramento; na ação, também juros desde o evento", "3.5 e 5.9"],
  ["Prazo e pagamento", "Entrada, parcelamento e sazonalidade", "Caixa documentado, quando alegada incapacidade de pagamento", "7.2"],
  ["Excedente", "Conversão do desembolso acima do limite de viabilidade em restauração adicional, por decisão motivada para cada parcela", "Começa pela parcela do dano moral coletivo; o proveito provado não se converte", "7.2"],
  ["Dano moral coletivo", "Fator Fi de 0,85 a 1,25, descontos de conduta de até 0,25 e redução motivada de até 0,15; afastamento motivado se o compromissário provar baixo impacto ou menor lesividade", "Piso de metade da referência e piso de um salário mínimo, convertido em valor fixo na data do termo; componente provisório não confirmado torna-se exigível; sem redução motivada nem afastamento na faixa 3; sem afastamento com fim econômico ou em bioma do art. 225, § 4º, da Constituição", "5.8 e 5.9"],
  ["Garantia na faixa 1", "Natureza propter rem, servidão averbada e vencimento antecipado, sem garantia financeira", "Garantia financeira nas faixas 2 e 3", "8.4"],
  ["Fora da margem", "Recuperação da área lesada, medida do dano apurada e proveito demonstrado", "Exigidos por inteiro", "5.8 e 8.1"],
];

/** Totais da ficha: com o dano moral coletivo (arbitrado, referência a arbitrar ou afastado) e o subtotal antes dele. */
export function linhasTotaisDuasLinhas(pk: ExtrasDesmatamento["pacote"], faltam: string[] = []): string[][] {
  const a = pk.antesDmc;
  const com = pk.dmc.contas.com;
  const l: string[][] = [];
  if (pk.dmc.contas.valor) l.push([pk.dmc.contas.nome, reais(pk.dmc.contas.valor.valor)]);
  if (pk.desembolso) l.push([`Desembolso em dinheiro, ${com}`, valorOuAApurar(pk.desembolso.valor, faltam)], ["Subtotal do desembolso antes do dano moral coletivo", valorOuAApurar(a.desembolso.valor, faltam)]);
  if (pk.esforco && a.esforco) l.push([`${rotuloDaSoma(faltam)}, ${com}`, `${reais(pk.esforco.valor)}${faltam.length ? `. ${textoFaltaApurar(faltam)}` : ""}`], [faltam.length ? "Soma das parcelas já apuradas, antes do dano moral coletivo" : "Subtotal do esforço antes do dano moral coletivo", reais(a.esforco.valor)]);
  if (pk.clima.emEspecie && pk.desembolsoClimaDinheiro) l.push([`Com o clima em dinheiro: desembolso ${com}`, reais(pk.desembolsoClimaDinheiro.valor)]);
  if (pk.doisDesembolsos) l.push([`Dois desembolsos (seção 8.1), ${com}`, `${reais(pk.doisDesembolsos.dinheiro.valor)} contra ${valorOuAApurar(pk.doisDesembolsos.especie.valor, faltam)}`]);
  return l;
}

export function gerarFicha(caso: Caso, c: Calculo, meta: MetaDocumento, opcoes: { sensibilidade?: boolean } = {}): Documento {
  const b: Bloco[] = [];
  const ex = calcularExtrasDesmatamento(caso, c);
  const pk = ex.pacote;
  b.push({ tipo: "aviso", texto: AVISO_FICHA });
  b.push(...blocosCalculoIncompleto(bloqueioDoDesmatamento(c, ex)));
  b.push(...blocoProblemas({ ...c, problemas: c.problemas.filter((x) => x.nivel !== "erro") }));
  { const ate = linhaAtualizadaAte(caso.atualizacao); if (ate && c.cenarios?.lista.some((x) => x.atualizacao)) b.push({ tipo: "aviso", texto: ate }); }
  b.push(p("A ficha traduz a memória de cálculo em indicadores para conduzir a reunião, sem alterar a medida do dano. Se a parte contestar a área, a trajetória ou o valor anual, registram-se o parâmetro contestado e a prova necessária; se aceitar o dimensionamento e contestar a capacidade de pagar, negociam-se prazo, forma e garantia."));

  b.push(h(2, "Totais que não se confundem"));
  b.push(
    tabela("Totais", ["Total", "Valor"], [
      ["Perda em hectares-ano (atributo do caso)", c.perda ? `${valorFormatado(c.perda.total)} (${num(c.perda.passada.valor, 1)} de perda passada e ${num(c.perda.futura.valor, 1)} de perda futura estimada)` : "não calculado"],
      ["Custo das obrigações de fazer", c.cenarios ? valorFormatado(c.cenarios.fazer) : "não calculado"],
      ["Pecúnia das parcelas já convertidas", c.cenarios ? c.cenarios.lista.map((x) => `${x.pendente ? `a apurar, com ${reais(x.pecunia.valor)} se o clima for pago em dinheiro` : reais(x.pecunia.valor)} (${x.titulo.toLowerCase()})`).join("; ") : "não calculado"],
    ]),
  );
  b.push(tabela("Desembolso e esforço com o dano moral coletivo", ["Total", "Valor"], linhasTotaisDuasLinhas(pk, faltasDoDesmatamento(ex))));
  { const ja = textoAbatido(ex.deducoes, ex.parcelas); if (ja) b.push(p(ja)); }
  b.push(...climaQuatroDesmatamento(ex));
  if (pk.dmc.contas.origem === "referencia") b.push({ tipo: "aviso", texto: `Pendência: ${PENDENCIA_ARBITRAR} Os totais usam a referência a arbitrar, só para simulação.` });
  b.push(...tabelaCenarios(c));

  b.push(h(2, "1. O que é incontroverso"));
  b.push(p("A preencher na reunião: área, datas, fitofisionomia e parcelas que a parte não contesta."));
  b.push(h(2, "2. O que depende de prova"));
  const provas: string[] = [];
  provas.push(`Déficit inicial, déficit residual e prazo de recuperação: ${caso.perda.fonte || "fonte não informada"}.`);
  if (c.proveito) provas.push(`Proveito econômico: ${caso.proveito.prova}.`);
  else provas.push("Proveito econômico: sem prova lançada; não se presume.");
  if (caso.conferencia.valorServicos.valor !== null) provas.push(`Valor anual dos serviços (conferência): ${caso.conferencia.valorServicos.fonte || "fonte não informada"}.`);
  for (const a of c.problemas.filter((x) => x.codigo.endsWith(".fonte"))) provas.push(a.mensagem);
  b.push({ tipo: "lista", itens: provas });

  b.push(h(2, "3. O que é obrigação de fazer"));
  if (c.cenarios) {
    b.push(
      tabela("Obrigações de fazer", ["Obrigação", "Conta", "Orçamento"], [
        ...c.cenarios.fazerParcelas.map((n) => [n.rotulo, n.conta, valorFormatado(n)]),
        ...c.cenarios.abatidos.filter((x) => x.onde === "fazer").map((x) => [x.numero.rotulo, x.numero.conta, `− ${reais(x.numero.valor)}`]),
        ...(c.cenarios.abatidos.some((x) => x.onde === "fazer") ? [["Saldo a executar", c.cenarios.fazer.conta, valorFormatado(c.cenarios.fazer)]] : []),
      ]),
    );
    b.push(p("A restauração da área lesada vem em primeiro plano. O orçamento serve à execução e à garantia, sem pagamento em dinheiro."));
  }
  b.push(h(2, "4. O que admite alternativas equivalentes"));
  b.push({
    tipo: "lista",
    itens: [
      "Compensação da perda interina e do dano residual: em espécie, em área equivalente (de preferência na mesma fitofisionomia e na mesma bacia), ou em dinheiro, pelo custo do projeto.",
      "Parcela climática: em dinheiro, pela emissão integral, ou em espécie, pela conta de carbono medida nos marcos, com proteção permanente das áreas e garantia.",
      "Técnica de recuperação: pelo diagnóstico, sem preferência prévia pelo plantio sobre a regeneração natural conduzida.",
      "Prazos, parcelamento vinculado aos marcos, forma e intensidade das garantias.",
    ],
  });
  b.push(p("Condutas colaborativas influem em prazos, parcelamento, garantias e monitoramento, mas não reduzem parcela reconhecida do dano. Não há percentual de abatimento."));

  b.push(h(2, "5. O que se sujeita a revisão"));
  b.push({
    tipo: "lista",
    itens: [
      c.perda ? `Perda interina futura estimada (${valorFormatado(c.perda.futura)}): revista nos marcos de trajetória, para mais ou para menos.` : "Perda interina futura: não calculada.",
      c.perda ? `Perda interina passada (${valorFormatado(c.perda.passada)}): definitiva; fica fora da revisão.` : "Perda interina passada: não calculada.",
      "Dano residual: estimativa confirmada no marco de resultado.",
      "Créditos de carbono: só os medidos nos marcos; o saldo não fixado no marco de resultado é pago em dinheiro.",
    ],
  });

  b.push(h(2, "6. Calendário de desembolsos"));
  b.push(tabela("Calendário (a preencher na negociação)", ["Período (mês, trimestre ou safra)", "Recuperação", "Prestação pecuniária", "Custos de garantia", "Caixa documentado"], [["", "", "", "", ""], ["", "", "", "", ""], ["", "", "", "", ""]]));
  // 1.5.6: a ficha da versão usada na decisão leva a motivação da alternativa escolhida (NT 026/2026, seção 8.1).
  const alt = (caso.pacote?.alternativaEscolhida ?? "").trim();
  b.push(
    tabela("Alternativa escolhida e motivação", ["Campo", "Conteúdo"], [
      ["Versão do cálculo", `${caso.identificacao.versaoCalculo || "1"}, emitida em ${dataBR(meta.dataEmissao)}`],
      ["Alternativa escolhida e motivação", alt || ALTERNATIVA_A_PREENCHER],
    ]),
  );

  b.push(h(2, "Indicadores (Quadro A2)"));
  if (c.conferencia?.razoesTerra.length) {
    b.push(tabela(`Razão sobre o valor da terra comparável (${reais(caso.conferencia.valorTerra.valor ?? 0)} por hectare; ${fonteDe(caso.conferencia.valorTerra)})`, ["Linha", "Valor por hectare afetado", "Razão"], c.conferencia.razoesTerra.map((r) => [r.rotulo, reais(r.valorPorHa), num(r.razao, 2)])));
  } else {
    b.push(p("Razão sobre o valor da terra: não calculada (valor da terra comparável não informado)."));
  }
  b.push({
    tipo: "lista",
    itens: [
      "A razão sobre o valor da terra serve para auditar as premissas ecológicas e econômicas, sem limitar valor nem formar parcela do dano. Razão alta não autoriza reduzir o dano.",
      "Escala diante do patrimônio (saldo pecuniário dividido pelo valor de mercado do imóvel inteiro): a preencher, com o custo das obrigações em espécie à parte.",
      "A proposta é executável? Confrontar o desembolso por período com o caixa documentado e negociar entrada, parcelamento, sazonalidade e garantia, sem alterar a medida do dano.",
      "Multa administrativa não abate a reparação nem lhe serve de teto. Os valores ficam em reais, com data-base e índice, nunca em salários mínimos.",
    ],
  });
  b.push(...blocosMargensDesmatamento(caso, c, ex, opcoes.sensibilidade === true));
  b.push(p(FRASE_FICHA_AUTOS));
  return reterValores(fechar({ id: "ficha", titulo: "Ficha de negociação: CONFIDENCIAL", subtitulo: cabecalho(caso, meta), rodape: rodape(meta), blocos: b, marca: "CONFIDENCIAL" }, meta), bloqueioDoDesmatamento(c, ex), caso);
}

// ---------------------------------------------------------------------------
// Cláusulas de referência (Anexo IV), com os números do caso
// ---------------------------------------------------------------------------

function regimeNaClausula(regime: string | null): string {
  if (regime === "reserva_legal") return "reserva legal";
  if (regime === "app") return "área de preservação permanente";
  if (regime === "app_e_reserva_legal") return "área de preservação permanente e reserva legal";
  if (regime === "servidao_averbada") return "servidão ambiental averbada na matrícula";
  return "[ATENÇÃO: a área recuperada não tem proteção permanente indicada; nesse caso credita-se apenas o projeto. Adaptar a redação]";
}

export function gerarClausulas(caso: Caso, c: Calculo, meta: MetaDocumento): Documento {
  const b: Bloco[] = [];
  const bloqueio = bloqueioDoDesmatamento(c, calcularExtrasDesmatamento(caso, c));
  if (bloqueio) return fechar({ id: "clausulas", titulo: "Cláusulas de referência (Anexo IV)", subtitulo: cabecalho(caso, meta), rodape: rodape(meta), blocos: blocosPecaBloqueada(bloqueio) }, meta);
  b.push(...blocoProblemas(c));
  b.push(p("As redações seguintes reproduzem o Anexo IV da NT 026/2026 e servem de ponto de partida para o termo. Devem ser adaptadas ao caso, à memória de cálculo e às normas locais. Os trechos entre colchetes ficam a preencher."));

  b.push(h(2, "Cumprimento do projeto de recuperação aprovado"));
  b.push(p("O compromissário obriga-se a executar integralmente o projeto de recuperação aprovado pelo órgão ambiental no processo indicado, com as suas metas e o seu cronograma, que passam a integrar este termo como anexo. As alterações do projeto aprovadas pelo órgão ambiental serão comunicadas ao Ministério Público em 30 dias. O descumprimento do projeto sujeita o compromissário à multa deste termo e à execução específica, sem prejuízo das medidas administrativas."));

  {
    const pj = caso.recuperacao.projetoAprovado;
    if (usaProjetoAprovado(pj)) b.push({ tipo: "lista", itens: [`Projeto do caso: processo ${pj.processo || "[•]"}, aprovado por ${pj.orgao || "[•]"}, orçamento de ${reais(pj.orcamento.valor)}${pj.prazoAnos !== null ? `, prazo de ${numCurto(pj.prazoAnos, 2)} anos` : ""}.`] });
  }

  b.push(h(2, "Revisão do saldo"));
  b.push(p("O compromissário obriga-se a compensar a perda interina futura estimada na memória de cálculo anexa. Nos marcos de trajetória, o saldo será revisto pela soma da perda observada desde a celebração com a perda projetada para o período restante, deduzida a compensação já satisfeita pelo mesmo objeto, segundo os indicadores, os métodos e a autoridade atestadora previstos no plano aprovado em M0. Desvios dentro da faixa de tolerância fixada no plano ajustam o manejo sem alterar o saldo. A revisão não alcança a perda anterior à celebração, cuja parcela é definitiva e exigível. O saldo futuro estimado é exigível conforme o cronograma até que decisão motivada do Ministério Público, tomada no marco, altere as parcelas vincendas. O acréscimo é formalizado por termo aditivo ou convertido em extensão da compensação ecológica, na proporção fixada em tabela anexa; havendo impugnação técnica não resolvida em 30 dias, a diferença é cobrada por via própria, sem suspender a execução do que foi pactuado. A reestimativa não altera o cronograma da obrigação de fazer."));
  if (c.perda) {
    b.push({ tipo: "lista", itens: [`Números do caso: perda interina futura estimada de ${valorFormatado(c.perda.futura)}; perda anterior à celebração, definitiva, de ${valorFormatado(c.perda.passada)}.`, ...(c.compensacao ? [`Compensação dimensionada em ${valorFormatado(c.compensacao.areaExigida)} de projeto (${c.compensacao.adotada === "desconto" ? "contabilidade com ponderação temporal" : "regra simples"}).`] : [])] });
  }

  b.push(h(2, "Dano residual"));
  b.push(p("O dano residual estimado na memória de cálculo será confirmado no marco de resultado, conforme a medição prevista no plano. A parcela já comprovada constitui obrigação definitiva, e a parcela estimada será ajustada conforme a prova, nos termos deste compromisso."));
  if (c.perda) b.push({ tipo: "lista", itens: [`Número do caso: déficit residual estimado de ${porcento(caso.perda.deficitResidual ?? 0)}, isto é, ${valorFormatado(c.perda.residualHaEquivalente)} equivalentes de déficit permanente.`] });

  const extrasClausulas = calcularExtrasDesmatamento(caso, c);
  b.push(h(2, "Conta de carbono"));
  if (c.clima && c.contaCarbono) {
    const cc = c.contaCarbono;
    const emissao = num(cc.debito.valor, 0);
    const saldo = num(cc.saldoPrevistoDuasAreas.valor, 0);
    const preco = reaisCentavos(c.clima.precoReaisPorT.valor);
    const abClima = extrasClausulas.deducoes.porParcela["clima"] ?? 0;
    b.push(p(`A parcela climática corresponde à emissão de ${emissao} tCO₂ e será cumprida em dinheiro, em espécie ou de forma mista, conforme a memória de cálculo anexa. Serão creditadas as toneladas fixadas no projeto de compensação permanente e na área recuperada, esta protegida por ${regimeNaClausula(caso.contaCarbono.areaRecuperada.regimeProtecao)}, conforme medição nos marcos de verificação, pelo método do plano e com parecer técnico; remoções projetadas não equivalem a prestações cumpridas. O saldo previsto na memória, de ${saldo} tCO₂, será pago em [•] parcelas. O saldo não fixado até o marco de resultado, em [data], será pago em dinheiro, ao preço de referência do Protocolo do CNJ vigente na data do marco ou a ${preco} por tonelada, atualizados pelo [índice], o que for maior, com o câmbio e os juros indicados na memória de cálculo. A diferença apurada em marco intermediário, em caso de atraso ou de insucesso, torna-se exigível na data do marco. A garantia cobre, desde a assinatura, a emissão ainda não creditada, e a perda da vegetação creditada, por fato imputável ao compromissário, restabelece o débito correspondente. As toneladas creditadas não serão imputadas a outro compromisso nem comercializadas como crédito de carbono.`));
    const itens = [
      `Preço inicial: ${preco} por tonelada (US$ ${num(caso.clima.preco.valor ?? 0, 2)} × ${reaisCentavos(caso.clima.cambio.valor ?? 0)}; data-base do câmbio: ${dataBR(caso.clima.cambio.dataBase)}).`,
      `Emissão integral em dinheiro: ${valorFormatado(c.clima.valorIntegral)}.`,
      ...(abClima > 0 ? [`Já pago em outra esfera, pelo mesmo objeto: ${reais(abClima)}. Saldo da parcela climática: ${reais(Math.max(0, c.clima.valorIntegral.valor - abClima))}.`] : []),
      extrasClausulas.pacote.clima.aApurar ? "Fixação prevista: a apurar, com parecer sobre a fixação de carbono do projeto. O valor fica fora da soma até o parecer ou a escolha do pagamento em dinheiro." : `Fixação prevista, por projeção: ${num(cc.projeto.previsto.valor, 0)} tCO₂ no projeto e ${num(cc.areaRecuperada.previsto.valor, 0)} tCO₂ na área recuperada.`,
      `Emissão ainda não creditada, coberta pela garantia: ${valorFormatado(cc.emissaoNaoCreditada)}.`,
    ];
    if (c.clima.demaisGases) {
      itens.push(
        `No incêndio, a parcela climática inteira é de ${valorFormatado(c.clima.emissaoTotal)} (emissão de gás carbônico mais o acréscimo dos demais gases). A conta de carbono alcança só a emissão de gás carbônico, de ${emissao} tCO₂; os demais gases (${valorFormatado(c.clima.demaisGases)}) continuam devidos em dinheiro.`,
      );
    }
    b.push({ tipo: "lista", itens: [...itens, ...cc.projeto.motivos, ...cc.areaRecuperada.motivos] });
  } else {
    b.push(p("A parcela climática corresponde à emissão de [•] tCO₂ e será cumprida em dinheiro, em espécie ou de forma mista, conforme a memória de cálculo anexa. (Cláusula não preenchida: o dano climático ainda não foi calculado.)"));
  }

  const exc = extrasClausulas.viabilidade;
  b.push(h(2, "Conversão do excedente"));
  b.push(p("O desembolso em dinheiro que exceder R$ [•], limite de viabilidade fixado na ficha de negociação, converte-se em obrigação de restaurar [•] hectares adicionais na área indicada no plano, na mesma bacia e fitofisionomia, pelo custo unitário de R$ [•] por hectare usado na memória de cálculo. A conversão não alcança o proveito econômico provado. A área convertida não pode ser a que o imóvel receptor já deve recompor como área de preservação permanente ou reserva legal. Descumprida a obrigação no marco fixado, o valor correspondente torna-se exigível em dinheiro, com a atualização e os juros que incidiriam sobre a parcela convertida, conforme a memória de cálculo."));
  if (exc.limite) {
    b.push({ tipo: "lista", itens: [`Números do caso: limite de viabilidade de ${reais(exc.limite.valor)}${exc.alterado ? ` (alterado; referência padrão ${exc.limitePadrao ? reais(exc.limitePadrao.valor) : "não calculada"})` : ""}; custo unitário de ${exc.custoUnitario !== null ? reais(exc.custoUnitario) : "[•]"} por hectare.`, ...exc.porCenario.map((x) => `${x.titulo}: excedente de ${reais(x.excedente)}${x.hectaresAdicionais ? `, ${hectares(x.hectaresAdicionais)} adicionais` : ""}.`)] });
  }

  b.push(h(2, "Garantia"));
  b.push(p("A garantia cobre, em parcelas distintas, o custo da execução substitutiva da recuperação, a compensação vencida e não satisfeita e a perda adicional projetada em razão de atraso, e será reduzida à medida que os marcos forem atestados, sem sobreposição material entre as coberturas."));
  if (c.cenarios) b.push({ tipo: "lista", itens: [`Número do caso: orçamento das obrigações de fazer, base da cobertura da execução substitutiva: ${valorFormatado(c.cenarios.fazer)}, com contingência a declarar. ${AVISO_SUBTOTAL}`] });

  b.push(h(2, "Inadimplemento"));
  b.push(p("Verificado o descumprimento, o Ministério Público notificará o compromissário para manifestação ou saneamento no prazo fixado, distinguindo atraso sanável, falha imputável, insucesso ecológico apesar da execução regular e evento externo. A manifestação fundamentada do Ministério Público, sujeita a controle judicial, indicará a consequência aplicável a cada hipótese, entre o cumprimento específico, a execução por terceiro à custa do compromissário, a execução da garantia e a multa cominatória."));

  b.push(h(2, "Quitação"));
  b.push(p("A quitação será dada por obrigação, atributo, polígono e período efetivamente satisfeitos, com ressalva expressa do que não foi composto ou ainda não pôde ser avaliado, e os valores em dinheiro terão a destinação prevista nas normas aplicáveis, com preferência pelos locais e comunidades atingidos."));

  const ja = textoAbatido(extrasClausulas.deducoes, extrasClausulas.parcelas);
  if (ja) b.push({ tipo: "lista", itens: [`Número do caso: ${ja.charAt(0).toLocaleLowerCase("pt-BR")}${ja.slice(1)}`] });
  b.push(p("A memória de cálculo integra o termo como anexo e dá às cláusulas quantidades, prazos e fontes."));
  b.push({ tipo: "aviso", texto: "Os valores do termo ficam em reais, com data-base e índice de atualização definidos, sem referência ao salário mínimo. Multa administrativa não abate a reparação nem lhe serve de teto." });
  return fechar({ id: "clausulas", titulo: "Cláusulas de referência (Anexo IV), com os números do caso", subtitulo: cabecalho(caso, meta), rodape: rodape(meta), blocos: b }, meta);
}

/**
 * Correção e juros, uma linha por parcela paga em dinheiro em cada forma de cumprir (complemento da 1.5.1, item B.6):
 * valor na data-base, Selic até 29/08/2024, fator do IPCA desde set/2024, juros e total, com as fontes abaixo.
 */
export function blocosAtualizacaoPorParcela(lista: { titulo: string; atualizacao: import("./atualizacao").NumerosAtualizacao | null }[], secao: string, atualizacao?: import("./atualizacao").AtualizacaoClima): Bloco[] {
  const ls = lista.filter((x) => x.atualizacao);
  if (!ls.length) return [];
  const ateQuando = linhaAtualizadaAte(atualizacao);
  const linhas: string[][] = [];
  const celulas = (l: import("./atualizacao").LinhaAtualizacao) => l.soJuros ? [l.parcela, `${reaisCentavos(l.valor)} já pagos`, "não se aplica", "não se aplica", l.jurosDesdeTexto ?? (l.jurosDesde ? dataBR(l.jurosDesde) : "não informado"), l.aApurar ? "a apurar" : `${num(l.jurosPercentual, 4)}%`, l.aApurar ? l.aApurar : reaisCentavos(l.total)] : [l.parcela, reaisCentavos(l.valor), l.selicPercentual > 0 ? `${num(l.selicPercentual, 4)}%` : "não se aplica", numCurto(l.fatorIpca, 6), l.jurosDesdeTexto ?? (l.jurosDesde ? dataBR(l.jurosDesde) : "não informado"), `${num(l.jurosPercentual, 4)}%`, reaisCentavos(l.total)];
  // Parcela igual em todas as formas (o proveito, em geral) vai numa linha só.
  const chave = (l: import("./atualizacao").LinhaAtualizacao) => celulas(l).join("|");
  const comuns = new Set((ls[0]!.atualizacao!.linhas ?? []).map(chave).filter((k) => ls.every((x) => x.atualizacao!.linhas.some((l) => chave(l) === k))));
  if (ls.length > 1) for (const l of ls[0]!.atualizacao!.linhas) if (comuns.has(chave(l))) linhas.push(["Todas as formas", ...celulas(l)]);
  for (const x of ls) {
    const a = x.atualizacao!;
    for (const l of a.linhas) {
      if (ls.length > 1 && comuns.has(chave(l))) continue;
      linhas.push([x.titulo, ...celulas(l)]);
    }
    linhas.push([x.titulo, "Total da forma", reaisCentavos(a.naDataBase), "", "", "", "", reaisCentavos(a.atualizada.valor)]);
  }
  return [
    ...(ateQuando ? [{ tipo: "aviso" as const, texto: ateQuando }] : []),
    tabela("Correção e juros por parcela paga em dinheiro: desembolso atualizado para a data da proposta, à parte dos totais", ["Forma de cumprir", "Parcela", "Total na data-base", "Selic até 29/08/2024", "Fator do IPCA desde set/2024", "Juros desde", "Juros", "Desembolso atualizado para a data da proposta"], linhas),
    p(`Só o que é pago em dinheiro recebe correção e juros; a parcela cumprida em espécie e as obrigações de fazer não os recebem (${secao}). Conta de cada parcela: valor × (1 + Selic até 29/08/2024) × fator do IPCA × (1 + juros). Até 29/08/2024, a Selic, que já abrange correção e juros, sem cumulação com o IPCA (STJ, Tema Repetitivo 1.368); desde 30/08/2024, o IPCA (Código Civil, art. 389, parágrafo único) e a taxa legal (art. 406), em juros simples sobre o valor corrigido (Resolução CMN nº 5.171/2024, arts. 6º e 7º), desde a data da coluna "Juros desde": o evento, para a emissão climática e os custos de combate; a data em que o proveito se realizou, para o proveito; e o meio de cada ano da perda, para a parte da compensação paga em dinheiro que corresponde à perda anterior ao acordo (Súmula 54 do STJ; ${secaoJurosPerdaPassada(secao)}). ${FRASE_CORRECAO_DMC} Para essa parcela, esta regra prevalece sobre o quadro. As fontes de cada número (série, índice, período e data de extração) estão no quadro de entradas.`),
    { tipo: "paragrafo", texto: `Onde conferir: ${LIGACOES_CONFERENCIA.map((x) => x.nome).join(", ")}.`, ligacoes: LIGACOES_CONFERENCIA },
    ...blocosJurosPorAno(ls.flatMap((x) => x.atualizacao!.linhas), secaoJurosPerdaPassada(secao)),
  ];
}

/** Consultas oficiais pelo nome, com o endereço no link (versão 1.5.11). */
const LIGACOES_CONFERENCIA: LigacaoDoTexto[] = [
  { nome: "cotações PTAX (Banco Central)", url: ENDERECOS_FONTES.ptax },
  { nome: "correção pelo IPCA (Calculadora do Cidadão, Banco Central)", url: ENDERECOS_FONTES.calculadoraCidadaoIpca },
  { nome: "número-índice do IPCA (IBGE, SIDRA, tabela 1737)", url: ENDERECOS_FONTES.sidraIpca },
  { nome: "Selic acumulada no mês (dados abertos do Banco Central)", url: ENDERECOS_FONTES.selic },
  { nome: "taxa legal (Calculadora do Cidadão, Banco Central)", url: ENDERECOS_FONTES.taxaLegal },
];

/**
 * Conta da taxa ponderada dos juros da perda passada, ano a ano, e da fração da compensação em dinheiro (versão
 * 1.5.11): existe só quando há a linha da compensação paga em dinheiro.
 */
export function blocosJurosPorAno(linhas: LinhaAtualizacao[], secao: string): Bloco[] {
  const com = linhas.filter((l) => l.porAno?.length && l.fracao);
  const l = com[0];
  if (!l) return [];
  const anos = l.porAno!;
  const taxa = `${num(l.jurosPercentual, 4)}%`;
  const soma = anos.length <= 4 ? anos.map((x) => `${num(x.peso, 4)} × ${num(x.juros, 4)}%`).join(" + ") : "soma de peso × juros de cada ano";
  // A mesma fração vale para todas as formas; cada valor em dinheiro diferente tem a sua conta.
  const vistos = new Set<string>();
  const contas = com.flatMap((x) => {
    const f = x.fracao!;
    const t = `${numCurto(f.num, 3)} ÷ ${numCurto(f.den, 3)} hectares-ano = ${num((100 * f.num) / f.den, 2)}% de ${reaisCentavos(f.de)}, ou ${reaisCentavos(x.valor)}`;
    if (vistos.has(t)) return [];
    vistos.add(t);
    const ret = x.ponderacaoRetirada ? `. Ponderação que dá lugar aos juros: ${reaisCentavos(x.ponderacaoRetirada)}. Juros: ${reaisCentavos(x.total - x.valor)}` : "";
    return [`${t}${ret}`];
  });
  return [
    tabela(
      "Juros por parcela anual da perda passada: conta da taxa ponderada",
      ["Ano da perda", "Meio do ano", "Hectares-ano", "Peso", "Juros até a data-base"],
      anos.map((x) => [`${x.ano}º`, dataBR(x.meio), num(x.haAno, 4), num(x.peso, 4), x.juros === 0 ? "0,0000%, meio do ano depois da data-base" : `${num(x.juros, 4)}%`]),
    ),
    p(`Taxa ponderada: ${soma} = ${taxa}. Parte da compensação em dinheiro que corresponde à perda passada: ${contas.join(". Em outra forma de cumprir: ")}.`),
    p(
      l.fracao!.ponderada
        ? `O numerador é a perda passada sem capitalização. O denominador soma a perda passada capitalizada, a perda futura e o dano residual, todos ponderados a 3% ao ano. Os juros entram no lugar da ponderação da perda passada. Se somarem menos que ela, conserva-se a ponderação (${secao}).`
        : `O denominador soma a perda interina e o dano residual. O dano residual entra na fração pela razão 20,25 ÷ 0,9 (${secao}).`,
    ),
  ];
}


