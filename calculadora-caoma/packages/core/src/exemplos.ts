/**
 * Caso em branco e o exemplo da NT 026/2026 (seção 9.1).
 * Os exemplos usam VALORES HIPOTÉTICOS, escolhidos pela nota apenas para mostrar
 * a mecânica do método. Nenhum deles é parâmetro de referência.
 */
import { restauracaoAtivaVazia } from "./apoio";
import { condutaVazia, pacoteVazio } from "./pacote";
import type { Caso, MarcoCarbono, Parametro, RevisaoMarco } from "./tipos";
import { NOTA_DESMATAMENTO, VERSAO_ESQUEMA } from "./tipos";
import { atualizacaoVazia } from "./atualizacao";
import { afastamentoVazio, reducaoVazia } from "./danoMoral";
import { projetoAprovadoVazio } from "./apoio";
import { orcamentoFonteVazio } from "./orcamento";
import { circunstancia } from "./comum";
import type { RitoDesmatamento } from "./tipos";

export function conversaoVazia(): Caso["viabilidade"]["conversao"] {
  return { dano_moral: { converter: false, motivacao: "" }, compensacao: { converter: false, motivacao: "" }, clima: { converter: false, motivacao: "" } };
}

export function parametroVazio(): Parametro {
  return { valor: null, fonte: "", dataBase: null, tabela: null };
}

function p(valor: number, fonte: string, dataBase: string | null = null): Parametro {
  return { valor, fonte, dataBase, tabela: null };
}

export function casoVazio(id: string): Caso {
  return {
    schemaVersion: VERSAO_ESQUEMA,
    modulo: "desmatamento",
    nota: NOTA_DESMATAMENTO,
    id,
    modo: "triagem",
    identificacao: { procedimento: "", poligono: "", versaoCalculo: "1", observacoes: "" },
    evento: "supressao",
    area: { hectares: null, fonte: "", jaDegradadaHa: null, obrigacoesPreexistentes: "" },
    fitofisionomia: { id: null, descricao: "", formacao: null },
    marcos: { t0: null, fonteT0: "", t1: null, tipoT1: "acordo", fonteT1: "" },
    perda: {
      deficitInicial: null,
      deficitResidual: null,
      prazoRecuperacaoAnos: null,
      esperaAnos: 0,
      referencia: { esperaAnos: null, duracaoAnos: null, fonte: "" },
      fonte: "",
      residualIncluiCarbono: false,
      intervalosPassados: [],
      inicioAntecipado: { data: null, deficitNoAcordo: null, prova: "" },
    },
    recuperacao: { tecnica: null, custoPorHa: parametroVazio(), monitoramento: parametroVazio(), tecnicas: [], projetoAprovado: projetoAprovadoVazio(), emDinheiro: false },
    autorizacaoPosterior: { data: null, areaCobertaHa: null, conferida: circunstancia(), documento: "" },
    deducoes: [],
    orcamentos: { recuperacao: orcamentoFonteVazio(), compensacao: orcamentoFonteVazio() },
    correcaoCustos: { mesFinal: null, indiceFinal: null },
    atualizacao: atualizacaoVazia(),
    dissuasao: { arrendamentoPorHaAno: { valor: null, fonte: "", dataBase: null, tabela: null }, anos: null },
    restauracaoAtiva: restauracaoAtivaVazia(),
    pacote: pacoteVazio(),
    compensacao: {
      forma: "especie",
      contabilidade: "desconto",
      areaProjetoHa: null,
      ganho: null,
      prazoAnos: null,
      permanencia: "permanente",
      tecnica: null,
      custoPorHa: parametroVazio(),
      fonte: "",
      tecnicas: [],
    custosAdicionais: { terraOuServidao: parametroVazio(), garantia: parametroVazio(), monitoramento: parametroVazio() },
      snuc: { areaCumpridaHa: null, perdaSatisfeita: "", prova: "" },
    },
    clima: {
      preco: parametroVazio(),
      cambio: parametroVazio(),
      supressao: { estoqueCarbono: parametroVazio() },
      incendio: {
        materialCombustivel: parametroVazio(),
        unidadeMaterial: null,
        fatorCombustao: parametroVazio(),
        fatorEmissao: parametroVazio(),
        acrescimoDemaisGases: false,
      },
    },
    contaCarbono: {
      projeto: {
        regimeProtecao: null,
        usoNaDataDoAcordo: "",
        linhaDeBaseTCO2: null,
        declaracaoNaoComercializacao: false,
        fixacaoPrevistaTCO2PorHa: parametroVazio(),
      },
      areaRecuperada: {
        regimeProtecao: null,
        usoNaDataDoAcordo: "",
        linhaDeBaseTCO2: null,
        declaracaoNaoComercializacao: false,
        fracaoEstoqueRecomposta: parametroVazio(),
      },
      medidasPrevencaoManejo: false,
      marcos: [],
    },
    proveito: { estado: "nao_apurado", rendaPorHaAno: parametroVazio(), anos: null, medida: "", prova: "" },
    danoMoral: {
      contribuicaoCausal: "",
      situacaoSocioeconomica: "",
      extensaoPerenidade: "",
      gravidadeCulpa: "",
      proveitoObtido: "",
      valorArbitrado: null,
      dataBase: null,
      referencia: { classes: [], fv: null, fi: null, conduta: condutaVazia(), pisoReais: parametroVazio(), reducao: reducaoVazia() },
      afastamento: afastamentoVazio(),
    },
    conferencia: {
      valorServicos: parametroVazio(),
      vExcluiEmissao: false,
      valorTerra: parametroVazio(),
      custoPlantioPorHa: parametroVazio(),
      multaInformada: null,
    },
    revisoes: [],
    rito: ritoDesmatamentoVazio(),
    viabilidade: { caixaDocumentado: parametroVazio(), limiteAlterado: null, justificativa: "", conversao: conversaoVazia() },
  };
}

