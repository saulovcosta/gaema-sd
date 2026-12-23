/**
 * Módulo de mineração ilegal (NT 028/2026).
 *
 * Perda interina por componente e atributo: PI = A × d × t + A × d × D + A × (d + r) ÷ 2 × T
 * (seção 3.3), com t = anos da lavra ao acordo e D = prazo do acordo ao fim da reconformação.
 * Dano residual: A × r ÷ 0,9 (seção 3.4). Dano climático: DC = A_suprimida × C × 3,67 × P (seção 3.6).
 * Dano hídrico em ficha própria, sem conversão em hectare-ano (seção 3.5). Contaminação: perícia.
 */
import { afastamentoVazio, avaliarAfastamento } from "./danoMoral";
import { cenarioComDmc, dmcNasContas, type CenarioComDmc, type DmcNasContas } from "./dmcContas";
import { erroDataFutura, entS, atualizacaoVazia, pendenciaPtax, pendenciaSeries, carregarAtualizacao, numerosAtualizacao, type AtualizacaoClima, type BasePerdaPassada, type NumerosAtualizacao } from "./atualizacao";
import { valoresPagos, conciliarDeducoes, notaAbatido, saldoDaParcela, type DeducaoOutraEsfera, type ResultadoDeducoes, referenciaDaCompensacao, avisoResidualSemPermanencia, dimensionarCompensacao, type AreasDaCompensacao, avaliarRestauracaoAtiva, restauracaoAtivaVazia, type RestauracaoAtiva, type ResultadoRestauracao, compensacaoVazia, custoDaCompensacao, ent, entP, FONTE_RESULTADO, itemPortaria, custoPortariaCorrigido, conferirCorrecao, type TabelaCustosIpca, numero, perdaAte, perdaInterina, Registro, vazio, type Aviso, type CompensacaoModulo, type Parcela, type Trajeto } from "./apoio";
import {
  circunstancia,
  enquadrar,
  limiteTres,
  MODULOS,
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
} from "./comum";
import { ponderarPerda, LIMITE_DIGITACAO_ANOS, somarPerdas, textoPrazoDigitado } from "./regua";
import { faltasDoOrcamento, ORCAMENTO_MINERACAO, orcamentosVazios, type OrcamentosDoCaso } from "./orcamento";
import { FATOR_C_PARA_CO2 } from "./constantes";
import { anosEntre, dataBR, dataValida } from "./datas";
import { haAno, hectares, num, numCurto, porcento, reais, reaisCentavos } from "./formato";
import { circunstanciasDmVazias, type CircunstanciaDanoMoral, type DanoMoral, type EstadoProveito, type Confianca } from "./incendio";
import { parametroDaTabela, type TabelasTriagem } from "./triagem";
import type { DataISO, Numero, Parametro } from "./tipos";

export const VERSAO_ESQUEMA_MINERACAO = 14 as const;

/** Receita da venda do minério, sem desconto dos custos da lavra ilegal (versão 1.5.18). */
export const FONTE_RECEITA_DA_VENDA = "NT 028/2026, seção 3.7; REsp 1.923.855/SC";
export const AJUDA_RECEITA_DA_VENDA = "Volume vendido × preço, provados, sem desconto dos custos da lavra ilegal (NT 028/2026, seção 3.7; REsp 1.923.855/SC).";
/** Aviso único ao abrir caso que trazia custo operacional (versão 1.5.18). */
export const AVISO_CUSTO_DA_LAVRA = "Este caso descontava custos. A NT 028 não admite mais o desconto; o proveito foi recalculado.";
export const NOTA_MINERACAO = MODULOS.mineracao.nota;

const SOMA_AREAS = 'soma das áreas dos componentes, no quadro "Componentes"';

/** Fonte de d, T e r: a da linha ou, sem ela, a "Fonte (parecer)" do bloco do componente (versão 1.5.11). */
export function fonteDaLinha(caso: CasoMineracao, l: { componenteId: string; fonte: string }): string {
  return vazio(l.fonte) ? (caso.componentes.find((c) => c.id === l.componenteId)?.fonte ?? "") : l.fonte;
}

export type TipoComponente = "cava" | "cava_alagada" | "pilha" | "acesso" | "patio" | "beneficiamento" | "margem" | "outro";

export const NOME_COMPONENTE: Record<TipoComponente, string> = {
  cava: "Cava",
  cava_alagada: "Cava alagada (lago)",
  pilha: "Pilha de estéril ou de rejeito",
  acesso: "Acesso",
  patio: "Pátio",
  beneficiamento: "Área de beneficiamento",
  margem: "Margem ou trecho a jusante",
  outro: "Outro componente",
};

export interface ComponenteLavra {
  id: string;
  tipo: TipoComponente;
  nome: string;
  /** Área do componente (ha). */
  areaHa: number | null;
  /** Área de vegetação efetivamente suprimida no componente (ha): só ela entra no dano climático. */
  vegetacaoSuprimidaHa: number | null;
  fonte: string;
}

export interface LinhaPerda {
  id: string;
  componenteId: string;
  atributo: string;
  d: number | null;
  T: number | null;
  r: number | null;
  /** Peso do atributo quando a regra de agregação é a de pesos declarados (NT 028/2026, seção 3.3). */
  peso: number | null;
  /** Abertura por etapa: data do início da lavra neste componente (vazio = a do caso). */
  inicioLavra: DataISO | null;
  confianca: Confianca | null;
  fonte: string;
}

export interface FichaHidrica {
  id: string;
  trecho: string;
  atributo: string;
  conexaoJusante: string;
  extensao: string;
  volumeSedimentado: string;
  duracao: string;
  receptor: string;
  evidencia: string;
  referencia: string;
  fonteCessada: Resposta;
}

export interface PagamentoFederal {
  id: string;
  /** Restituição à União pelo mesmo objeto, ou compensação financeira pela exploração mineral (CFEM). */
  tipo: "restituicao" | "cfem";
  objeto: string;
  periodo: string;
  quantidade: string;
  valor: number | null;
  /** Recolhimento comprovado, título ou acordo. */
  documento: string;
  /** Decisão que reconhece a identidade entre a vantagem e o valor recuperado pela União. */
  identidadeReconhecida: boolean;
  decisao: string;
  /**
   * Situação (versão 1.5.4): recolhido, ou título ou acordo ainda não cumprido, que se registra na memória sem
   * abatimento, para evitar dupla cobrança quando for pago (NT 028/2026, seção 3.7).
   */
  situacao: "recolhido" | "titulo_nao_cumprido";
}

export interface CasoMineracao {
  modulo: "mineracao";
  schemaVersion: typeof VERSAO_ESQUEMA_MINERACAO;
  nota: typeof NOTA_MINERACAO;
  id: string;
  identificacao: { procedimento: string; poligono: string; versaoCalculo: string; observacoes: string };
  /** Município do caso, com o nome oficial do IBGE (versão 1.5.7). Só identifica. */
  municipio: string | null;
  /** Alternativa escolhida e motivação, preenchida pelo órgão de execução; só na ficha (versão 1.5.7). */
  alternativaEscolhida: string;
  datas: { inicioLavra: DataISO | null; fonteInicio: string; acordo: DataISO | null; tipoT1: "acordo" | "ajuizamento"; fonteAcordo: string };
  /** D: anos entre o acordo e a conclusão da reconformação com a implantação da revegetação. */
  /**
   * Versão 1.5.8: a data prevista de conclusão da reconformação calcula D (anos do acordo até ela). Sem a data, vale
   * D informado em anos (arquivos antigos e exemplo da NT 028).
   */
  reconformacao: { DAnos: number | null; dataConclusao?: string | null; fonte: string };
  atividade: { descricao: string; licenca: Circunstancia; tituloMinerario: Circunstancia; condicaoInfringida: string; substancia: "agregados" | "ouro" | "outra" | null };
  componentes: ComponenteLavra[];
  linhas: LinhaPerda[];
  /** Regra de agregação quando um componente tem mais de um atributo. */
  agregacao: { regra: "maior_por_componente" | "pesos"; justificativa: string };
  volumes: { movimentadoM3: number | null; aproveitavelM3: number | null; vendidoM3: number | null; metodo: string; conversoes: string; incerteza: string };
  recuperacao: { plano: string; planoAprovado: Circunstancia; orcamentoPorHa: Parametro; orcamentoTotal: Parametro; emDinheiro: boolean };
  compensacao: CompensacaoModulo;
  agua: { atingida: Circunstancia; fichas: FichaHidrica[]; toxico: Circunstancia; rejeitos: Circunstancia; contaminacao: Circunstancia };
  /**
   * Cava alagada mantida pelo plano (NT 028/2026, seção 3.4): exige demonstração técnica de estabilidade das
   * margens, segurança contra acidentes e ausência de contaminação do lençol freático.
   */
  cavaAlagada: { estabilidadeMargens: Circunstancia; seguranca: Circunstancia; semContaminacaoLencol: Circunstancia };
  clima: {
    /** C: tC por hectare, de preferência pela calculadora de carbono do IPAM. */
    estoqueC: Parametro;
    preco: Parametro;
    cambio: Parametro;
    contaCarbono: { fixacaoPrevistaTCO2: number | null; protecaoPermanente: Circunstancia; declaracaoNaoDuplaImputacao: boolean; metodo: string };
  };
  proveito: {
    estado: EstadoProveito;
    /** Data em que o proveito se realizou (versão 1.5.8): início dos juros. Vazia: a data do início da lavra. */
    dataRealizacao?: string | null;
    /** Receita da venda (volume vendido × preço, sem desconto de custos; versão 1.5.18) ou custos evitados. */
    medida: "receita_venda" | "custos_evitados" | null;
    volumeVendidoProvado: Circunstancia;
    origemPreco: "nota_venda" | "preco_oficial" | null;
    precoPorM3: Parametro;
    custosEvitados: Parametro;
    prova: string;
    pagamentosFederais: PagamentoFederal[];
  };
  danoMoral: DanoMoral;
  uniao: { rioFederal: Circunstancia; terraIndigena: Circunstancia; ucFederal: Circunstancia };
  rito: {
    agregadosCeuAberto: Circunstancia;
    garimpo: Circunstancia;
    beneficiamentoDocumentado: Circunstancia;
    app: Circunstancia;
    reservaLegal: Circunstancia;
    leito: Circunstancia;
    explosivo: Circunstancia;
    quimico: Circunstancia;
    lencol: Circunstancia;
    taludeErosao: Circunstancia;
    efeitoExterno: Circunstancia;
    uc: Circunstancia;
    territorioTradicional: Circunstancia;
    eia: Circunstancia;
  };
  atribuicao: {
    grandePorte: Circunstancia;
    supressaoAppHa: number | null;
    supressaoSemAutorizacaoHa: number | null;
    grandeEscala: Circunstancia;
    anuenciaPromotorNatural: Circunstancia;
    descricao: { extensaoDireta: string; extensaoIndireta: string; volume: string; frentes: string; magnitude: string };
  };
  multaInformada: number | null;
  /** Pagamentos ou execuções em outra esfera, pelo mesmo objeto (NT 028/2026, seção 3.9; esquema 12). */
  deducoes: DeducaoOutraEsfera[];
  /** Fonte dos orçamentos da recuperação e da compensação (NT 028/2026, seção 3.2; versão 1.5.14). */
  orcamentos: OrcamentosDoCaso;
  /** Restauração ativa (plantio, semeadura, enriquecimento): cumpre em espécie, não reduz a medida do dano (NT 028/2026, seção 3.2). */
  restauracaoAtiva: RestauracaoAtiva;
  /** Câmbio do evento, correção pelo IPCA e juros pela taxa legal da parcela climática (NT 026/2026, seção 3.5). */
  atualizacao: AtualizacaoClima;
}

