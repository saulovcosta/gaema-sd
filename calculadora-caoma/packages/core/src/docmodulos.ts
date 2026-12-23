/**
 * Documentos dos módulos de incêndio (NT 027/2026) e de mineração (NT 028/2026), e blocos comuns
 * aos três módulos: rito, atribuição, parcelas, números com fórmula e conflitos registrados.
 *
 * A memória de cálculo sai junto com o resultado: cada número com fórmula, conta, entradas, fonte
 * e seção da nota; cada critério com a resposta e a evidência. A data entra como parâmetro.
 */
import { reterValores } from "./retencao";
import { blocosPecaBloqueada, bloqueioDasPecas, bloqueioParaResponsavel, parcelasAApurar, rotuloDaSoma, textoFaltaApurar } from "./pecas";
import { textoCampo } from "./reuniao";
import { blocoClimaQuatroLinhas, blocosAtualizacaoPorParcela, blocosDmcNaAcao, textoFonteOrcamento } from "./documentos";
import { maisDmcAArbitrar, type CenarioComDmc } from "./dmcContas";
import { blocosPaginaDeRostoModulo, cenarioDaProposta, cenariosNaOrdem, frasesFormasIguais } from "./reuniaoModulos";
import { nomeDeducao, NOME_TECNICA_ATIVA, rotuloParcela, saldoDaParcela, textoAbatido, temRestauracaoAtiva, type DeducaoOutraEsfera, type Parcela, type RestauracaoAtiva, type ResultadoDeducoes, type ResultadoRestauracao } from "./apoio";
import { NOME_ESTADO, NOME_FAIXA, NOME_RESPOSTA, TEXTO_CONVENCAO, type Circunstancia, type ModuloId, type ResultadoAtribuicao, type ResultadoRito } from "./comum";
import { dataBR } from "./datas";
import { avisoDoDocumento, fechar, valorFormatado, type Bloco, type Documento, type MetaDocumento } from "./documentos";
import { TAXA_DESCONTO } from "./constantes";
import { hectares, num, numCurto, porcento, reais } from "./formato";
import { ORCAMENTO_INCENDIO, ORCAMENTO_MINERACAO } from "./orcamento";
import { CIRCUNSTANCIAS_DM_INCENDIO, type CalculoIncendio, type CasoIncendio, type CircunstanciaDanoMoral, type DanoMoral } from "./incendio";
import { AVISO_ESFERA_FEDERAL, CIRCUNSTANCIAS_DM_MINERACAO, fonteDaLinha, NOME_COMPONENTE, prazoReconformacao, type CalculoMineracao, type CasoMineracao } from "./mineracao";
import { QUESITOS_INCENDIO, QUESITOS_MINERACAO } from "./quesitos";
import { blocosLinguagemSimplesModulo } from "./simplesmemoria";
import type { Numero } from "./tipos";

/** Rótulo do grau de confiança; o valor interno continua sem acento. */
const NOME_CONFIANCA: Record<"alta" | "media" | "baixa", string> = { alta: "alta", media: "média", baixa: "baixa" };

const NOME_APLICATIVO = "Calculadora CAOMA de Dano Ambiental";

const h = (nivel: 1 | 2 | 3, texto: string): Bloco => ({ tipo: "titulo", nivel, texto });
const p = (texto: string, destaque = false): Bloco => (destaque ? { tipo: "paragrafo", texto, destaque } : { tipo: "paragrafo", texto });
const tabela = (legenda: string, cabecalho: string[], linhas: string[][]): Bloco => ({ tipo: "tabela", legenda, cabecalho, linhas });
const aviso = (texto: string): Bloco => ({ tipo: "aviso", texto });

function cabecalho(c: { identificacao: { procedimento: string; poligono: string; versaoCalculo: string } }, meta: MetaDocumento): string {
  return `Procedimento ${c.identificacao.procedimento || "(não informado)"} · Polígono ${c.identificacao.poligono || "(não informado)"} · Versão do cálculo ${c.identificacao.versaoCalculo || "1"} · Emitido em ${dataBR(meta.dataEmissao)}`;
}

function rodape(nota: string, meta: MetaDocumento): string {
  return `${NOME_APLICATIVO}, versão ${meta.versaoAplicativo}, conforme a ${nota}. A nota não tem caráter normativo ou vinculante; os números dependem do diagnóstico de cada caso.`;
}

function circ(c: Circunstancia): string {
  return `${NOME_RESPOSTA[c.resposta]}${c.evidencia.trim() ? ` (${c.evidencia.trim()})` : ""}`;
}

// ---------------------------------------------------------------------------
// Blocos comuns
// ---------------------------------------------------------------------------

export function blocosParcelas(parcelas: Parcela[]): Bloco[] {
  const forma = (x: Parcela): string => (x.natureza === "fazer" ? "em espécie (obrigação de fazer)" : x.natureza === "dinheiro" ? "em dinheiro" : "em separado, com avaliação própria");
  const b: Bloco[] = [
    tabela(
      "Parcelas: nenhuma sai da memória; só muda a forma de cumprimento",
      ["Parcela", "Estado e valor", "Forma de cumprimento", "Motivo e diligência"],
      parcelas.map((x) => [x.nome, x.estado === "quantificada" || x.estado === "zero_comprovado" ? `${NOME_ESTADO[x.estado]}: ${rotuloParcela(x)}` : NOME_ESTADO[x.estado], forma(x), x.diligencia ? `${x.motivo} Diligência: ${x.diligencia}` : x.motivo]),
    ),
  ];
  const abertas = parcelas.filter((x) => x.estado === "pendente_prova" || x.estado === "exige_pericia");
  if (abertas.length) b.push(aviso(`Memória parcial: ${abertas.map((x) => `${x.nome} (${NOME_ESTADO[x.estado]})`).join("; ")}. Parcela sem prova não vale R$ 0: fica com o rótulo do estado.`));
  return b;
}

/**
 * Números em quadro compacto (versão 1.3.0): uma linha por número, com valor, fórmula, conta e seção, e um
 * quadro único das entradas, sem repetir a mesma entrada. Nada se perde: só não se repete.
 */
export function blocosNumerosCompactos(numeros: (Numero | null | undefined)[], legenda = "Fórmula e conta de cada número", soEntradas: Numero[] = []): Bloco[] {
  const vistos = new Set<Numero>();
  const lista = numeros.filter((n): n is Numero => !!n && Number.isFinite(n.valor) && !vistos.has(n) && (vistos.add(n), true));
  if (lista.length === 0) return [p("Ainda não há números calculados: faltam as entradas indicadas nas pendências.")];
  return [
    tabela(legenda, ["Número", "Valor", "Fórmula e conta", "Na nota"], lista.map((n) => [n.rotulo, valorFormatado(n), `${n.formula}\n${n.conta}${n.observacao ? `\n${n.observacao}` : ""}`, n.secao])),
    // soEntradas: números mostrados em quadro próprio (correção e juros por parcela), cujas fontes vêm só aqui.
    ...blocosEntradas([...lista, ...soEntradas]),
  ];
}

/**
 * Entradas dos números, cada uma uma só vez, agrupadas pela fonte: a fonte longa (laudo, exemplo da nota,
 * tabela) aparece uma vez, com as entradas que vêm dela, seus valores, data-base e tabela.
 */
export function blocosEntradas(numeros: Numero[], legenda = "Entradas: fonte, data-base e tabela", jaMostrado?: (valor: string, fonte: string) => boolean): Bloco[] {
  const grupos = new Map<string, Set<string>>();
  for (const n of numeros)
    for (const e of n.entradas) {
      if (jaMostrado?.(e.valor, e.fonte)) continue;
      const fonte = `${(e.fonte || "fonte não informada").replace(/\.\s*$/, "")}${e.tabela ? `; tabela ${e.tabela}` : ""}`;
      // Data-base só em valor em reais.
      const item = /R\$/.test(e.valor) ? `${e.nome} = ${e.valor} (data-base: ${e.dataBase ? dataBR(e.dataBase) : "não informada"})` : `${e.nome} = ${e.valor}`;
      if (!grupos.has(fonte)) grupos.set(fonte, new Set());
      grupos.get(fonte)?.add(item);
    }
  return grupos.size ? [tabela(legenda, ["Fonte", "Entradas, valor e data-base"], [...grupos].map(([f, itens]) => [f, [...itens].join("; ")]))] : [];
}