export function ritoDesmatamentoVazio(): RitoDesmatamento {
  const c = circunstancia;
  return {
    areaAppHa: null,
    areaReservaLegalHa: null,
    areaSemAutorizacaoHa: null,
    areaIrregularImovelHa: null,
    outrasNoImovel: { resposta: "nao_apurado", areaHa: null },
    fonteAreas: "",
    veredaAreaUmida: c(),
    appEmNascente: c(),
    reincidencia: c(),
    fraudeDocumental: c(),
    quebraEmbargo: c(),
    potencialRegeneracao: c(),
    lavouraSemRegenerantes: c(),
    imovelAcima1000ha: c(),
    maisDeUmaComarca: c(),
    fogoAssociado: c(),
    fogoLimpeza: c(),
    fogoEscapou: c(),
    emBloco: { aplicado: false, fonte: "", evidencia: "" },
  };
}

export function marcoCarbonoVazio(id: string): MarcoCarbono {
  return {
    id,
    rotulo: "",
    data: null,
    tipo: "trajetoria",
    projeto: { previstoTCO2: null, estoqueMedidoTCO2: null, metodo: "" },
    areaRecuperada: { previstoTCO2: null, estoqueMedidoTCO2: null, metodo: "" },
    precoProtocoloUSD: null,
    cambioNaData: null,
    fatorAtualizacao: null,
    fonte: "",
  };
}

export function revisaoVazia(id: string): RevisaoMarco {
  return {
    id,
    rotulo: "",
    data: null,
    deficitMedioObservado: null,
    deficitNoMarco: null,
    deficitResidualProjetado: null,
    prazoRestanteAnos: null,
    compensacaoSatisfeitaHaAno: null,
    fonte: "",
    trocaTecnica: { nova: null, custoPorHa: null, motivo: "" },
  };
}

const HIP_91 = "Valor hipotético do exemplo da seção 9.1 da NT 026/2026";
const HIP_93 = "Valor hipotético do exemplo da seção 9.3 da nota anterior (o incêndio passou para a NT 027/2026)";
const DATA_EXEMPLO = "2026-12-10";