function par(valor: number | null = null, fonte = "", dataBase: string | null = null): Parametro {
  return { valor, fonte, dataBase, tabela: null };
}

export function componenteVazio(id: string, tipo: TipoComponente = "cava"): ComponenteLavra {
  return { id, tipo, nome: "", areaHa: null, vegetacaoSuprimidaHa: null, fonte: "" };
}

/** NT 028/2026, seção 3.8, na ordem e nas palavras da nota. */
export const CIRCUNSTANCIAS_DM_MINERACAO: CircunstanciaDanoMoral[] = [
  { id: "mercurio", texto: "o uso de mercúrio" },
  { id: "appLeito", texto: "a lavra em área de preservação permanente ou em leito" },
  { id: "cavaAbandonada", texto: "o abandono da cava sem isolamento" },
  { id: "reincidencia", texto: "a reincidência" },
  { id: "escalaComercial", texto: "a escala comercial" },
  { id: "paralisacao", texto: "a paralisação imediata" },
  { id: "contencao", texto: "a contenção dos sedimentos" },
  { id: "adesao", texto: "a adesão ao compromisso" },
];

export function linhaVazia(id: string, componenteId: string, tipo: TipoComponente = "cava"): LinhaPerda {
  return { id, componenteId, atributo: "", d: tipo === "cava" || tipo === "cava_alagada" ? 1 : null, T: null, r: null, peso: null, inicioLavra: null, confianca: null, fonte: "" };
}

export function fichaHidricaVazia(id: string): FichaHidrica {
  return { id, trecho: "", atributo: "", conexaoJusante: "", extensao: "", volumeSedimentado: "", duracao: "", receptor: "", evidencia: "", referencia: "", fonteCessada: "nao_apurado" };
}

export function pagamentoVazio(id: string): PagamentoFederal {
  return { id, tipo: "restituicao", objeto: "", periodo: "", quantidade: "", valor: null, documento: "", identidadeReconhecida: false, decisao: "", situacao: "recolhido" };
}

export function casoMineracaoVazio(id: string): CasoMineracao {
  const c = circunstancia;
  return {
    modulo: "mineracao",
    schemaVersion: VERSAO_ESQUEMA_MINERACAO,
    nota: NOTA_MINERACAO,
    id,
    identificacao: { procedimento: "", poligono: "", versaoCalculo: "1", observacoes: "" },
    municipio: null,
    alternativaEscolhida: "",
    datas: { inicioLavra: null, fonteInicio: "", acordo: null, tipoT1: "acordo", fonteAcordo: "" },
    reconformacao: { DAnos: null, dataConclusao: null, fonte: "" },
    atividade: { descricao: "", licenca: c(), tituloMinerario: c(), condicaoInfringida: "", substancia: null },
    componentes: [componenteVazio("c1", "cava")],
    linhas: [linhaVazia("l1", "c1", "cava")],
    agregacao: { regra: "maior_por_componente", justificativa: "" },
    volumes: { movimentadoM3: null, aproveitavelM3: null, vendidoM3: null, metodo: "", conversoes: "", incerteza: "" },
    recuperacao: { plano: "", planoAprovado: c(), orcamentoPorHa: par(), orcamentoTotal: par(), emDinheiro: false },
    compensacao: compensacaoVazia(),
    agua: { atingida: c(), fichas: [], toxico: c(), rejeitos: c(), contaminacao: c() },
    cavaAlagada: { estabilidadeMargens: c(), seguranca: c(), semContaminacaoLencol: c() },
    clima: { estoqueC: par(), preco: par(), cambio: par(), contaCarbono: { fixacaoPrevistaTCO2: null, protecaoPermanente: c(), declaracaoNaoDuplaImputacao: false, metodo: "" } },
    proveito: { estado: "nao_apurado", medida: null, volumeVendidoProvado: c(), origemPreco: null, precoPorM3: par(), custosEvitados: par(), prova: "", pagamentosFederais: [] },
    danoMoral: { contribuicaoCausal: "", situacaoSocioeconomica: "", extensaoPerenidade: "", gravidadeCulpa: "", proveitoObtido: "", valorArbitrado: null, dataBase: null, circunstancias: circunstanciasDmVazias(CIRCUNSTANCIAS_DM_MINERACAO), afastamento: afastamentoVazio() },
    uniao: { rioFederal: c(), terraIndigena: c(), ucFederal: c() },
    rito: {
      agregadosCeuAberto: c(),
      garimpo: c(),
      beneficiamentoDocumentado: c(),
      app: c(),
      reservaLegal: c(),
      leito: c(),
      explosivo: c(),
      quimico: c(),
      lencol: c(),
      taludeErosao: c(),
      efeitoExterno: c(),
      uc: c(),
      territorioTradicional: c(),
      eia: c(),
    },
    atribuicao: {
      grandePorte: c(),
      supressaoAppHa: null,
      supressaoSemAutorizacaoHa: null,
      grandeEscala: c(),
      anuenciaPromotorNatural: c(),
      descricao: { extensaoDireta: "", extensaoIndireta: "", volume: "", frentes: "", magnitude: "" },
    },
    multaInformada: null,
    deducoes: [],
    orcamentos: orcamentosVazios(),
    restauracaoAtiva: restauracaoAtivaVazia(),
    atualizacao: atualizacaoVazia(),
  };
}

const HIP = "NT 028/2026, seção 6 e Quadro 3 (valor hipotético)";

/**
 * Exemplo da seção 6: cascalheira sem licença em 2 ha de cerrado típico, fora de APP, 30.000 m³
 * extraídos, dois anos de lavra até o acordo, reconformação logo após o acordo (D = 0), 20 anos de
 * recuperação e 30% que não voltam; orçamento hipotético de R$ 30.000/ha; C = 40 tC/ha (hipotético).
 * As datas são do aplicativo.
 */
export function exemploMineracaoNT028(): CasoMineracao {
  const caso = casoMineracaoVazio("exemplo-nt028");
  const sim = (e: string): Circunstancia => circunstancia("sim", e);
  const nao = (e: string): Circunstancia => circunstancia("nao", e);
  caso.identificacao = { procedimento: "EXEMPLO NT 028 (hipotético)", poligono: "P-01", versaoCalculo: "1", observacoes: "Exemplo da seção 6 da NT 028/2026, com valores hipotéticos. As datas são do aplicativo (dois anos de lavra até o acordo)." };
  caso.datas = { inicioLavra: "2024-09-01", fonteInicio: "Data hipotética do aplicativo", acordo: "2026-09-01", tipoT1: "acordo", fonteAcordo: "Data hipotética do aplicativo" };
  caso.reconformacao = { DAnos: 0, dataConclusao: null, fonte: "NT 028/2026, seção 6: reconformação logo após o acordo (D = 0)" };
  caso.atividade = { descricao: "Cascalheira aberta sem licença, cava de 1,5 m de profundidade média (exemplo)", licenca: nao("Sem licença (exemplo)"), tituloMinerario: nao("Exemplo hipotético"), condicaoInfringida: "Lavra sem licença", substancia: "agregados" };
  caso.componentes = [{ id: "c1", tipo: "cava", nome: "Cava da cascalheira", areaHa: 2, vegetacaoSuprimidaHa: 2, fonte: HIP }];
  caso.linhas = [{ id: "l1", componenteId: "c1", atributo: "Serviços da vegetação e do solo (exemplo)", d: 1, T: 20, r: 0.3, peso: null, inicioLavra: null, confianca: "media", fonte: HIP }];
  caso.volumes = { movimentadoM3: null, aproveitavelM3: null, vendidoM3: 30000, metodo: "Exemplo: 30.000 m³ extraídos", conversoes: "", incerteza: "" };
  caso.recuperacao = { plano: "Reconformação, estabilização, recomposição do solo e revegetação (exemplo)", planoAprovado: c("nao_apurado"), orcamentoPorHa: par(30000, "NT 028/2026, Quadro 3: orçamento hipotético de R$ 30.000/ha", "2026-09-30"), orcamentoTotal: par(), emDinheiro: false };
  caso.compensacao = { ...compensacaoVazia(), forma: "especie", tecnica: "conducao", formacao: "savanica" };
  // O exemplo reproduz os números da nota, que corrige os custos da Portaria até setembro de 2026 (fator 1,201). Em caso novo, a correção vai ao último IPCA divulgado.
  caso.compensacao.correcao = { mesFinal: "2026-09", indiceFinal: 7695.82 };
  caso.agua = { atingida: nao("Exemplo hipotético"), fichas: [], toxico: nao("Exemplo hipotético"), rejeitos: nao("Exemplo hipotético"), contaminacao: nao("Exemplo hipotético") };
  caso.clima.estoqueC = par(40, "NT 028/2026, Quadro 3: 40 tC/ha (hipotético)");
  caso.clima.preco = par(5, "Protocolo do CNJ (Recomendação CNJ nº 145/2023, Anexo II): preço de referência; NT 028/2026, seção 3.6");
  caso.clima.cambio = par(5.5, "NT 028/2026, Quadro 3: câmbio hipotético de R$ 5,50, tomado na data-base do exemplo, sem correção nem juros", "2026-09-30");
  caso.atualizacao.mesBase = "2026-09";
  caso.proveito = { ...caso.proveito, estado: "nao_apurado", medida: "receita_venda" };
  caso.uniao = { rioFederal: nao("Exemplo hipotético"), terraIndigena: nao("Exemplo hipotético"), ucFederal: nao("Exemplo hipotético") };
  caso.rito = {
    agregadosCeuAberto: sim("Cascalho em terra firme (exemplo)"),
    garimpo: nao("Cascalheira (exemplo)"),
    beneficiamentoDocumentado: c("nao_apurado"),
    app: nao("Fora de APP (exemplo)"),
    reservaLegal: nao("Exemplo hipotético"),
    leito: nao("Exemplo hipotético"),
    explosivo: nao("Exemplo hipotético"),
    quimico: nao("Exemplo hipotético"),
    lencol: nao("Exemplo hipotético"),
    taludeErosao: nao("Exemplo hipotético"),
    efeitoExterno: nao("Exemplo hipotético"),
    uc: nao("Exemplo hipotético"),
    territorioTradicional: nao("Exemplo hipotético"),
    eia: nao("Exemplo hipotético"),
  };
  caso.atribuicao = { ...caso.atribuicao, grandePorte: nao("Exemplo hipotético"), supressaoAppHa: 0, supressaoSemAutorizacaoHa: 2, grandeEscala: nao("Exemplo hipotético"), anuenciaPromotorNatural: c("nao_apurado") };
  return caso;
  function c(r: Resposta): Circunstancia {
    return circunstancia(r, "");
  }
}

