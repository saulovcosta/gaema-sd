/**
 * Tipos do caso e do resultado.
 *
 * O caso (esquema versionado) guarda todas as entradas com fonte e data-base,
 * de modo que o arquivo JSON exportado baste para refazer a conta.
 * Nenhum campo pede dado pessoal: o caso se identifica por número de
 * procedimento e polígono.
 */

/** Data no formato AAAA-MM-DD. O núcleo nunca lê o relógio do aparelho. */
export type DataISO = string;

export const VERSAO_ESQUEMA = 3 as const;
export const VERSAO_NOTA = "8.2" as const;

export type Evento = "supressao" | "incendio";
export type Modo = "triagem" | "completo";
export type Tecnica = "conducao" | "semeadura" | "plantio";
export type Formacao = "savanica" | "florestal";
export type RegimeProtecao = "reserva_legal" | "app" | "servidao_averbada" | "nenhum";
export type Permanencia = "permanente" | "trinta_anos";
export type Contabilidade = "desconto" | "simples";
export type FormaCompensacao = "especie" | "dinheiro";
export type UnidadeMaterial = "materia_seca" | "carbono";

/** Referência à tabela de triagem de onde veio um valor. */
export interface OrigemTabela {
  id: string;
  versao: string;
  item: string;
}

/** Valor numérico com proveniência. `valor: null` significa "ainda não informado". */
export interface Parametro {
  valor: number | null;
  fonte: string;
  dataBase: DataISO | null;
  tabela: OrigemTabela | null;
}

export interface IntervaloPassado {
  anos: number | null;
  deficitMedio: number | null;
  fonte: string;
}

export interface AreaCarbono {
  regimeProtecao: RegimeProtecao | null;
  /** Uso da área na data do acordo (linha de base), em palavras. */
  usoNaDataDoAcordo: string;
  /** Estoque existente na área na data do acordo, em tCO2 (total da área). */
  linhaDeBaseTCO2: number | null;
  /** Declaração: as toneladas não serão vendidas como crédito nem usadas em outro compromisso. */
  declaracaoNaoComercializacao: boolean;
}

export interface MedicaoArea {
  /** Fixação prevista até o marco, além da linha de base (tCO2). Projeção: nunca conta como cumprimento. */
  previstoTCO2: number | null;
  /** Estoque medido na área na data do marco (tCO2, total da área). */
  estoqueMedidoTCO2: number | null;
  /** Método de medição e parecer técnico que o atesta. */
  metodo: string;
}

export interface MarcoCarbono {
  id: string;
  rotulo: string;
  data: DataISO | null;
  tipo: "trajetoria" | "resultado";
  projeto: MedicaoArea;
  areaRecuperada: MedicaoArea;
  /** Preço de referência do Protocolo do CNJ vigente na data do marco (US$/tCO2e). */
  precoProtocoloUSD: number | null;
  /** Câmbio na data do marco (R$/US$). */
  cambioNaData: number | null;
  /** Fator acumulado do índice pactuado, do acordo até o marco (1 = sem variação). */
  fatorAtualizacao: number | null;
  fonte: string;
}

export interface RevisaoMarco {
  id: string;
  rotulo: string;
  data: DataISO | null;
  deficitMedioObservado: number | null;
  deficitNoMarco: number | null;
  deficitResidualProjetado: number | null;
  prazoRestanteAnos: number | null;
  /** Compensação já satisfeita pelo mesmo objeto, em ha-ano. */
  compensacaoSatisfeitaHaAno: number | null;
  fonte: string;
}

