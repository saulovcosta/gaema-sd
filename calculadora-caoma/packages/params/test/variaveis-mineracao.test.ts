/** Cada campo da mineração (NT 028/2026) chega ao cálculo ou aos documentos. */
import { describe, expect, it } from "vitest";
import { aplicarReferenciasMineracao, calcularMineracao, exemploMineracaoComProveito, exemploMineracaoNT028, gerarComunicacaoMineracao, gerarFichaModulo, gerarMemoriaMineracao, type CasoMineracao } from "@caoma/core";
import { TABELAS } from "../src/index";
import { META, ATIVA, campo, efeitos, SEM_EFEITO_MODULOS, ORCAMENTO_LOCAL } from "./variaveis-apoio";

describe("Todas as variáveis da mineração produzem efeito", () => {
  const saidaM = (c: CasoMineracao): string => {
    const x = aplicarReferenciasMineracao(c, TABELAS);
    const r = calcularMineracao(x);
    return JSON.stringify([r, gerarMemoriaMineracao(x, r, META), gerarComunicacaoMineracao(x, r, META), gerarFichaModulo(x, r, META)]);
  };
  const completo = exemploMineracaoComProveito();
  completo.agua = {
    atingida: { resposta: "sim", evidencia: "vistoria" },
    fichas: [{ id: "f1", trecho: "córrego", atributo: "leito", conexaoJusante: "rio", extensao: "200 m", volumeSedimentado: "30 m³", duracao: "2 anos", receptor: "córrego", evidencia: "foto", referencia: "montante", fonteCessada: "nao" }],
    toxico: { resposta: "nao", evidencia: "triagem" },
    rejeitos: { resposta: "nao", evidencia: "vistoria" },
    contaminacao: { resposta: "nao", evidencia: "vistoria" },
  };
  completo.proveito.pagamentosFederais = [{ id: "p1", tipo: "restituicao", objeto: "mesma lavra", periodo: "2024-2026", quantidade: "1.000 m³", valor: 5000, documento: "acordo", identidadeReconhecida: true, decisao: "decisão", situacao: "recolhido" }];
  completo.clima.contaCarbono = { fixacaoPrevistaTCO2: 100, protecaoPermanente: { resposta: "sim", evidencia: "servidão" }, declaracaoNaoDuplaImputacao: true, metodo: "inventário" };
  completo.danoMoral = { ...completo.danoMoral, contribuicaoCausal: "a", situacaoSocioeconomica: "b", extensaoPerenidade: "c", gravidadeCulpa: "d", proveitoObtido: "e", valorArbitrado: 10000, dataBase: "2026-01-01" };
  completo.atribuicao = { grandePorte: { resposta: "nao", evidencia: "licenciador" }, supressaoAppHa: 0, supressaoSemAutorizacaoHa: 2, grandeEscala: { resposta: "sim", evidencia: "relatório" }, anuenciaPromotorNatural: { resposta: "sim", evidencia: "despacho" }, descricao: { extensaoDireta: "2 ha", extensaoIndireta: "5 ha", volume: "30.000 m³", frentes: "1", magnitude: "média" } };
  completo.uniao.rioFederal = { resposta: "sim", evidencia: "rio Tocantins" };
  completo.volumes = { movimentadoM3: 40000, aproveitavelM3: 32000, vendidoM3: 30000, metodo: "topografia", conversoes: "densidade 1,6", incerteza: "10%" };
  completo.recuperacao.planoAprovado = { resposta: "sim", evidencia: "processo" };
  completo.multaInformada = 20000;
  const evitados = exemploMineracaoNT028();
  evitados.proveito = { ...evitados.proveito, estado: "comprovado", medida: "custos_evitados", custosEvitados: { valor: 15000, fonte: "orçamento", dataBase: "2026-01-01", tabela: null }, prova: "prova" };
  evitados.recuperacao.orcamentoTotal = { valor: 70000, fonte: "plano", dataBase: "2026-01-01", tabela: null };
  const garimpo = exemploMineracaoNT028();
  garimpo.rito.agregadosCeuAberto = { resposta: "nao", evidencia: "garimpo" };
  garimpo.rito.garimpo = { resposta: "sim", evidencia: "vistoria" };
  garimpo.rito.beneficiamentoDocumentado = { resposta: "sim", evidencia: "triagem" };
  garimpo.atividade.substancia = "ouro";
  garimpo.compensacao = { permanencia: "permanente", forma: "dinheiro", tecnica: "outra", formacao: null, tecnicas: [], correcao: { mesFinal: null, indiceFinal: null }, custoPorHa: { valor: 3000, fonte: "orçamento do caso", dataBase: "2026-01-01", tabela: null } };
  const duasLinhas = exemploMineracaoNT028();
  duasLinhas.linhas[0]!.peso = 0.5;
  duasLinhas.linhas.push({ id: "l2", componenteId: "c1", atributo: "relevo", d: 1, T: 30, r: 0.5, peso: 0.5, inicioLavra: "2025-01-01", confianca: "baixa", fonte: "parecer" });
  duasLinhas.agregacao = { regra: "pesos", justificativa: "atributos independentes" };
  const corrigido = exemploMineracaoNT028();
  corrigido.compensacao.correcao = { mesFinal: "2026-10", indiceFinal: 7720.5 };
  const lago = exemploMineracaoNT028();
  lago.componentes[0]!.tipo = "cava_alagada";
  lago.cavaAlagada = { estabilidadeMargens: { resposta: "sim", evidencia: "laudo hipotético" }, seguranca: { resposta: "nao", evidencia: "vistoria hipotética" }, semContaminacaoLencol: { resposta: "sim", evidencia: "análise hipotética" } };
  const ativaM = exemploMineracaoNT028();
  ativaM.restauracaoAtiva = ATIVA(1, 1);
  const comOrcamento = (["terceiro", "regional", "quadro"] as const).map((k) => {
    const c = exemploMineracaoNT028();
    ORCAMENTO_LOCAL(c, k);
    c.compensacao.forma = "dinheiro";
    c.compensacao.custoPorHa = { valor: 8000, fonte: "orçamento local hipotético", dataBase: "2026-12-10", tabela: null };
    return { nome: `orçamento local, com ${k}`, caso: c };
  });
  const ef = efeitos(
    [
      ...comOrcamento,
      { nome: "1.5.0: data-base informada", caso: Object.assign(exemploMineracaoNT028(), { atualizacao: { ...exemploMineracaoNT028().atualizacao, mesBase: "2026-09" } }) },
      { nome: "1.5.0: fator e juros informados à mão", caso: Object.assign(exemploMineracaoComProveito(), { atualizacao: { mesBase: null, fatorIpca: { valor: 1.02, fonte: "índice informado (exemplo)", dataBase: "2026-11-30", tabela: null }, jurosPercentual: { valor: 3, fonte: "taxa informada (exemplo)", dataBase: "2026-11-30", tabela: null }, fatorIpcaProveito: { valor: 1.05, fonte: "índice informado (exemplo)", dataBase: "2026-11-30", tabela: null }, selicPreCorte: { valor: 4, fonte: "Selic informada (exemplo)", dataBase: "2024-08-29", tabela: null }, selicPreCorteProveito: { valor: 5, fonte: "Selic informada (exemplo)", dataBase: "2024-08-29", tabela: null }, jurosProveito: { valor: 3.5, fonte: "taxa informada (exemplo)", dataBase: "2026-11-30", tabela: null } } }) },
      { nome: "1.5.2: dano moral coletivo afastado", caso: Object.assign(exemploMineracaoNT028(), { danoMoral: { ...exemploMineracaoNT028().danoMoral, valorArbitrado: 5000, afastamento: { afastar: true, hipotese: "baixo_impacto" as const, documento: "laudo hipotético", semFimEconomico: true, foraBiomaDoArt225: true, naoSoRecomposicao: true, motivacao: "motivação hipotética" } } }) },
      { nome: "restauração ativa", caso: ativaM },
      { nome: "cava alagada", caso: lago },
      { nome: "custos corrigidos até outubro de 2026 (índice hipotético)", caso: corrigido },
      { nome: "exemplo NT 028", caso: exemploMineracaoNT028() },
      { nome: "completo", caso: completo },
      { nome: "custos evitados", caso: evitados },
      { nome: "duas linhas com pesos", caso: duasLinhas },
      { nome: "garimpo com custo informado", caso: garimpo },
    ],
    saidaM,
  );
  it("nenhum campo fica sem efeito, salvo os que só identificam o arquivo", () => {
    const mortos = [...ef].filter(([k, onde]) => onde.length === 0 && !SEM_EFEITO_MODULOS.has(k)).map(([k]) => k);
    expect(mortos).toEqual([]);
  });
});