/** Seção 9.1: supressão de 10 ha de cerrado convertidos em pastagem (valores hipotéticos). */
export function exemploSupressao91(): Caso {
  const caso = casoVazio("exemplo-9-1");
  caso.modo = "completo";
  caso.identificacao = {
    procedimento: "EXEMPLO 9.1 (hipotético)",
    poligono: "P-01",
    versaoCalculo: "1",
    observacoes:
      "Exemplo ilustrativo da seção 9.1 da nota. Valores hipotéticos: não são parâmetro de referência. Vêm da nota: área, percentuais, prazos, custos, estoque de carbono, preço, câmbio, proveito e o projeto de 5,0 ha permanente (Proposta C do Quadro 4). São do aplicativo, só para o exemplo abrir completo: as datas do calendário, a servidão averbada, a linha de base zero e as fontes escritas nos campos.",
  };
  caso.evento = "supressao";
  caso.area = { hectares: 10, fonte: HIP_91, jaDegradadaHa: null, obrigacoesPreexistentes: "" };
  caso.fitofisionomia = { id: null, descricao: "Cerrado (formação savânica), convertido em pastagem", formacao: "savanica" };
  caso.marcos = { t0: "2023-12-10", fonteT0: HIP_91, t1: DATA_EXEMPLO, tipoT1: "acordo", fonteT1: HIP_91 };
  caso.perda = {
    deficitInicial: 1,
    deficitResidual: 0.1,
    prazoRecuperacaoAnos: 15,
    esperaAnos: 0,
    referencia: { esperaAnos: 1, duracaoAnos: 20, fonte: `${HIP_91}: cenário de referência com um ano de espera e 20 anos de recuperação (Quadro 4)` },
    fonte: `${HIP_91}: atributo mais lento (estrato rasteiro), que perde tudo e recupera 90% em 15 anos`,
    residualIncluiCarbono: false,
    intervalosPassados: [],
    inicioAntecipado: { data: null, deficitNoAcordo: null, prova: "" },
  };
  caso.recuperacao = { tecnica: "conducao", custoPorHa: p(1900, HIP_91, DATA_EXEMPLO), monitoramento: parametroVazio(), tecnicas: [], projetoAprovado: projetoAprovadoVazio(), emDinheiro: false };
  caso.compensacao = {
    forma: "especie",
    contabilidade: "desconto",
    areaProjetoHa: 5.0,
    ganho: 0.9,
    prazoAnos: 15,
    permanencia: "permanente",
    tecnica: "conducao",
    custoPorHa: p(1900, HIP_91, DATA_EXEMPLO),
    fonte: `${HIP_91}: projeto que eleva área degradada de 0% a 90% da função de referência em 15 anos (Quadro A10)`,
    tecnicas: [],
    custosAdicionais: { terraOuServidao: parametroVazio(), garantia: parametroVazio(), monitoramento: parametroVazio() },
    snuc: { areaCumpridaHa: null, perdaSatisfeita: "", prova: "" },
  };
  caso.clima.preco = p(5, "Protocolo do CNJ: preço mínimo de referência (seção 3.5 da nota)", DATA_EXEMPLO);
  caso.clima.cambio = p(5.5, "Câmbio hipotético de R$ 5,50, tomado na data-base do exemplo, sem correção nem juros (NT 026/2026, seção 9.1)", DATA_EXEMPLO);
  caso.clima.supressao.estoqueCarbono = p(40, HIP_91);
  caso.contaCarbono.projeto = {
    regimeProtecao: "servidao_averbada",
    usoNaDataDoAcordo: "Área degradada do próprio imóvel, fora da reserva legal e das áreas de preservação permanente",
    linhaDeBaseTCO2: 0,
    declaracaoNaoComercializacao: true,
    fixacaoPrevistaTCO2PorHa: p(132, `${HIP_91} (Quadro A11): 132 tCO₂ por hectare em 15 anos`),
  };
  caso.contaCarbono.areaRecuperada = {
    regimeProtecao: "servidao_averbada",
    usoNaDataDoAcordo: "Pastagem",
    linhaDeBaseTCO2: 0,
    declaracaoNaoComercializacao: true,
    fracaoEstoqueRecomposta: p(0.9, `${HIP_91} (Quadro A11): a área recuperada recompõe 90% do estoque em 15 anos`),
  };
  caso.proveito = {
    estado: "comprovado",
    rendaPorHaAno: p(300, HIP_91, DATA_EXEMPLO),
    anos: 3,
    medida: "Vantagem provada por hectare por ano (a nota não diz qual foi a medida no exemplo)",
    prova: "Prova hipotética do exemplo (contrato, imagens temporais e relatórios)",
  };
  caso.conferencia = {
    valorServicos: p(2000, `${HIP_91}: valor dos serviços finais, que exclui a emissão do evento`, DATA_EXEMPLO),
    vExcluiEmissao: true,
    valorTerra: p(5837, "NT 026/2026, seção 7.2 e Quadro A6: Valor da Terra Nua médio de pastagem plantada", null),
    custoPlantioPorHa: p(19000, HIP_91, DATA_EXEMPLO),
    multaInformada: null,
  };
  // Pacote da faixa 1 (seções 5.1 e 9.1): 10 ha fora de área protegida, convertidos em pastagem, primeiro evento,
  // isolamento na data do acordo e fatores neutros do dano moral coletivo.
  caso.rito.areaAppHa = 0;
  caso.rito.areaReservaLegalHa = 0;
  caso.rito.areaSemAutorizacaoHa = 10;
  caso.rito.fonteAreas = HIP_91;
  for (const k of ["veredaAreaUmida", "reincidencia", "fraudeDocumental", "quebraEmbargo", "imovelAcima1000ha", "lavouraSemRegenerantes", "maisDeUmaComarca"] as const) caso.rito[k] = { resposta: "nao", evidencia: HIP_91 };
  caso.rito.potencialRegeneracao = { resposta: "sim", evidencia: HIP_91 };
  caso.pacote.usoAtual = "pastagem";
  caso.pacote.isolamento = { data: DATA_EXEMPLO, naoIsolada: false, prova: `${HIP_91}: recuperação com início imediato`, inicioRecuperacao: { resposta: "sim", evidencia: `${HIP_91}: recuperação com início imediato` } };
  caso.danoMoral.referencia.classes = [{ id: "fora", areaHa: 10, regime: "fora", fg: 1, ff: 1 }];
  caso.danoMoral.referencia.fv = 1;
  caso.danoMoral.referencia.fi = 1;
  // O exemplo reproduz os números da nota, que corrige os custos da Portaria até setembro de 2026 (fator 1,201). Em caso novo, a correção vai ao último IPCA divulgado.
  caso.correcaoCustos = { mesFinal: "2026-09", indiceFinal: 7695.82 };
  return caso;
}