/** Faixa do rito em uma frase, para a síntese; os critérios vão ao anexo (blocosRitoCriterios). */
export function blocosRitoResumo(rito: ResultadoRito): Bloco[] {
  return [
    p(
      `${NOME_FAIXA[rito.faixa]}${
        rito.definitiva
          ? "."
          : rito.faixaMinima === rito.faixa
            ? // 1.5.18: pergunta criada depois de salvo o caso. A faixa não muda sozinha, e a pendência diz a que faixa a resposta pode levar.
              `, provisória: há dado não apurado que pode levá-la à faixa ${Math.max(...rito.pendencias.map((x) => x.podeLevarA))}.`
            : `, provisória: pode ser a ${NOME_FAIXA[rito.faixaMinima].toLowerCase()} se as pendências se resolverem a favor da menor.`
      } A faixa indica a profundidade do diagnóstico e não altera a medida do dano.`,
      true,
    ),
    ...(rito.motivos.length ? [p(`Motivo: ${rito.motivos.join("; ")}.`)] : []),
  ];
}

export function blocosRitoCriterios(rito: ResultadoRito): Bloco[] {
  // Um quadro só: o critério não apurado que pode mudar a faixa leva a diligência na coluna da evidência.
  const pend = new Map(rito.pendencias.map((x) => [x.id, x]));
  // Evidência igual à da linha anterior vira "idem": a mesma fonte não se repete linha a linha.
  let anterior = "";
  return [
    p(`Regra aplicada: ${rito.regra} (${rito.fonte}).`),
    tabela(
      "Critérios do rito",
      ["Critério", "Resposta", "Evidência ou diligência", "Faixa se sim / se não"],
      rito.criterios.map((c) => {
        const d = pend.get(c.id);
        const ev = d ? `Pode levar à faixa ${d.podeLevarA}. Diligência: ${d.diligencia}` : c.evidencia || "não registrada";
        const mostrar = ev === anterior ? "idem" : ev;
        anterior = ev;
        return [c.pergunta, NOME_RESPOSTA[c.resposta], mostrar, `${c.seSim} / ${c.seNao}`];
      }),
    ),
  ];
}

/**
 * Síntese de abertura (versão 1.3.0): identificação, parcelas com estado e valor, formas de cumprir, faixa e
 * atribuição. Com pendência de entrada, as formas de cumprir dão lugar a "cálculo incompleto" e à lista
 * das pendências, sem colunas com R$ 0.
 */
export function blocosSintese(o: { identificacao: string[][]; parcelas: Parcela[]; erros: string[]; cenarios: Bloco[]; rito: ResultadoRito; atribuicao: ResultadoAtribuicao; alertas?: string[]; aviso?: string; extraCumprir?: Bloco[]; simples?: Bloco[] }): Bloco[] {
  const n = o.erros.length;
  const b: Bloco[] = [
    h(2, "Em resumo"),
    p(
      n > 0
        ? `Cálculo incompleto: ${n === 1 ? "há 1 pendência de entrada, listada" : `há ${n} pendências de entrada, listadas`} no item 3. Enquanto houver pendência, a memória é parcial e não deve instruir peça ou termo.`
        : "Esta síntese traz a identificação, as parcelas com estado e valor, as formas de cumprir, a faixa do rito e a atribuição. O anexo traz cada número com fórmula, conta, entradas e fonte.",
      n > 0,
    ),
    ...(o.aviso ? [p(o.aviso)] : []),
    ...(o.alertas ?? []).map(aviso),
    ...(o.simples ?? []),
    h(2, "1. Identificação"),
    tabela("Identificação", ["Campo", "Conteúdo"], o.identificacao),
    h(2, "2. Parcelas, estado e valor"),
    ...blocosParcelas(o.parcelas),
    h(2, "3. Formas de cumprir"),
  ];
  if (n > 0) {
    b.push(aviso("Cálculo incompleto. As formas de cumprir aparecem quando as pendências abaixo forem resolvidas."));
    b.push({ tipo: "lista", itens: o.erros });
  } else b.push(...o.cenarios);
  b.push(...(o.extraCumprir ?? []));
  b.push(h(2, "4. Faixa do rito e atribuição"));
  b.push(...blocosRitoResumo(o.rito));
  b.push(
    tabela(
      "Atribuição sugerida (não decorre da faixa)",
      ["Órgão de execução e situação", "Regra aplicada e fonte", "Diligência"],
      o.atribuicao.sugestoes.map((s) => [`${s.nome} (${s.situacao === "sugerida" ? "sugerida" : "pendente de dado"})`, `${s.regra} (${s.fonte})`, s.diligencias.join(" ") || "nenhuma"]),
    ),
  );
  b.push(h(2, "Anexo: detalhamento do cálculo"));
  b.push(p("O anexo registra as entradas, as fórmulas, as contas e as fontes de cada número da síntese, os critérios do rito e da atribuição e as conferências de não duplicidade."));
  return b;
}

/** Avisos (não pendências) no começo do anexo. */
export function blocosAvisosAnexo(lista: { nivel: string; mensagem: string; secao?: string }[]): Bloco[] {
  const avisos = lista.filter((x) => x.nivel !== "erro");
  return avisos.length ? [h(3, "Avisos"), { tipo: "lista", itens: avisos.map((a) => (a.secao ? `${a.mensagem} (${a.secao})` : a.mensagem)) }] : [];
}

function blocosCenarios(cen: { titulo: string; fazer: Numero; climaDinheiro: Numero | null; dinheiro: Numero; esforco: Numero; esforcoPorHa: Numero | null; parcial: boolean; notas: string[]; comDmc: CenarioComDmc }[], parcelas: Parcela[]): Bloco[] {
  const recuperacaoAApurar = parcelas.some((x) => x.id === "recuperacao" && !x.valor);
  const d = cen[0]?.comDmc.dmc;
  const com = d ? d.com : "com o dano moral coletivo";
  return [
    tabela(
      "Formas de cumprir, lado a lado (antes de monitoramento e garantia)",
      ["Forma", "Obrigações de fazer", "Clima em dinheiro", "A pagar em dinheiro, antes do dano moral coletivo", "Subtotal antes do dano moral coletivo", `Desembolso em dinheiro ${com}`, `${cen.some((c) => c.parcial) ? "Soma das parcelas já apuradas" : "Esforço total"} ${com}`, "Observações"],
      cen.map((c) => [
        c.titulo,
        textoCampo({ recuperacaoAApurar }, c.fazer.valor),
        c.climaDinheiro ? reais(c.climaDinheiro.valor) : "não calculado",
        reais(c.dinheiro.valor) + (c.parcial ? " (parcial)" : ""),
        `${reais(c.esforco.valor)}${c.esforcoPorHa ? ` (${reais(c.esforcoPorHa.valor)} por hectare)` : ""}`,
        c.comDmc.dinheiroComDmc ? reais(c.comDmc.dinheiroComDmc.valor) : maisDmcAArbitrar(c.dinheiro.valor),
        c.comDmc.esforcoComDmc ? reais(c.comDmc.esforcoComDmc.valor) : maisDmcAArbitrar(c.esforco.valor),
        c.notas.join(" ") || "nenhuma",
      ]),
    ),
    p(`O arranjo em três colunas é da calculadora, para comparar as formas de cumprir. As notas não fixam três cenários. ${d?.valor ? `${d.nome}: ${reais(d.valor.valor)}, somado ao desembolso.` : "O dano moral coletivo, quando arbitrado, soma-se ao desembolso."}`),
  ];
}

