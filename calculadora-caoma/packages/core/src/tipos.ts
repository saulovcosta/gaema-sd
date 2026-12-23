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

export const VERSAO_ESQUEMA = 16 as const;
/** Nome da nota do módulo de desmatamento, sem versão. */
export const NOTA_DESMATAMENTO = "NT 026/2026" as const;

export type Evento = "supressao" | "incendio";
export type Modo = "triagem" | "completo";
export type Tecnica = "conducao" | "semeadura" | "plantio";
export type Formacao = "savanica" | "florestal";
export type RegimeProtecao = "reserva_legal" | "app" | "app_e_reserva_legal" | "servidao_averbada" | "nenhum";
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
  /**
   * Passagem à técnica ativa quando a regeneração conduzida não atinge os indicadores (NT 026/2026, seção 5.4):
   * nova técnica e custo por hectare para concluir, objeto diferente do acréscimo de perda pelo atraso.
   */
  trocaTecnica: { nova: Tecnica | null; custoPorHa: number | null; motivo: string };
}

export interface Caso {
  schemaVersion: typeof VERSAO_ESQUEMA;
  modulo: "desmatamento";
  nota: typeof NOTA_DESMATAMENTO;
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
  area: {
    hectares: number | null;
    fonte: string;
    /**
     * Parte da área que já estava degradada antes do evento (NT 026/2026, seção 5.1): não se valora como
     * intacta; o déficit se mede contra a trajetória provável sem o evento. Só registro e aviso.
     */
    jaDegradadaHa: number | null;
    /** Obrigações preexistentes sobre essa parte, registradas em separado. */
    obrigacoesPreexistentes: string;
  };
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
    /**
     * Isolamento e início da recuperação comprovados antes da assinatura (NT 026/2026, seções 4 e 8.1, i):
     * a recuperação conta-se dessa data, e a perda do intervalo segue a trajetória observada.
     */
    inicioAntecipado: { data: DataISO | null; deficitNoAcordo: number | null; prova: string };
  };
  recuperacao: { tecnica: Tecnica | null; custoPorHa: Parametro; monitoramento: Parametro; tecnicas: import("./apoio").ParteTecnica[]; projetoAprovado: import("./apoio").ProjetoAprovado; /** Marcar isto bloqueia o cálculo: a recuperação da área atingida não se paga em dinheiro. */ emDinheiro: boolean;
    /**
     * Versão 1.5.8: recuperação no local inviável, demonstrada em laudo (NT 026/2026, seção 5.4). Marcada, o caso sai da
     * faixa 1 e a memória registra a hipótese de substituição pecuniária excepcional, sem valor calculado.
     */
    inviavelLaudo?: { marcado: boolean; laudo: string };
  };
  /**
   * Autorização válida posterior à supressão (NT 026/2026, seção 5.2): na parte coberta, a perda passada
   * conta-se até a autorização e a futura deixa de correr; o proveito abrange os custos evitados do
   * licenciamento e o ganho da antecipação.
   */
  autorizacaoPosterior: { data: DataISO | null; areaCobertaHa: number | null; conferida: import("./comum").Circunstancia; documento: string };
  /** Pagamentos ou execuções pelo mesmo objeto em outra esfera (NT 026/2026, seção 7.1 e Quadro 2). */
  deducoes: import("./apoio").DeducaoOutraEsfera[];
  /** Fonte do orçamento da recuperação e da compensação (NT 026/2026, seção 5.4). */
  orcamentos: { recuperacao: import("./orcamento").OrcamentoFonte; compensacao: import("./orcamento").OrcamentoFonte };
  /** Data-base dos custos da Portaria Ibama nº 118/2022 corrigidos pelo IPCA (vazio = a da tabela). */
  correcaoCustos: import("./apoio").CorrecaoIpca;
  /** Câmbio do evento, correção pelo IPCA e juros pela taxa legal da parcela climática (NT 026/2026, seção 3.5). */
  atualizacao: import("./atualizacao").AtualizacaoClima;
  /**
   * Estimativa de vantagem pelo arrendamento regional (NT 026/2026, seção 5.8): só na ficha, como comparação com o
   * esforço total; não é parcela, não se soma nem se abate.
   */
  dissuasao: { arrendamentoPorHaAno: Parametro; anos: number | null };
  /** Restauração ativa (plantio, semeadura, enriquecimento): cumpre em espécie, não reduz a medida do dano (NT 026/2026, seção 5.4). */
  restauracaoAtiva: import("./apoio").RestauracaoAtiva;
  /** Passo 1 e pacote da faixa 1 (NT 026/2026, seções 5.1, 7.2 e 8.2). */
  pacote: import("./pacote").PacoteCaso;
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
    /** Técnicas combinadas, cada uma com a fração da área (versão 1.4.0); vazio = técnica única. */
    tecnicas: import("./apoio").ParteTecnica[];
    fonte: string;
    /** Orçamento completo (NT 026/2026, Anexo III e seção 8.2): terra ou servidão, garantia e monitoramento. */
    custosAdicionais: { terraOuServidao: Parametro; garantia: Parametro; monitoramento: Parametro };
    /**
     * Compensação do SNUC já cumprida (NT 026/2026, seção 3.7): só o que foi efetivamente cumprido e a perda
     * que satisfez, em hectares de projeto equivalentes.
     */
    snuc: { areaCumpridaHa: number | null; perdaSatisfeita: string; prova: string };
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
    /** Proveito inexistente, não apurado ou comprovado (sem prova, não se presume). */
    estado: "inexistente" | "nao_apurado" | "comprovado";
    /** Data em que o proveito se realizou (versão 1.5.8): início dos juros. Vazia: a data do evento. */
    dataRealizacao?: string | null;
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
    /** Referência de arbitramento (NT 026/2026, seção 5.9): não é tarifa e nunca toca parcela material. */
    referencia: ReferenciaArbitramento;
    /** Afastamento motivado da parcela (REsp 2.200.069/MT; NT 026/2026, seção 5.9). */
    afastamento: import("./danoMoral").AfastamentoDmc;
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
  /** Rito por faixas e atribuição (NT 026/2026, seções 5.1 e 8.7). */
  rito: RitoDesmatamento;
  /** Limite de viabilidade do desembolso (NT 026/2026, seção 7.2). */
  viabilidade: {
    /** Caixa documentado do compromissário no período do parcelamento (R$). */
    caixaDocumentado: Parametro;
    /** Limite adotado, quando diferente da referência padrão. Exige justificativa. */
    limiteAlterado: number | null;
    justificativa: string;
    /** Conversão do excedente em hectares, por parcela, com motivação (NT 026/2026, seção 7.2). Nunca vem marcada. */
    conversao: Record<"dano_moral" | "compensacao" | "clima", { converter: boolean; motivacao: string }>;
  };
}