/** Seção 9.2: o mesmo caso, com a revisão no marco de trajetória do terceiro ano. */
export function exemploRevisao92(): Caso {
  const caso = exemploSupressao91();
  caso.id = "exemplo-9-2";
  caso.identificacao.procedimento = "EXEMPLO 9.2 (hipotético)";
  caso.revisoes = [
    {
      id: "marco-ano-3",
      rotulo: "Marco de trajetória do 3º ano",
      data: "2029-12-10",
      deficitMedioObservado: 0.94,
      deficitNoMarco: 0.88,
      deficitResidualProjetado: 0.1,
      prazoRestanteAnos: 15,
      compensacaoSatisfeitaHaAno: 0,
      fonte: "Valor hipotético do exemplo da seção 9.2 da NT 026/2026",
      trocaTecnica: { nova: null, custoPorHa: null, motivo: "" },
    },
  ];
  // O exemplo reproduz os números da nota, que corrige os custos da Portaria até setembro de 2026 (fator 1,201). Em caso novo, a correção vai ao último IPCA divulgado.
  caso.correcaoCustos = { mesFinal: "2026-09", indiceFinal: 7695.82 };
  return caso;
}

/** Seção 9.3: incêndio em 10 ha de cerrado sem conversão (valores hipotéticos). */
export function exemploIncendio93(): Caso {
  const caso = casoVazio("exemplo-9-3");
  caso.modo = "completo";
  caso.identificacao = {
    procedimento: "EXEMPLO 9.3 (hipotético)",
    poligono: "P-01",
    versaoCalculo: "1",
    observacoes:
      "Exemplo ilustrativo da seção 9.3 da nota. Valores hipotéticos: não são parâmetro de referência. Vêm da seção 9.3: área, déficit de 60%, rebrota em três anos, material combustível, fatores do fogo e o acréscimo de 6%. A seção 9.3 converte a perda só pelo valor dos serviços (R$ 18.000), que aqui aparece como conferência. São do aplicativo, para o exemplo abrir completo: a compensação em dinheiro pelo custo do projeto (premissas do Quadro A5 e custo do exemplo 9.1), as datas do calendário e o custo zero da rebrota.",
  };
  caso.evento = "incendio";
  caso.area = { hectares: 10, fonte: HIP_93, jaDegradadaHa: null, obrigacoesPreexistentes: "" };
  caso.fitofisionomia = { id: null, descricao: "Cerrado, sem conversão posterior do uso do solo", formacao: "savanica" };
  caso.marcos = { t0: "2023-08-10", fonteT0: HIP_93, t1: "2026-08-10", tipoT1: "acordo", fonteT1: HIP_93 };
  caso.perda = {
    deficitInicial: 0.6,
    deficitResidual: 0,
    prazoRecuperacaoAnos: 0,
    esperaAnos: 0,
    referencia: { esperaAnos: null, duracaoAnos: null, fonte: "" },
    fonte: `${HIP_93}: déficit inicial de 60% e regeneração por rebrota em três anos contados do evento`,
    residualIncluiCarbono: false,
    intervalosPassados: [{ anos: 3, deficitMedio: 0.3, fonte: `${HIP_93}: o déficit cai de 60% a zero em três anos (média de 30%)` }],
    inicioAntecipado: { data: null, deficitNoAcordo: null, prova: "" },
  };
  caso.recuperacao = { tecnica: "conducao", custoPorHa: p(0, `${HIP_93}: regeneração por rebrota, sem custo de intervenção no exemplo`, "2026-08-10"), monitoramento: parametroVazio(), tecnicas: [], projetoAprovado: projetoAprovadoVazio(), emDinheiro: false };
  caso.compensacao = {
    forma: "dinheiro",
    contabilidade: "desconto",
    areaProjetoHa: null,
    ganho: 0.9,
    prazoAnos: 15,
    permanencia: "permanente",
    tecnica: "conducao",
    custoPorHa: p(1900, `${HIP_91}, reaproveitado aqui (a seção 9.3 não traz custo de projeto)`, "2026-08-10"),
    fonte: "Premissas do Quadro A5 da nota: projeto que alcança 90% da função de referência em 15 anos",
    tecnicas: [],
    custosAdicionais: { terraOuServidao: parametroVazio(), garantia: parametroVazio(), monitoramento: parametroVazio() },
    snuc: { areaCumpridaHa: null, perdaSatisfeita: "", prova: "" },
  };
  caso.clima.preco = p(5, "Protocolo do CNJ: preço mínimo de referência (seção 3.5 da nota)", "2026-08-10");
  caso.clima.cambio = p(5.5, `${HIP_91} (a seção 9.3 usa "o preço e o câmbio do exemplo anterior")`, DATA_EXEMPLO);
  caso.clima.incendio = {
    materialCombustivel: p(20, HIP_93),
    unidadeMaterial: "materia_seca",
    fatorCombustao: p(0.73, "Protocolo do CNJ: savanas e campos (seção 5.7 da nota)"),
    fatorEmissao: p(1613, "Protocolo do CNJ: savanas e campos, em g de CO₂ por kg de matéria seca (seção 5.7 da nota)"),
    acrescimoDemaisGases: true,
  };
  caso.conferencia.valorServicos = p(2000, `${HIP_91}: valor dos serviços finais, que exclui a emissão do evento`, "2026-08-10");
  caso.conferencia.vExcluiEmissao = true;
  return caso;
}
