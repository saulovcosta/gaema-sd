/**
 * Módulo de incêndio florestal (NT 027/2026).
 *
 * Perda interina por estrato: PI = A × d × D + A × (d + r) ÷ 2 × T (seção 3.3), separada em
 * parte anterior e parte posterior à data do acordo. Dano residual: A × r ha equivalentes,
 * ÷ 0,9 (seção 3.4). Emissão: E = A × M × FC × FE ÷ 1.000 (seção 3.5).
 * A rebrota espontânea não gera crédito; só o ganho adicional produzido pelo termo, com parecer,
 * pode cumprir parte do CO₂, nunca o acréscimo dos demais gases.
 *
 * Nenhuma conta arredonda: o arredondamento é só da apresentação.
 */
import { afastamentoVazio, avaliarAfastamento } from "./danoMoral";
import { cenarioComDmc, dmcNasContas, type CenarioComDmc, type DmcNasContas } from "./dmcContas";
import { erroDataFutura, entS, atualizacaoVazia, pendenciaPtax, pendenciaSeries, carregarAtualizacao, numerosAtualizacao, type AtualizacaoClima, type BasePerdaPassada, type NumerosAtualizacao } from "./atualizacao";
import { projetoAprovadoVazio, usaProjetoAprovado,
  referenciaDaCompensacao,
  avaliarRestauracaoAtiva,
  restauracaoAtivaVazia,
  type RestauracaoAtiva,
  type ResultadoRestauracao,
  avisoResidualSemPermanencia,
  dimensionarCompensacao,
  valoresPagos,
  type AreasDaCompensacao,
  compensacaoVazia,
  custoDaCompensacao,
  itemPortaria,
  custoPortariaCorrigido,
  conferirCorrecao,
  type TabelaCustosIpca,
  type CompensacaoModulo,
  ent,
  entP,
  FONTE_RESULTADO,
  numero,
  perdaAte,
  perdaAteComIntervalos,
  conciliarDeducoes,
  type ResultadoDeducoes,
  perdaInterina,
  Registro,
  vazio,
  type Aviso,
  type Parcela,
  type Trajeto,
  notaAbatido,
  saldoDaParcela,
} from "./apoio";
import {
  circunstancia,
  enquadrar,
  eTres,
  FONTE_ATRIBUICAO,
  limiteTres,
  MODULOS,
  ouTres,
  sugerirAtribuicao,
  type Circunstancia,
  type CriterioFaixa,
  type Resposta,
  type ResultadoAtribuicao,
  type ResultadoRito,
  ERRO_RECUPERACAO_DINHEIRO,
  fontePrecoDoModulo,
  CLIMA_JA_CUMPRIDO,
  CLIMA_PENDENTE,
  motivoSemCompensacao,
  respostaUsoSustentavel,
} from "./comum";
import { ponderarPerda, LIMITE_DIGITACAO_ANOS, somarPerdas, textoPrazoDigitado } from "./regua";
import { faltasDoOrcamento, ORCAMENTO_INCENDIO, orcamentosVazios, type OrcamentosDoCaso } from "./orcamento";
import { ACRESCIMO_DEMAIS_GASES, GRAMAS_POR_QUILO_PARA_TONELADA } from "./constantes";
import { anosEntre, dataBR, dataValida } from "./datas";
import { haAno, hectares, num, numCurto, porcento, reais, reaisCentavos } from "./formato";
import { parametroDaTabela, type TabelasTriagem } from "./triagem";
import type { DataISO, Formacao, Numero, Parametro } from "./tipos";

export const VERSAO_ESQUEMA_INCENDIO = 13 as const;
export const NOTA_INCENDIO = MODULOS.incendio.nota;

export type OrigemIgnicao = "confirmada" | "provavel" | "indeterminada";
export type EstadoProveito = "inexistente" | "nao_apurado" | "comprovado";
export type Confianca = "alta" | "media" | "baixa";

export interface EstratoIncendio {
  id: string;
  nome: string;
  /** Atributo medido (cobertura, composição, estrato rasteiro...). */
  atributo: string;
  formacao: Formacao | null;
  /** Área queimada do estrato, em hectares. */
  areaHa: number | null;
  /** Parte já medida como supressão (polígono de desmatamento): não gera segunda emissão nem entra aqui. */
  sobrepostaHa: number | null;
  /** d: fração dos serviços perdida logo após o fogo, de 0 a 1. */
  d: number | null;
  /** D: anos entre o fogo e o início efetivo da recuperação. */
  esperaAnos: number | null;
  /** T: horizonte de regeneração, em anos. */
  T: number | null;
  /** r: fração que restará ao fim do horizonte, de 0 a 1. */
  r: number | null;
  /**
   * Trajetória não linear ou fogos sucessivos (NT 027/2026, seção 3.3): intervalos do fogo ao início da
   * recuperação linear, cada um com duração e déficit médio. Somam D e substituem A × d × D.
   */
  intervalos: import("./tipos").IntervaloPassado[];
  confianca: Confianca | null;
  fonte: string;
  /** M: material combustível, em toneladas de matéria seca por hectare. */
  material: Parametro;
  unidadeMaterial: "materia_seca" | "carbono" | null;
  fatorCombustao: Parametro;
  /** g de CO₂ por kg de matéria seca. */
  fatorEmissao: Parametro;
}

export interface ItemCombate {
  id: string;
  item: string;
  data: DataISO | null;
  valor: number | null;
  quemSuportou: string;
  jaRessarcido: number | null;
  tipo: "direto" | "rateio";
  metodoRateio: string;
  /** Prejuízo de lavoura, cerca ou rebanho não é custo de combate. */
  natureza: "combate" | "prejuizo_terceiro";
  fonte: string;
}

export interface DanoMoral {
  contribuicaoCausal: string;
  situacaoSocioeconomica: string;
  extensaoPerenidade: string;
  gravidadeCulpa: string;
  proveitoObtido: string;
  valorArbitrado: number | null;
  dataBase: DataISO | null;
  /**
   * Circunstâncias que a nota admite considerar no arbitramento, "se pertinentes e motivados, [...] sem
   * redução automática" (NT 027/2026, seção 3.7; NT 028/2026, seção 3.8). Sem peso numérico: entram na
   * fundamentação.
   */
  circunstancias: Record<string, Circunstancia>;
  /** Afastamento motivado da parcela, com prova técnica (REsp 2.200.069/MT; NT 027/2026 e NT 028/2026, seção da margem). */
  afastamento: import("./danoMoral").AfastamentoDmc;
}

export interface CircunstanciaDanoMoral {
  id: string;
  texto: string;
}

/** NT 027/2026, seção 3.7, na ordem e nas palavras da nota. */
export const CIRCUNSTANCIAS_DM_INCENDIO: CircunstanciaDanoMoral[] = [
  { id: "fumaca", texto: "a fumaça sobre núcleos urbanos" },
  { id: "ucTerritorio", texto: "o atingimento de unidade de conservação ou de território tradicional" },
  { id: "reincidencia", texto: "a reincidência" },
  { id: "proibicao", texto: "o fogo em período de proibição" },
  { id: "comunicacao", texto: "a comunicação imediata do fogo" },
  { id: "apoioCombate", texto: "o apoio ao combate" },
  { id: "adesao", texto: "a adesão ao compromisso" },
];

export function circunstanciasDmVazias(lista: CircunstanciaDanoMoral[]): Record<string, Circunstancia> {
  return Object.fromEntries(lista.map((x) => [x.id, circunstancia()]));
}

export interface RitoIncendio {
  savanicaOuCampestre: Circunstancia;
  vereda: Circunstancia;
  mataGaleria: Circunstancia;
  ucProtecaoIntegral: Circunstancia;
  /** O fogo atingiu unidade de conservação de uso sustentável: faixa 2 (NT 027/2026, seção 5; versão 1.5.18). */
  ucUsoSustentavel: Circunstancia;
  /** Caso salvo antes da resposta sobre o uso sustentável (versão 1.5.18): sem resposta, ela não muda a faixa sozinha. */
  ucSustentavelNova?: boolean;
  appCursoPrincipal: Circunstancia;
  outraApp: Circunstancia;
  reservaLegal: Circunstancia;
  fogoTresAnos: Circunstancia;
  rebrotaIndicada: Circunstancia;
  imagemDistingue: Circunstancia;
  gramineasExoticas: Circunstancia;
  /**
   * Versão 1.5.8: "A vegetação nativa queimada, somadas as áreas contíguas e da mesma propriedade, chega a 2.000 ha?".
   * A soma dos estratos confere a resposta; o número abaixo é opcional.
   */
  area2000?: Circunstancia;
  /** Vegetação nativa queimada, somadas as áreas da mesma propriedade e as contíguas (ha), opcional. */
  areaCumulativaHa: number | null;
  fonteAreaCumulativa: string;
  /** Fogo sobreposto ou contíguo a polígono de desmatamento, no mesmo ano da supressão ou no seguinte. */
  sobrepostoDesmatamento: Circunstancia;
}

export interface CasoIncendio {
  modulo: "incendio";
  schemaVersion: typeof VERSAO_ESQUEMA_INCENDIO;
  nota: typeof NOTA_INCENDIO;
  id: string;
  identificacao: { procedimento: string; poligono: string; versaoCalculo: string; observacoes: string };
  /** Município do caso, com o nome oficial do IBGE (versão 1.5.7). Só identifica. */
  municipio: string | null;
  /** Alternativa escolhida e motivação, preenchida pelo órgão de execução; só na ficha (versão 1.5.7). */
  alternativaEscolhida: string;
  datas: { fogo: DataISO | null; fonteFogo: string; acordo: DataISO | null; tipoT1: "acordo" | "ajuizamento"; fonteAcordo: string };
  /** Queima restrita a pastagem plantada ou palhada, sem atingir vegetação nativa. */
  queimaRestrita: Circunstancia;
  /** Mortandade expressiva de fauna silvestre constatada em campo. */
  mortandadeFauna: Circunstancia;
  nexo: { origem: OrigemIgnicao | null; fundamentacao: string; propagacao: string; deverDeAgir: string; provasPrevencao: string };
  estratos: EstratoIncendio[];
  recuperacao: {
    tecnica: string;
    /**
     * Versão 1.5.8: com "conducao", o custo de referência da recuperação é a área queimada × a condução da regeneração
     * natural da formação atingida, pela Portaria Ibama nº 118/2022 corrigida (NT 027/2026, seção 3.2). O orçamento
     * do caso prevalece. Vazio: o custo vem do orçamento ou da área de intervenção × custo por hectare.
     */
    referencia?: "conducao" | "";
    areaIntervencaoHa: number | null;
    custoPorHa: Parametro;
    orcamentoTotal: Parametro;
    emDinheiro: boolean;
    projetoAprovado: import("./apoio").ProjetoAprovado;
  };
  compensacao: CompensacaoModulo;
  clima: {
    preco: Parametro;
    cambio: Parametro;
    acrescimoDemaisGases: boolean;
    demaisGasesEmSeparado: boolean;
    demaisGasesTCO2e: Parametro;
    /** Remoções posteriores, registradas à parte e nunca abatidas da emissão. */
    remocoesTCO2: Parametro;
    /** Ganho de carbono adicional à rebrota espontânea, produzido por medida do termo, com parecer. */
    ganhoAdicional: { tCO2: number | null; medidaDoTermo: string; parecer: string };
  };
  combate: { houve: Circunstancia; itens: ItemCombate[] };
  /** dataRealizacao (versão 1.5.8): início dos juros do proveito; vazia, a data do fogo. */
  proveito: { estado: EstadoProveito; valor: Parametro; medida: string; prova: string; dataRealizacao?: string | null };
  danoMoral: DanoMoral & { poluicaoAtmosferica: Circunstancia };
  rito: RitoIncendio;
  /** Multa administrativa: só registro. */
  multaInformada: number | null;
  /** Reparação já paga pelo mesmo objeto em outra esfera: texto livre, conciliado na memória. */
  reparacaoOutraEsfera: string;
  /** Pagamentos ou execuções pelo mesmo objeto em outra esfera, abatidos na extensão demonstrada (NT 027/2026, seção 2.2). */
  deducoes: import("./apoio").DeducaoOutraEsfera[];
  /** Fonte dos orçamentos da recuperação e da compensação (NT 027/2026, seção 3.2; versão 1.5.14). */
  orcamentos: OrcamentosDoCaso;
  /**
   * Queima prescrita ou controlada autorizada (NT 027/2026, seção 1): não é ilícita pelos efeitos previstos;
   * só o dano excedente, não previsto ou causado por falha de execução ou de contenção, entra no cálculo.
   */
  queimaAutorizada: { resposta: Circunstancia; documento: string; excedente: string };
  /** Restauração ativa (plantio, semeadura, enriquecimento): cumpre em espécie, não reduz a medida do dano (NT 027/2026, seção 3.2). */
  restauracaoAtiva: RestauracaoAtiva;
  /** Câmbio do evento, correção pelo IPCA e juros pela taxa legal da parcela climática (NT 026/2026, seção 3.5). */
  atualizacao: AtualizacaoClima;
}

