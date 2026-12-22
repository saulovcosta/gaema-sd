/** Cada campo do incêndio (NT 027/2026) chega ao cálculo ou aos documentos. */
import { describe, expect, it } from "vitest";
import { aplicarReferenciasIncendio, calcularIncendio, exemploIncendioNT027, exemploIncendioResidual, gerarFichaModulo, gerarMemoriaIncendio, gerarPropostaIncendio, type CasoIncendio } from "@caoma/core";
import { TABELAS } from "../src/index";
import { META, ATIVA, por, campo, efeitos, SEM_EFEITO_MODULOS, ORCAMENTO_LOCAL } from "./variaveis-apoio";

describe("Todas as variáveis do incêndio produzem efeito", () => {
  const saidaI = (c: CasoIncendio): string => {
    const x = aplicarReferenciasIncendio(c, TABELAS);
    const r = calcularIncendio(x);
    return JSON.stringify([r, gerarMemoriaIncendio(x, r, META), gerarPropostaIncendio(x, r, META), gerarFichaModulo(x, r, META)]);
  };
  const completo = exemploIncendioNT027();
  completo.nexo = { origem: "confirmada", fundamentacao: "fundamentação hipotética", propagacao: "propagação hipotética", deverDeAgir: "dever hipotético", provasPrevencao: "provas hipotéticas" };
  completo.combate = { houve: { resposta: "sim", evidencia: "notas hipotéticas" }, itens: [{ id: "i1", item: "Brigada", data: "2022-09-02", valor: 3000, quemSuportou: "Município", jaRessarcido: 500, tipo: "rateio", metodoRateio: "por área", natureza: "combate", fonte: "relatório" }] };
  completo.proveito = { estado: "comprovado", valor: { valor: 4000, fonte: "orçamento hipotético", dataBase: "2026-01-01", tabela: null }, medida: "limpeza mecânica evitada", prova: "prova hipotética" };
  completo.danoMoral = { ...completo.danoMoral, contribuicaoCausal: "a", situacaoSocioeconomica: "b", extensaoPerenidade: "c", gravidadeCulpa: "d", proveitoObtido: "e", valorArbitrado: 10000, dataBase: "2026-01-01" };
  completo.compensacao.correcao = { mesFinal: "2026-10", indiceFinal: 7720.5 };
  completo.queimaAutorizada = { resposta: { resposta: "sim", evidencia: "plano hipotético" }, documento: "autorização hipotética", excedente: "fogo que escapou do aceiro (hipotético)" };
  completo.deducoes = [{ id: "d1", tipo: "prestacao_pecuniaria", esfera: "penal", parcela: "proveito", descricao: "prestação hipotética", valor: 500, prova: "guia hipotética", multa: false, dataPagamento: null }];
  completo.estratos[0]!.intervalos = [{ anos: (completo.estratos[0]!.esperaAnos ?? 0) || 1, deficitMedio: 0.5, fonte: "imagens hipotéticas" }];
  if (!completo.estratos[0]!.esperaAnos) completo.estratos[0]!.esperaAnos = 1;
  completo.clima.remocoesTCO2 = { valor: 30, fonte: "parecer", dataBase: null, tabela: null };
  completo.clima.ganhoAdicional = { tCO2: 50, medidaDoTermo: "controle de exóticas", parecer: "parecer hipotético" };
  completo.recuperacao = { tecnica: "aceiros", areaIntervencaoHa: 2, custoPorHa: { valor: 1500, fonte: "orçamento", dataBase: "2026-01-01", tabela: null }, orcamentoTotal: { valor: null, fonte: "", dataBase: null, tabela: null }, emDinheiro: false, projetoAprovado: { existe: "sim", processo: "0001/2026 (exemplo)", orgao: "órgão ambiental (exemplo)", orcamento: { valor: 12000, fonte: "projeto aprovado (exemplo)", dataBase: "2026-09-30", tabela: null }, prazoAnos: 5 } };
  completo.multaInformada = 30000;
  completo.reparacaoOutraEsfera = "registro hipotético";
  const restrita = exemploIncendioNT027();
  restrita.queimaRestrita = { resposta: "sim", evidencia: "vistoria" };
  restrita.danoMoral.poluicaoAtmosferica = { resposta: "sim", evidencia: "medição" };
  const separado = exemploIncendioNT027();
  separado.clima.acrescimoDemaisGases = false;
  separado.clima.demaisGasesEmSeparado = true;
  separado.clima.demaisGasesTCO2e = { valor: 12, fonte: "parecer", dataBase: null, tabela: null };
  const informados = exemploIncendioNT027();
  const e1 = informados.estratos[0]!;
  e1.fatorCombustao = { valor: 0.7, fonte: "parecer local", dataBase: "2026-01-01", tabela: null };
  e1.fatorEmissao = { valor: 1600, fonte: "parecer local", dataBase: "2026-01-01", tabela: null };
  informados.compensacao = { permanencia: "permanente", forma: "dinheiro", tecnica: "outra", formacao: null, tecnicas: [], correcao: { mesFinal: null, indiceFinal: null }, custoPorHa: { valor: 3000, fonte: "orçamento do caso", dataBase: "2026-01-01", tabela: null } };
  const orcamento = exemploIncendioResidual();
  orcamento.recuperacao.orcamentoTotal = { valor: 9000, fonte: "orçamento", dataBase: "2026-01-01", tabela: null };
  const ativaI = exemploIncendioNT027();
  ativaI.restauracaoAtiva = ATIVA(10, 3);
  // sem projeto aprovado, vale o custo por hectare de referência (1.5.1, parte D)
  const semProjeto = structuredClone(completo);
  semProjeto.recuperacao.projetoAprovado.existe = "nao";
  const comOrcamento = (["terceiro", "regional", "quadro"] as const).map((k) => {
    const c = exemploIncendioNT027();
    ORCAMENTO_LOCAL(c, k);
    c.compensacao.forma = "dinheiro";
    c.compensacao.custoPorHa = { valor: 8000, fonte: "orçamento local hipotético", dataBase: "2026-12-10", tabela: null };
    return { nome: `orçamento local, com ${k}`, caso: c };
  });
  const ef = efeitos(
    [
      ...comOrcamento,
      { nome: "1.5.0: data-base informada", caso: Object.assign(exemploIncendioNT027(), { atualizacao: { ...exemploIncendioNT027().atualizacao, mesBase: "2026-09" } }) },
      { nome: "1.5.0: fator e juros informados à mão", caso: Object.assign(exemploIncendioNT027(), { proveito: { estado: "comprovado" as const, valor: { valor: 4000, fonte: "orçamento hipotético", dataBase: "2026-01-01", tabela: null }, medida: "limpeza evitada (exemplo)", prova: "prova hipotética" }, atualizacao: { mesBase: null, fatorIpca: { valor: 1.02, fonte: "índice informado (exemplo)", dataBase: "2026-11-30", tabela: null }, jurosPercentual: { valor: 3, fonte: "taxa informada (exemplo)", dataBase: "2026-11-30", tabela: null }, fatorIpcaProveito: { valor: 1.05, fonte: "índice informado (exemplo)", dataBase: "2026-11-30", tabela: null }, selicPreCorte: { valor: 4, fonte: "Selic informada (exemplo)", dataBase: "2024-08-29", tabela: null }, selicPreCorteProveito: { valor: 5, fonte: "Selic informada (exemplo)", dataBase: "2024-08-29", tabela: null }, jurosProveito: { valor: 3.5, fonte: "taxa informada (exemplo)", dataBase: "2026-11-30", tabela: null } } }) },
      { nome: "1.5.2: dano moral coletivo afastado", caso: Object.assign(exemploIncendioNT027(), { danoMoral: { ...exemploIncendioNT027().danoMoral, valorArbitrado: 5000, afastamento: { afastar: true, hipotese: "baixo_impacto" as const, documento: "laudo hipotético", semFimEconomico: true, foraBiomaDoArt225: true, naoSoRecomposicao: true, motivacao: "motivação hipotética" } } }) },
      { nome: "restauração ativa", caso: ativaI },
      { nome: "exemplo NT 027", caso: exemploIncendioNT027() },
      { nome: "completo", caso: completo },
      { nome: "completo sem projeto aprovado", caso: semProjeto },
      { nome: "queima restrita", caso: restrita },
      { nome: "gases em separado", caso: separado },
      { nome: "residual com orçamento", caso: orcamento },
      { nome: "fatores e custo informados", caso: informados },
    ],
    saidaI,
  );
  it("nenhum campo fica sem efeito, salvo os que só identificam o arquivo", () => {
    const mortos = [...ef].filter(([k, onde]) => onde.length === 0 && !SEM_EFEITO_MODULOS.has(k)).map(([k]) => k);
    expect(mortos).toEqual([]);
  });
});