const anoRelativo = (v: number): string => (Math.abs(v) < 5e-7 ? "data do acordo" : `${numCurto(Math.abs(v), 2)} ${Math.abs(v) <= 1 ? "ano" : "anos"} ${v < 0 ? "antes" : "depois"}`);

/**
 * A conta da compensação (versão 1.5.14): a frase com perda, valor na data do acordo e hectares, a fonte do orçamento
 * e, na conta ponderada, o quadro ano a ano.
 */
export function blocosReguaDaCompensacao(caso: CasoIncendio | CasoMineracao, c: CalculoIncendio | CalculoMineracao): Bloco[] {
  const comp = c.compensacao;
  if (!comp) return [];
  const ctx = caso.modulo === "incendio" ? ORCAMENTO_INCENDIO : ORCAMENTO_MINERACAO;
  const b: Bloco[] = [];
  const fontes = (["recuperacao", "compensacao"] as const).filter((k) => caso.orcamentos[k].fonte !== "").map((k) => `${k === "recuperacao" ? "recuperação" : "compensação"}, ${textoFonteOrcamento(caso.orcamentos[k], ctx)}`);
  if (fontes.length) b.push(p(`Fonte do orçamento (${ctx.secao}): ${fontes.join(". Na ")}.`));
  if (comp.ponderada) {
    const w = comp.ponderada;
    b.push(
      tabela(`Perda ano a ano, trazida à data do acordo a ${porcento(TAXA_DESCONTO)} ao ano`, ["Parte", "De", "Até", "Hectares-ano", "Fator pelo ponto médio", "Hectares-ano na data do acordo"], [
        ...w.anos.map((a) => [a.parte === "passada" ? "Passada" : "Futura", anoRelativo(a.ini), anoRelativo(a.fim), num(a.haAno, 4), num(a.fator, 4), num(a.ponderado, 4)]),
        ["Residual", "fim da recuperação", "sem termo", "não se aplica", "não se aplica", num(w.R, 4)],
        ["Soma", "", "", num(w.anos.reduce((t, a) => t + a.haAno, 0), 4), "", num(w.Pc + w.F + w.R, 4)],
      ]),
    );
  }
  return b;
}

/** Frase do já pago, junto das formas de cumprir (versão 1.5.12). */
function paragrafoAbatido(r: ResultadoDeducoes, parcelas: Parcela[]): Bloco[] {
  const t = textoAbatido(r, parcelas);
  return t ? [p(t)] : [];
}

function blocosDeducoes(lista: DeducaoOutraEsfera[], r: ResultadoDeducoes, parcelas: Parcela[], fonte: string): Bloco[] {
  if (lista.length === 0) return [p("Nenhum pagamento ou execução em outra esfera foi informado.")];
  const nome = (id: string): string => parcelas.find((x) => x.id === id)?.nome ?? (id || "não escolhida");
  return [
    tabela(`Pagamentos ou execuções em outra esfera (${fonte})`, ["Tipo e base", "Descrição", "Parcela", "Valor", "Abatido", "Motivo"], [
      ...r.aceitas.map((a) => [nomeDeducao(a.deducao, fonte), a.deducao.descricao || "sem descrição", nome(a.parcela), a.deducao.valor !== null ? reais(a.deducao.valor) : "não informado", reais(a.abatido), `prova: ${a.deducao.prova}`]),
      ...r.recusadas.map((x) => [nomeDeducao(x.deducao, fonte), x.deducao.descricao || "sem descrição", nome(x.deducao.parcela), x.deducao.valor !== null ? reais(x.deducao.valor) : "não informado", "R$ 0", x.motivo]),
    ]),
    p("O que foi pago ou executado pelo mesmo objeto abate-se na extensão demonstrada, até o valor da parcela; a multa é sanção e não se abate. As deduções não mudam o valor do dano."),
  ];
}

function blocosDanoMoral(dm: DanoMoral, extra: string[][], lista: CircunstanciaDanoMoral[], fonteLista: string): Bloco[] {
  return [
    h(3, "Dano moral coletivo"),
    tabela("Critérios do REsp 2.200.069/MT e motivação", ["Critério", "Motivação"], [
      ...extra,
      ["Contribuição causal", dm.contribuicaoCausal || "a preencher"],
      ["Situação socioeconômica", dm.situacaoSocioeconomica || "a preencher"],
      ["Extensão e perenidade do dano", dm.extensaoPerenidade || "a preencher"],
      ["Gravidade da culpa", dm.gravidadeCulpa || "a preencher"],
      ["Proveito obtido", dm.proveitoObtido || "a preencher"],
      ["Valor arbitrado", dm.valorArbitrado !== null ? `${reais(dm.valorArbitrado)} (data-base: ${dataBR(dm.dataBase)})` : "a arbitrar"],
    ]),
    tabela(`Circunstâncias que podem ser consideradas, se pertinentes e motivadas (${fonteLista})`, ["Circunstância", "Resposta", "Evidência"], lista.map((x) => {
      const c = dm.circunstancias[x.id];
      return [x.texto.charAt(0).toUpperCase() + x.texto.slice(1), c ? NOME_RESPOSTA[c.resposta] : "não apurado", c?.evidencia || "não informada"];
    })),
    p(`As circunstâncias acima não têm peso numérico na nota: entram na fundamentação do arbitramento, sem redução automática (${fonteLista}).`),
    p("Arbitrado com motivação própria, sem fração automática das demais parcelas. Não entra nos subtotais."),
  ];
}

// ---------------------------------------------------------------------------
// Incêndio
// ---------------------------------------------------------------------------

/**
 * Restauração ativa (NT 026/2026, seção 5.4; NT 027/2026 e NT 028/2026, seção 3.2): o que o investimento
 * cumpre em espécie. Nunca é abatimento do dano.
 */
export function blocosRestauracao(r: RestauracaoAtiva | null | undefined, res: ResultadoRestauracao | null | undefined, fonte: string): Bloco[] {
  if (!r || !res || !temRestauracaoAtiva(r)) return [];
  const b: Bloco[] = [h(3, "Restauração ativa (plantio, semeadura, enriquecimento)")];
  b.push(
    tabela("Restauração ativa informada", ["Campo", "Conteúdo"], [
      ["Técnica", r.tecnica ? NOME_TECNICA_ATIVA[r.tecnica] : "não informada"],
      ["Área restaurada na própria área atingida", r.areaLesadaHa === null ? "não informada" : hectares(r.areaLesadaHa)],
      ["Área restaurada em área receptora adicional", r.areaReceptoraHa === null ? "não informada" : hectares(r.areaReceptoraHa)],
      ["Custo comprovado", r.custoComprovado.valor === null ? "não informado" : `${reais(r.custoComprovado.valor)}${r.custoComprovado.fonte ? ` (${r.custoComprovado.fonte})` : ""}`],
      ["Diagnóstico da área receptora", r.diagnosticoReceptora || "não informado"],
      ["A área receptora pede intervenção ativa", circ(r.receptoraPedeIntervencao)],
      ["Marcos de verificação", r.marcos || "não informados"],
      ["Ganho maior demonstrado em parecer", r.ganhoRelativo === null ? "não informado" : `${numCurto(r.ganhoRelativo, 2)} vez(es) o da conta; parecer: ${r.parecerGanho || "não informado"}`],
    ]),
  );
  b.push(tabela("O que a restauração ativa cumpre em espécie", ["Parcela", "Situação", "Detalhe"], res.quitacao.map((q) => [q.parcela, q.situacao, q.detalhe])));
  if (res.custo) b.push(...blocosNumerosCompactos([res.custo], "Custo da restauração ativa"));
  b.push(p(`O investimento em restauração ativa não reduz a medida do dano e cumpre em espécie as parcelas a que corresponde (${fonte}). O que ele cumpre aparece como quitado em espécie, nunca como abatido do dano, e não alcança a perda passada, as sanções nem o dano moral coletivo.`));
  return b;
}