export interface ClasseArbitramento {
  id: string;
  areaHa: number | null;
  regime: "fora" | "reserva_legal" | "app";
  /** Grau de alteração: 0,4 corte raso; 0,6 destoca; 0,8 revolvimento; 1,0 cultura ou pastagem; 1,2 fogo. */
  fg: number | null;
  /** Fitofisionomia: 1,0 savânica e campestre; 1,5 florestal; 2,0 vereda, várzea e entorno de nascente. */
  ff: number | null;
}

export interface ReferenciaArbitramento {
  classes: ClasseArbitramento[];
  /** Vulnerabilidade socioeconômica: 0,3, 0,5 ou 1,0. */
  fv: number | null;
  /** Integridade do imóvel na adesão: de 0,85 a 1,25. */
  fi: number | null;
  /** Componentes de conduta (r), por caixas de seleção; soma até 0,25 (NT 026/2026, seção 5.9). */
  conduta: import("./pacote").CondutaDmc;
  /** Piso convertido em valor fixo em reais na data-base, sem vínculo com o salário mínimo. */
  pisoReais: Parametro;
  /** Redução motivada, até 0,15, com critério do REsp 2.200.069/MT e motivação; não se aplica na faixa 3 (seção 5.9). */
  reducao: import("./danoMoral").ReducaoMotivada;
}