// ---------------------------------------------------------------------------
// Caso em branco e exemplo da nota
// ---------------------------------------------------------------------------

function par(valor: number | null = null, fonte = "", dataBase: string | null = null): Parametro {
  return { valor, fonte, dataBase, tabela: null };
}

export function estratoVazio(id: string): EstratoIncendio {
  return {
    id,
    nome: "",
    atributo: "",
    formacao: null,
    areaHa: null,
    sobrepostaHa: 0,
    d: null,
    esperaAnos: 0,
    T: null,
    r: null,
    intervalos: [],
    confianca: null,
    fonte: "",
    material: par(),
    unidadeMaterial: null,
    fatorCombustao: par(),
    fatorEmissao: par(),
  };
}

export function itemCombateVazio(id: string): ItemCombate {
  return { id, item: "", data: null, valor: null, quemSuportou: "", jaRessarcido: 0, tipo: "direto", metodoRateio: "", natureza: "combate", fonte: "" };
}

export function casoIncendioVazio(id: string): CasoIncendio {
  const c = circunstancia;
  return {
    modulo: "incendio",
    schemaVersion: VERSAO_ESQUEMA_INCENDIO,
    nota: NOTA_INCENDIO,
    id,
    identificacao: { procedimento: "", poligono: "", versaoCalculo: "1", observacoes: "" },
    municipio: null,
    alternativaEscolhida: "",
    datas: { fogo: null, fonteFogo: "", acordo: null, tipoT1: "acordo", fonteAcordo: "" },
    queimaRestrita: c("nao"),
    mortandadeFauna: c(),
    nexo: { origem: null, fundamentacao: "", propagacao: "", deverDeAgir: "", provasPrevencao: "" },
    estratos: [estratoVazio("e1")],
    recuperacao: { tecnica: "", referencia: "", areaIntervencaoHa: null, custoPorHa: par(), orcamentoTotal: par(), emDinheiro: false, projetoAprovado: projetoAprovadoVazio() },
    compensacao: compensacaoVazia(),
    clima: {
      preco: par(),
      cambio: par(),
      acrescimoDemaisGases: true,
      demaisGasesEmSeparado: false,
      demaisGasesTCO2e: par(),
      remocoesTCO2: par(),
      ganhoAdicional: { tCO2: null, medidaDoTermo: "", parecer: "" },
    },
    combate: { houve: c(), itens: [] },
    proveito: { estado: "nao_apurado", valor: par(), medida: "", prova: "" },
    danoMoral: {
      contribuicaoCausal: "",
      situacaoSocioeconomica: "",
      extensaoPerenidade: "",
      gravidadeCulpa: "",
      proveitoObtido: "",
      valorArbitrado: null,
      circunstancias: circunstanciasDmVazias(CIRCUNSTANCIAS_DM_INCENDIO), afastamento: afastamentoVazio(),
      dataBase: null,
      poluicaoAtmosferica: c(),
    },
    rito: {
      savanicaOuCampestre: c(),
      vereda: c(),
      mataGaleria: c(),
      ucProtecaoIntegral: c(),
      ucUsoSustentavel: c(),
      appCursoPrincipal: c(),
      outraApp: c(),
      reservaLegal: c(),
      fogoTresAnos: c(),
      rebrotaIndicada: c(),
      imagemDistingue: c(),
      gramineasExoticas: c(),
      areaCumulativaHa: null,
      fonteAreaCumulativa: "",
      sobrepostoDesmatamento: c(),
    },
    multaInformada: null,
    reparacaoOutraEsfera: "",
    deducoes: [],
    orcamentos: orcamentosVazios(),
    queimaAutorizada: { resposta: c("nao_apurado"), documento: "", excedente: "" },
    restauracaoAtiva: restauracaoAtivaVazia(),
    atualizacao: atualizacaoVazia(),
  };
}

const HIPOTETICO = "NT 027/2026, seção 6 e Quadro 3 (valor hipotético)";

/**
 * Exemplo da seção 6: incêndio em 10 ha de cerrado, perda inicial de 60%, regeneração por rebrota em
 * três anos, acordo três anos depois do fogo, retorno do atributo à referência; M = 20 t de matéria seca
 * por hectare; US$ 5,00 e câmbio de R$ 5,50. As datas são do aplicativo (a nota só diz "depois desse período").
 */
export function exemploIncendioNT027(): CasoIncendio {
  const caso = casoIncendioVazio("exemplo-nt027");
  const sim = (e: string): Circunstancia => circunstancia("sim", e);
  const nao = (e: string): Circunstancia => circunstancia("nao", e);
  caso.identificacao = {
    procedimento: "EXEMPLO NT 027 (hipotético)",
    poligono: "P-01",
    versaoCalculo: "1",
    observacoes: "Exemplo da seção 6 da NT 027/2026, com valores hipotéticos. As datas são do aplicativo: a nota diz só que o acordo é celebrado ao fim dos três anos de regeneração.",
  };
  caso.datas = { fogo: "2023-09-01", fonteFogo: "Data hipotética do aplicativo", acordo: "2026-09-01", tipoT1: "acordo", fonteAcordo: "Data hipotética do aplicativo" };
  caso.queimaRestrita = nao("A queima atingiu cerrado nativo (exemplo)");
  // 1.5.17: a nota não traz o nexo do exemplo. O dado é hipotético e identificado como tal, para mostrar um caso completo.
  caso.nexo = { ...caso.nexo, origem: "confirmada", fundamentacao: "Hipotético: ponto de ignição dentro do imóvel, em período de proibição do uso do fogo." };
  caso.mortandadeFauna = nao("Exemplo hipotético");
  caso.estratos = [
    {
      ...estratoVazio("e1"),
      nome: "Cerrado",
      atributo: "Serviços da vegetação (exemplo)",
      formacao: "savanica",
      areaHa: 10,
      sobrepostaHa: 0,
      d: 0.6,
      esperaAnos: 0,
      T: 3,
      r: 0,
      confianca: "media",
      fonte: HIPOTETICO,
      material: par(20, "NT 027/2026, Quadro 3: massa de material combustível de 20 t de matéria seca por hectare (hipotética)"),
      unidadeMaterial: "materia_seca",
    },
  ];
  caso.recuperacao = { tecnica: "Proteção contra novo fogo e monitoramento da rebrota, com aceiros e manejo do material combustível", referencia: "", areaIntervencaoHa: null, custoPorHa: par(), orcamentoTotal: par(), emDinheiro: false, projetoAprovado: projetoAprovadoVazio() };
  caso.compensacao = { ...compensacaoVazia(), forma: "especie", tecnica: "conducao", formacao: "savanica" };
  caso.clima.preco = par(5, "Protocolo do CNJ (Recomendação CNJ nº 145/2023, Anexo II): preço de referência; NT 027/2026, seção 3.5");
  caso.clima.cambio = par(5.5, "NT 027/2026, Quadro 3: câmbio hipotético de R$ 5,50, tomado na data-base do exemplo, sem correção nem juros", "2026-09-30");
  caso.atualizacao.mesBase = "2026-09";
  caso.clima.acrescimoDemaisGases = true;
  caso.combate.houve = circunstancia("nao_apurado", "");
  caso.proveito = { estado: "nao_apurado", valor: par(), medida: "", prova: "" };
  caso.rito = {
    ...caso.rito,
    savanicaOuCampestre: sim("Cerrado (exemplo)"),
    vereda: nao("Exemplo hipotético"),
    mataGaleria: nao("Exemplo hipotético"),
    ucProtecaoIntegral: nao("Exemplo hipotético"),
    ucUsoSustentavel: nao("Exemplo hipotético"),
    appCursoPrincipal: nao("Exemplo hipotético"),
    outraApp: nao("Exemplo hipotético"),
    reservaLegal: nao("Exemplo hipotético"),
    fogoTresAnos: nao("Exemplo hipotético"),
    rebrotaIndicada: sim("Regeneração por rebrota em três anos, segundo o diagnóstico (exemplo)"),
    imagemDistingue: sim("Exemplo hipotético"),
    gramineasExoticas: nao("Exemplo hipotético"),
    areaCumulativaHa: 10,
    fonteAreaCumulativa: "Exemplo hipotético",
    sobrepostoDesmatamento: nao("Sem conversão posterior do uso do solo (exemplo)"),
  };
  // O exemplo reproduz os números da nota, que corrige os custos da Portaria até setembro de 2026 (fator 1,201). Em caso novo, a correção vai ao último IPCA divulgado.
  caso.compensacao.correcao = { mesFinal: "2026-09", indiceFinal: 7695.82 };
  return caso;
}

/** Variação da seção 6: perda final de 20% (12 ha-ano; 2 ha equivalentes; cerca de 2,22 ha). */
export function exemploIncendioResidual(): CasoIncendio {
  const caso = exemploIncendioNT027();
  caso.identificacao.procedimento = "EXEMPLO NT 027, perda final de 20% (hipotético)";
  const e = caso.estratos[0];
  if (e) e.r = 0.2;
  return caso;
}

// ---------------------------------------------------------------------------
// Referências de triagem
// ---------------------------------------------------------------------------

function vazioP(p: Parametro): boolean {
  return p.valor === null;
}