/** Parcela climática em quatro linhas no incêndio e na mineração (versão 1.5.8). */
/** Parte da parcela climática já paga em outra esfera, com o saldo. */
function jaPago(c: CalculoIncendio | CalculoMineracao): string {
  const v = c.deducoes.porParcela["clima"] ?? 0;
  return v > 0.005 && c.clima ? `, dos quais ${reais(v)} já pagos em outra esfera (saldo de ${reais(saldoDaParcela(c.clima.valorIntegral.valor, v))})` : "";
}

export function climaQuatroModulo(caso: CasoIncendio | CasoMineracao, c: CalculoIncendio | CalculoMineracao): Bloco[] {
  if (caso.modulo === "incendio") {
    const k = (c as CalculoIncendio).clima;
    if (!k) return [];
    return blocoClimaQuatroLinhas({
      emissaoT: k.emissaoTotal.valor,
      emissaoR: k.valorIntegral.valor,
      previstaT: k.creditoAdicional?.valor ?? null,
      notaPrevista: k.creditoAdicional ? "ganho adicional produzido por medida do termo, com parecer, só para o CO₂" : "nenhuma: a rebrota espontânea não gera crédito",
      saldo: `${reais(k.valorIntegral.valor)} da emissão integral, em dinheiro${jaPago(c)}${k.creditoAdicional ? ", com a parte do ganho adicional cumprida em espécie se a medição confirmar" : ""}`,
      nota: "A rebrota espontânea ocorreria sem o acordo e não gera crédito climático (NT 027/2026, seção 3.5).",
    });
  }
  const k = (c as CalculoMineracao).clima;
  if (!k) return [];
  return blocoClimaQuatroLinhas({
    emissaoT: k.emissao.valor,
    emissaoR: k.valorIntegral.valor,
    previstaT: k.creditoPrevisto?.valor ?? null,
    notaPrevista: k.creditoPrevisto ? "pela conta de carbono, só se confirma pela medição nos marcos" : "nenhuma",
    saldo: `${reais(k.valorIntegral.valor)} da emissão integral${jaPago(c)}${k.creditoPrevisto ? ", exigível em dinheiro na parte que a medição não confirmar" : ", em dinheiro"}`,
  });
}