/** O mesmo exemplo com volume vendido e preço provados (preço hipotético de R$ 4,00/m³; NT 028/2026, seção 6). */
export function exemploMineracaoComProveito(): CasoMineracao {
  const caso = exemploMineracaoNT028();
  caso.identificacao.procedimento = "EXEMPLO NT 028 com proveito provado (hipotético)";
  caso.proveito = {
    ...caso.proveito,
    estado: "comprovado",
    medida: "receita_venda",
    volumeVendidoProvado: circunstancia("sim", "Notas fiscais (hipotéticas)"),
    origemPreco: "nota_venda",
    precoPorM3: par(4, "NT 028/2026, Quadro 3: preço hipotético de R$ 4,00/m³", "2026-09-30"),
    prova: "Notas fiscais e registros de transporte (hipotéticos)",
  };
  return caso;
}

export function aplicarReferenciasMineracao(caso: CasoMineracao, tabelas: TabelasTriagem): CasoMineracao {
  const c = JSON.parse(JSON.stringify(caso)) as CasoMineracao;
  {
    const ref = referenciaDaCompensacao(tabelas.custos as unknown as TabelaCustosIpca, c.compensacao);
    const atual = c.compensacao.custoPorHa.tabela;
    const outraReferencia = atual !== null && ref !== null && (atual.id !== ref.tabela?.id || atual.item !== ref.tabela?.item || atual.versao !== ref.tabela?.versao);
    if ((c.compensacao.custoPorHa.valor === null || outraReferencia) && ref) c.compensacao.custoPorHa = ref;
  }
  const preco = parametroDaTabela(tabelas.preco, "preco_minimo_usd");
  if (c.clima.preco.valor === null && preco) c.clima.preco = preco;
  c.clima.preco = fontePrecoDoModulo(c.clima.preco, "NT 028/2026, seção 3.6");
  carregarAtualizacao(c, c.datas.inicioLavra, tabelas.series, (c.proveito.medida === "custos_evitados" ? c.proveito.custosEvitados : c.proveito.precoPorM3).dataBase, undefined, c.proveito.dataRealizacao);
  return c;
}

// ---------------------------------------------------------------------------
// Resultado
// ---------------------------------------------------------------------------

export interface ResultadoLinha {
  id: string;
  componenteId: string;
  nome: string;
  t: number | null;
  passada: Numero | null;
  futura: Numero | null;
  interina: Numero | null;
  residualEquivalente: Numero | null;
  trajeto: Trajeto | null;
  /** A linha entra na soma (pela regra de agregação). */
  usada: boolean;
  /** Fator com que a linha entra no total do componente (1, salvo regra de pesos). */
  peso: number;
  /** Início da lavra desta linha (versão 1.5.9), para a perda acumulada ano a ano. */
  inicio?: string | null;
}

export interface CenarioMineracao {
  id: "especie_clima_dinheiro" | "especie_conta_carbono" | "tudo_dinheiro";
  titulo: string;
  descricao: string;
  fazer: Numero;
  climaDinheiro: Numero | null;
  dinheiro: Numero;
  esforco: Numero;
  /** Esforço total por hectare (área lavrada), como no desmatamento. */
  esforcoPorHa: Numero | null;
  /** Dano moral coletivo somado ao desembolso e ao esforço (NT 028/2026: "Subtotal antes do dano moral coletivo"). */
  comDmc: CenarioComDmc;
  /** Correção e juros só sobre o que é pago em dinheiro (NT 028/2026, seção 3.6); fora dos totais. */
  atualizacao: NumerosAtualizacao | null;
  parcial: boolean;
  notas: string[];
  /** Por que esta forma coincide com outra, quando coincide (versão 1.5.15): vai à proposta no lugar de um motivo fixo. */
  motivoIgual?: string;
}

export interface CalculoMineracao {
  problemas: Aviso[];
  areaDegradada: number | null;
  areaSuprimida: number | null;
  linhas: ResultadoLinha[];
  perda: { passada: Numero; futura: Numero; interina: Numero; residualEquivalente: Numero } | null;
  compensacao: (AreasDaCompensacao & { custo: Numero | null }) | null;
  recuperacao: Numero | null;
  clima: { emissao: Numero; precoReaisPorT: Numero; valorIntegral: Numero; creditoPrevisto: Numero | null } | null;
  proveito: { bruto: Numero | null; deducao: Numero | null; exigivel: Numero | null; naoAbatidos: { pagamento: PagamentoFederal; motivo: string }[] };
  parcelas: Parcela[];
  deducoes: ResultadoDeducoes;
  cenarios: CenarioMineracao[];
  rito: ResultadoRito;
  atribuicao: ResultadoAtribuicao;
  alertaUniao: string[];
  /** Ouro ou indício de mercúrio: o resultado é piso (NT 028/2026, seção 3.5). */
  piso: string | null;
  /** O que a restauração ativa cumpre em espécie (NT 028/2026, seção 3.2). */
  restauracao: ResultadoRestauracao;
}

const S = {
  objeto: "NT 028/2026, seção 1",
  plano: "NT 028/2026, seção 3.2",
  perda: "NT 028/2026, seção 3.3",
  residuo: "NT 028/2026, seção 3.4",
  agua: "NT 028/2026, seção 3.5",
  clima: "NT 028/2026, seção 3.6",
  proveito: "NT 028/2026, seção 3.7",
  danoMoral: "NT 028/2026, seção 3.8",
  multa: "NT 028/2026, seção 3.9",
  volumes: "NT 028/2026, seção 3.1",
  uniao: "NT 028/2026, seção 2.3",
  rito: "NT 028/2026, seção 5",
};

function soma(n: number[]): number {
  return n.reduce((a, b) => a + b, 0);
}

function areaDegradada(caso: CasoMineracao): number | null {
  // 1.5.15: área zero ou negativa é dado a corrigir, e a soma fica por apurar.
  if (caso.componentes.length === 0 || caso.componentes.some((c) => c.areaHa === null || !(c.areaHa > 0))) return null;
  return soma(caso.componentes.map((c) => c.areaHa ?? 0));
}

/** Texto do mercúrio quando a pergunta não se aplica (decisão do usuário na versão 1.5.8). */
export const TOXICO_NAO_SE_APLICA = "não se aplica (extração de agregados, sem garimpo)";

/**
 * Mercúrio ou outro tóxico (versão 1.5.8, decisão do usuário): na extração de agregados em terra firme sem garimpo,
 * "não apurado" vale "não se aplica" e não segura a faixa 1; no garimpo, "não apurado" fica pendente de perícia e
 * impede a faixa 1. A resposta "sim" vale sempre.
 */
export function toxicoEfetivo(caso: CasoMineracao): { resposta: Resposta; evidencia: string; naoSeAplica: boolean; garimpoSemApurar: boolean } {
  const t = caso.agua.toxico;
  const agregadosSemGarimpo = caso.rito.agregadosCeuAberto.resposta === "sim" && caso.rito.garimpo.resposta === "nao";
  if (t.resposta === "nao_apurado" && agregadosSemGarimpo) return { resposta: "nao", evidencia: TOXICO_NAO_SE_APLICA, naoSeAplica: true, garimpoSemApurar: false };
  return { resposta: t.resposta, evidencia: t.evidencia, naoSeAplica: false, garimpoSemApurar: t.resposta === "nao_apurado" && caso.rito.garimpo.resposta === "sim" };
}

export function ritoMineracao(caso: CasoMineracao): ResultadoRito {
  const r = caso.rito;
  const tox = toxicoEfetivo(caso);
  const area = areaDegradada(caso);
  const acima2: { resposta: Resposta; evidencia: string } = { resposta: limiteTres(area, 2, ">"), evidencia: area === null ? "" : `Soma dos componentes: ${hectares(area)}.` };
  const garimpoDesconhecido: { resposta: Resposta; evidencia: string } = {
    resposta: r.garimpo.resposta === "nao" ? "nao" : r.garimpo.resposta === "sim" ? (r.beneficiamentoDocumentado.resposta === "sim" ? "nao" : "sim") : "nao_apurado",
    evidencia: [r.garimpo.evidencia, r.beneficiamentoDocumentado.evidencia].filter((x) => x.trim()).join("; "),
  };
  const crit = (id: string, pergunta: string, x: { resposta: Resposta; evidencia: string }, seSim: 1 | 2 | 3, seNao: 1 | 2 | 3, diligencia: string): CriterioFaixa => ({ id, pergunta, resposta: x.resposta, evidencia: x.evidencia, seSim, seNao, diligencia, fonte: S.rito });
  return enquadrar(
    [
      crit("toxico", "Há indício de mercúrio, cianeto ou outro produto tóxico?", { resposta: tox.resposta, evidencia: tox.evidencia }, 3, 1, "Triagem documentada do método de beneficiamento e, havendo indício, perícia."),
      crit("garimpo_mercurio", "No garimpo, o uso de mercúrio ou de outro tóxico ficou sem apurar?", { resposta: tox.garimpoSemApurar ? "sim" : "nao", evidencia: tox.garimpoSemApurar ? "Garimpo com mercúrio não apurado: pendente de perícia." : "" }, 2, 1, "Perícia do método de beneficiamento e dos meios atingidos."),
      crit("rejeitos", "Há barragem ou bacia de rejeitos?", caso.agua.rejeitos, 3, 1, "Vistoria e consulta ao cadastro de barragens."),
      crit("contaminacao", "Há contaminação de água ou de solo?", caso.agua.contaminacao, 3, 1, "Avaliação especializada, com coleta."),
      crit("uc", "A lavra está em unidade de conservação?", r.uc, 3, 1, "Cruzar o polígono com os limites das unidades de conservação."),
      crit("territorio", "A lavra está em território tradicional?", r.territorioTradicional, 3, 1, "Cruzar o polígono com terras indígenas e territórios tradicionais."),
      crit("eia", "O empreendimento é sujeito a estudo de impacto ambiental?", r.eia, 3, 1, "Consultar o órgão licenciador."),
      crit("agregados", "É extração a céu aberto de areia, cascalho, argila, saibro ou pedra para a construção civil, em terra firme?", r.agregadosCeuAberto, 1, 2, "Descrever a atividade e o substrato em vistoria."),
      crit("garimpo", "É garimpo com método de beneficiamento desconhecido?", garimpoDesconhecido, 2, 1, "Documentar o método de beneficiamento em triagem."),
      crit("app", "A lavra atingiu área de preservação permanente?", r.app, 2, 1, "Cruzar o polígono com as faixas de preservação permanente."),
      crit("rl", "A lavra atingiu reserva legal?", r.reservaLegal, 2, 1, "Cruzar o polígono com a reserva legal do CAR."),
      crit("leito", "A lavra atingiu leito de curso d’água?", r.leito, 2, 1, "Vistoria do trecho."),
      crit("explosivo", "Houve uso de explosivo?", r.explosivo, 2, 1, "Vistoria e documentos da atividade."),
      crit("quimico", "Houve uso de produto químico?", r.quimico, 2, 1, "Vistoria e documentos da atividade."),
      crit("lencol", "Houve afloramento do lençol freático?", r.lencol, 2, 1, "Vistoria da cava."),
      crit("talude", "Há talude instável ou erosão ativa?", r.taludeErosao, 2, 1, "Vistoria; avaliação geotécnica se houver risco a terceiros."),
      crit("externo", "Há efeito fora do polígono?", r.efeitoExterno, 2, 1, "Vistoria do entorno e dos cursos d’água."),
      crit("area2", "A área total degradada passa de 2 ha (convenção de triagem do CAOMA)?", acima2, 2, 1, "Medir a área de cada componente da lavra."),
    ],
    "Prevalece a faixa mais exigente cujo critério estiver presente. O rito simplificado só se adota quando o diagnóstico mínimo documentar os requisitos da faixa 1; no garimpo com método de beneficiamento desconhecido, o rito simplificado não se aplica.",
    S.rito,
  );
}