/** Preenche o que estiver vazio com as tabelas: FC e FE pela formação, custo de 2018 pela técnica, preço mínimo. */
export function aplicarReferenciasIncendio(caso: CasoIncendio, tabelas: TabelasTriagem): CasoIncendio {
  const c = JSON.parse(JSON.stringify(caso)) as CasoIncendio;
  for (const e of c.estratos) {
    if (e.formacao) {
      const fc = parametroDaTabela(tabelas.fogo, `fc.${e.formacao}`);
      const fe = parametroDaTabela(tabelas.fogo, `fe.${e.formacao}`);
      if ((vazioP(e.fatorCombustao) || (e.fatorCombustao.tabela && e.fatorCombustao.tabela.item !== fc?.tabela?.item)) && fc) e.fatorCombustao = fc;
      if ((vazioP(e.fatorEmissao) || (e.fatorEmissao.tabela && e.fatorEmissao.tabela.item !== fe?.tabela?.item)) && fe) e.fatorEmissao = fe;
    }
  }
  {
    const ref = referenciaDaCompensacao(tabelas.custos as unknown as TabelaCustosIpca, c.compensacao);
    const atual = c.compensacao.custoPorHa.tabela;
    const outraReferencia = atual !== null && ref !== null && (atual.id !== ref.tabela?.id || atual.item !== ref.tabela?.item || atual.versao !== ref.tabela?.versao);
    if ((vazioP(c.compensacao.custoPorHa) || outraReferencia) && ref) c.compensacao.custoPorHa = ref;
  }
  // Recuperação por condução (versão 1.5.8): custo de referência da Portaria corrigida para a formação atingida, com
  // a mesma correção da compensação. Valor digitado à mão não é trocado.
  if (c.recuperacao.referencia === "conducao") {
    const formacoes = [...new Set(c.estratos.map((e) => e.formacao).filter((f): f is NonNullable<typeof f> => !!f))];
    const ref = formacoes.length === 1 ? custoPortariaCorrigido(tabelas.custos as unknown as TabelaCustosIpca, `conducao.${formacoes[0]}`, c.compensacao.correcao ?? null) : null;
    const atual = c.recuperacao.custoPorHa;
    if (vazioP(atual) || (atual.tabela !== null && ref && (atual.tabela.item !== ref.tabela?.item || atual.tabela.versao !== ref.tabela?.versao))) c.recuperacao.custoPorHa = ref ?? (atual.tabela ? par() : atual);
  }
  const preco = parametroDaTabela(tabelas.preco, "preco_minimo_usd");
  if (vazioP(c.clima.preco) && preco) c.clima.preco = preco;
  c.clima.preco = fontePrecoDoModulo(c.clima.preco, "NT 027/2026, seção 3.5");
  carregarAtualizacao(c, c.datas.fogo, tabelas.series, c.proveito.valor.dataBase, c.combate.itens.filter((i) => i.natureza === "combate").map((i) => ({ id: i.id, data: i.data })), c.proveito.dataRealizacao);
  return c;
}

// ---------------------------------------------------------------------------
// Resultado
// ---------------------------------------------------------------------------

export interface ResultadoEstrato {
  id: string;
  nome: string;
  areaEfetiva: number;
  /** Nulos enquanto faltar alguma entrada da trajetória. */
  passada: Numero | null;
  futura: Numero | null;
  interina: Numero | null;
  residualEquivalente: Numero | null;
  emissao: Numero | null;
  trajeto: Trajeto | null;
  /** Perda acumulada do estrato até τ anos depois do fogo, pela mesma trajetória (versão 1.5.9). */
  perdaAte?: (tau: number) => number;
}

export interface CenarioIncendio {
  id: "especie_clima_dinheiro" | "especie_ganho_adicional" | "tudo_dinheiro";
  titulo: string;
  descricao: string;
  fazer: Numero;
  climaDinheiro: Numero | null;
  dinheiro: Numero;
  esforco: Numero;
  /** Esforço total por hectare (área queimada (fora do desmatamento)), como no desmatamento. */
  esforcoPorHa: Numero | null;
  /** Dano moral coletivo somado ao desembolso e ao esforço (NT 027/2026: "Subtotal antes do dano moral coletivo"). */
  comDmc: CenarioComDmc;
  parcial: boolean;
  /** Correção e juros só sobre o que é pago em dinheiro (NT 027/2026, seção 3.5); fora dos totais. */
  atualizacao: NumerosAtualizacao | null;
  notas: string[];
  /** Por que esta forma coincide com outra, quando coincide (versão 1.5.15): vai à proposta no lugar de um motivo fixo. */
  motivoIgual?: string;
}

export interface CalculoIncendio {
  problemas: Aviso[];
  areaQueimada: number;
  areaEfetiva: number;
  anosAteAcordo: number | null;
  estratos: ResultadoEstrato[];
  perda: { passada: Numero; futura: Numero; interina: Numero; residualEquivalente: Numero } | null;
  compensacao: (AreasDaCompensacao & { custo: Numero | null }) | null;
  clima: { emissaoCO2: Numero; demaisGases: Numero | null; emissaoTotal: Numero; precoReaisPorT: Numero; valorIntegral: Numero; creditoAdicional: Numero | null; remocoes: Numero | null } | null;
  combate: { total: Numero | null; aceitos: ItemCombate[]; recusados: { item: ItemCombate; motivo: string }[] };
  parcelas: Parcela[];
  cenarios: CenarioIncendio[];
  rito: ResultadoRito;
  atribuicao: ResultadoAtribuicao;
  imputacao: { permitida: boolean; motivo: string };
  /** Pagamentos ou execuções pelo mesmo objeto em outra esfera, na extensão demonstrada (NT 027/2026, seção 2.2). */
  deducoes: ResultadoDeducoes;
  /** O que a restauração ativa cumpre em espécie (NT 027/2026, seção 3.2). */
  restauracao: ResultadoRestauracao;
}

const S = {
  perda: "NT 027/2026, seção 3.3",
  residuo: "NT 027/2026, seção 3.4",
  clima: "NT 027/2026, seção 3.5",
  combate: "NT 027/2026, seção 3.6",
  proveito: "NT 027/2026, seção 3.6",
  danoMoral: "NT 027/2026, seção 3.7",
  recuperacao: "NT 027/2026, seção 3.2",
  nexo: "NT 027/2026, seção 2.2",
  objeto: "NT 027/2026, seção 1",
  rito: "NT 027/2026, seção 5",
  multa: "NT 027/2026, seção 3.8",
};

function nomeEstrato(e: EstratoIncendio, i: number): string {
  return e.nome.trim() || `Estrato ${i + 1}`;
}

function soma(n: number[]): number {
  return n.reduce((a, b) => a + b, 0);
}

export function ritoIncendio(caso: CasoIncendio): ResultadoRito {
  const r = caso.rito;
  const area = respostaArea2000(caso);
  const crit = (id: string, pergunta: string, x: Circunstancia | { resposta: Resposta; evidencia: string }, seSim: 1 | 2 | 3, seNao: 1 | 2 | 3, diligencia: string): CriterioFaixa => ({
    id,
    pergunta,
    resposta: x.resposta,
    evidencia: x.evidencia,
    seSim,
    seNao,
    diligencia,
    fonte: S.rito,
  });
  return enquadrar(
    [
      crit("savanica", "A formação atingida é savânica ou campestre?", r.savanicaOuCampestre, 1, 2, "Confirmar a fitofisionomia atingida em imagem ou vistoria; o nome Cerrado não basta."),
      crit("vereda", "O fogo atingiu vereda?", r.vereda, 3, 1, "Verificar em imagem que distinga vereda e área úmida, ou em campo."),
      crit("galeria", "O fogo atingiu mata de galeria?", r.mataGaleria, 3, 1, "Verificar em imagem ou em campo."),
      crit("uc", "O fogo atingiu unidade de conservação de proteção integral?", r.ucProtecaoIntegral, 3, 1, "Cruzar a cicatriz com os limites das unidades de conservação."),
      crit("ucSustentavel", "O fogo atingiu unidade de conservação de uso sustentável?", { resposta: respostaUsoSustentavel(r.ucProtecaoIntegral, r.ucUsoSustentavel), evidencia: r.ucUsoSustentavel.evidencia }, 2, 1, "Cruzar a cicatriz com os limites das unidades de conservação e verificar o grupo de cada uma."),
      crit("app_principal", "O fogo atingiu área de preservação permanente de curso d’água principal da bacia?", r.appCursoPrincipal, 3, 1, "Cruzar a cicatriz com a hidrografia e as faixas de preservação permanente."),
      crit("area2000", "A vegetação nativa queimada soma 2.000 ha ou mais, isolada ou cumulativamente na mesma propriedade ou em área contígua?", area, 3, 1, "Informar a área queimada somada da mesma propriedade e das áreas contíguas."),
      crit("outra_app", "O fogo atingiu outra área de preservação permanente?", r.outraApp, 2, 1, "Cruzar a cicatriz com as áreas de preservação permanente do imóvel."),
      crit("rl", "O fogo atingiu reserva legal?", r.reservaLegal, 2, 1, "Cruzar a cicatriz com a reserva legal declarada no CAR."),
      crit("recorrente", "Houve fogo no mesmo lugar nos três anos anteriores?", r.fogoTresAnos, 2, 1, "Consultar a série de cicatrizes dos três anos anteriores."),
      crit("rebrota", "O diagnóstico indica rebrota?", r.rebrotaIndicada, 1, 2, "Registrar a indicação de rebrota no diagnóstico."),
      crit("imagem", "A imagem distingue com segurança a formação atingida de vereda e de área úmida?", r.imagemDistingue, 1, 2, "Obter imagem de resolução adequada ou vistoria."),
      crit("exoticas", "Há indício de invasão por gramíneas exóticas?", r.gramineasExoticas, 2, 1, "Verificar em campo a presença de gramíneas exóticas."),
    ],
    "Prevalece a faixa mais exigente cujo critério estiver presente; a falta de informação sobre circunstância capaz de mudar o enquadramento não equivale à sua ausência.",
    S.rito,
    r.ucSustentavelNova ? ["ucSustentavel"] : [],
  );
}

function respostaArea2000(caso: CasoIncendio): { resposta: Resposta; evidencia: string } {
  const somaEstratos = soma(caso.estratos.map((e) => e.areaHa ?? 0));
  const temTodas = caso.estratos.length > 0 && caso.estratos.every((e) => e.areaHa !== null);
  const cumul = caso.rito.areaCumulativaHa;
  if (temTodas && somaEstratos >= 2000) return { resposta: "sim", evidencia: `Soma dos estratos: ${hectares(somaEstratos)}.` };
  const q = caso.rito.area2000;
  if (q && q.resposta !== "nao_apurado") return { resposta: q.resposta, evidencia: [q.evidencia, cumul !== null ? `área somada registrada: ${hectares(cumul)}` : ""].filter((x) => x.trim()).join("; ") };
  if (cumul !== null) return { resposta: limiteTres(cumul, 2000, ">="), evidencia: `${hectares(cumul)}. ${caso.rito.fonteAreaCumulativa}`.trim() };
  return { resposta: "nao_apurado", evidencia: temTodas ? `Soma dos estratos do caso: ${hectares(somaEstratos)}; falta a área somada da mesma propriedade e das contíguas.` : "" };
}