export function gerarMemoriaIncendio(caso: CasoIncendio, c: CalculoIncendio, meta: MetaDocumento, opcoes: { coerencia?: import("./coerencia").ResultadoCoerencia | null } = {}): Documento {
  const b: Bloco[] = [...blocosPaginaDeRostoModulo(caso, c), ...blocosSintese({
    identificacao: [
      ["Procedimento", caso.identificacao.procedimento || "não informado"],
      ["Polígono", caso.identificacao.poligono || "não informado"],
      ["Método", "NT 027/2026, quantificação do dano ambiental por incêndio florestal e queimada ilegal"],
      ["Ferramenta", `${NOME_APLICATIVO}, versão ${meta.versaoAplicativo}; emitido em ${dataBR(meta.dataEmissao)}`],
      ["Observações", caso.identificacao.observacoes || "não informado"],
    ],
    parcelas: c.parcelas,
    erros: c.problemas.filter((x) => x.nivel === "erro").map((x) => x.mensagem),
    cenarios: [...blocosCenarios(c.cenarios, c.parcelas), ...paragrafoAbatido(c.deducoes, c.parcelas)],
    rito: c.rito,
    atribuicao: c.atribuicao,
    alertas: [...(c.imputacao.permitida ? [] : ["Memória preliminar: estima a extensão do dano sem imputá-lo a ninguém. " + c.imputacao.motivo]), ...(opcoes.coerencia?.alerta ? [opcoes.coerencia.mensagem] : [])],
    aviso: avisoDoDocumento(rodape("NT 027/2026", meta), meta.versaoAplicativo),
    simples: blocosLinguagemSimplesModulo({ frase: c.compensacao?.frase ?? null, modulo: "incendio", areaHa: c.areaQueimada, perdaHaAno: c.perda?.interina.valor ?? null, compensacaoHa: c.compensacao?.areaTotal.valor ?? null, compensacaoReais: c.compensacao?.custo?.valor ?? null, recuperacao: c.parcelas.find((x) => x.id === "recuperacao")?.valor?.valor ?? null, emissaoT: c.clima?.emissaoTotal.valor ?? null, climaReais: c.clima?.valorIntegral.valor ?? null, esforco: cenarioDaProposta(caso, c)?.esforco.valor ?? null, esforcoPorHa: cenarioDaProposta(caso, c)?.esforcoPorHa?.valor ?? null, abatido: textoAbatido(c.deducoes, c.parcelas), piso: false }),
  })];
  b.push(...blocosAvisosAnexo(c.problemas));
  b.push(h(3, "A.1. Evento"));
  b.push(
    tabela("Evento", ["Campo", "Conteúdo", "Fonte"], [
      ["Data do fogo", dataBR(caso.datas.fogo), caso.datas.fonteFogo || "não informada"],
      [caso.datas.tipoT1 === "acordo" ? "Data do acordo" : "Data do ajuizamento", dataBR(caso.datas.acordo), caso.datas.fonteAcordo || "não informada"],
      ["Queima restrita a pastagem plantada ou palhada", circ(caso.queimaRestrita), ""],
      ["Mortandade expressiva de fauna silvestre", circ(caso.mortandadeFauna), "Avaliação própria; o cálculo da vegetação não lhe dá quitação"],
      ["Área queimada (soma dos estratos)", hectares(c.areaQueimada), ""],
      ["Área adicional, fora do desmatamento (entra neste roteiro)", hectares(c.areaEfetiva), "A área sobreposta segue a conta da supressão e não gera segunda emissão"],
      ["Fogo sobreposto ou contíguo a desmatamento do ano ou do anterior", circ(caso.rito.sobrepostoDesmatamento), "Dado da atribuição"],
      ["Houve gasto com o combate", circ(caso.combate.houve), "não se aplica"],
    ]),
  );
  b.push(h(3, "A.2. Nexo causal"));
  b.push(
    tabela("Nexo", ["Elemento", "Registro"], [
      ["Origem da ignição", caso.nexo.origem === null ? "não registrada" : caso.nexo.origem === "confirmada" ? "confirmada" : caso.nexo.origem === "provavel" ? "provável" : "indeterminada"],
      ["Fundamentação técnica", caso.nexo.fundamentacao || "não registrada"],
      ["Propagação", caso.nexo.propagacao || "não registrada"],
      ["Dever de agir", caso.nexo.deverDeAgir || "não registrado"],
      ["Provas de prevenção apresentadas", caso.nexo.provasPrevencao || "não registradas"],
      ["Documento de imputação", c.imputacao.permitida ? "permitido" : "bloqueado"],
    ]),
  );
  b.push(p("O dever de conservação da área de preservação permanente e da reserva legal atingidas recai sobre o titular do imóvel, ainda que o fogo tenha partido de terceiro (Lei nº 12.651/2012, arts. 7º e 17), e pode ser exigido independentemente da imputação do incêndio."));
  b.push(h(3, "A.3. Estratos e trajetória"));
  b.push(
    tabela(
      "Estratos",
      ["Estrato", "Atributo", "Formação", "Área (ha)", "Sobreposta (ha)", "d", "D (anos)", "T (anos)", "r", "Confiança", "Fonte"],
      caso.estratos.map((e, i) => [
        e.nome || `Estrato ${i + 1}`,
        e.atributo || "não informado",
        e.formacao === "savanica" ? "savânica ou campestre" : e.formacao === "florestal" ? "florestal" : "não informada",
        e.areaHa === null ? "não informado" : numCurto(e.areaHa, 2),
        numCurto(e.sobrepostaHa ?? 0, 2),
        e.d === null ? "não informado" : porcento(e.d, 1),
        numCurto(e.esperaAnos ?? 0, 2),
        e.T === null ? "não informado" : numCurto(e.T, 2),
        e.r === null ? "não informado" : porcento(e.r, 1),
        (e.confianca ? NOME_CONFIANCA[e.confianca] : "não informada"),
        e.fonte || "não informada",
      ]),
    ),
  );
  b.push(p(`Fórmula da perda interina (seção 3.3): PI = A × d × D + A × (d + r) ÷ 2 × T. A parte anterior ao acordo é definitiva; a posterior é projetada e revisável nos marcos. ${TEXTO_CONVENCAO}`));
  b.push(...blocosReguaDaCompensacao(caso, c));
  b.push(h(3, "A.4. Números: fórmula, conta, entradas e fonte"));
  b.push(
    ...blocosNumerosCompactos([
      ...c.estratos.flatMap((e) => [e.interina, e.passada, e.futura, e.residualEquivalente, e.emissao]),
      c.perda?.interina,
      c.perda?.passada,
      c.perda?.futura,
      c.perda?.residualEquivalente,
      c.compensacao?.areaPerda,
      c.compensacao?.areaResiduo,
      c.compensacao?.areaTotal,
      c.compensacao?.custo,
      c.clima?.emissaoCO2,
      c.clima?.demaisGases,
      c.clima?.emissaoTotal,
      c.clima?.precoReaisPorT,
      c.clima?.valorIntegral,
      c.clima?.creditoAdicional,
      c.clima?.remocoes,
      c.combate.total,
      ...c.parcelas.map((x) => x.valor),
    ], undefined, c.cenarios.flatMap((x) => (x.atualizacao ? [x.atualizacao.atualizada] : []))),
  );
  b.push(...climaQuatroModulo(caso, c));
  b.push(...blocosAtualizacaoPorParcela(c.cenarios, "NT 027/2026, seção 3.5", caso.atualizacao));
  if (c.combate.recusados.length) b.push(tabela("Itens de combate fora da soma", ["Item", "Valor", "Motivo"], c.combate.recusados.map((r) => [r.item.item || "item", reais(r.item.valor ?? 0), r.motivo])));
  if (c.combate.aceitos.length)
    b.push(tabela("Custos de combate", ["Item", "Data", "Valor", "Já ressarcido", "Quem suportou", "Tipo", "Fonte"], c.combate.aceitos.map((i) => [i.item, dataBR(i.data), reais(i.valor ?? 0), reais(i.jaRessarcido ?? 0), i.quemSuportou || "não informado", i.tipo === "direto" ? "direto" : `rateio (${i.metodoRateio})`, i.fonte])));
  b.push(...blocosDanoMoral(caso.danoMoral, [["Poluição atmosférica relevante demonstrada", circ(caso.danoMoral.poluicaoAtmosferica)]], CIRCUNSTANCIAS_DM_INCENDIO, "NT 027/2026, seção 3.7"));
  b.push(...blocosRestauracao(caso.restauracaoAtiva, c.restauracao, "NT 027/2026, seções 3.2 e 3.5"));
  b.push(h(3, "A.5. Critérios do rito"));
  b.push(...blocosRitoCriterios(c.rito));
  b.push(h(3, "A.6. Atribuição"));
  b.push({ tipo: "lista", itens: c.atribuicao.observacoes });
  b.push(h(3, "A.7. Não duplicidade (Quadro 1)"));
  b.push(
    tabela("Quadro 1 aplicado", ["Situação", "Tratamento no caso"], [
      ["Rebrota e dano climático", "Emissão integral; nenhum crédito pela rebrota espontânea" + (c.clima?.creditoAdicional ? "; ganho adicional produzido pelo termo previsto só para o CO₂" : "")],
      ["Perda interina e dano residual", "A interina termina no horizonte de regeneração; o residual começa ali"],
      ["Fogo sobre desmatamento", `${hectares(c.areaQueimada - c.areaEfetiva)} sobrepostos seguem a conta da supressão`],
      ["Fogos sucessivos", "Cada evento responde pela perda que acrescentou; registrar fogos anteriores no rito"],
      ["Custos de combate e dano de vizinhos", `${c.combate.recusados.length} item(ns) fora da soma; o prejuízo de vizinhos permanece com o prejudicado`],
      ["Perda passada, correção e juros", "Só a compensação paga em dinheiro recebe juros, por parcela anual e sobre a fração da perda passada (seção 3.5)"],
      ["Reparação em outra esfera e sanção", (caso.multaInformada !== null ? `Multa de ${reais(caso.multaInformada)} só registrada; ` : "") + (caso.reparacaoOutraEsfera || "Sem reparação em outra esfera registrada")],
      ["Queima prescrita ou controlada autorizada (seção 1)", caso.queimaAutorizada.resposta.resposta === "sim" ? `Sim (${caso.queimaAutorizada.resposta.evidencia || "sem evidência"}); autorização ou plano: ${caso.queimaAutorizada.documento || "não informado"}; só o dano excedente entra no cálculo: ${caso.queimaAutorizada.excedente || "não descrito"}` : `${NOME_RESPOSTA[caso.queimaAutorizada.resposta.resposta]}${caso.queimaAutorizada.resposta.evidencia ? ` (${caso.queimaAutorizada.resposta.evidencia})` : ""}`],
    ]),
  );
  b.push(...blocosDeducoes(caso.deducoes, c.deducoes, c.parcelas, "NT 027/2026, seção 2.2"));
  b.push(h(3, "A.8. Execução"));
  b.push(p("Os marcos, o responsável pela verificação, o saldo, a garantia, a destinação e a quitação por parcela são fixados no termo. A quitação vem do termo, e o marco de verificação só mede o cumprimento."));
  return reterValores(fechar({ id: "memoria", titulo: c.imputacao.permitida ? "Memória de cálculo" : "Memória de cálculo preliminar (sem imputação)", subtitulo: cabecalho(caso, meta), rodape: rodape("NT 027/2026", meta), blocos: b }, meta), bloqueioDasPecas(c.problemas), caso);
}

export function gerarQuesitos(modulo: "incendio" | "mineracao", caso: { identificacao: { procedimento: string; poligono: string; versaoCalculo: string } }, meta: MetaDocumento): Documento {
  const lista = modulo === "incendio" ? QUESITOS_INCENDIO : QUESITOS_MINERACAO;
  const nota = modulo === "incendio" ? "NT 027/2026" : "NT 028/2026";
  return fechar({
    id: "quesitos",
    titulo: "Quesitos para o parecer técnico ou a perícia",
    subtitulo: cabecalho(caso, meta),
    rodape: rodape(nota, meta),
    blocos: [p(`Quesitos do Anexo I da ${nota}, que podem ser adaptados ao caso.`), { tipo: "lista", itens: [...lista] }, p("As respostas integram a memória de cálculo e indicam, para cada número, a fonte e a incerteza.")],
  }, meta);
}

/** Proposta de compromisso: atribui responsabilidade, por isso exige o nexo fundamentado. */
export function gerarPropostaIncendio(caso: CasoIncendio, c: CalculoIncendio, meta: MetaDocumento): Documento {
  return gerarPropostaModulo(caso, c, meta);
}

export function gerarPropostaMineracao(caso: CasoMineracao, c: CalculoMineracao, meta: MetaDocumento): Documento {
  return gerarPropostaModulo(caso, c, meta);
}

/**
 * Proposta de compromisso do incêndio e da mineração (versão 1.5.8, item E.2): cada obrigação de fazer com os
 * hectares, a técnica e o custo estimado; o dano residual com proteção permanente, averbada; as parcelas em dinheiro;
 * o que fica fora da conta sem quitação; o dano moral coletivo a arbitrar, com motivação.
 */