/** Aviso da esfera federal (NT 028/2026, seção 2.3). */
export const AVISO_ESFERA_FEDERAL =
  "A usurpação e a restituição do valor do minério à União interessam à esfera federal: a memória é comunicada, em minuta própria, à ANM e ao MPF. A comunicação não suspende nem exclui a atuação do MPTO na reparação ambiental; se a lavra atingir outro bem da União, examina-se atuação conjunta com o MPF (NT 028/2026, seção 2.3).";

export function atribuicaoMineracao(caso: CasoMineracao): ResultadoAtribuicao {
  const a = caso.atribuicao;
  const obs = [
    "O critério da supressão prevalece: a lavra simples cuja supressão atinja o limite regional segue o critério da supressão, e a necessidade de perícia não encaminha o caso automaticamente à Regional ou ao Gaema (NT 028/2026, seção 5).",
    "A comunicação à Agência Nacional de Mineração e ao Ministério Público Federal sobre a usurpação não suspende a atuação do Ministério Público do Estado na reparação ambiental.",
    "O CAOMA presta apoio técnico e não exerce atividade de órgão de execução (Resolução CPJ nº 003/2026, art. 4º, §§ 1º e 2º).",
  ];
  if (a.grandeEscala.resposta === "sim") {
    const d = a.descricao;
    obs.push(`Gaema, frente de solos degradados, sem critério automático de área. Descrição: extensão direta ${d.extensaoDireta || "não informada"}; extensão indireta ${d.extensaoIndireta || "não informada"}; volume ${d.volume || "não informado"}; frentes ${d.frentes || "não informadas"}; magnitude ${d.magnitude || "não informada"}.`);
  }
  const res = sugerirAtribuicao(
    [
      {
        orgao: "regional",
        condicoes: [
          { descricao: "empreendimento de grande porte sujeito a estudo de impacto ambiental ou a licenciamento estadual que não seja simplificado nem por adesão", resposta: a.grandePorte.resposta, diligencia: "Consultar o órgão licenciador sobre o enquadramento da atividade." },
          { descricao: "supressão ilegal para a lavra de área de preservação permanente a partir de 5 ha", resposta: limiteTres(a.supressaoAppHa, 5, ">="), diligencia: "Medir a supressão em área de preservação permanente." },
          { descricao: "supressão sem autorização para a lavra a partir de 20 ha", resposta: limiteTres(a.supressaoSemAutorizacaoHa, 20, ">="), diligencia: "Medir a supressão sem autorização." },
        ],
        fonte: "Resolução CPJ nº 003/2026, arts. 3º, I e X, e 7º",
      },
      {
        orgao: "gaema",
        frente: "frente de solos degradados",
        condicoes: [{ descricao: "degradação de solos causada por atividade minerária de grande escala", resposta: a.grandeEscala.resposta, diligencia: "Descrever extensão direta e indireta, volume, número de frentes e magnitude da degradação." }],
        requisito: { descricao: "encaminhamento com anuência do promotor natural", resposta: a.anuenciaPromotorNatural.resposta, diligencia: "Obter a anuência do promotor natural." },
        fonte: "Portaria GAEMA nº 001/2026, art. 17, IV",
      },
    ],
    { regra: "Atividades sujeitas exclusivamente a licenciamento municipal ou a licenciamento estadual simplificado e de adesão por compromisso, e demais casos abaixo dos critérios regionais", fonte: "Resolução CPJ nº 003/2026, arts. 2º, parágrafo único, 3º, X, e 7º, §§ 1º e 2º" },
    obs,
  );
  // Grande escala ou degradação de solo fora do polígono: a frente de solos do Gaema aparece sempre, como
  // possibilidade por encaminhamento, sem critério automático de área.
  const solos = a.grandeEscala.resposta === "sim" || caso.rito.efeitoExterno.resposta === "sim";
  const g = res.sugestoes.find((x) => x.orgao === "gaema");
  if (solos && g && !g.regra.includes("sem critério automático de área")) g.regra = `${g.regra}; por encaminhamento com anuência do promotor natural, sem critério automático de área`;
  if (solos && !g) {
    res.sugestoes.push({
      orgao: "gaema",
      nome: "Gaema, frente de solos degradados",
      situacao: "pendente",
      regra: "Pode caber por encaminhamento com anuência do promotor natural, sem critério automático de área",
      fonte: "Portaria GAEMA nº 001/2026, art. 17, IV",
      diligencias: ["Descrever extensão direta e indireta, volume, número de frentes e magnitude da degradação; obter a anuência do promotor natural."],
    });
  }
  return res;
}

/** D: anos do acordo à conclusão prevista da reconformação (pela data, quando houver), nunca negativo. */
export function prazoReconformacao(caso: CasoMineracao): number | null {
  const r = caso.reconformacao;
  if (dataValida(r.dataConclusao) && dataValida(caso.datas.acordo)) {
    const a = anosEntre(caso.datas.acordo, r.dataConclusao);
    return a === null ? r.DAnos : Math.max(0, a);
  }
  return r.DAnos;
}