export function atribuicaoIncendio(caso: CasoIncendio): ResultadoAtribuicao {
  const r = caso.rito;
  const area = respostaArea2000(caso);
  return sugerirAtribuicao(
    [
      {
        orgao: "regional",
        condicoes: [
          { descricao: "incêndio em unidade de conservação de proteção integral", resposta: r.ucProtecaoIntegral.resposta, diligencia: "Cruzar a cicatriz com os limites das unidades de conservação." },
          { descricao: "incêndio em área de preservação permanente de curso d’água principal da bacia", resposta: r.appCursoPrincipal.resposta, diligencia: "Cruzar a cicatriz com a hidrografia." },
          { descricao: "vegetação nativa igual ou superior a 2.000 ha, isolada ou cumulativamente na mesma propriedade ou em área contígua", resposta: area.resposta, diligencia: "Informar a área queimada somada da mesma propriedade e das contíguas." },
        ],
        fonte: "Resolução CPJ nº 003/2026, arts. 3º, XIV, e 7º; Portaria GAEMA nº 001/2026, art. 9º, II",
      },
      {
        orgao: "gaema",
        frente: "frente de desmatamentos",
        condicoes: [
          { descricao: "fogo sobreposto ou contíguo a polígono de desmatamento, no mesmo ano da supressão ou no seguinte", resposta: r.sobrepostoDesmatamento.resposta, diligencia: "Cruzar a cicatriz com os polígonos de desmatamento do ano e do anterior." },
        ],
        fonte: "Portaria GAEMA nº 001/2026, arts. 5º e 9º, I",
      },
    ],
    { regra: "Incêndios abaixo dos critérios regionais", fonte: "Resolução CPJ nº 003/2026, arts. 2º, parágrafo único, e 7º, §§ 1º e 2º" },
    [
      "O incêndio em vereda ou mata de galeria abaixo dos critérios regionais segue o protocolo completo sob condução da Promotoria local, com apoio técnico do CAOMA (NT 027/2026, seção 5).",
      "A área desmatada segue a conta da supressão, e a área queimada fora dela segue este roteiro (NT 027/2026, Quadro 2).",
      `O CAOMA presta apoio técnico (Sistema Contra Fogo, peças de informação técnica, relatório geoespacial) e não exerce atividade de órgão de execução (Portaria GAEMA nº 001/2026, art. 10; Resolução CPJ nº 003/2026, art. 4º, §§ 1º e 2º).`,
    ],
  );
}