export function gerarPropostaModulo(caso: CasoIncendio | CasoMineracao, c: CalculoIncendio | CalculoMineracao, meta: MetaDocumento): Documento {
  const inc = caso.modulo === "incendio";
  const nota = inc ? "NT 027/2026" : "NT 028/2026";
  const base = { id: "proposta" as const, titulo: inc ? "Proposta de compromisso (atribui responsabilidade)" : "Proposta de compromisso", subtitulo: cabecalho(caso, meta), rodape: rodape(nota, meta) };
  const bloqueio = bloqueioParaResponsavel(c);
  if (bloqueio) return fechar({ ...base, blocos: blocosPecaBloqueada(bloqueio) }, meta);
  const parcelas = c.parcelas as Parcela[];
  const faltam = parcelasAApurar(parcelas);
  const campo = (v: number) => textoCampo({ recuperacaoAApurar: !custo("recuperacao") }, v);
  const custo = (id: string) => parcelas.find((x) => x.id === id)?.valor ?? null;
  const entreParenteses = (v: Numero | null) => (v ? ` (custo estimado de ${reais(v.valor)})` : " (custo a orçar)");
  const area = inc ? (c as CalculoIncendio).areaEfetiva : (c as CalculoMineracao).areaDegradada;
  const tecnica = inc ? caso.recuperacao.tecnica || "proteção contra novo fogo e condução da regeneração natural" : (caso as CasoMineracao).recuperacao.plano || "plano de recuperação de área degradada";
  const comp = c.compensacao;
  const fazer: string[] = [
    `Recuperar ${area ? hectares(area) : "a área atingida"}, pela técnica indicada no diagnóstico: ${tecnica}${entreParenteses(custo("recuperacao"))}.`,
  ];
  if (comp && comp.areaTotal.valor > 0) {
    const residuo = comp.areaResiduo.valor;
    fazer.push(
      `Implantar ${hectares(comp.areaTotal.valor)} de restauração adicional${caso.compensacao.forma === "dinheiro" ? ", convertida em dinheiro pelo custo do projeto" : ", em área equivalente"}${entreParenteses(comp.custo ?? null)}${residuo > 0 ? `, dos quais ${hectares(residuo)} pelo dano residual, com proteção permanente, averbada` : ""}.`,
    );
  }
  const ab = c.deducoes.porParcela;
  const dinheiro = parcelas
    .filter((x) => x.natureza === "dinheiro" && x.id !== "dano_moral" && x.valor && x.valor.valor > 0)
    .map((x) => (ab[x.id] ? (saldoDaParcela(x.valor!.valor, ab[x.id]) > 0.005 ? `${x.nome}: saldo de ${reais(saldoDaParcela(x.valor!.valor, ab[x.id]))}, em dinheiro, descontado o já pago.` : `${x.nome}: já paga por inteiro em outra esfera.`) : `${x.nome}: ${reais(x.valor!.valor)}, em dinheiro.`));
  const semIndicio = parcelas.filter((x) => x.estado === "sem_indicio").map((x) => `${x.nome}: sem indício, fora da conta e sem quitação.`);
  // 1.5.10: fauna com resposta "não" entra na lista, como o combate e o proveito sem indício (a fauna não vira parcela).
  if (inc && (caso as CasoIncendio).mortandadeFauna.resposta === "nao") semIndicio.push("Mortandade de fauna silvestre: sem indício, fora da conta e sem quitação.");
  const abertas = parcelas.filter((x) => x.estado === "pendente_prova" || x.estado === "exige_pericia").filter((x) => x.id !== "recuperacao" || !custo("recuperacao")).map((x) => `${x.nome}: ${NOME_ESTADO[x.estado]}, sem quitação.${x.diligencia ? ` Diligência: ${x.diligencia}` : ""}`);
  const dm = parcelas.find((x) => x.id === "dano_moral");
  const dmc = dm?.estado === "quantificada" && dm.valor ? `Dano moral coletivo: ${reais(saldoDaParcela(dm.valor.valor, ab["dano_moral"]))}, arbitrado com motivação${ab["dano_moral"] ? ", descontado o já pago" : ""}.` : dm?.estado === "nao_aplicavel" ? "Dano moral coletivo: afastado por decisão motivada." : "Dano moral coletivo: a arbitrar, com motivação.";
  const b: Bloco[] = [p("Ponto de partida para a negociação, a adaptar ao caso. Os valores vêm da memória de cálculo anexa.")];
  b.push(h(2, "1. Obrigações de fazer"));
  b.push({ tipo: "lista", itens: fazer });
  b.push(h(2, "2. Pagamentos em dinheiro"));
  b.push(dinheiro.length ? { tipo: "lista", itens: [...dinheiro, dmc] } : { tipo: "lista", itens: [dmc] });
  if (semIndicio.length || abertas.length) {
    b.push(h(2, "3. O que fica fora da conta"));
    b.push({ tipo: "lista", itens: [...semIndicio, ...abertas] });
  }
  b.push(h(2, `${semIndicio.length || abertas.length ? 4 : 3}. Formas de cumprir`));
  // Forma igual à anterior sai do quadro da proposta, com uma frase e o motivo do caso.
  // 1.5.12: a forma registrada no caso abre o quadro.
  const lista = cenariosNaOrdem(caso, c) as { id: string; fazer: Numero; dinheiro: Numero; titulo: string; motivoIgual?: string }[];
  const igual = (i: number): boolean => i > 0 && Math.abs(lista[i]!.fazer.valor - lista[i - 1]!.fazer.valor) < 0.5 && Math.abs(lista[i]!.dinheiro.valor - lista[i - 1]!.dinheiro.valor) < 0.5;
  const unicos = lista.filter((_, i) => !igual(i));
  const cens = unicos as unknown as { titulo: string; fazer: Numero; dinheiro: Numero; esforco: Numero; comDmc: { dinheiroComDmc: Numero | null; esforcoComDmc: Numero | null } }[];
  const arbitrado = cens.length > 0 && cens.every((x) => x.comDmc.dinheiroComDmc !== null);
  for (const f of frasesFormasIguais(lista, igual)) b.push(p(f));
  if (c.cenarios[0]) b.push(...blocosDmcNaAcao(c.cenarios[0].comDmc.dmc, caso.atualizacao?.jurosDmcAcao, inc ? caso.datas.fogo : (caso as CasoMineracao).datas.inicioLavra, `${nota}, seção 2`));
  b.push(p("A multa administrativa não abate a reparação. A reparação efetivamente paga pelo mesmo objeto em outra esfera é conciliada na memória."));
  b.push(...paragrafoAbatido(c.deducoes, parcelas));
  if (faltam.length) b.push(p(`O quadro traz a soma das parcelas já apuradas. ${textoFaltaApurar(faltam)}`));
  // O quadro fica por último: se faltar espaço, as últimas linhas descem com o Encerramento.
  b.push(
    tabela(
      `Formas de cumprir, ${arbitrado ? "com o dano moral coletivo arbitrado" : "antes do dano moral coletivo, que falta arbitrar"} (o quadro completo está na memória de cálculo)`,
      ["Forma de cumprir", "Obrigações de fazer (custo estimado)", "Em dinheiro", rotuloDaSoma(faltam)],
      cens.map((x) => [x.titulo, campo(x.fazer.valor), reais(arbitrado ? x.comDmc.dinheiroComDmc!.valor : x.dinheiro.valor), reais(arbitrado ? x.comDmc.esforcoComDmc!.valor : x.esforco.valor)]),
    ),
  );
  return fechar({ ...base, blocos: b }, meta);
}

// ---------------------------------------------------------------------------
// Mineração
// ---------------------------------------------------------------------------