export interface Caso {
  schemaVersion: typeof VERSAO_ESQUEMA;
  versaoNota: typeof VERSAO_NOTA;
  /** Identificador local do arquivo (gerado pela interface). */
  id: string;
  modo: Modo;
  identificacao: {
    procedimento: string;
    poligono: string;
    versaoCalculo: string;
    observacoes: string;
  };
  evento: Evento;
  area: { hectares: number | null; fonte: string };
  fitofisionomia: { id: string | null; descricao: string; formacao: Formacao | null };
  marcos: {
    t0: DataISO | null;
    fonteT0: string;
    t1: DataISO | null;
    tipoT1: "acordo" | "ajuizamento";
    fonteT1: string;
  };
  perda: {
    /** d: déficit inicial, de 0 a 1. */
    deficitInicial: number | null;
    /** r: déficit residual, de 0 a 1. */
    deficitResidual: number | null;
    /** Tr: duração da recuperação, em anos, contada do seu início efetivo (que é t1 quando não há espera). */
    prazoRecuperacaoAnos: number | null;
    /** D: anos de espera entre t1 e o início efetivo da recuperação (seção 5.3). Zero quando começa em t1. */
    esperaAnos: number;
    /**
     * Cenário de recuperação de referência (seção 5.2): só informa, no acordo, quanto seria a perda
     * futura sem a antecipação pactuada. Vazio = linha não calculada.
     */
    referencia: { esperaAnos: number | null; duracaoAnos: number | null; fonte: string };
    fonte: string;
    /** O déficit residual lançado inclui o atributo carbono? */
    residualIncluiCarbono: boolean;
    /**
     * Opcional (seção 5.3): perda passada por intervalos, do evento para o acordo.
     * Vazio = déficit d constante entre t0 e t1.
     */
    intervalosPassados: IntervaloPassado[];
  };
  recuperacao: { tecnica: Tecnica | null; custoPorHa: Parametro };
  compensacao: {
    forma: FormaCompensacao;
    contabilidade: Contabilidade;
    areaProjetoHa: number | null;
    /** g: ganho do projeto, de 0 a 1. */
    ganho: number | null;
    /** tp: prazo para o projeto atingir g, em anos. */
    prazoAnos: number | null;
    permanencia: Permanencia;
    tecnica: Tecnica | null;
    custoPorHa: Parametro;
    fonte: string;
  };
  clima: {
    /** US$ por tCO2 (ou tCO2e). */
    preco: Parametro;
    /** R$ por US$. */
    cambio: Parametro;
    supressao: {
      /** tC por hectare. */
      estoqueCarbono: Parametro;
    };
    incendio: {
      /** M: material combustível, em toneladas de matéria seca por hectare. */
      materialCombustivel: Parametro;
      /** Unidade em que o usuário obteve o número de M. */
      unidadeMaterial: UnidadeMaterial | null;
      fatorCombustao: Parametro;
      /** g de CO2 por kg de matéria seca. */
      fatorEmissao: Parametro;
      acrescimoDemaisGases: boolean;
    };
  };
  contaCarbono: {
    projeto: AreaCarbono & { fixacaoPrevistaTCO2PorHa: Parametro };
    areaRecuperada: AreaCarbono & { fracaoEstoqueRecomposta: Parametro };
    /** Incêndio: o termo traz medidas de prevenção e manejo (aceiros, controle de combustível, monitoramento)? */
    medidasPrevencaoManejo: boolean;
    marcos: MarcoCarbono[];
  };
  proveito: {
    rendaPorHaAno: Parametro;
    anos: number | null;
    medida: string;
    prova: string;
  };
  danoMoral: {
    contribuicaoCausal: string;
    situacaoSocioeconomica: string;
    extensaoPerenidade: string;
    gravidadeCulpa: string;
    proveitoObtido: string;
    valorArbitrado: number | null;
    dataBase: DataISO | null;
  };
  conferencia: {
    /** v: valor anual dos serviços finais, R$/ha/ano. Só conferência. */
    valorServicos: Parametro;
    /** Declaração: o valor v exclui a emissão do evento. */
    vExcluiEmissao: boolean;
    /** Valor da terra comparável, R$/ha. Só teste de consistência. */
    valorTerra: Parametro;
    /** Custo do plantio por hectare, para a configuração mais onerosa (informativa). */
    custoPlantioPorHa: Parametro;
    /** Multa administrativa aplicada: só registro; não abate nem serve de teto. */
    multaInformada: number | null;
  };
  revisoes: RevisaoMarco[];
}

// ---------------------------------------------------------------------------
// Resultado
// ---------------------------------------------------------------------------

export type Unidade = "ha-ano" | "ha" | "tCO2" | "tCO2e" | "R$" | "R$/ha" | "R$/t" | "anos" | "fator" | "razão" | "t-ano" | "ha-ano/ha";

export interface Entrada {
  nome: string;
  valor: string;
  fonte: string;
  dataBase: DataISO | null;
  /** "id versão" da tabela de triagem, quando o valor veio dela. */
  tabela: string | null;
}

/** Todo número exibido carrega fórmula, conta com as entradas, fonte, data-base e versão da tabela. */
export interface Numero {
  id: string;
  rotulo: string;
  valor: number;
  unidade: Unidade;
  formula: string;
  conta: string;
  entradas: Entrada[];
  /** Seção ou quadro da Nota Técnica v8.2. */
  secao: string;
  observacao?: string;
}

export type PassoId =
  | "onde"
  | "quando"
  | "perda"
  | "recuperar"
  | "compensacao"
  | "clima"
  | "proveito"
  | "conferencia"
  | "resultado"
  | "marcos";

export interface Problema {
  nivel: "erro" | "aviso" | "info";
  passo: PassoId;
  codigo: string;
  mensagem: string;
  secao?: string;
}

export interface ResultadoPerda {
  td: Numero;
  passada: Numero;
  futura: Numero;
  total: Numero;
  residualHaEquivalente: Numero;
  /** Perda futura no cenário de referência (informativa); null se não informado. */
  referencia: Numero | null;
  /** Diferença entre o cenário de referência e a trajetória pactuada, em horizonte comum (informativa). */
  diferencaReferencia: Numero | null;
}