export function calcularIncendio(caso: CasoIncendio): CalculoIncendio {
  const L = new Registro();
  const restrita = caso.queimaRestrita.resposta === "sim";
  if (caso.queimaRestrita.resposta === "nao_apurado") {
    L.aviso("evento", "queima.naoApurada", "Não se sabe se a queima ficou restrita a pastagem plantada ou palhada. Registre a resposta: ela decide se há perda de vegetação nativa e emissão a calcular.", S.objeto);
  }
  if (restrita) {
    L.info("evento", "queima.restrita", "Queima restrita a pastagem plantada ou palhada: não há perda interina de vegetação nativa, e a equação de emissão não se aplica. Seguem os custos de combate, o proveito provado e, se demonstrada poluição atmosférica relevante, o dano moral coletivo.", S.objeto);
  }

  // Datas
  let anosAteAcordo: number | null = null;
  if (!dataValida(caso.datas.fogo)) L.erro("evento", "data.fogo", "Informe a data do fogo.", S.perda);
  { const f = erroDataFutura(caso.atualizacao, caso.datas.fogo, "A data do fogo"); if (f) L.erro("evento", "data.futura", f, S.perda); }
  if (!dataValida(caso.datas.acordo)) L.erro("evento", "data.acordo", "Informe a data do acordo ou do ajuizamento.", S.perda);
  if (dataValida(caso.datas.fogo) && dataValida(caso.datas.acordo)) {
    anosAteAcordo = anosEntre(caso.datas.fogo, caso.datas.acordo);
    if (anosAteAcordo !== null && anosAteAcordo < 0) {
      L.erro("evento", "data.ordem", "A data do acordo é anterior à data do fogo.");
      anosAteAcordo = null;
    }
  }
  if (caso.mortandadeFauna.resposta === "sim") {
    L.aviso("evento", "fauna", "Mortandade expressiva de fauna silvestre: recebe avaliação própria, e o cálculo da vegetação não lhe dá quitação.", S.objeto);
  } else if (caso.mortandadeFauna.resposta === "nao_apurado") {
    L.info("evento", "fauna.naoApurada", "Não se sabe se houve mortandade expressiva de fauna. Pergunte ao parecer (quesito k do Anexo I).", "NT 027/2026, Anexo I");
  }

  // Nexo
  const nexoFundamentado = (caso.nexo.origem === "confirmada" || caso.nexo.origem === "provavel") && !vazio(caso.nexo.fundamentacao);
  if (caso.nexo.origem === null) L.aviso("nexo", "nexo.origem", "Registre a origem da ignição: confirmada, provável ou indeterminada.", S.nexo);
  if (caso.nexo.origem === "indeterminada") L.aviso("nexo", "nexo.indeterminado", "Origem indeterminada: a memória pode estimar a extensão do dano, sem imputá-lo. O documento que atribua responsabilidade só é emitido com o nexo fundamentado.", S.nexo);
  if ((caso.nexo.origem === "confirmada" || caso.nexo.origem === "provavel") && vazio(caso.nexo.fundamentacao)) {
    L.aviso("nexo", "nexo.fundamentacao", "Escreva a fundamentação técnica do nexo (ponto de ignição, propagação, dever de agir e a prova de cada elemento).", S.nexo);
  }
  const imputacao = nexoFundamentado
    ? { permitida: true, motivo: "Nexo registrado como " + (caso.nexo.origem === "confirmada" ? "confirmado" : "provável") + ", com fundamentação." }
    : { permitida: false, motivo: "O documento que atribua responsabilidade a alguém só é emitido com o nexo fundamentado (Lei nº 14.944/2024, art. 45, § 2º; NT 027/2026, seção 2.2)." };

  // Estratos
  const estratos: ResultadoEstrato[] = [];
  let areaQueimada = 0;
  let areaEfetiva = 0;
  caso.estratos.forEach((e, i) => {
    const nome = nomeEstrato(e, i);
    const passo = "estratos";
    if (e.areaHa === null || e.areaHa <= 0) {
      L.erro(passo, `estrato.${e.id}.area`, `${nome}: informe a área queimada.`, S.perda);
      return;
    }
    const sob = e.sobrepostaHa ?? 0;
    if (sob < 0 || sob > e.areaHa) {
      L.erro(passo, `estrato.${e.id}.sobreposta`, `${nome}: a área sobreposta a desmatamento não pode ser negativa nem maior que a área queimada.`, S.objeto);
      return;
    }
    const A = e.areaHa - sob;
    areaQueimada += e.areaHa;
    areaEfetiva += A;
    if (sob > 0) L.info(passo, `estrato.${e.id}.conciliacao`, `${nome}: ${hectares(sob)} sobrepostos a desmatamento seguem a conta da supressão e não geram segunda emissão; entram aqui ${hectares(A)} de área adicional.`, "NT 027/2026, seção 1 e Quadro 1");
    if (vazio(e.fonte)) L.aviso(passo, `estrato.${e.id}.fonte`, `${nome}: informe a fonte de d, D, T e r (parecer, com o grau de confiança).`, S.perda);
    if (e.confianca === null) L.aviso(passo, `estrato.${e.id}.confianca`, `${nome}: registre o grau de confiança das entradas.`, S.perda);
    if (vazio(e.atributo)) L.aviso(passo, `estrato.${e.id}.atributo`, `${nome}: diga qual atributo foi medido. Rebrota, retorno da cobertura e recuperação da composição não são sinônimos.`, S.perda);
    const d = e.d;
    const r = e.r;
    const te = e.esperaAnos ?? 0;
    const T = e.T;
    let ok = true;
    if (!restrita) {
      if (d === null) (L.erro(passo, `estrato.${e.id}.d`, `${nome}: informe a fração perdida logo após o fogo (d).`, S.perda), (ok = false));
      if (T === null) (L.erro(passo, `estrato.${e.id}.T`, `${nome}: informe o horizonte de regeneração (T).`, S.perda), (ok = false));
      if (r === null) (L.erro(passo, `estrato.${e.id}.r`, `${nome}: informe a fração que restará ao fim do horizonte (r). Zero só se o diagnóstico confirmar o retorno do atributo à referência.`, S.residuo), (ok = false));
      if (d !== null && (d < 0 || d > 1)) (L.erro(passo, `estrato.${e.id}.dfaixa`, `${nome}: d deve ficar entre 0% e 100%.`), (ok = false));
      if (r !== null && d !== null && (r < 0 || r > d)) (L.erro(passo, `estrato.${e.id}.rfaixa`, `${nome}: r deve ficar entre 0% e o valor de d.`), (ok = false));
      if (T === 0 && d !== null && r !== null && d > r) (L.erro(passo, `estrato.${e.id}.Tzero`, `${nome}: horizonte de regeneração (T) de zero ano com perda a recuperar (d maior que r). Informe T maior que zero ou corrija d e r.`, S.perda), (ok = false));
      if (te < 0 || (T !== null && T < 0)) (L.erro(passo, `estrato.${e.id}.prazos`, `${nome}: prazos não podem ser negativos.`), (ok = false));
      if (te > LIMITE_DIGITACAO_ANOS || (T ?? 0) > LIMITE_DIGITACAO_ANOS) (L.erro(passo, `estrato.${e.id}.prazoDigitado`, textoPrazoDigitado(nome), S.perda), (ok = false));
      if (r === 0) L.info(passo, `estrato.${e.id}.r0`, `${nome}: dano residual nulo só quando o diagnóstico confirma o retorno do atributo à referência; no incêndio severo ou recorrente, precisa ser demonstrado.`, S.residuo);
    }
    // Fogos sucessivos ou trajetória não linear (NT 027/2026, seção 3.3): intervalos do fogo ao início da recuperação linear.
    let ints: { anos: number; deficitMedio: number }[] | null = null;
    if (!restrita && (e.intervalos ?? []).length > 0) {
      const lidos: { anos: number; deficitMedio: number }[] = [];
      let okI = true;
      e.intervalos.forEach((iv, k) => {
        if (iv.anos === null || iv.anos <= 0 || iv.deficitMedio === null || iv.deficitMedio < 0 || iv.deficitMedio > 1) {
          L.erro(passo, `estrato.${e.id}.intervalo.${k}`, `${nome}, intervalo ${k + 1}: informe a duração (maior que zero) e o déficit médio, de 0% a 100%.`, S.perda);
          okI = false;
        } else lidos.push({ anos: iv.anos, deficitMedio: iv.deficitMedio });
        if (vazio(iv.fonte)) L.aviso(passo, `estrato.${e.id}.intervalo.${k}.fonte`, `${nome}, intervalo ${k + 1}: informe a fonte (imagens datadas, vistoria).`, S.perda);
      });
      const somaI = lidos.reduce((t, x) => t + x.anos, 0);
      if (okI && Math.abs(somaI - te) > 1e-6) {
        L.erro(passo, `estrato.${e.id}.intervalos.soma`, `${nome}: os intervalos somam ${numCurto(somaI, 2)} anos e devem somar D (${numCurto(te, 2)} anos), do fogo ao início da recuperação linear.`, S.perda);
        okI = false;
      }
      if (okI) ints = lidos;
      else ok = false;
    }
    const resultado: ResultadoEstrato = { id: e.id, nome, areaEfetiva: A, passada: null, futura: null, interina: null, residualEquivalente: null, emissao: null, trajeto: null };
    if (!restrita && ok && d !== null && r !== null && T !== null) {
      const traj: Trajeto = { area: A, d, r, espera: te, T };
      const total = ints ? A * ints.reduce((t, x) => t + x.deficitMedio * x.anos, 0) + (A * (d + r) * T) / 2 : perdaInterina(traj);
      const passadaV = anosAteAcordo === null ? null : ints ? perdaAteComIntervalos(A, ints, d, r, T, anosAteAcordo) : perdaAte(traj, anosAteAcordo);
      const entradas = [
        ent("A (área efetiva do estrato)", hectares(A), e.fonte),
        ent("d", porcento(d, 1), e.fonte),
        ent("D", `${numCurto(te, 2)} anos`, e.fonte),
        ent("T", `${numCurto(T, 2)} anos`, e.fonte),
        ent("r", porcento(r, 1), e.fonte),
      ];
      const conta = ints
        ? `${num(A, 2)} × (${ints.map((x) => `${numCurto(x.deficitMedio, 4)} × ${numCurto(x.anos, 2)}`).join(" + ")}) + ${num(A, 2)} × (${numCurto(d, 4)} + ${numCurto(r, 4)}) ÷ 2 × ${numCurto(T, 2)} = ${num(total, 2)} ha-ano`
        : `${num(A, 2)} × ${numCurto(d, 4)} × ${numCurto(te, 2)} + ${num(A, 2)} × (${numCurto(d, 4)} + ${numCurto(r, 4)}) ÷ 2 × ${numCurto(T, 2)} = ${num(total, 2)} ha-ano`;
      resultado.trajeto = traj;
      resultado.perdaAte = (tau: number) => (ints ? perdaAteComIntervalos(A, ints, d, r, T, tau) : perdaAte(traj, tau));
      resultado.interina = numero(
        `pi.${e.id}`,
        `Perda interina, ${nome}`,
        total,
        "ha-ano",
        ints ? "PI = A × Σ (déficit médio × duração) dos intervalos + A × (d + r) ÷ 2 × T" : "PI = A × d × D + A × (d + r) ÷ 2 × T",
        conta,
        ints ? [...entradas, ...e.intervalos.map((iv, k) => ent(`Intervalo ${k + 1}`, `${porcento(iv.deficitMedio ?? 0, 1)} por ${numCurto(iv.anos ?? 0, 2)} anos`, iv.fonte))] : entradas,
        S.perda,
        ints ? "Trajetória não linear ou fogos sucessivos: cálculo por intervalos (NT 027/2026, seção 3.3)." : undefined,
      );
      if (passadaV !== null) {
        resultado.passada = numero(
          `pi.${e.id}.passada`,
          `Parte anterior ao acordo, ${nome}`,
          passadaV,
          "ha-ano",
          "Perda acumulada do fogo até a data do acordo, pela mesma trajetória",
          `até ${numCurto(anosAteAcordo as number, 2)} anos depois do fogo: ${num(passadaV, 2)} ha-ano`,
          [...entradas, ent("anos do fogo ao acordo", numCurto(anosAteAcordo as number, 3), caso.datas.fonteAcordo)],
          S.perda,
          "A parte passada é definitiva; a futura é projetada e revisável nos marcos, sem aplicar a perda inicial duas vezes.",
        );
        resultado.futura = numero(`pi.${e.id}.futura`, `Parte posterior ao acordo, ${nome}`, total - passadaV, "ha-ano", "PI − parte anterior ao acordo", `${num(total, 2)} − ${num(passadaV, 2)} = ${num(total - passadaV, 2)} ha-ano`, entradas, S.perda);
      }
      resultado.residualEquivalente = numero(`res.${e.id}`, `Dano residual, ${nome}`, A * r, "ha", "A × r (hectares equivalentes de perda permanente)", `${num(A, 2)} × ${numCurto(r, 4)} = ${num(A * r, 2)} ha equivalentes`, entradas, S.residuo);
    }

    // Emissão do estrato
    if (!restrita) {
      const M = e.material.valor;
      const FC = e.fatorCombustao.valor;
      const FE = e.fatorEmissao.valor;
      const passoC = "clima";
      if (e.unidadeMaterial === "carbono") {
        L.erro(passoC, `estrato.${e.id}.unidade`, `${nome}: o material combustível foi informado em carbono. A equação pede matéria seca: o parecer identifica o reservatório, justifica a conversão e demonstra a compatibilidade das unidades (o erro altera o resultado em cerca de duas vezes).`, S.clima);
      } else if (M === null || FC === null || FE === null) {
        L.erro(passoC, `estrato.${e.id}.fogo`, `${nome}: informe M (matéria seca por hectare), FC e FE.`, S.clima);
      } else {
        if (e.unidadeMaterial === null) L.aviso(passoC, `estrato.${e.id}.unidadeM`, `${nome}: confirme que M está em toneladas de matéria seca por hectare.`, S.clima);
        if (vazio(e.material.fonte)) L.aviso(passoC, `estrato.${e.id}.fonteM`, `${nome}: informe a fonte de M (inventário local, ou estoque acima do solo da calculadora do IPAM convertido em matéria seca pelo fator declarado).`, S.clima);
        const E = A * M * FC * FE * GRAMAS_POR_QUILO_PARA_TONELADA;
        resultado.emissao = numero(
          `e.${e.id}`,
          `Emissão de CO₂, ${nome}`,
          E,
          "tCO2",
          "E = A × M × FC × FE ÷ 1.000",
          `${num(A, 2)} × ${numCurto(M, 3)} × ${numCurto(FC, 3)} × ${numCurto(FE, 1)} ÷ 1.000 = ${num(E, 2)} tCO₂`,
          [ent("A (área efetiva)", hectares(A), e.fonte), entP("M (t de matéria seca/ha)", e.material, numCurto(M, 3)), entP("FC", e.fatorCombustao, numCurto(FC, 3)), entP("FE (g/kg)", e.fatorEmissao, numCurto(FE, 1))],
          S.clima,
        );
      }
    }
    estratos.push(resultado);
  });
  if (caso.estratos.length === 0) L.erro("estratos", "estratos.vazio", "Inclua ao menos um estrato da área queimada.", S.perda);
  if (caso.estratos.length > 1) {
    const atributos = new Set(caso.estratos.map((e) => e.atributo.trim()));
    if (atributos.size > 1) L.aviso("estratos", "atributos", "Há estratos com atributos diferentes. A soma das perdas pressupõe a mesma regra de agregação: declare-a na memória.", S.perda);
  }

  const completos = estratos.filter((e) => e.interina !== null && e.passada !== null && e.futura !== null && e.residualEquivalente !== null) as (ResultadoEstrato & { interina: Numero; passada: Numero; futura: Numero; residualEquivalente: Numero })[];
  const todosOsEstratos = !restrita && completos.length === caso.estratos.length && caso.estratos.length > 0;

  // Perda total e compensação
  let perda: CalculoIncendio["perda"] = null;
  let compensacao: CalculoIncendio["compensacao"] = null;
  // 1.5.9: perda passada para os juros por parcela anual da compensação paga em dinheiro (regra da própria nota do módulo).
  let basePassada: BasePerdaPassada | null = null;
  if (todosOsEstratos) {
    const tot = soma(completos.map((e) => e.interina.valor));
    const pas = soma(completos.map((e) => e.passada.valor));
    const fut = soma(completos.map((e) => e.futura.valor));
    const res = soma(completos.map((e) => e.residualEquivalente.valor));
    if (anosAteAcordo !== null) basePassada = { P: pas, PI: tot, R: res, ta: anosAteAcordo, cum: (tau: number) => completos.reduce((s, e) => s + (e.perdaAte ? e.perdaAte(tau) : 0), 0) };
    const lista = completos.map((e) => `${e.nome}: ${num(e.interina.valor, 2)}`).join("; ");
    perda = {
      interina: numero("pi", "Perda interina", tot, "ha-ano", "Soma da perda interina dos estratos", `${lista} = ${num(tot, 2)} ha-ano`, completos.map((e) => ent(e.nome, haAno(e.interina.valor, 2), FONTE_RESULTADO)), S.perda),
      passada: numero("pi.passada", "Perda anterior ao acordo (definitiva)", pas, "ha-ano", "Soma das partes anteriores ao acordo", `${num(pas, 2)} ha-ano`, completos.map((e) => ent(e.nome, haAno(e.passada.valor, 2), FONTE_RESULTADO)), S.perda),
      futura: numero("pi.futura", "Perda posterior ao acordo (projetada, revisável)", fut, "ha-ano", "Soma das partes posteriores ao acordo", `${num(fut, 2)} ha-ano`, completos.map((e) => ent(e.nome, haAno(e.futura.valor, 2), FONTE_RESULTADO)), S.perda),
      residualEquivalente: numero("res", "Dano residual", res, "ha", "Soma de A × r dos estratos", `${num(res, 2)} ha equivalentes`, completos.map((e) => ent(e.nome, `${num(e.residualEquivalente.valor, 2)} ha`, FONTE_RESULTADO)), S.residuo),
    };
    const perdaP = somarPerdas(completos.map((e) => ({ perda: ponderarPerda({ acumulada: e.perdaAte as (x: number) => number, ta: anosAteAcordo as number, fim: (e.trajeto as Trajeto).espera + (e.trajeto as Trajeto).T, residual: e.residualEquivalente.valor }) })));
    const areas = dimensionarCompensacao({ PI: tot, residuo: res, perda: perdaP, permanencia: caso.compensacao.permanencia, secaoPerda: S.perda, secaoResiduo: S.residuo });
    if (basePassada && areas.ponderada) basePassada = { ...(basePassada as BasePerdaPassada), ponderada: { Pc: perdaP.Pc, P0: perdaP.P0, F: perdaP.F, R: perdaP.R } };
    if (!areas.ponderada && res > 0) L.aviso("recuperar", "residuo.semPermanencia", avisoResidualSemPermanencia(areas.areaResiduo.valor, S.residuo), S.residuo);
    conferirCorrecao(L, "recuperar", S.recuperacao, caso.compensacao.correcao);
    const custo = custoDaCompensacao(L, "recuperar", S.recuperacao, areas.areaTotal.valor, caso.compensacao, { fonte: caso.orcamentos.compensacao, ctx: ORCAMENTO_INCENDIO });
    compensacao = { ...areas, custo };
  }

  // Recuperação (obrigação de fazer)
  let recuperacaoValor: Numero | null = null;
  {
    const orc = caso.recuperacao.orcamentoTotal;
    const conducao = caso.recuperacao.referencia === "conducao";
    const area = caso.recuperacao.areaIntervencaoHa ?? (conducao && areaEfetiva > 0 ? areaEfetiva : null);
    const cph = caso.recuperacao.custoPorHa;
    if (conducao && cph.valor === null) L.erro("recuperar", "rec.conducao", "Condução da regeneração natural: informe a formação atingida de cada estrato (uma só formação) para usar a referência da Portaria Ibama nº 118/2022, corrigida pelo IPCA, ou informe o orçamento do caso.", S.recuperacao);
    if (vazio(caso.recuperacao.tecnica)) L.aviso("recuperar", "rec.tecnica", "Descreva a técnica de recuperação indicada pelo diagnóstico (proteção e regeneração natural, condução ou intervenção ativa).", S.recuperacao);
    if (caso.recuperacao.emDinheiro) L.erro("recuperar", "recuperacao.dinheiro", ERRO_RECUPERACAO_DINHEIRO);
    const proj = caso.recuperacao.projetoAprovado;
    if (proj?.existe === "sim" && !usaProjetoAprovado(proj)) L.erro("recuperar", "projeto.orcamento", "Há projeto de recuperação aprovado: informe o orçamento total do projeto, com a fonte (NT 027/2026, seção 3.2).", S.recuperacao);
    {
      const o = caso.orcamentos.recuperacao;
      const efetivo = o.fonte === "projeto_aprovado" && o.prazoAnos === null ? { ...o, prazoAnos: proj?.prazoAnos ?? null } : o;
      for (const m of faltasDoOrcamento(efetivo, "Recuperação", orc.valor !== null ? orc : cph, usaProjetoAprovado(proj), ORCAMENTO_INCENDIO)) L.erro("recuperar", "orcamento.recuperacao", m, S.recuperacao);
    }
    if (usaProjetoAprovado(proj)) {
      recuperacaoValor = numero("rec", "Recuperação: projeto de recuperação aprovado", proj.orcamento.valor, "R$", "orçamento do projeto aprovado pelo órgão ambiental", `processo ${proj.processo || "não informado"}, ${proj.orgao || "órgão não informado"}${proj.prazoAnos !== null ? `, prazo de ${numCurto(proj.prazoAnos, 2)} anos` : ""}: ${reais(proj.orcamento.valor)}`, [entP("Orçamento do projeto aprovado", proj.orcamento, reais(proj.orcamento.valor))], "NT 027/2026, seção 3.2", "O compromisso manda cumprir o projeto aprovado; o orçamento dele substitui o custo de referência, e os indicadores dele são os marcos de verificação.");
    } else if (orc.valor !== null) {
      recuperacaoValor = numero("rec", "Recuperação da área queimada (obrigação de fazer)", orc.valor, "R$", "Orçamento do caso", reais(orc.valor), [entP("Orçamento", orc, reais(orc.valor))], S.recuperacao, "O orçamento do caso prevalece sobre as referências.");
    } else if (area !== null && cph.valor !== null) {
      const v = area * cph.valor;
      const porConducao = conducao && caso.recuperacao.areaIntervencaoHa === null;
      recuperacaoValor = numero(
        "rec",
        "Recuperação da área queimada (obrigação de fazer)",
        v,
        "R$",
        porConducao ? "Área queimada × custo de condução da regeneração natural (custo de referência)" : "Área que precisa de intervenção × custo por hectare",
        `${num(area, 2)} ha × ${reais(cph.valor)} = ${reais(v)}`,
        [ent(porConducao ? "Área queimada (fora do desmatamento)" : "Área que precisa de intervenção", hectares(area), porConducao ? "soma das áreas dos estratos, no quadro \"Estratos\"" : cph.fonte), entP("Custo por hectare", cph, reais(cph.valor))],
        S.recuperacao,
        porConducao ? "Custo de referência da proteção e da condução da regeneração natural; o orçamento do caso prevalece sobre as referências (NT 027/2026, seção 3.2)." : undefined,
      );
    }
  }

  if (restrita && recuperacaoValor && recuperacaoValor.valor > 0) L.aviso("recuperar", "queima.recuperacao", `A queima ficou restrita a pastagem plantada ou palhada, e o caso traz ${reais(recuperacaoValor.valor)} de recuperação. Esse custo precisa de fundamento próprio no parecer: que dano a medida repara e em que área. Sem o fundamento, retire o valor.`, S.objeto);
  if (caso.rito.vereda.resposta === "sim" && caso.estratos.length > 0 && !caso.estratos.some((e) => /vereda|brejo|buriti|[úu]mid/i.test(e.nome))) L.aviso("estratos", "estrato.vereda", "O caso registra vereda atingida, e nenhum estrato a identifica. Separe a área de vereda em estrato próprio: a perda e a recuperação dela diferem das do cerrado.", S.rito);

  // Clima
  let clima: CalculoIncendio["clima"] = null;
  const emissoes = estratos.filter((e) => e.emissao !== null);
  const todasEmissoes = !restrita && caso.estratos.length > 0 && emissoes.length === caso.estratos.length;
  if (!restrita) {
    if (caso.clima.acrescimoDemaisGases && caso.clima.demaisGasesEmSeparado) {
      L.erro("clima", "gases.duplo", "Os demais gases já foram estimados em separado: o acréscimo de 6% fica bloqueado, para não somar duas vezes.", S.clima);
    }
    const preco = caso.clima.preco.valor;
    const cambio = caso.clima.cambio.valor;
    if (preco === null) L.erro("clima", "clima.preco", "Informe o preço por tonelada (referência do Protocolo do CNJ: US$ 5,00 por tCO₂e).", S.clima);
    else if (preco < 5) L.erro("clima", "clima.precoMinimo", "Preço abaixo da referência de US$ 5,00 por tCO₂e do Protocolo do CNJ. Use a referência ou outro maior, com motivação técnica.", S.clima);
    else if (preco > 5 && vazio(caso.clima.preco.fonte)) L.aviso("clima", "clima.precoMotivacao", "Preço acima da referência: informe a motivação técnica.", S.clima);
    const ptaxFalta = pendenciaPtax(caso.atualizacao, caso.clima.cambio, caso.datas.fogo);
    if (ptaxFalta) L.erro("clima", "clima.cambio", ptaxFalta, S.clima);
    else if (cambio === null) L.erro("clima", "clima.cambio", "Informe a data do fogo para a calculadora buscar a cotação do dólar (PTAX) do dia, ou informe o câmbio com a data e a fonte.", S.clima);
    else if (!caso.clima.cambio.tabela && vazio(caso.clima.cambio.fonte)) L.erro("clima", "clima.cambioFonte", "Informe a fonte do câmbio informado à mão.", S.clima);
    else if (caso.clima.cambio.dataBase === null) L.aviso("clima", "clima.cambioData", "Informe a data-base do câmbio.", S.clima);
    { const a = pendenciaSeries(caso.atualizacao); if (a) L.erro("clima", "atualizacao.dataBase", a, S.clima); }
    if (todasEmissoes && preco !== null && cambio !== null && !(caso.clima.acrescimoDemaisGases && caso.clima.demaisGasesEmSeparado)) {
      const E = soma(emissoes.map((e) => (e.emissao as Numero).valor));
      const emissaoCO2 = numero("e", "Emissão de CO₂", E, "tCO2", "Soma das emissões dos estratos", emissoes.map((e) => `${e.nome}: ${num((e.emissao as Numero).valor, 2)}`).join("; ") + ` = ${num(E, 2)} tCO₂`, emissoes.map((e) => ent(e.nome, `${num((e.emissao as Numero).valor, 2)} tCO₂`, FONTE_RESULTADO)), S.clima);
      let demais: Numero | null = null;
      if (caso.clima.demaisGasesEmSeparado) {
        const g = caso.clima.demaisGasesTCO2e;
        if (g.valor === null) L.erro("clima", "gases.separado", "Informe a estimativa em separado dos demais gases (tCO₂e), com a fonte.", S.clima);
        else demais = numero("e.demais", "Demais gases (estimativa em separado)", g.valor, "tCO2e", "Estimativa própria do parecer", `${num(g.valor, 2)} tCO₂e`, [entP("Demais gases", g, `${num(g.valor, 2)} tCO₂e`)], S.clima);
      } else if (caso.clima.acrescimoDemaisGases) {
        demais = numero("e.demais", "Demais gases (acréscimo de 6%)", E * ACRESCIMO_DEMAIS_GASES, "tCO2e", "E × 6%", `${num(E, 2)} × 0,06 = ${num(E * ACRESCIMO_DEMAIS_GASES, 2)} tCO₂e`, [ent("E", `${num(E, 2)} tCO₂`, FONTE_RESULTADO), ent("Acréscimo sugerido pelo Protocolo", "6%", "Protocolo do CNJ; NT 027/2026, seção 3.5")], S.clima);
      }
      const total = E + (demais?.valor ?? 0);
      const pReais = preco * cambio;
      const precoReaisPorT = numero("clima.preco", "Preço em reais por tonelada", pReais, "R$/t", "Preço (US$) × câmbio", `US$ ${num(preco, 2)} × ${reaisCentavos(cambio)} = ${reaisCentavos(pReais)}`, [entP("Preço", caso.clima.preco, `US$ ${num(preco, 2)}`), entS("Câmbio", caso.clima.cambio, reaisCentavos(cambio))], S.clima);
      const unidade = demais ? "tCO2e" : "tCO2";
      const emissaoTotal = numero("e.total", demais ? "Emissão em CO₂ equivalente" : "Emissão de CO₂", total, unidade, demais ? "E + demais gases" : "E", demais ? `${num(E, 2)} + ${num(demais.valor, 2)} = ${num(total, 2)} tCO₂e` : `${num(E, 2)} tCO₂`, [], S.clima);
      const valorIntegral = numero("clima.valor", "Dano climático (emissão integral)", total * pReais, "R$", "Emissão × preço em reais", `${num(total, 2)} × ${reaisCentavos(pReais)} = ${reais(total * pReais)}`, [ent("Emissão", `${num(total, 2)}`, FONTE_RESULTADO), ent("Preço em reais", reaisCentavos(pReais), "preço (US$) × câmbio", caso.clima.cambio.dataBase)], S.clima, "A rebrota espontânea não gera crédito: integra o cenário de referência, porque ocorreria sem o acordo.");
      let remocoes: Numero | null = null;
      if (caso.clima.remocoesTCO2.valor !== null) {
        remocoes = numero("remocoes", "Remoções posteriores (registro à parte)", caso.clima.remocoesTCO2.valor, "tCO2", "Registro do parecer", `${num(caso.clima.remocoesTCO2.valor, 2)} tCO₂`, [entP("Remoções", caso.clima.remocoesTCO2, num(caso.clima.remocoesTCO2.valor, 2))], S.clima, "Registradas à parte; não se abatem da emissão.");
      }
      let creditoAdicional: Numero | null = null;
      const g = caso.clima.ganhoAdicional;
      if (g.tCO2 !== null && g.tCO2 > 0) {
        if (vazio(g.parecer) || vazio(g.medidaDoTermo)) {
          L.aviso("clima", "ganho.parecer", "O ganho de carbono adicional só cumpre parte do CO₂ com parecer técnico que o demonstre e com a medida do próprio termo que o produz (restauração ativa, controle de gramíneas exóticas, enriquecimento).", S.clima);
        } else {
          const cred = Math.min(g.tCO2, E);
          creditoAdicional = numero("clima.adicional", "Ganho adicional previsto, limitado ao CO₂", cred, "tCO2", "mín(ganho adicional, E)", `mín(${num(g.tCO2, 2)}; ${num(E, 2)}) = ${num(cred, 2)} tCO₂`, [ent("Ganho adicional previsto", `${num(g.tCO2, 2)} tCO₂`, g.parecer), ent("Medida do termo", g.medidaDoTermo, g.parecer)], S.clima, "Projeção: só a medição nos marcos confirma; exige permanência, garantia do saldo desde a assinatura e ausência de dupla imputação. Não alcança os demais gases.");
          if (g.tCO2 > E) L.aviso("clima", "ganho.maior", "O ganho adicional informado é maior que a emissão de CO₂; o crédito fica limitado ao CO₂.", S.clima);
        }
      }
      clima = { emissaoCO2, demaisGases: demais, emissaoTotal, precoReaisPorT, valorIntegral, creditoAdicional, remocoes };
    }
  }

  // Custos de combate
  const aceitos: ItemCombate[] = [];
  const recusados: { item: ItemCombate; motivo: string }[] = [];
  for (const it of caso.combate.itens) {
    if (it.natureza === "prejuizo_terceiro") {
      recusados.push({ item: it, motivo: "Prejuízo de lavoura, cerca ou rebanho permanece com o prejudicado e fica fora deste método." });
      continue;
    }
    if (it.valor === null || it.valor < 0) {
      recusados.push({ item: it, motivo: "Sem valor comprovado." });
      continue;
    }
    if (vazio(it.fonte)) {
      recusados.push({ item: it, motivo: "Sem comprovação (fonte) do gasto." });
      continue;
    }
    if (it.tipo === "rateio" && vazio(it.metodoRateio)) {
      recusados.push({ item: it, motivo: "Rateio sem método declarado." });
      continue;
    }
    if (vazio(it.quemSuportou)) L.aviso("combate", `combate.${it.id}.quem`, `Combate, “${it.item || "item"}”: indique quem suportou o gasto, para saber a quem devolvê-lo.`, S.combate);
    aceitos.push(it);
  }
  if (recusados.length > 0) L.aviso("combate", "combate.recusados", `${recusados.length} item(ns) de combate não entram na soma. Veja o motivo de cada um.`, S.combate);
  let combateTotal: Numero | null = null;
  if (aceitos.length > 0) {
    const liquido = (i: ItemCombate): number => Math.max((i.valor ?? 0) - (i.jaRessarcido ?? 0), 0);
    const v = soma(aceitos.map(liquido));
    combateTotal = numero("combate", "Custos de combate comprovados, menos o já ressarcido", v, "R$", "Σ (valor − já ressarcido)", aceitos.map((i) => `${i.item || "item"}: ${reais(liquido(i))}`).join("; ") + ` = ${reais(v)}`, aceitos.map((i) => ent(i.item || "item", `${reais(i.valor ?? 0)} − ${reais(i.jaRessarcido ?? 0)}`, i.fonte, i.data)), S.combate, "Só o gasto comprovado para debelar o fogo. Diretos e rateados aparecem separados na memória.");
  }

  // Parcelas
  const parcelas: Parcela[] = [];
  const P = (p: Omit<Parcela, "fisico"> & { fisico?: Numero[] }): void => void parcelas.push({ fisico: [], ...p });
  P({
    id: "recuperacao",
    nome: "Recuperação da área queimada",
    estado: recuperacaoValor ? "quantificada" : "pendente_prova",
    valor: recuperacaoValor,
    natureza: "fazer",
    motivo: recuperacaoValor ? "Obrigação de fazer; o valor dimensiona a execução e a garantia." : "Sem orçamento ou sem área de intervenção e custo por hectare.",
    diligencia: recuperacaoValor ? "" : "Juntar o orçamento do caso ou informar a área que precisa de intervenção e o custo por hectare.",
    secao: S.recuperacao,
  });
  if (restrita) {
    P({ id: "compensacao", nome: "Compensação da perda interina e do residual", estado: "nao_aplicavel", valor: null, natureza: "dinheiro", motivo: "Queima restrita a pastagem plantada ou palhada: sem perda de vegetação nativa.", diligencia: "", secao: S.objeto });
    P({ id: "clima", nome: "Dano climático", estado: "nao_aplicavel", valor: null, natureza: "dinheiro", motivo: "A equação de emissão, formulada para vegetação, não se aplica à pastagem plantada ou à palhada.", diligencia: "", secao: S.objeto });
  } else {
    P({
      id: "compensacao",
      nome: "Compensação da perda interina e do residual",
      estado: compensacao?.custo ? "quantificada" : "pendente_prova",
      valor: compensacao?.custo ?? null,
      fisico: perda && compensacao ? [perda.interina, perda.residualEquivalente, compensacao.areaTotal] : [],
      natureza: caso.compensacao.forma === "especie" ? "fazer" : "dinheiro",
      motivo: compensacao?.custo ? (caso.compensacao.forma === "especie" ? "Em espécie: obrigação de fazer." : "Paga em dinheiro pelo custo do projeto.") : "Faltam entradas da trajetória ou do custo do projeto.",
      diligencia: compensacao?.custo ? "" : "Completar d, D, T e r de cada estrato e o custo por hectare do projeto.",
      secao: S.perda,
    });
    P({
      id: "clima",
      nome: "Dano climático",
      estado: clima ? "quantificada" : "pendente_prova",
      valor: clima?.valorIntegral ?? null,
      fisico: clima ? [clima.emissaoCO2, ...(clima.demaisGases ? [clima.demaisGases] : [])] : [],
      natureza: "dinheiro",
      motivo: clima ? "Emissão integral ao preço de referência." : "Faltam M, FC, FE, o preço ou o câmbio.",
      diligencia: clima ? "" : "Completar as entradas da equação de emissão (quesito h do Anexo I).",
      secao: S.clima,
    });
  }
  const houve = caso.combate.houve;
  P({
    id: "combate",
    nome: "Custos de combate",
    estado: combateTotal ? "quantificada" : houve.resposta === "nao" ? (vazio(houve.evidencia) ? "pendente_prova" : "sem_indicio") : "pendente_prova",
    valor: combateTotal,
    natureza: "dinheiro",
    motivo: combateTotal ? "Gasto comprovado para debelar o fogo." : houve.resposta === "nao" ? (vazio(houve.evidencia) ? "Informado que não houve gasto de combate, sem a fonte." : `Sem indício de gasto de combate (${houve.evidencia}). Fica fora da conta, sem quitação.`) : houve.resposta === "sim" ? "Há gasto informado, mas nenhum item comprovado." : "Sem comprovação de quem suportou o custo.",
    diligencia: combateTotal || (houve.resposta === "nao" && !vazio(houve.evidencia)) ? "" : "Juntar a comprovação dos gastos de combate e de quem os suportou (quesito i do Anexo I).",
    secao: S.combate,
  });
  const pv = caso.proveito;
  let proveitoNum: Numero | null = null;
  if (pv.estado === "comprovado" && pv.valor.valor !== null) {
    proveitoNum = numero("proveito", "Proveito econômico ilícito", pv.valor.valor, "R$", "Custo evitado de alternativa lícita, comparável e demonstrada", reais(pv.valor.valor), [entP("Proveito", pv.valor, reais(pv.valor.valor)), ent("Medida", pv.medida, pv.valor.fonte || pv.prova), ent("Prova", pv.prova, pv.valor.fonte || pv.prova)], S.proveito);
    if (vazio(pv.prova)) L.aviso("proveito", "proveito.prova", "Proveito comprovado exige a prova da vantagem e de sua relação com o fogo.", S.proveito);
  } else if (pv.estado === "comprovado") {
    L.erro("proveito", "proveito.valor", "Proveito marcado como comprovado: informe o valor.", S.proveito);
  }
  P({
    id: "proveito",
    nome: "Proveito econômico ilícito",
    estado: proveitoNum ? "quantificada" : pv.estado === "inexistente" ? (vazio(pv.prova) ? "pendente_prova" : "sem_indicio") : "pendente_prova",
    valor: proveitoNum,
    natureza: "dinheiro",
    motivo: proveitoNum ? "Vantagem provada." : pv.estado === "inexistente" ? (vazio(pv.prova) ? "Informado que não há indício de vantagem, sem a fonte." : `Sem indício de vantagem econômica (${pv.prova}). Fica fora da conta, sem quitação.`) : "Proveito não apurado: sem prova, a parcela não se presume.",
    diligencia: proveitoNum || (pv.estado === "inexistente" && !vazio(pv.prova)) ? "" : "Verificar se o fogo foi usado para obter vantagem e se há alternativa lícita comparável (quesito j do Anexo I).",
    secao: S.proveito,
  });
  const dm = caso.danoMoral;
  const criteriosDm = [dm.contribuicaoCausal, dm.situacaoSocioeconomica, dm.extensaoPerenidade, dm.gravidadeCulpa, dm.proveitoObtido];
  if (dm.valorArbitrado !== null && criteriosDm.some(vazio)) L.aviso("dano_moral", "dm.criterios", "O dano moral coletivo é arbitrado com motivação: explique cada critério do REsp 2.200.069/MT antes de lançar o valor.", S.danoMoral);
  if (restrita && dm.poluicaoAtmosferica.resposta !== "sim") {
    L.aviso("dano_moral", "dm.poluicao", "Na queima restrita a pastagem ou palhada, o dano moral coletivo só cabe se demonstrada poluição atmosférica relevante.", S.objeto);
  }
  if (dm.circunstancias.fumaca?.resposta === "sim") {
    L.aviso("dano_moral", "dm.fumaca", "A fumaça exige delimitação, para não confundir o dano extrapatrimonial com o dano material de terceiros ou com efeitos sanitários que pedem avaliação própria (NT 027/2026, seção 3.7).", S.danoMoral);
  }
  const rito = ritoIncendio(caso);
  const afast = avaliarAfastamento(dm.afastamento, rito.faixa === 3);
  for (const f of afast.estado === "recusado" ? afast.faltas : []) L.erro("dano_moral", "dm.afastamento", `Afastamento do dano moral coletivo recusado: ${f}`, S.danoMoral);
  const dmOk = afast.estado !== "afastado" && dm.valorArbitrado !== null && !criteriosDm.some(vazio) && (!restrita || dm.poluicaoAtmosferica.resposta === "sim");
  P({
    id: "dano_moral",
    nome: "Dano moral coletivo",
    estado: afast.estado === "afastado" ? "nao_aplicavel" : dmOk ? "quantificada" : restrita && dm.poluicaoAtmosferica.resposta !== "sim" ? "pendente_prova" : "a_arbitrar",
    valor: dmOk ? numero("dm", "Dano moral coletivo arbitrado", dm.valorArbitrado as number, "R$", "Arbitramento motivado (REsp 2.200.069/MT)", reais(dm.valorArbitrado as number), [ent("Data-base", dataBR(dm.dataBase), "arbitramento motivado do órgão de execução")], S.danoMoral) : null,
    natureza: "dinheiro",
    motivo: afast.estado === "afastado" ? `Afastada com decisão motivada: ${afast.fundamento}. Entra nos totais com R$ 0.` : dmOk ? "Arbitrado com motivação própria. Soma-se ao desembolso." : restrita && dm.poluicaoAtmosferica.resposta !== "sim" ? "Exige demonstração de poluição atmosférica relevante." : "A arbitrar, com motivação.",
    diligencia: afast.estado === "afastado" || dmOk ? "" : "Arbitrar com os critérios do REsp 2.200.069/MT, explicando cada um.",
    secao: S.danoMoral,
  });
  if (caso.mortandadeFauna.resposta !== "nao") {
    P({
      id: "fauna",
      nome: "Mortandade de fauna silvestre (avaliação própria)",
      estado: caso.mortandadeFauna.resposta === "sim" ? "exige_pericia" : "pendente_prova",
      valor: null,
      natureza: "registro",
      motivo: caso.mortandadeFauna.resposta === "sim" ? "Avaliação própria; o cálculo da vegetação não dá quitação." : "Não apurado se houve mortandade expressiva.",
      diligencia: "Avaliação própria da fauna (quesito k do Anexo I).",
      secao: S.objeto,
    });
  }

  // Cenários
  const deducoes = conciliarDeducoes(L, "resultado", "NT 027/2026, seção 2.2 e Quadro 1", caso.deducoes ?? [], parcelas.map((p) => ({ id: p.id, nome: p.nome, valor: p.valor?.valor ?? null })), S.multa, "NT 027/2026, seção 2.2");
  const dmcContas = dmcNasContas({ origem: afast.estado === "afastado" ? "afastado" : "arbitrado", valor: dmOk ? (dm.valorArbitrado as number) : null, dataBase: dm.dataBase, fundamentoAfastamento: afast.fundamento, secao: S.danoMoral, abatido: deducoes.porParcela["dano_moral"] });
  const cenarios = montarCenarios(caso, { recuperacao: recuperacaoValor, compensacao: compensacao?.custo ?? null, clima, combate: combateTotal, combateItens: aceitos, proveito: proveitoNum, restrita, parcelas, areaHa: areaEfetiva, dmc: dmcContas, basePassada, abatidos: deducoes.porParcela, deducoes: deducoes.aceitas });

  if (caso.multaInformada !== null) {
    L.info("resultado", "multa", `Multa administrativa de ${reais(caso.multaInformada)} registrada só como informação: é sanção, não mede o dano, não abate a reparação nem serve de teto ou de piso.`, S.multa);
  }
  if (!vazio(caso.reparacaoOutraEsfera)) {
    L.info("resultado", "outraEsfera", "A reparação efetivamente paga pelo mesmo objeto em outra esfera é conciliada na memória (Quadro 1).", "NT 027/2026, seção 2.2 e Quadro 1");
  }

  // Queima prescrita ou controlada autorizada (NT 027/2026, seção 1)
  const qa = caso.queimaAutorizada ?? { resposta: { resposta: "nao_apurado", evidencia: "" }, documento: "", excedente: "" };
  if (qa.resposta.resposta === "sim") {
    if (vazio(qa.documento)) L.erro("evento", "queimaAutorizada.documento", "Queima autorizada ou prescrita: informe a autorização ou o plano de queima.", S.objeto);
    if (vazio(qa.excedente)) L.erro("evento", "queimaAutorizada.excedente", "Queima autorizada ou prescrita: descreva o dano excedente (não previsto, ou causado por falha de execução ou de contenção). Os efeitos previstos na autorização não entram no cálculo (NT 027/2026, seção 1).", S.objeto);
    else L.aviso("estratos", "queimaAutorizada.estratos", "Queima autorizada ou prescrita: os estratos, as áreas e as emissões devem conter só o dano excedente; os efeitos previstos no plano ou na autorização não são tratados como ilícitos (NT 027/2026, seção 1).", S.objeto);
  }

  const restauracao = avaliarRestauracaoAtiva(L, "recuperar", S.recuperacao, caso.restauracaoAtiva, {
    areaRecuperar: caso.recuperacao.areaIntervencaoHa ?? (restrita ? null : areaEfetiva),
    areaCompensacao: compensacao?.areaTotal.valor ?? null,
    tecnicaCompensacao: caso.compensacao.tecnica,
    climaSoCo2Adicional: true,
  });

  {
    // 1.5.8: a soma dos estratos e a área somada registrada conferem a resposta sobre os 2.000 ha.
    const q = caso.rito.area2000;
    const somaE = soma(caso.estratos.map((e) => e.areaHa ?? 0));
    const cumul = caso.rito.areaCumulativaHa;
    if (q?.resposta === "nao" && (somaE >= 2000 || (cumul !== null && cumul >= 2000)))
      L.aviso("rito", "rito.area2000", `Resposta "não" para os 2.000 ha, mas ${somaE >= 2000 ? `a soma dos estratos dá ${hectares(somaE)}` : `a área somada registrada é de ${hectares(cumul as number)}`}. Confira a resposta.`, S.rito);
    if (q?.resposta === "sim" && cumul !== null && cumul < 2000) L.aviso("rito", "rito.area2000", `Resposta "sim" para os 2.000 ha, mas a área somada registrada é de ${hectares(cumul)}. Confira a resposta.`, S.rito);
  }
  const atribuicao = atribuicaoIncendio(caso);
  for (const p of rito.pendencias) L.aviso("rito", `rito.${p.id}`, `Rito: “${p.pergunta}” está não apurado e pode levar à faixa ${p.podeLevarA}. Diligência: ${p.diligencia}`, S.rito);

  return {
    problemas: L.lista,
    areaQueimada,
    areaEfetiva,
    anosAteAcordo,
    estratos,
    deducoes,
    restauracao,
    perda,
    compensacao,
    clima,
    combate: { total: combateTotal, aceitos, recusados },
    parcelas,
    cenarios,
    rito,
    atribuicao,
    imputacao,
  };
}