export function gerarMemoriaMineracao(caso: CasoMineracao, c: CalculoMineracao, meta: MetaDocumento): Documento {
  const b: Bloco[] = [...blocosPaginaDeRostoModulo(caso, c), ...blocosSintese({
    identificacao: [
      ["Procedimento", caso.identificacao.procedimento || "não informado"],
      ["Polígono", caso.identificacao.poligono || "não informado"],
      ["Método", "NT 028/2026, quantificação do dano ambiental por mineração ilegal"],
      ["Ferramenta", `${NOME_APLICATIVO}, versão ${meta.versaoAplicativo}; emitido em ${dataBR(meta.dataEmissao)}`],
      ["Observações", caso.identificacao.observacoes || "nenhuma"],
    ],
    parcelas: c.parcelas,
    erros: c.problemas.filter((x) => x.nivel === "erro").map((x) => x.mensagem),
    cenarios: [...blocosCenarios(c.cenarios, c.parcelas), ...paragrafoAbatido(c.deducoes, c.parcelas)],
    rito: c.rito,
    atribuicao: c.atribuicao,
    alertas: [AVISO_ESFERA_FEDERAL, ...c.alertaUniao, ...(c.piso ? [c.piso] : [])],
    aviso: avisoDoDocumento(rodape("NT 028/2026", meta), meta.versaoAplicativo),
    simples: blocosLinguagemSimplesModulo({ frase: c.compensacao?.frase ?? null, modulo: "mineracao", areaHa: c.areaDegradada, perdaHaAno: c.perda?.interina.valor ?? null, compensacaoHa: c.compensacao?.areaTotal.valor ?? null, compensacaoReais: c.compensacao?.custo?.valor ?? null, recuperacao: c.recuperacao?.valor ?? null, emissaoT: c.clima?.emissao.valor ?? null, climaReais: c.clima?.valorIntegral.valor ?? null, esforco: cenarioDaProposta(caso, c)?.esforco.valor ?? null, esforcoPorHa: cenarioDaProposta(caso, c)?.esforcoPorHa?.valor ?? null, abatido: textoAbatido(c.deducoes, c.parcelas), piso: !!c.piso }),
  })];
  b.push(...blocosAvisosAnexo(c.problemas));
  b.push(h(3, "A.1. Lavra"));
  b.push(
    tabela("Lavra", ["Campo", "Conteúdo"], [
      ["Atividade", caso.atividade.descricao || "não descrita"],
      ["Licença ambiental", circ(caso.atividade.licenca)],
      ["Título minerário", circ(caso.atividade.tituloMinerario)],
      ["Condição infringida", caso.atividade.condicaoInfringida || "não informada"],
      ["Início da lavra", `${dataBR(caso.datas.inicioLavra)} (${caso.datas.fonteInicio || "fonte não informada"})`],
      [caso.datas.tipoT1 === "acordo" ? "Acordo" : "Ajuizamento", `${dataBR(caso.datas.acordo)} (${caso.datas.fonteAcordo || "fonte não informada"})`],
      ["D (acordo ao fim da reconformação)", prazoReconformacao(caso) === null ? "não informado" : `${numCurto(prazoReconformacao(caso) as number, 2)} anos${caso.reconformacao.dataConclusao ? `, até a conclusão prevista em ${dataBR(caso.reconformacao.dataConclusao)}` : ""} (${caso.reconformacao.fonte || "fonte não informada"})`],
    ]),
  );
  b.push(tabela("Componentes", ["Componente", "Tipo", "Área (ha)", "Vegetação suprimida (ha)", "Fonte"], caso.componentes.map((k) => [k.nome || NOME_COMPONENTE[k.tipo], NOME_COMPONENTE[k.tipo], k.areaHa === null ? "não informado" : numCurto(k.areaHa, 4), k.vegetacaoSuprimidaHa === null ? "não informado" : numCurto(k.vegetacaoSuprimidaHa, 4), k.fonte || "não informada"])));
  b.push(h(3, "A.2. Volumes"));
  const v = caso.volumes;
  b.push(tabela("Volumes", ["Grandeza", "Valor"], [["Movimentado", v.movimentadoM3 === null ? "não informado" : `${numCurto(v.movimentadoM3, 2)} m³`], ["Aproveitável", v.aproveitavelM3 === null ? "não informado" : `${numCurto(v.aproveitavelM3, 2)} m³`], ["Vendido", v.vendidoM3 === null ? "não informado" : `${numCurto(v.vendidoM3, 2)} m³`], ["Método", v.metodo || "não informado"], ["Conversões", v.conversoes || "não informadas"], ["Incerteza", v.incerteza || "não informada"]]));
  b.push(h(3, "A.3. Trajetória por componente e atributo"));
  b.push(
    tabela(
      "Linhas de perda",
      ["Componente e atributo", "d", "t (anos)", "T (anos)", "r", "Entra na soma", "Confiança", "Fonte"],
      caso.linhas.map((l) => {
        const r = c.linhas.find((x) => x.id === l.id);
        return [r?.nome ?? l.id, l.d === null ? "não informado" : porcento(l.d, 1), r?.t === null || r?.t === undefined ? "não informado" : numCurto(r.t, 3), l.T === null ? "não informado" : numCurto(l.T, 2), l.r === null ? "não informado" : porcento(l.r, 1), r?.usada ? (r.peso === 1 ? "sim" : `sim, peso ${numCurto(r.peso, 4)}`) : "não (regra de agregação)", (l.confianca ? NOME_CONFIANCA[l.confianca] : "não informada"), fonteDaLinha(caso, l) || "não informada"];
      }),
    ),
  );
  b.push(p(`Fórmula da perda interina (seção 3.3): PI = A × d × t + A × d × D + A × (d + r) ÷ 2 × T. Regra de agregação (seção 3.3): ${caso.agregacao.regra === "pesos" ? `pesos declarados que somam 1 em cada componente, PI do componente = Σ peso × PI da linha (${caso.agregacao.justificativa || "sem justificativa"})` : "em cada componente, a linha do atributo de maior perda, sem somar atributos"}. ${TEXTO_CONVENCAO}`));
  b.push(...blocosReguaDaCompensacao(caso, c));
  b.push(h(3, "A.4. Números: fórmula, conta, entradas e fonte"));
  b.push(
    ...blocosNumerosCompactos([
      ...c.linhas.flatMap((l) => [l.interina, l.passada, l.futura, l.residualEquivalente]),
      c.perda?.passada,
      c.perda?.futura,
      c.perda?.interina,
      c.perda?.residualEquivalente,
      c.compensacao?.areaPerda,
      c.compensacao?.areaResiduo,
      c.compensacao?.areaTotal,
      c.compensacao?.custo,
      c.recuperacao,
      c.clima?.emissao,
      c.clima?.precoReaisPorT,
      c.clima?.valorIntegral,
      c.clima?.creditoPrevisto,
      c.proveito.bruto,
      c.proveito.deducao,
      c.proveito.exigivel,
    ], undefined, c.cenarios.flatMap((x) => (x.atualizacao ? [x.atualizacao.atualizada] : []))),
  );
  b.push(...climaQuatroModulo(caso, c));
  b.push(...blocosAtualizacaoPorParcela(c.cenarios, "NT 028/2026, seção 3.6", caso.atualizacao));
  if (caso.proveito.pagamentosFederais.length)
    b.push(tabela("Pagamentos na esfera federal (guardados à parte)", ["Tipo", "Objeto", "Período", "Quantidade", "Valor", "Documento", "Abatido?"], caso.proveito.pagamentosFederais.map((pg) => {
      const fora = c.proveito.naoAbatidos.find((x) => x.pagamento.id === pg.id);
      return [pg.tipo === "cfem" ? "CFEM" : "Restituição à União", pg.objeto || "não informado", pg.periodo || "não informado", pg.quantidade || "não informado", pg.valor === null ? "não informado" : reais(pg.valor), pg.documento || "não informado", fora ? `não: ${fora.motivo}` : "sim, até o limite do proveito"];
    })));
  b.push(h(3, "A.5. Dano hídrico e contaminação"));
  b.push(tabela("Água", ["Pergunta", "Resposta"], [["Carreamento, assoreamento ou alteração do leito", circ(caso.agua.atingida)], ["Indício de mercúrio, cianeto ou outro tóxico", circ(caso.agua.toxico)], ["Barragem ou bacia de rejeitos", circ(caso.agua.rejeitos)], ["Contaminação de água ou de solo", circ(caso.agua.contaminacao)]]));
  if (caso.agua.fichas.length)
    b.push(tabela("Fichas por trecho (sem conversão em hectare-ano)", ["Trecho", "Atributo", "Conexão a jusante", "Extensão", "Volume sedimentado", "Duração", "Receptor", "Evidência", "Referência", "Fonte cessada"], caso.agua.fichas.map((f) => [f.trecho, f.atributo, f.conexaoJusante, f.extensao, f.volumeSedimentado, f.duracao, f.receptor, f.evidencia, f.referencia, NOME_RESPOSTA[f.fonteCessada]])));
  b.push(
    tabela("Plano, conta de carbono e prova do proveito", ["Campo", "Registro"], [
      ["Plano de recuperação", caso.recuperacao.plano || "não descrito"],
      ["Plano aprovado pelo órgão ambiental", circ(caso.recuperacao.planoAprovado)],
      ...(caso.componentes.some((k) => k.tipo === "cava_alagada")
        ? [
            ["Cava alagada: estabilidade das margens (seção 3.4)", circ(caso.cavaAlagada.estabilidadeMargens)],
            ["Cava alagada: segurança contra acidentes (seção 3.4)", circ(caso.cavaAlagada.seguranca)],
            ["Cava alagada: ausência de contaminação do lençol freático (seção 3.4)", circ(caso.cavaAlagada.semContaminacaoLencol)],
          ]
        : []),
      ["Conta de carbono: proteção permanente", circ(caso.clima.contaCarbono.protecaoPermanente)],
      ["Conta de carbono: método de medição", caso.clima.contaCarbono.metodo || "não informado"],
      ["Proveito: situação", caso.proveito.estado === "comprovado" ? "comprovado" : caso.proveito.estado === "inexistente" ? "inexistente" : "não apurado"],
      ["Proveito: volume vendido demonstrado", circ(caso.proveito.volumeVendidoProvado)],
      ["Proveito: prova", caso.proveito.prova || "não informada"],
    ]),
  );
  b.push(...blocosDanoMoral(caso.danoMoral, [], CIRCUNSTANCIAS_DM_MINERACAO, "NT 028/2026, seção 3.8"));
  b.push(...blocosRestauracao(caso.restauracaoAtiva, c.restauracao, "NT 028/2026, seções 3.2 e 3.6"));
  b.push(h(3, "A.6. Critérios do rito"));
  b.push(...blocosRitoCriterios(c.rito));
  b.push(h(3, "A.7. Atribuição"));
  b.push({ tipo: "lista", itens: c.atribuicao.observacoes });
  const at = caso.atribuicao;
  b.push(
    tabela("Dados da atribuição", ["Dado", "Registro"], [
      ["Grande porte sujeito a EIA ou a licenciamento estadual não simplificado", circ(at.grandePorte)],
      ["Supressão ilegal para a lavra em área de preservação permanente", at.supressaoAppHa === null ? "não informada" : hectares(at.supressaoAppHa)],
      ["Supressão sem autorização para a lavra", at.supressaoSemAutorizacaoHa === null ? "não informada" : hectares(at.supressaoSemAutorizacaoHa)],
      ["Degradação de solos por atividade de grande escala", circ(at.grandeEscala)],
      ["Anuência do promotor natural", circ(at.anuenciaPromotorNatural)],
      ["Garimpo; beneficiamento documentado", `${circ(caso.rito.garimpo)}; ${circ(caso.rito.beneficiamentoDocumentado)}`],
    ]),
  );
  b.push(tabela("Bens da União diversos do minério", ["Pergunta", "Resposta"], [["Rio que banhe mais de um Estado (CF, art. 20, III)", circ(caso.uniao.rioFederal)], ["Terra indígena (CF, art. 20, XI)", circ(caso.uniao.terraIndigena)], ["Unidade de conservação federal", circ(caso.uniao.ucFederal)]]));
  b.push(h(3, "A.8. Não duplicidade (Quadro 1)"));
  b.push(
    tabela("Quadro 1 aplicado", ["Situação", "Tratamento no caso"], [
      ["Plano de recuperação e custos evitados", "O plano é obrigação de fazer; o custo dele não volta como proveito"],
      ["Proveito e restituição à União", "Abate-se só a restituição pelo mesmo objeto, com identidade demonstrada; a CFEM não se abate"],
      ["Perda interina e dano residual", "A interina termina no horizonte de recuperação; o residual começa ali"],
      ["Vegetação suprimida e mineração", "A supressão para abrir a lavra entra uma só vez, nesta conta"],
      ["Dano hídrico e perda interina", "Ficha própria por trecho e atributo, sem conversão em hectare-ano"],
      ["Obrigação de fazer e dinheiro", "O orçamento dimensiona a obrigação e a garantia e só vira dinheiro na execução substitutiva"],
      ["Perda passada, correção e juros", "Só a compensação paga em dinheiro recebe juros, por parcela anual e sobre a fração da perda passada (seção 3.6)"],
      ["Ganho do projeto e várias parcelas", "A memória indica que função de cada projeto foi creditada a cada parcela"],
    ]),
  );
  b.push(...blocosDeducoes(caso.deducoes, c.deducoes, c.parcelas, "NT 028/2026, seção 3.9"));
  b.push(h(3, "A.9. Execução"));
  b.push(p("As medidas urgentes, a recuperação aprovada e o monitoramento de resultado têm marcos próprios; um único marco não dá quitação de todos os atributos."));
  return reterValores(fechar({ id: "memoria", titulo: "Memória de cálculo", subtitulo: cabecalho(caso, meta), rodape: rodape("NT 028/2026", meta), blocos: b }, meta), bloqueioDasPecas(c.problemas), caso);
}