export interface RitoDesmatamento {
  areaAppHa: number | null;
  areaReservaLegalHa: number | null;
  areaSemAutorizacaoHa: number | null;
  /** Soma das supressões irregulares do mesmo imóvel, inclusive a deste evento (Portaria GAEMA nº 001/2026, art. 4º, caput; NT 026/2026, seção 8.7). */
  areaIrregularImovelHa: number | null;
  /** Há outras supressões irregulares no mesmo imóvel, além desta? Com "sim", a área delas; a soma é feita pela calculadora. */
  outrasNoImovel: { resposta: import("./comum").Resposta; areaHa: number | null };
  fonteAreas: string;
  veredaAreaUmida: import("./comum").Circunstancia;
  /** A área de preservação permanente suprimida está em nascente ou no seu entorno: faixa 2 (NT 026/2026, seção 5.1). */
  appEmNascente: import("./comum").Circunstancia;
  reincidencia: import("./comum").Circunstancia;
  /** A supressão atingiu unidade de conservação de proteção integral: faixa 3 (NT 026/2026, seção 5.1; versão 1.5.14). */
  ucProtecaoIntegral: import("./comum").Circunstancia;
  /** Caso salvo antes da pergunta sobre a unidade de conservação (versão 1.5.14): sem resposta, ela não muda a faixa sozinha. */
  ucPerguntaNova?: boolean;
  /** A supressão atingiu unidade de conservação de uso sustentável: faixa 2 (NT 026/2026, seção 5.1; versão 1.5.18). */
  ucUsoSustentavel: import("./comum").Circunstancia;
  /** Caso salvo antes da resposta sobre o uso sustentável (versão 1.5.18): sem resposta, ela não muda a faixa sozinha. */
  ucSustentavelNova?: boolean;
  fraudeDocumental: import("./comum").Circunstancia;
  quebraEmbargo: import("./comum").Circunstancia;
  potencialRegeneracao: import("./comum").Circunstancia;
  lavouraSemRegenerantes: import("./comum").Circunstancia;
  imovelAcima1000ha: import("./comum").Circunstancia;
  maisDeUmaComarca: import("./comum").Circunstancia;
  fogoAssociado: import("./comum").Circunstancia;
  fogoLimpeza: import("./comum").Circunstancia;
  fogoEscapou: import("./comum").Circunstancia;
  /** Circunstâncias respondidas em bloco pelo técnico, com uma fonte e uma evidência (versão 1.5.4). */
  emBloco: { aplicado: boolean; fonte: FonteEmBloco | ""; evidencia: string };
}

/** Fonte da evidência das respostas em bloco (versão 1.5.4). */
export type FonteEmBloco = "ficha_remota" | "car" | "auto_infracao" | "vistoria" | "declaracao" | "laudo" | "outra";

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
  /** Seção ou quadro da nota técnica do módulo. */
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
  | "marcos"
  | "rito";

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
  /** Início da recuperação antes do acordo (versão 1.5.5): isolamento do pacote da faixa 1 ou início comprovado informado. */
  inicio?: { data: DataISO; anosAteInicio: number; deficitNoAcordo: number; origem: "isolamento" | "informado" };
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
  /** Correção e juros só sobre o que é pago em dinheiro nesta forma (NT 026/2026, seção 3.5); fora dos totais. */
  atualizacao: import("./atualizacao").NumerosAtualizacao | null;
  /** Faixas 2 e 3 sem a fixação prevista: o cenário fica pendente, com a diligência (versão 1.5.5). */
  pendente?: string;
  /** Créditos só previstos, antes da primeira medição: valor que fica pendente até os marcos (versão 1.5.6). */
  pendenteMedicao?: Numero;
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
  /**
   * Já pago ou executado em outra esfera (versão 1.5.12). As parcelas acima ficam cheias; o total das obrigações de
   * fazer, a pecúnia e os saldos do clima saem líquidos.
   */
  abatidos: { parcela: "recomposicao" | "restauracao" | "clima" | "proveito"; onde: "fazer" | "dinheiro" | "clima"; numero: Numero }[];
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
  /** Custo para concluir a recuperação pela nova técnica (obrigação de fazer), quando houver troca. */
  custoConcluir: Numero | null;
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
  /** O que a restauração ativa cumpre em espécie (NT 026/2026, seção 5.4). */
  restauracao: import("./apoio").ResultadoRestauracao;
}