export interface ResultadoFator {
  fatorInterina: Numero;
  fatorResiduo: Numero;
  fatorTotal: Numero;
  areaInterina: Numero;
  areaResiduo: Numero;
  areaTotal: Numero;
  /** Linhas intermediárias (perda e ganho por hectare), como no Quadro A10. */
  memoria: Numero[];
  residuoSatisfeito: boolean;
}

export interface ResultadoCompensacao {
  simples: ResultadoFator;
  desconto: ResultadoFator;
  adotada: Contabilidade;
  /** Área exigida pela contabilidade adotada. */
  areaExigida: Numero;
  /** Custo do projeto: área × custo por hectare (obrigação de fazer ou conversão em dinheiro). */
  custoProjeto: Numero | null;
  /** Diferença entre a área informada do projeto e a exigida (positiva = sobra). */
  folgaProjetoHa: number | null;
}

export interface ResultadoClima {
  emissaoCO2: Numero;
  /** No incêndio com acréscimo de 6%: CO2 equivalente. Na supressão, igual à emissão de CO2. */
  emissaoTotal: Numero;
  demaisGases: Numero | null;
  precoReaisPorT: Numero;
  valorIntegral: Numero;
  valorDemaisGases: Numero | null;
  projetoAdicionalHa: Numero | null;
}

export interface CreditoArea {
  previsto: Numero;
  /** Previsto que passaria nas condições (proteção, permanência, declaração). Não é cumprimento. */
  aceitoPrevisto: Numero;
  condicoesAtendidas: boolean;
  motivos: string[];
}

export interface ResultadoMarcoCarbono {
  id: string;
  rotulo: string;
  data: DataISO | null;
  tipo: "trajetoria" | "resultado";
  previsto: number;
  /** Fixado além da linha de base, pela medição; null se ainda não medido. */
  medido: number | null;
  aceito: number;
  saldoTCO2: number;
  excedenteTCO2: number;
  precoReaisPorT: number;
  criterioPreco: string;
  saldoReais: number;
  /** Previsto menos aceito: exigível na data do marco em caso de atraso ou insucesso. */
  diferencaPrevistoAceito: number;
  /** Laudo ou parecer que atesta a medição do marco, como declarado no caso. */
  fonte: string;
  notas: string[];
}

export interface ResultadoSimulacao {
  antesDoAcordo: number;
  duranteRecuperacao: number;
  excedente: number;
  anosParaIgualar: number | null;
}

export interface ResultadoContaCarbono {
  debito: Numero;
  projeto: CreditoArea;
  areaRecuperada: CreditoArea;
  saldoPrevistoDuasAreas: Numero;
  excedentePrevistoDuasAreas: Numero;
  saldoPrevistoSoProjeto: Numero;
  /** Emissão ainda não creditada por medição: base da garantia. */
  emissaoNaoCreditada: Numero;
  marcos: ResultadoMarcoCarbono[];
  simulacao: ResultadoSimulacao | null;
}

export interface Cenario {
  id: "conta_duas_areas" | "so_projeto" | "clima_dinheiro";
  titulo: string;
  descricao: string;
  saldoClimaTCO2: Numero;
  saldoClimaReais: Numero;
  pecunia: Numero;
  esforcoTotal: Numero;
  esforcoPorHa: Numero;
  notas: string[];
}

export interface ResultadoCenarios {
  /** Obrigações de fazer: recuperação da área e, se em espécie, o projeto de compensação. */
  fazer: Numero;
  fazerParcelas: Numero[];
  /** Pecúnia comum aos três cenários (proveito e, se for o caso, compensação convertida em dinheiro). */
  pecuniaComum: Numero[];
  lista: Cenario[];
  maisOneroso: Numero | null;
  aviso: string;
}

export interface RazaoTerra {
  rotulo: string;
  valorPorHa: number;
  razao: number;
}

export interface ResultadoConferencia {
  valorServicos: Numero | null;
  razoesTerra: RazaoTerra[];
}

export interface ResultadoRevisao {
  id: string;
  rotulo: string;
  data: DataISO | null;
  anosDesdeAcordo: number;
  deficitPrevistoNoMarco: number;
  perdaPrevistaAteMarco: number;
  perdaObservada: number;
  perdaProjetada: number;
  perdaRevista: number;
  perdaFuturaEstimada: number;
  variacao: number;
  compensacaoSatisfeita: number;
  saldo: number;
  /** Variação convertida em área de projeto (contabilidade simples), quando houver ganho informado. */
  variacaoEmAreaHa: number | null;
  notas: string[];
}

export interface Calculo {
  problemas: Problema[];
  perda: ResultadoPerda | null;
  compensacao: ResultadoCompensacao | null;
  clima: ResultadoClima | null;
  contaCarbono: ResultadoContaCarbono | null;
  proveito: Numero | null;
  cenarios: ResultadoCenarios | null;
  conferencia: ResultadoConferencia | null;
  revisoes: ResultadoRevisao[];
}