export function calcularMineracao(caso: CasoMineracao): CalculoMineracao {
  const L = new Registro();

  // Datas e espera
  if (!dataValida(caso.datas.inicioLavra)) L.erro("lavra", "data.inicio", "Informe a data do início da lavra.", S.perda);
  { const f = erroDataFutura(caso.atualizacao, caso.datas.inicioLavra, "A data do início da lavra"); if (f) L.erro("lavra", "data.futura", f, S.perda); }
  if (dataValida(caso.datas.inicioLavra) && dataValida(caso.datas.acordo) && (anosEntre(caso.datas.inicioLavra, caso.datas.acordo) ?? 0) < 0) L.erro("lavra", "data.ordem", "A data do acordo é anterior ao início da lavra.", S.perda);
  if (!dataValida(caso.datas.acordo)) L.erro("lavra", "data.acordo", "Informe a data do acordo ou do ajuizamento.", S.perda);
  const D = prazoReconformacao(caso);
  if (dataValida(caso.reconformacao.dataConclusao) && dataValida(caso.datas.acordo) && (anosEntre(caso.datas.acordo, caso.reconformacao.dataConclusao) ?? 0) < 0)
    L.erro("perda", "D.data", "A conclusão prevista da reconformação não pode ser anterior ao acordo. Se a reconformação ocorre logo após o acordo, use a data do acordo.", S.perda);
  if (D === null) L.erro("perda", "D", "Informe o prazo D entre o acordo e a conclusão da reconformação com a implantação da revegetação (zero se for logo após o acordo).", S.perda);
  else if (D < 0) L.erro("perda", "D.negativo", "O prazo D não pode ser negativo.", S.perda);
  else if (vazio(caso.reconformacao.fonte)) L.aviso("perda", "D.fonte", "Informe a fonte do prazo D (cronograma do plano de recuperação).", S.perda);

  if (caso.atividade.licenca.resposta === "sim" && vazio(caso.atividade.condicaoInfringida)) {
    L.aviso("lavra", "licenca.condicao", "Havia licença: diga em que a atividade se afastou dela.", S.objeto);
  }

  // Componentes
  const area = areaDegradada(caso);
  for (const c of caso.componentes) {
    const nome = c.nome.trim() || NOME_COMPONENTE[c.tipo];
    if (c.areaHa === null || c.areaHa <= 0) L.erro("lavra", `comp.${c.id}.area`, `${nome}: informe a área do componente.`, S.perda);
    if (c.vegetacaoSuprimidaHa === null) L.erro("lavra", `comp.${c.id}.veg`, `${nome}: informe a área de vegetação efetivamente suprimida (zero se não havia vegetação).`, S.clima);
    else if (c.areaHa !== null && c.vegetacaoSuprimidaHa > c.areaHa) L.erro("lavra", `comp.${c.id}.vegmaior`, `${nome}: a vegetação suprimida não pode ser maior que a área do componente.`, S.clima);
    if (vazio(c.fonte)) L.aviso("lavra", `comp.${c.id}.fonte`, `${nome}: informe a fonte da área (levantamento, imagem de várias datas).`, S.volumes);
  }
  const areaSuprimida = area !== null && caso.componentes.every((c) => c.vegetacaoSuprimidaHa !== null) ? soma(caso.componentes.map((c) => c.vegetacaoSuprimidaHa ?? 0)) : null;

  // Linhas de perda
  const linhas: ResultadoLinha[] = [];
  for (const l of caso.linhas) {
    const comp = caso.componentes.find((c) => c.id === l.componenteId);
    const nomeComp = comp ? comp.nome.trim() || NOME_COMPONENTE[comp.tipo] : "componente não encontrado";
    const nome = `${nomeComp}${l.atributo.trim() ? `, ${l.atributo.trim()}` : ""}`;
    const res: ResultadoLinha = { id: l.id, componenteId: l.componenteId, nome, t: null, passada: null, futura: null, interina: null, residualEquivalente: null, trajeto: null, usada: true, peso: 1 };
    linhas.push(res);
    if (!comp) {
      L.erro("perda", `linha.${l.id}.comp`, `Linha “${l.atributo || l.id}”: escolha o componente.`, S.perda);
      continue;
    }
    const inicio = l.inicioLavra ?? caso.datas.inicioLavra;
    const t = dataValida(inicio) && dataValida(caso.datas.acordo) ? anosEntre(inicio, caso.datas.acordo) : null;
    {
      const f = l.inicioLavra ? erroDataFutura(caso.atualizacao, l.inicioLavra, `${nome}: a data do início da lavra`) : null;
      if (f) L.erro("perda", `linha.${l.id}.futura`, f, S.perda);
    }
    if (t !== null && t < 0) {
      // 1.5.11: sem data própria da linha, a data vem da etapa da lavra, e a pendência leva ao campo dela, uma vez só.
      if (l.inicioLavra) L.erro("perda", `linha.${l.id}.t`, `${nome}: o início da lavra é posterior ao acordo.`, S.perda);
      continue;
    }
    // 1.5.15: a data da lavra abre a contagem dos juros por ano. Componente mais antigo deixaria parte da perda sem juros.
    if (l.inicioLavra && dataValida(l.inicioLavra) && dataValida(caso.datas.inicioLavra) && (anosEntre(caso.datas.inicioLavra, l.inicioLavra) ?? 0) < 0) {
      L.erro("perda", `linha.${l.id}.antesDaLavra`, `${nome}: o início neste componente (${dataBR(l.inicioLavra)}) é anterior ao início da lavra do caso (${dataBR(caso.datas.inicioLavra)}). Corrija uma das datas: o início da lavra é o do componente mais antigo.`, S.perda);
      continue;
    }
    res.t = t;
    res.inicio = inicio;
    if (vazio(l.atributo)) L.aviso("perda", `linha.${l.id}.atributo`, `${nome}: diga qual atributo a linha mede (solo, relevo, vegetação).`, S.perda);
    const fonteL = fonteDaLinha(caso, l);
    if (vazio(fonteL)) L.aviso("perda", `linha.${l.id}.fonte`, `${nome}: informe a fonte de d, T e r.`, S.perda);
    if (l.d === null) L.erro("perda", `linha.${l.id}.d`, `${nome}: informe d, a fração dos serviços perdida.`, S.perda);
    if (l.T === null) L.erro("perda", `linha.${l.id}.T`, `${nome}: informe T, o horizonte de recuperação depois da reconformação.`, S.perda);
    if (l.r === null) L.erro("perda", `linha.${l.id}.r`, `${nome}: informe r, a fração que não voltará (não se presume nula nem integral).`, S.residuo);
    if (l.d !== null && (l.d < 0 || l.d > 1)) L.erro("perda", `linha.${l.id}.dfaixa`, `${nome}: d deve ficar entre 0% e 100%.`);
    if (l.T !== null && l.T < 0) L.erro("perda", `linha.${l.id}.Tnegativo`, `${nome}: o horizonte de recuperação (T) não pode ser negativo.`, S.perda);
    const prazoDigitado = (l.T ?? 0) > LIMITE_DIGITACAO_ANOS || (D ?? 0) > LIMITE_DIGITACAO_ANOS;
    if (prazoDigitado) L.erro("perda", `linha.${l.id}.prazoDigitado`, textoPrazoDigitado(nome), S.perda);
    if (l.T === 0 && l.d !== null && l.r !== null && l.d > l.r) L.erro("perda", `linha.${l.id}.Tzero`, `${nome}: horizonte de recuperação (T) de zero ano com perda a recuperar (d maior que r). Informe T maior que zero ou corrija d e r.`, S.perda);
    if (l.d !== null && l.r !== null && (l.r < 0 || l.r > l.d)) L.erro("perda", `linha.${l.id}.rfaixa`, `${nome}: r deve ficar entre 0% e o valor de d.`);
    if (comp.tipo === "cava_alagada" && l.r !== null && l.d !== null) {
      if (l.r === 0) L.aviso("perda", `linha.${l.id}.lago0`, `${nomeComp}: a cava convertida em lago não equivale automaticamente ao ecossistema anterior (NT 028/2026, seção 3.4); r = 0 pede demonstração no parecer, e o déficit residual dos serviços terrestres suprimidos continua apurado.`, S.residuo);
      else if (l.r === l.d && l.d === 1) L.aviso("perda", `linha.${l.id}.lagoIntegral`, `${nomeComp}: a cava convertida em lago pode manter parte dos atributos, e a perda integral e perpétua de todos eles exige justificativa no parecer (NT 028/2026, seção 3.4).`, S.residuo);
    }
    if (l.d === 1 && comp.tipo !== "cava" && comp.tipo !== "cava_alagada") L.aviso("perda", `linha.${l.id}.d1`, `${nomeComp}: d = 100% fora da cava. O valor de d = 100% fora da cava exige justificativa: acessos, pátios, pilhas, margens e trechos a jusante pedem valor próprio, justificado no parecer.`, S.perda);
    if (comp.areaHa === null || !(comp.areaHa > 0) || l.d === null || l.T === null || l.r === null || t === null || D === null || D < 0 || l.T < 0 || prazoDigitado) continue;
    if (l.d < 0 || l.d > 1 || l.r < 0 || l.r > l.d) continue;
    const A = comp.areaHa;
    const traj: Trajeto = { area: A, d: l.d, r: l.r, espera: t + D, T: l.T };
    const total = perdaInterina(traj);
    const pas = perdaAte(traj, t);
    const entradas = [
      ent("A", hectares(A), comp.fonte),
      ent("d", porcento(l.d, 1), fonteL),
      ent("t (anos da lavra ao acordo)", numCurto(t, 3), caso.datas.fonteInicio),
      ent("D (anos do acordo ao fim da reconformação)", dataValida(caso.reconformacao.dataConclusao) ? `${numCurto(D, 2)} (do acordo à conclusão prevista em ${dataBR(caso.reconformacao.dataConclusao)})` : numCurto(D, 2), caso.reconformacao.fonte),
      ent("T", `${numCurto(l.T, 2)} anos`, fonteL),
      ent("r", porcento(l.r, 1), fonteL),
    ];
    const conta = `${num(A, 2)} × ${numCurto(l.d, 4)} × ${numCurto(t, 3)} + ${num(A, 2)} × ${numCurto(l.d, 4)} × ${numCurto(D, 2)} + ${num(A, 2)} × (${numCurto(l.d, 4)} + ${numCurto(l.r, 4)}) ÷ 2 × ${numCurto(l.T, 2)} = ${num(total, 2)} ha-ano`;
    res.trajeto = traj;
    res.interina = numero(`pi.${l.id}`, `Perda interina, ${nome}`, total, "ha-ano", "PI = A × d × t + A × d × D + A × (d + r) ÷ 2 × T", conta, entradas, S.perda);
    res.passada = numero(`pi.${l.id}.passada`, `Perda passada, ${nome}`, pas, "ha-ano", "A × d × t", `${num(A, 2)} × ${numCurto(l.d, 4)} × ${numCurto(t, 3)} = ${num(pas, 2)} ha-ano`, entradas, S.perda);
    res.futura = numero(`pi.${l.id}.futura`, `Perda futura, ${nome}`, total - pas, "ha-ano", "A × d × D + A × (d + r) ÷ 2 × T", `${num(total, 2)} − ${num(pas, 2)} = ${num(total - pas, 2)} ha-ano`, entradas, S.perda, "Projetada e revisável nos marcos, sem alterar a perda já ocorrida.");
    res.residualEquivalente = numero(`res.${l.id}`, `Dano residual, ${nome}`, A * l.r, "ha", "A × r", `${num(A, 2)} × ${numCurto(l.r, 4)} = ${num(A * l.r, 2)} ha equivalentes`, entradas, S.residuo);
  }
  // Cava alagada (NT 028/2026, seção 3.4)
  if (caso.componentes.some((k) => k.tipo === "cava_alagada")) {
    const ca = caso.cavaAlagada ?? { estabilidadeMargens: { resposta: "nao_apurado", evidencia: "" }, seguranca: { resposta: "nao_apurado", evidencia: "" }, semContaminacaoLencol: { resposta: "nao_apurado", evidencia: "" } };
    const faltam = [
      ["estabilidade das margens", ca.estabilidadeMargens],
      ["segurança contra acidentes", ca.seguranca],
      ["ausência de contaminação do lençol freático", ca.semContaminacaoLencol],
    ].filter(([, x]) => (x as { resposta: string }).resposta !== "sim").map(([n]) => n as string);
    if (faltam.length > 0) L.aviso("recuperar", "cavaAlagada.demonstracao", `Cava alagada: a permanência admitida pelo plano exige demonstração técnica de ${faltam.join(", ")} (NT 028/2026, seção 3.4).`, S.residuo);
    L.info("perda", "cavaAlagada.residual", "Cava alagada: o déficit residual dos serviços terrestres suprimidos continua apurado (NT 028/2026, seção 3.4).", S.residuo);
  }
  if (caso.linhas.length === 0) L.erro("perda", "linhas.vazio", "Inclua ao menos uma linha de perda (componente e atributo).", S.perda);
  for (const c of caso.componentes) {
    if (!caso.linhas.some((l) => l.componenteId === c.id)) L.erro("perda", `comp.${c.id}.semLinha`, `${c.nome.trim() || NOME_COMPONENTE[c.tipo]}: falta a linha de perda deste componente.`, S.perda);
  }

  // Agregação (NT 028/2026, seção 3.3): na falta de regra própria, a linha do atributo de maior perda;
  // a agregação justificada usa pesos declarados que somam um.
  const porComp = new Map<string, ResultadoLinha[]>();
  for (const l of linhas) porComp.set(l.componenteId, [...(porComp.get(l.componenteId) ?? []), l]);
  const multiplos = [...porComp.values()].some((v) => v.length > 1);
  let agregacaoBloqueada = false;
  if (multiplos) {
    if (caso.agregacao.regra === "pesos") {
      if (vazio(caso.agregacao.justificativa)) {
        agregacaoBloqueada = true;
        L.erro("perda", "agregacao.justificativa", "A regra de pesos exige justificativa no parecer: diga por que os atributos se agregam e de onde vêm os pesos (NT 028/2026, seção 3.3).", S.perda);
      }
      for (const grupo of porComp.values()) {
        if (grupo.length < 2) continue;
        const dados = grupo.map((r) => caso.linhas.find((l) => l.id === r.id));
        const nomeComp = grupo[0]?.nome.split(",")[0] ?? "componente";
        const faltando = dados.filter((l) => !l || l.peso === null || !Number.isFinite(l.peso) || l.peso < 0 || l.peso > 1);
        if (faltando.length > 0) {
          agregacaoBloqueada = true;
          L.erro("perda", `agregacao.peso.${grupo[0]?.componenteId}`, `${nomeComp}: informe o peso de cada atributo, entre 0 e 1.`, S.perda);
          continue;
        }
        const somaPesos = soma(dados.map((l) => l?.peso ?? 0));
        if (somaPesos > 1 + 1e-6) {
          agregacaoBloqueada = true;
          L.erro("perda", `agregacao.soma.${grupo[0]?.componenteId}`, `${nomeComp}: os pesos somam ${numCurto(somaPesos, 4)}, mais que 1. A perda do componente não pode exceder a área multiplicada pelo tempo (NT 028/2026, seção 3.3).`, S.perda);
          continue;
        }
        if (somaPesos < 1 - 1e-6) {
          agregacaoBloqueada = true;
          L.erro("perda", `agregacao.soma.${grupo[0]?.componenteId}`, `${nomeComp}: os pesos somam ${numCurto(somaPesos, 4)}; a NT 028/2026, seção 3.3, pede pesos declarados que somem 1.`, S.perda);
          continue;
        }
        grupo.forEach((r, i) => (r.peso = dados[i]?.peso ?? 0));
      }
      if (!agregacaoBloqueada) L.info("perda", "agregacao.pesos", "Regra de agregação: em cada componente com mais de um atributo, a perda é a soma das linhas multiplicadas pelos pesos declarados, que somam 1 (NT 028/2026, seção 3.3).", S.perda);
    } else {
      for (const grupo of porComp.values()) {
        if (grupo.length < 2) continue;
        const maior = grupo.reduce((a, b) => ((b.interina?.valor ?? -1) > (a.interina?.valor ?? -1) ? b : a));
        for (const l of grupo) l.usada = l === maior;
      }
      L.info("perda", "agregacao.maior", "Regra de agregação: em cada componente, entra a linha do atributo de maior perda; as demais ficam registradas e não se somam (NT 028/2026, seção 3.3).", S.perda);
    }
  }

  const usadas = linhas.filter((l) => l.usada);
  const completas = usadas.every((l) => l.interina && l.passada && l.futura && l.residualEquivalente) && usadas.length > 0 && caso.componentes.every((c) => caso.linhas.some((l) => l.componenteId === c.id));
  let perda: CalculoMineracao["perda"] = null;
  let compensacao: CalculoMineracao["compensacao"] = null;
  // 1.5.9: perda passada para os juros por parcela anual da compensação paga em dinheiro (regra da própria nota do módulo).
  let basePassada: BasePerdaPassada | null = null;
  if (completas && !agregacaoBloqueada) {
    const v = (f: (l: ResultadoLinha) => Numero | null): number => soma(usadas.map((l) => l.peso * (f(l)?.valor ?? 0)));
    const pas = v((l) => l.passada);
    const fut = v((l) => l.futura);
    const tot = v((l) => l.interina);
    const res = v((l) => l.residualEquivalente);
    const taL = dataValida(caso.datas.inicioLavra) && dataValida(caso.datas.acordo) ? anosEntre(caso.datas.inicioLavra, caso.datas.acordo) : null;
    if (taL !== null)
      basePassada = {
        P: pas,
        PI: tot,
        R: res,
        ta: taL,
        cum: (tau: number) =>
          usadas.reduce((s, l) => {
            const tl = l.t || 0;
            const desloc = (dataValida(caso.datas.inicioLavra) && dataValida(l.inicio) ? anosEntre(caso.datas.inicioLavra, l.inicio as string) : null) ?? 0;
            return s + (tl > 0 ? (l.peso * (l.passada?.valor ?? 0) * Math.max(0, Math.min(tau - desloc, tl))) / tl : 0);
          }, 0),
      };
    const entradas = usadas.map((l) => ent(l.peso === 1 ? l.nome : `${l.nome} (peso ${numCurto(l.peso, 4)})`, haAno(l.interina?.valor ?? 0, 2), FONTE_RESULTADO));
    perda = {
      passada: numero("pi.passada", "Perda passada, do início da lavra ao acordo", pas, "ha-ano", "Σ [peso × A × d × t]", `${num(pas, 2)} ha-ano`, entradas, S.perda),
      futura: numero("pi.futura", "Perda futura, do acordo ao fim da recuperação", fut, "ha-ano", "Σ peso × [A × d × D + A × (d + r) ÷ 2 × T]", `${num(fut, 2)} ha-ano`, entradas, S.perda),
      interina: numero("pi", "Perda interina", tot, "ha-ano", "Passada + futura", `${num(pas, 2)} + ${num(fut, 2)} = ${num(tot, 2)} ha-ano`, entradas, S.perda),
      residualEquivalente: numero("res", "Dano residual", res, "ha", "Σ peso × A × r", `${num(res, 2)} ha equivalentes`, usadas.map((l) => ent(l.nome, `${num(l.residualEquivalente?.valor ?? 0, 2)} ha`, FONTE_RESULTADO)), S.residuo),
    };
    const perdaP = somarPerdas(usadas.map((l) => ({ peso: l.peso, perda: ponderarPerda({ acumulada: (x: number) => perdaAte(l.trajeto as Trajeto, x), ta: l.t as number, fim: (l.trajeto as Trajeto).espera + (l.trajeto as Trajeto).T, residual: l.residualEquivalente?.valor ?? 0 }) })));
    const areas = dimensionarCompensacao({ PI: tot, residuo: res, perda: perdaP, permanencia: caso.compensacao.permanencia, secaoPerda: S.perda, secaoResiduo: S.residuo });
    areas.areaTotal.observacao = "Dimensionamento pela convenção da seção 3.3. O projeto de vegetação não basta para provar a reposição de solo, de função hídrica ou de relevo.";
    if (basePassada && areas.ponderada) basePassada = { ...(basePassada as BasePerdaPassada), ponderada: { Pc: perdaP.Pc, P0: perdaP.P0, F: perdaP.F, R: perdaP.R } };
    if (!areas.ponderada && res > 0) L.aviso("recuperar", "residuo.semPermanencia", avisoResidualSemPermanencia(areas.areaResiduo.valor, S.residuo), S.residuo);
    conferirCorrecao(L, "recuperar", S.plano, caso.compensacao.correcao);
    const custo = custoDaCompensacao(L, "recuperar", S.plano, areas.areaTotal.valor, caso.compensacao, { fonte: caso.orcamentos.compensacao, ctx: ORCAMENTO_MINERACAO });
    if (caso.compensacao.tecnica === "conducao") L.info("recuperar", "comp.conducao", "A condução da regeneração só se adota, na cava ou na área de compensação, se o diagnóstico demonstrar sua suficiência.", S.plano);
    compensacao = { ...areas, custo };
  }

  // Recuperação pelo plano
  if (caso.recuperacao.emDinheiro) L.erro("recuperar", "recuperacao.dinheiro", ERRO_RECUPERACAO_DINHEIRO);
  let recuperacao: Numero | null = null;
  const orc = caso.recuperacao.orcamentoTotal;
  const orcHa = caso.recuperacao.orcamentoPorHa;
  const orcFonte = caso.orcamentos.recuperacao;
  for (const m of faltasDoOrcamento(orcFonte, "Recuperação", orc.valor !== null ? orc : orcHa, orc.valor !== null || orcHa.valor !== null, ORCAMENTO_MINERACAO)) L.erro("recuperar", "orcamento.recuperacao", m, S.plano);
  if (orcFonte.fonte === "quadro_a7") L.aviso("recuperar", "orcamento.portaria", "A Portaria Ibama nº 118/2022 só serve para a revegetação e para a compensação: solo, relevo, drenagem e estabilidade pedem o orçamento do plano (NT 028/2026, seção 3.2).", S.plano);
  if (orc.valor !== null) recuperacao = numero("rec", "Plano de recuperação (obrigação de fazer)", orc.valor, "R$", "Orçamento do plano", reais(orc.valor), [entP("Orçamento", orc, reais(orc.valor))], S.plano);
  else if (orcHa.valor !== null && area !== null) recuperacao = numero("rec", "Plano de recuperação (obrigação de fazer)", orcHa.valor * area, "R$", "Orçamento por hectare × área degradada", `${reais(orcHa.valor)} × ${num(area, 2)} ha = ${reais(orcHa.valor * area)}`, [entP("Orçamento por hectare", orcHa, reais(orcHa.valor)), ent("Área degradada", hectares(area), SOMA_AREAS)], S.plano, "Dimensiona a obrigação de fazer e a garantia; não quita as demais parcelas.");
  if (vazio(caso.recuperacao.plano)) L.aviso("recuperar", "plano", "Descreva o plano de recuperação (reconformação, estabilização, drenagem, solo, revegetação, uso final, cronograma e indicadores).", S.plano);

  // Clima
  let clima: CalculoMineracao["clima"] = null;
  const C = caso.clima.estoqueC.valor;
  const preco = caso.clima.preco.valor;
  const cambio = caso.clima.cambio.valor;
  if (C === null) L.erro("clima", "clima.C", "Informe o estoque de carbono por hectare (de preferência pela calculadora de carbono do IPAM).", S.clima);
  else if (vazio(caso.clima.estoqueC.fonte)) L.aviso("clima", "clima.Cfonte", "Informe a fonte do estoque de carbono.", S.clima);
  if (preco === null) L.erro("clima", "clima.preco", "Informe o preço por tonelada (referência do Protocolo do CNJ: US$ 5,00).", S.clima);
  else if (preco < 5) L.erro("clima", "clima.precoMinimo", "Preço abaixo da referência de US$ 5,00 do Protocolo do CNJ.", S.clima);
  const ptaxFalta = pendenciaPtax(caso.atualizacao, caso.clima.cambio, caso.datas.inicioLavra);
  if (ptaxFalta) L.erro("clima", "clima.cambio", ptaxFalta, S.clima);
  else if (cambio === null) L.erro("clima", "clima.cambio", "Informe a data do início da lavra para a calculadora buscar a cotação do dólar (PTAX) do dia, ou informe o câmbio com a data e a fonte.", S.clima);
  else if (!caso.clima.cambio.tabela && vazio(caso.clima.cambio.fonte)) L.erro("clima", "clima.cambioFonte", "Informe a fonte do câmbio informado à mão.", S.clima);
  else if (caso.clima.cambio.dataBase === null) L.aviso("clima", "clima.cambioData", "Informe a data-base do câmbio.", S.clima);
  { const a = pendenciaSeries(caso.atualizacao); if (a) L.erro("clima", "atualizacao.dataBase", a, S.clima); }
  L.info("clima", "clima.solo", "O carbono do solo removido fica fora deste roteiro, salvo avaliação própria do destino e da transformação do solo.", S.clima);
  if (C !== null && preco !== null && preco >= 5 && cambio !== null && areaSuprimida !== null) {
    const E = areaSuprimida * C * FATOR_C_PARA_CO2;
    const pR = preco * cambio;
    const emissao = numero("e", "Emissão da vegetação suprimida", E, "tCO2", "A_suprimida × C × 3,67", `${num(areaSuprimida, 2)} × ${numCurto(C, 3)} × 3,67 = ${num(E, 2)} tCO₂`, [ent("A_suprimida", hectares(areaSuprimida), SOMA_AREAS), entP("C (tC/ha)", caso.clima.estoqueC, numCurto(C, 3))], S.clima);
    const precoReaisPorT = numero("clima.preco", "Preço em reais por tonelada", pR, "R$/t", "Preço (US$) × câmbio", `US$ ${num(preco, 2)} × ${reaisCentavos(cambio)} = ${reaisCentavos(pR)}`, [entP("Preço", caso.clima.preco, `US$ ${num(preco, 2)}`), entS("Câmbio", caso.clima.cambio, reaisCentavos(cambio))], S.clima);
    const valorIntegral = numero("clima.valor", "Dano climático", E * pR, "R$", "DC = A_suprimida × C × 3,67 × P", `${num(E, 2)} × ${reaisCentavos(pR)} = ${reais(E * pR)}`, [], S.clima, "A recuperação não reduz a parcela climática.");
    let creditoPrevisto: Numero | null = null;
    const cc = caso.clima.contaCarbono;
    if (cc.fixacaoPrevistaTCO2 !== null && cc.fixacaoPrevistaTCO2 > 0) {
      const motivos: string[] = [];
      if (cc.protecaoPermanente.resposta !== "sim") motivos.push("sem proteção permanente demonstrada");
      if (!cc.declaracaoNaoDuplaImputacao) motivos.push("sem a vedação de imputar as mesmas toneladas a outra parcela ou acordo");
      if (vazio(cc.metodo)) motivos.push("sem o método de medição nos marcos");
      if (motivos.length) L.aviso("clima", "conta.condicoes", `Conta de carbono sem crédito: ${motivos.join("; ")}.`, S.clima);
      else creditoPrevisto = numero("clima.credito", "Fixação prevista creditável (projeção)", Math.min(cc.fixacaoPrevistaTCO2, E), "tCO2", "mín(fixação prevista, emissão)", `mín(${num(cc.fixacaoPrevistaTCO2, 2)}; ${num(E, 2)})`, [ent("Método", cc.metodo, "conta de carbono, no quadro \"Plano, conta de carbono e prova do proveito\"")], S.clima, "Só a medição nos marcos gera crédito; a garantia cobre o saldo não creditado desde a assinatura, e o que não for fixado até o marco de resultado é pago em dinheiro.");
    }
    clima = { emissao, precoReaisPorT, valorIntegral, creditoPrevisto };
  }

  // Volumes
  if (caso.volumes.vendidoM3 === null && caso.volumes.movimentadoM3 === null && caso.volumes.aproveitavelM3 === null) {
    L.aviso("volumes", "volumes.vazio", "Informe os volumes movimentado, aproveitável e vendido, com o método e a incerteza. São grandezas diferentes.", S.volumes);
  } else if (vazio(caso.volumes.metodo)) L.aviso("volumes", "volumes.metodo", "Informe o método de estimativa dos volumes (topografia da cava, modelos de terreno, documentos de venda).", S.volumes);

  if (caso.volumes.vendidoM3 !== null && caso.volumes.movimentadoM3 !== null && caso.volumes.vendidoM3 > caso.volumes.movimentadoM3)
    L.aviso("volumes", "volumes.vendidoMaior", `O volume vendido (${numCurto(caso.volumes.vendidoM3, 2)} m³) é maior que o volume extraído (${numCurto(caso.volumes.movimentadoM3, 2)} m³). Confira os dois volumes, a unidade e a conversão.`, S.volumes);

  // Proveito
  const pv = caso.proveito;
  let bruto: Numero | null = null;
  if (pv.estado === "comprovado") {
    if (pv.medida === null) L.erro("proveito", "proveito.medida", "Escolha uma medida do proveito: receita da venda ou custos evitados. Não se somam medidas da mesma vantagem.", S.proveito);
    if (pv.medida === "receita_venda") {
      const vol = caso.volumes.vendidoM3;
      if (vol === null) L.erro("proveito", "proveito.volume", "Informe o volume vendido.", S.proveito);
      if (pv.volumeVendidoProvado.resposta !== "sim") L.erro("proveito", "proveito.volumeProva", "O volume vendido precisa estar demonstrado.", S.proveito);
      if (pv.origemPreco === null) L.erro("proveito", "proveito.origemPreco", "Diga de onde vem o preço: nota de venda ou preço oficial de referência.", S.proveito);
      if (pv.origemPreco === "preco_oficial" && pv.volumeVendidoProvado.resposta !== "sim") L.erro("proveito", "proveito.oficial", "Preço oficial só supre a nota de venda quando o volume vendido estiver provado.", S.proveito);
      if (pv.precoPorM3.valor === null) L.erro("proveito", "proveito.preco", "Informe o preço por metro cúbico.", S.proveito);
      if (vol !== null && pv.volumeVendidoProvado.resposta === "sim" && pv.precoPorM3.valor !== null && pv.origemPreco !== null) {
        // 1.5.18 (NT 028/2026, seção 3.7; REsp 1.923.855/SC): a receita da venda conta sem desconto dos custos da lavra ilegal.
        const v = Math.max(0, vol * pv.precoPorM3.valor);
        bruto = numero(
          "proveito.bruto",
          "Proveito: receita da venda do minério",
          v,
          "R$",
          "Volume vendido × preço",
          `${num(vol, 0)} m³ × ${reaisCentavos(pv.precoPorM3.valor)} = ${reais(v)}`,
          [ent("Volume vendido", `${num(vol, 0)} m³`, caso.volumes.metodo || pv.volumeVendidoProvado.evidencia), entP("Preço", pv.precoPorM3, reaisCentavos(pv.precoPorM3.valor)), ent("Origem do preço", pv.origemPreco === "nota_venda" ? "nota de venda" : "preço oficial de referência", pv.precoPorM3.fonte)],
          FONTE_RECEITA_DA_VENDA,
          "Sem desconto dos custos da lavra ilegal.",
        );
      }
    }
    if (pv.medida === "custos_evitados") {
      if (pv.custosEvitados.valor === null) L.erro("proveito", "proveito.evitados", "Informe os custos evitados de licenciamento e de controle ambiental. O custo do plano de recuperação não entra: já é obrigação de fazer.", S.proveito);
      else bruto = numero("proveito.bruto", "Proveito: custos evitados", pv.custosEvitados.valor, "R$", "Custos evitados de licenciamento e de controle ambiental", reais(pv.custosEvitados.valor), [entP("Custos evitados", pv.custosEvitados, reais(pv.custosEvitados.valor))], S.proveito);
    }
    if (vazio(pv.prova)) L.aviso("proveito", "proveito.prova", "Indique a prova: levantamento da cava, notas fiscais, contratos, registros de transporte, declarações à ANM.", S.proveito);
  }
  const naoAbatidos: { pagamento: PagamentoFederal; motivo: string }[] = [];
  let abativeis = 0;
  for (const pg of pv.pagamentosFederais) {
    if (pg.tipo === "cfem") naoAbatidos.push({ pagamento: pg, motivo: "A compensação financeira pela exploração mineral difere da restituição do produto da lavra e não se abate." });
    else if (pg.situacao === "titulo_nao_cumprido") naoAbatidos.push({ pagamento: pg, motivo: "Título ou acordo ainda não cumprido: registra-se na memória, sem abatimento, para evitar dupla cobrança quando for pago (NT 028/2026, seção 3.7)." });
    else if (pg.valor === null) naoAbatidos.push({ pagamento: pg, motivo: "Sem valor." });
    else if (vazio(pg.documento)) naoAbatidos.push({ pagamento: pg, motivo: "Sem documento do recolhimento, título ou acordo." });
    else if (!pg.identidadeReconhecida || vazio(pg.decisao)) naoAbatidos.push({ pagamento: pg, motivo: "Sem decisão que reconheça a identidade entre a vantagem e o valor recuperado pela União pelo mesmo objeto." });
    else abativeis += pg.valor;
  }
  let deducao: Numero | null = null;
  let exigivel: Numero | null = null;
  if (bruto) {
    const ded = Math.min(abativeis, bruto.valor);
    deducao = numero("proveito.deducao", "Restituição à União pelo mesmo objeto (guardada à parte)", ded, "R$", "mín(restituições com documento e identidade reconhecida; proveito)", `mín(${reais(abativeis)}; ${reais(bruto.valor)}) = ${reais(ded)}`, pv.pagamentosFederais.filter((p) => p.tipo === "restituicao").map((p) => ent(p.objeto || "pagamento", reais(p.valor ?? 0), p.documento)), S.proveito, "Até o limite do proveito; nunca negativa; vedada a compensação com as parcelas ecológicas. A CFEM nunca se deduz.");
    exigivel = numero("proveito", "Proveito exigível", bruto.valor - ded, "R$", "Proveito − restituição reconhecida", `${reais(bruto.valor)} − ${reais(ded)} = ${reais(bruto.valor - ded)}`, [], S.proveito);
  }

  // Água e contaminação
  const ag = caso.agua;
  if (ag.atingida.resposta === "sim" && ag.fichas.length === 0) L.aviso("agua", "agua.fichas", "Houve dano a curso d’água: preencha a ficha por trecho e atributo.", S.agua);
  for (const f of ag.fichas) if (vazio(f.trecho)) L.aviso("agua", `agua.${f.id}`, "Ficha hídrica sem identificação do trecho.", S.agua);
  const tox = toxicoEfetivo(caso);
  const contam = [tox.garimpoSemApurar ? "sim" : tox.resposta, ag.rejeitos.resposta, ag.contaminacao.resposta];

  // União
  const alertaUniao: string[] = [];
  const u = caso.uniao;
  const itensU: [Circunstancia, string][] = [
    [u.rioFederal, "rio que banhe mais de um Estado, como o Tocantins e o Araguaia (CF, art. 20, III)"],
    [u.terraIndigena, "terra tradicionalmente ocupada por indígenas (CF, art. 20, XI)"],
    [u.ucFederal, "unidade de conservação federal"],
  ];
  for (const [x, nome] of itensU) {
    if (x.resposta === "sim") alertaUniao.push(`A lavra ou a dragagem atingiu ${nome}: examinar a atuação conjunta com o Ministério Público Federal.`);
    else if (x.resposta === "nao_apurado") L.aviso("rito", `uniao.${nome.slice(0, 12)}`, `Não apurado se a lavra atingiu ${nome}. Havendo, examina-se a atuação conjunta com o MPF.`, S.uniao);
  }
  for (const a of alertaUniao) L.aviso("rito", "uniao", a, S.uniao);
  L.info("resultado", "anm.mpf", AVISO_ESFERA_FEDERAL, S.uniao);

  // Parcelas
  const parcelas: Parcela[] = [];
  const P = (p: Omit<Parcela, "fisico"> & { fisico?: Numero[] }): void => void parcelas.push({ fisico: [], ...p });
  P({ id: "recuperacao", nome: "Plano de recuperação de área degradada", estado: recuperacao ? "quantificada" : "pendente_prova", valor: recuperacao, natureza: "fazer", motivo: recuperacao ? "Obrigação de fazer; dimensiona a garantia e não quita as demais parcelas." : "Sem orçamento do plano.", diligencia: recuperacao ? "" : "Juntar o orçamento do plano, com composições oficiais de custo de obras (quesito g do Anexo I).", secao: S.plano });
  P({ id: "compensacao", nome: "Compensação da perda interina e do residual", estado: compensacao?.custo ? "quantificada" : "pendente_prova", valor: compensacao?.custo ?? null, fisico: perda && compensacao ? [perda.interina, perda.residualEquivalente, compensacao.areaTotal] : [], natureza: caso.compensacao.forma === "especie" ? "fazer" : "dinheiro", motivo: compensacao?.custo ? (caso.compensacao.forma === "especie" ? "Em espécie: obrigação de fazer." : "Paga pelo custo do projeto.") : "Faltam entradas da trajetória ou do custo.", diligencia: compensacao?.custo ? "" : "Completar d, t, D, T e r por componente e atributo, e o custo por hectare.", secao: S.perda });
  P({
    id: "agua",
    nome: "Dano aos recursos hídricos",
    estado: ag.atingida.resposta === "nao" ? "nao_aplicavel" : "pendente_prova",
    valor: null,
    natureza: "registro",
    motivo: ag.atingida.resposta === "sim" ? "Parcela não quantificada: ficha própria por trecho e atributo, sem conversão automática em hectare-ano." : ag.atingida.resposta === "nao" ? `Sem dano a curso d’água (${ag.atingida.evidencia || "sem evidência registrada"}).` : "Não apurado se houve carreamento, assoreamento ou alteração do leito.",
    diligencia: ag.atingida.resposta === "nao" ? "" : "Ficha por trecho: conexão a jusante, extensão, volume sedimentado, duração, receptor, evidência e referência (quesito f do Anexo I).",
    secao: S.agua,
  });
  P({
    id: "contaminacao",
    nome: "Contaminação ou rejeitos",
    estado: contam.includes("sim") ? "exige_pericia" : contam.every((x) => x === "nao") ? "nao_aplicavel" : "pendente_prova",
    valor: null,
    natureza: "registro",
    motivo: contam.includes("sim") ? "Pendente de perícia: o roteiro simplificado não estima esta parcela, e ela não vale zero." : contam.every((x) => x === "nao") ? "Sem indício de produto tóxico, rejeitos ou contaminação." : "Não apurado se há indício de produto tóxico, rejeitos ou contaminação.",
    diligencia: contam.includes("sim") ? "Avaliação especializada (meios, pontos de coleta e extensão), com comunicação à vigilância em saúde quando pertinente." : contam.every((x) => x === "nao") ? "" : "Triagem documentada do método de beneficiamento e vistoria (quesito e do Anexo I).",
    secao: S.agua,
  });
  P({ id: "clima", nome: "Dano climático", estado: clima ? "quantificada" : "pendente_prova", valor: clima?.valorIntegral ?? null, fisico: clima ? [clima.emissao] : [], natureza: "dinheiro", motivo: clima ? "Emissão da vegetação suprimida ao preço de referência." : "Faltam a área suprimida, o estoque de carbono, o preço ou o câmbio.", diligencia: clima ? "" : "Quesito i do Anexo I.", secao: S.clima });
  P({
    id: "proveito",
    nome: "Proveito econômico ilícito",
    estado: exigivel ? "quantificada" : pv.estado === "inexistente" ? (vazio(pv.prova) ? "pendente_prova" : "sem_indicio") : "pendente_prova",
    valor: exigivel,
    natureza: "dinheiro",
    motivo: exigivel ? "Vantagem provada; a restituição à União pelo mesmo objeto fica guardada à parte." : pv.estado === "inexistente" ? (vazio(pv.prova) ? "Informado que não há indício de vantagem, sem a fonte." : `Sem indício de vantagem econômica (${pv.prova}). Fica fora da conta, sem quitação.`) : "Sem prova da vantagem, a parcela fica não quantificada e não se presume.",
    diligencia: exigivel || (pv.estado === "inexistente" && !vazio(pv.prova)) ? "" : "Provar volume vendido, preço e custos, ou os custos evitados (quesito j do Anexo I).",
    secao: S.proveito,
  });
  const dm = caso.danoMoral;
  const crit = [dm.contribuicaoCausal, dm.situacaoSocioeconomica, dm.extensaoPerenidade, dm.gravidadeCulpa, dm.proveitoObtido];
  if (dm.valorArbitrado !== null && crit.some(vazio)) L.aviso("dano_moral", "dm.criterios", "Explique cada critério do REsp 2.200.069/MT antes de lançar o valor.", S.danoMoral);
  const rito = ritoMineracao(caso);
  const afast = avaliarAfastamento(dm.afastamento, rito.faixa === 3);
  for (const f of afast.estado === "recusado" ? afast.faltas : []) L.erro("dano_moral", "dm.afastamento", `Afastamento do dano moral coletivo recusado: ${f}`, S.danoMoral);
  const dmOk = afast.estado !== "afastado" && dm.valorArbitrado !== null && !crit.some(vazio);
  P({ id: "dano_moral", nome: "Dano moral coletivo", estado: afast.estado === "afastado" ? "nao_aplicavel" : dmOk ? "quantificada" : "a_arbitrar", valor: dmOk ? numero("dm", "Dano moral coletivo arbitrado", dm.valorArbitrado as number, "R$", "Arbitramento motivado", reais(dm.valorArbitrado as number), [], S.danoMoral) : null, natureza: "dinheiro", motivo: afast.estado === "afastado" ? `Afastada com decisão motivada: ${afast.fundamento}. Entra nos totais com R$ 0.` : dmOk ? "Arbitrado com motivação própria. Soma-se ao desembolso." : "A arbitrar, com motivação.", diligencia: afast.estado === "afastado" || dmOk ? "" : "Arbitrar com os critérios do REsp 2.200.069/MT.", secao: S.danoMoral });

  if (caso.multaInformada !== null) L.info("resultado", "multa", `Multa de ${reais(caso.multaInformada)} registrada só como informação: é sanção, não abate a reparação nem serve de teto ou de piso.`, S.multa);

  const deducoes = conciliarDeducoes(L, "resultado", S.multa, caso.deducoes ?? [], parcelas.map((p) => ({ id: p.id, nome: p.nome, valor: p.valor?.valor ?? null })), S.multa, S.multa);
  const dmcContas = dmcNasContas({ origem: afast.estado === "afastado" ? "afastado" : "arbitrado", valor: dmOk ? (dm.valorArbitrado as number) : null, dataBase: dm.dataBase, fundamentoAfastamento: afast.fundamento, secao: S.danoMoral, abatido: deducoes.porParcela["dano_moral"] });
  const cenarios = cenariosMineracao(caso, { recuperacao, compensacao: compensacao?.custo ?? null, clima, proveito: exigivel, parcelas, areaHa: area, dmc: dmcContas, basePassada, abatidos: deducoes.porParcela, deducoes: deducoes.aceitas });
  for (const p of rito.pendencias) L.aviso("rito", `rito.${p.id}`, `Rito: “${p.pergunta}” está não apurado e pode levar à faixa ${p.podeLevarA}. Diligência: ${p.diligencia}`, S.rito);

  const piso =
    caso.atividade.substancia === "ouro" || caso.agua.toxico.resposta === "sim"
      ? "O valor calculado é piso: o roteiro simplificado não estima a contaminação, que fica pendente de perícia, e não como zero (NT 028/2026, seção 3.5). A Calculadora de Impactos do Garimpo, do Ministério Público Federal, é referência de estrutura; seus parâmetros, construídos para a Amazônia, não se transpõem ao Cerrado tocantinense (NT 028/2026, seção 3.5)."
      : null;
  if (piso) L.aviso("resultado", "piso.ouro", piso, S.agua);
  const restauracao = avaliarRestauracaoAtiva(L, "recuperar", S.plano, caso.restauracaoAtiva, {
    areaRecuperar: area,
    areaCompensacao: compensacao?.areaTotal.valor ?? null,
    tecnicaCompensacao: caso.compensacao.tecnica,
    climaSoCo2Adicional: false,
  });
  return {
    problemas: L.lista,
    areaDegradada: area,
    areaSuprimida,
    linhas,
    perda,
    compensacao,
    recuperacao,
    clima,
    proveito: { bruto, deducao, exigivel, naoAbatidos },
    parcelas,
    deducoes,
    cenarios,
    rito,
    atribuicao: atribuicaoMineracao(caso),
    alertaUniao,
    piso,
    restauracao,
  };
}