/** Minuta de comunicação à ANM e ao MPF (texto da calculadora, a adaptar). */
export function gerarComunicacaoMineracao(caso: CasoMineracao, c: CalculoMineracao, meta: MetaDocumento): Documento {
  const v = caso.volumes;
  const b: Bloco[] = [
    aviso("Minuta gerada pela calculadora, a revisar e adaptar."),
    p("Senhor(a) [destinatário, na Agência Nacional de Mineração / no Ministério Público Federal],"),
    p(
      `Comunico, para as providências na esfera federal, que tramita no Ministério Público do Estado do Tocantins o procedimento ${caso.identificacao.procedimento || "[número]"}, sobre lavra mineral ${caso.atividade.licenca.resposta === "nao" ? "sem licença ambiental" : "em desacordo com a licença"} no polígono ${caso.identificacao.poligono || "[código]"}, iniciada em ${dataBR(caso.datas.inicioLavra)}.`,
    ),
    p(`Atividade: ${caso.atividade.descricao || "[descrição]"}. Volumes estimados: movimentado ${v.movimentadoM3 === null ? "[•]" : `${numCurto(v.movimentadoM3, 2)} m³`}; aproveitável ${v.aproveitavelM3 === null ? "[•]" : `${numCurto(v.aproveitavelM3, 2)} m³`}; vendido ${v.vendidoM3 === null ? "[•]" : `${numCurto(v.vendidoM3, 2)} m³`} (método: ${v.metodo || "[•]"}).`),
    p(`Proveito apurado na reparação ambiental: ${c.proveito.bruto ? reais(c.proveito.bruto.valor) : "não quantificado"}. Valores já recuperados pela União reconhecidos como do mesmo objeto: ${c.proveito.deducao ? reais(c.proveito.deducao.valor) : "nenhum"}.`),
    ...c.alertaUniao.map((a) => p(a)),
    p("Segue anexa a memória de cálculo. A comunicação não suspende nem exclui a atuação do Ministério Público do Estado na reparação ambiental, e serve para evitar a dupla cobrança na esfera federal."),
    p("[Local e data]. [Assinatura]."),
  ];
  return reterValores(fechar({ id: "comunicacao", titulo: "Minuta de comunicação à ANM e ao MPF", subtitulo: cabecalho(caso, meta), rodape: rodape("NT 028/2026", meta), blocos: b }, meta), bloqueioDasPecas(c.problemas), caso);
}