function montarCenarios(
  caso: CasoIncendio,
  x: { recuperacao: Numero | null; compensacao: Numero | null; clima: CalculoIncendio["clima"]; combate: Numero | null; combateItens: ItemCombate[]; proveito: Numero | null; restrita: boolean; parcelas: Parcela[]; areaHa?: number | null; dmc: DmcNasContas; basePassada?: BasePerdaPassada | null; abatidos: Record<string, number>; deducoes: ResultadoDeducoes["aceitas"] },
): CenarioIncendio[] {
  const abertas = x.parcelas.filter((p) => (p.estado === "pendente_prova" || p.estado === "exige_pericia") && p.natureza !== "registro" && p.id !== "dano_moral");
  const parcial = abertas.length > 0;
  const notaParcial = parcial ? [`Memória parcial: não incluem ${abertas.map((p) => `${p.nome.toLowerCase()} (${p.estado === "exige_pericia" ? "exige perícia" : "pendente de prova"})`).join("; ")}.`] : [];
  // 1.5.12: as formas de cumprir levam o saldo de cada parcela, depois do já pago ou executado em outra esfera.
  const ab = x.abatidos;
  const proveito = saldoDaParcela(x.proveito?.valor ?? 0, ab["proveito"]);
  const comum = saldoDaParcela(x.combate?.valor ?? 0, ab["combate"]) + proveito;
  let faltaAbater = ab["combate"] ?? 0;
  const combateAtual = x.combateItens.map((i) => ({ id: i.id, nome: i.item || "item", valor: (i.valor ?? 0) - (i.jaRessarcido ?? 0) })).map((k) => {
    const parte = Math.min(Math.max(0, k.valor), faltaAbater);
    faltaAbater -= parte;
    return { ...k, valor: k.valor - parte };
  }).filter((k) => k.valor > 0.005);
  const rec = saldoDaParcela(x.recuperacao?.valor ?? 0, ab["recuperacao"]);
  const comp = saldoDaParcela(x.compensacao?.valor ?? 0, ab["compensacao"]);
  const abClima = ab["clima"] ?? 0;
  const climaInt = x.clima ? saldoDaParcela(x.clima.valorIntegral.valor, abClima) : null;
  const preco = x.clima?.precoReaisPorT.valor ?? 0;
  const credito = x.clima?.creditoAdicional?.valor ?? 0;
  const climaB = climaInt === null ? null : credito > 0 ? Math.max(0, climaInt - credito * preco) : climaInt;
  const abFazer = (id: string): number => (ab["recuperacao"] ?? 0) + (id === "tudo_dinheiro" ? 0 : ab["compensacao"] ?? 0);
  const abDinheiro = (id: string): number => abClima + (ab["combate"] ?? 0) + (ab["proveito"] ?? 0) + (id === "tudo_dinheiro" ? ab["compensacao"] ?? 0 : 0);
  const mk = (id: CenarioIncendio["id"], titulo: string, descricao: string, fazer: number, climaD: number | null, dinheiroExtra: number, notas: string[], motivoIgual?: string): CenarioIncendio => {
    const dinheiro = (climaD ?? 0) + comum + dinheiroExtra;
    const din = numero(`cen.${id}.dinheiro`, "A pagar em dinheiro, antes do dano moral coletivo", dinheiro, "R$", "Clima em dinheiro + combate + proveito" + (dinheiroExtra ? " + compensação em dinheiro" : ""), reais(dinheiro), [], S.perda, notaAbatido(abDinheiro(id)));
    const esf = numero(`cen.${id}.esforco`, "Subtotal antes do dano moral coletivo", fazer + dinheiro, "R$", "Obrigações de fazer + dinheiro", reais(fazer + dinheiro), [], S.perda);
    return {
      id,
      titulo,
      descricao,
      fazer: numero(`cen.${id}.fazer`, "Serviço executado pelo responsável (custo estimado)", fazer, "R$", "Recuperação + projeto em espécie", reais(fazer), [], S.perda, notaAbatido(abFazer(id))),
      climaDinheiro: climaD === null ? null : numero(`cen.${id}.clima`, "Clima, a pagar em dinheiro", climaD, "R$", "Parcela climática em dinheiro", reais(climaD), [], S.clima, notaAbatido(abClima)),
      dinheiro: din,
      esforco: esf,
      esforcoPorHa:
        x.areaHa && x.areaHa > 0
          ? numero(`cen.${id}.esforcoHa`, "Subtotal por hectare, antes do dano moral coletivo", (fazer + dinheiro) / x.areaHa, "R$/ha", "Esforço total ÷ área queimada (fora do desmatamento)", `${reais(fazer + dinheiro)} ÷ ${num(x.areaHa, 2)} ha = ${reais((fazer + dinheiro) / x.areaHa)} por hectare`, [ent("Área queimada (fora do desmatamento)", `${num(x.areaHa, 2)} ha`, "soma das áreas dos estratos, no quadro \"Estratos\"")], S.perda)
          : null,
      comDmc: cenarioComDmc(id, din, esf, x.dmc, S.danoMoral),
      parcial,
      notas: [...notas, ...notaParcial],
      ...(motivoIgual ? { motivoIgual } : {}),
      atualizacao: numerosAtualizacao(`cen.${id}`, titulo, { clima: climaD ?? 0, proveito, semAtualizacao: dinheiro - (climaD ?? 0) - proveito - combateAtual.reduce((s, k) => s + k.valor, 0), combate: combateAtual }, caso.atualizacao, "NT 027/2026, seção 3.5", x.basePassada, valoresPagos(x.deducoes, { clima: climaD !== null, proveito: true, combate: true, compensacao: id === "tudo_dinheiro" })),
    };
  };
  const soPastagem = "porque a queima restrita a pastagem ou palhada fica sem compensação e sem parcela climática";
  const semGanho = x.restrita ? soPastagem : !x.clima ? CLIMA_PENDENTE : abClima > 0 && climaInt === 0 ? CLIMA_JA_CUMPRIDO : "sem parecer de ganho adicional produzido pelo termo";
  const semParecer = x.clima?.creditoAdicional ? [] : [`Igual à coluna anterior, ${semGanho}.`];
  return [
    mk("especie_clima_dinheiro", "Compensação em espécie, clima em dinheiro", "O responsável recupera e implanta o projeto de compensação; a parcela climática é paga em dinheiro.", rec + comp, climaInt, 0, x.restrita ? ["Queima restrita a pastagem ou palhada: sem compensação nem emissão."] : []),
    mk(
      "especie_ganho_adicional",
      "Compensação em espécie, parte do CO₂ pelo ganho adicional",
      "Parte do CO₂ é cumprida pelo ganho de carbono adicional à rebrota, produzido por medida do termo, com parecer e medição nos marcos. Os demais gases ficam em dinheiro.",
      rec + comp,
      climaB,
      0,
      [...semParecer, ...(x.clima?.creditoAdicional ? ["Previsão: só a medição nos marcos confirma o crédito; a garantia cobre o saldo desde a assinatura."] : [])],
      semGanho,
    ),
    mk("tudo_dinheiro", "Compensação e clima em dinheiro", "A compensação é paga pelo custo do projeto, e a parcela climática, em dinheiro.", rec, climaInt, comp, [], x.restrita ? soPastagem : motivoSemCompensacao(x.compensacao, ab["compensacao"])),
  ];
}

/** Situação de cada passo, para o trilho lateral. */
export function avisosDoPassoIncendio(calc: CalculoIncendio, passo: string): Aviso[] {
  return calc.problemas.filter((p) => p.passo === passo);
}

export const ROTULO_ESTRATO_PADRAO = "Estrato";
export { FONTE_ATRIBUICAO, eTres, ouTres };