function cenariosMineracao(
  caso: CasoMineracao,
  x: { recuperacao: Numero | null; compensacao: Numero | null; clima: CalculoMineracao["clima"]; proveito: Numero | null; parcelas: Parcela[]; areaHa?: number | null; dmc: DmcNasContas; basePassada?: BasePerdaPassada | null; abatidos: Record<string, number>; deducoes: ResultadoDeducoes["aceitas"] },
): CenarioMineracao[] {
  const abertas = x.parcelas.filter((p) => (p.estado === "pendente_prova" || p.estado === "exige_pericia") && p.id !== "dano_moral");
  const parcial = abertas.length > 0;
  const notaParcial = parcial ? [`Memória parcial: não incluem ${abertas.map((p) => `${p.nome.toLowerCase()} (${p.estado === "exige_pericia" ? "exige perícia" : "pendente de prova"})`).join("; ")}.`] : [];
  // As formas de cumprir levam o saldo de cada parcela, depois do já pago ou executado em outra esfera.
  const ab = x.abatidos;
  const abClima = ab["clima"] ?? 0;
  const rec = saldoDaParcela(x.recuperacao?.valor ?? 0, ab["recuperacao"]);
  const comp = saldoDaParcela(x.compensacao?.valor ?? 0, ab["compensacao"]);
  const prov = saldoDaParcela(x.proveito?.valor ?? 0, ab["proveito"]);
  const climaInt = x.clima ? saldoDaParcela(x.clima.valorIntegral.valor, abClima) : null;
  const credito = (x.clima?.creditoPrevisto?.valor ?? 0) * (x.clima?.precoReaisPorT.valor ?? 0);
  const climaB = climaInt === null ? null : credito > 0 ? Math.max(0, climaInt - credito) : climaInt;
  const abFazer = (id: string): number => (ab["recuperacao"] ?? 0) + (id === "tudo_dinheiro" ? 0 : ab["compensacao"] ?? 0);
  const abDinheiro = (id: string): number => abClima + (ab["proveito"] ?? 0) + (id === "tudo_dinheiro" ? ab["compensacao"] ?? 0 : 0);
  const mk = (id: CenarioMineracao["id"], titulo: string, descricao: string, fazer: number, climaD: number | null, extra: number, notas: string[], motivoIgual?: string): CenarioMineracao => {
    const dinheiro = (climaD ?? 0) + prov + extra;
    const din = numero(`cen.${id}.dinheiro`, "A pagar em dinheiro, antes do dano moral coletivo", dinheiro, "R$", "Clima em dinheiro + proveito" + (extra ? " + compensação em dinheiro" : ""), reais(dinheiro), [], S.perda, notaAbatido(abDinheiro(id)));
    const esf = numero(`cen.${id}.esforco`, "Subtotal antes do dano moral coletivo", fazer + dinheiro, "R$", "Obrigações de fazer + dinheiro", reais(fazer + dinheiro), [], S.perda);
    return {
      id,
      titulo,
      descricao,
      fazer: numero(`cen.${id}.fazer`, "Serviço executado pelo responsável (custo estimado)", fazer, "R$", "Plano + projeto em espécie", reais(fazer), [], S.plano, notaAbatido(abFazer(id))),
      climaDinheiro: climaD === null ? null : numero(`cen.${id}.clima`, "Clima, a pagar em dinheiro", climaD, "R$", "Parcela climática em dinheiro", reais(climaD), [], S.clima, notaAbatido(abClima)),
      dinheiro: din,
      esforco: esf,
      esforcoPorHa:
        x.areaHa && x.areaHa > 0
          ? numero(`cen.${id}.esforcoHa`, "Subtotal por hectare, antes do dano moral coletivo", (fazer + dinheiro) / x.areaHa, "R$/ha", "Esforço total ÷ área lavrada", `${reais(fazer + dinheiro)} ÷ ${num(x.areaHa, 2)} ha = ${reais((fazer + dinheiro) / x.areaHa)} por hectare`, [ent("Área lavrada", `${num(x.areaHa, 2)} ha`, SOMA_AREAS)], S.perda)
          : null,
      comDmc: cenarioComDmc(id, din, esf, x.dmc, S.danoMoral),
      parcial,
      notas: [...notas, ...notaParcial],
      ...(motivoIgual ? { motivoIgual } : {}),
      atualizacao: numerosAtualizacao(`cen.${id}`, titulo, { clima: climaD ?? 0, proveito: prov, semAtualizacao: extra }, caso.atualizacao, "NT 028/2026, seção 3.6", x.basePassada, valoresPagos(x.deducoes, { clima: climaD !== null, proveito: true, combate: false, compensacao: id === "tudo_dinheiro" })),
    };
  };
  const semConta = !x.clima ? CLIMA_PENDENTE : x.clima.valorIntegral.valor === 0 ? "porque a lavra não suprimiu vegetação e a emissão é zero" : abClima > 0 && climaInt === 0 ? CLIMA_JA_CUMPRIDO : "sem conta de carbono com as condições da seção 3.6";
  return [
    mk("especie_clima_dinheiro", "Compensação em espécie, clima em dinheiro", "O responsável executa o plano e o projeto de compensação; a parcela climática é paga em dinheiro.", rec + comp, climaInt, 0, []),
    mk("especie_conta_carbono", "Compensação em espécie, clima pela conta de carbono", "O carbono que a vegetação voltar a fixar, sob proteção permanente, cumpre parte da parcela, só por medição nos marcos.", rec + comp, climaB, 0, x.clima?.creditoPrevisto ? ["Previsão: só a medição nos marcos gera crédito; a garantia cobre o saldo desde a assinatura."] : [`Igual à coluna anterior, ${semConta}.`], semConta),
    mk("tudo_dinheiro", "Compensação e clima em dinheiro", "A compensação é paga pelo custo do projeto, e a parcela climática, em dinheiro.", rec, climaInt, comp, [], motivoSemCompensacao(x.compensacao, ab["compensacao"])),
  ];
}
