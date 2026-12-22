/** Apoio dos quatro testes "Todas as variáveis": situações, percurso dos campos e valores alternativos. */
import {
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  calcularExtrasDesmatamento,
  calcularIncendio,
  calcularMineracao,
  exemploIncendioNT027,
  exemploIncendioResidual,
  exemploMineracaoComProveito,
  exemploMineracaoNT028,
  gerarComunicacaoMineracao,
  gerarFichaModulo,
  gerarMemoriaIncendio,
  gerarMemoriaMineracao,
  gerarPropostaIncendio,
  type CasoIncendio,
  type CasoMineracao,
  aplicarPadroesDasNotas,
  carregarAtualizacao,
  aplicarTriagem,
  calcularCaso,
  clonarCaso,
  exemploIncendio93,
  exemploRevisao92,
  exemploSupressao91,
  gerarClausulas,
  gerarFicha,
  gerarMemoria,
  gerarResumoReuniao,
  marcoCarbonoVazio,
  precoMinimoDaTabela,
  type Caso,
  type RestauracaoAtiva, type OrcamentosDoCaso } from "@caoma/core";
import { TABELAS } from "../src/index";

export const META = { dataEmissao: "2026-12-11", versaoAplicativo: "teste" };

/** Restauração ativa preenchida, para que cada campo do bloco chegue à saída (versão 1.3.0). */
export const ATIVA = (areaLesadaHa: number, areaReceptoraHa: number): RestauracaoAtiva => ({
  tecnica: "plantio",
  areaLesadaHa,
  areaReceptoraHa,
  custoComprovado: { valor: 50000, fonte: "notas fiscais (exemplo)", dataBase: "2026-09-30", tabela: null },
  diagnosticoReceptora: "pastagem sem regenerantes (exemplo)",
  receptoraPedeIntervencao: { resposta: "sim", evidencia: "parecer (exemplo)" },
  marcos: "3, 5 e 10 anos (exemplo)",
  ganhoRelativo: 1.25,
  parecerGanho: "parecer técnico (exemplo)",
});

/** Só identificam o arquivo; não são entradas do cálculo. */
/** compensacao.contabilidade: desde a versão 1.4.0 decorre da proteção permanente, sem escolha na tela. */
// "modulo" saiu da lista na 1.5.14: ele decide a seção da nota citada nos juros. O vetor derivado dos pagamentos é refeito a cada abertura.
export const SEM_EFEITO_ESPERADO = new Set(["atualizacao.jurosPagos", "atualizacao.limites.fimPtax", "pacote.marcosCobertura.id", "atualizacao.jurosDmcAcao.tabela.id", "atualizacao.jurosDmcAcao.tabela.versao", "atualizacao.jurosDmcAcao.tabela.item", "orcamentos.recuperacao.orcamentoTerceiro.valor", "orcamentos.recuperacao.orcamentoTerceiro.fonte", "orcamentos.recuperacao.orcamentoTerceiro.dataBase", "orcamentos.recuperacao.orcamentoTerceiro.tabela", "orcamentos.recuperacao.referenciaRegional.valor", "orcamentos.recuperacao.referenciaRegional.fonte", "orcamentos.recuperacao.referenciaRegional.dataBase", "orcamentos.recuperacao.referenciaRegional.tabela", "orcamentos.recuperacao.quadroA7PorHa.valor", "orcamentos.recuperacao.quadroA7PorHa.fonte", "orcamentos.recuperacao.quadroA7PorHa.dataBase", "orcamentos.recuperacao.quadroA7PorHa.tabela", "schemaVersion", "nota", "id", "compensacao.contabilidade"]);

export function saida(caso: Caso): string {
  const c = caso.modo === "triagem" ? aplicarTriagem(caso, TABELAS) : caso;
  const calc = calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(TABELAS) });
  return JSON.stringify([calc, calcularExtrasDesmatamento(c, calc), gerarMemoria(c, calc, META), gerarFicha(c, calc, META), gerarClausulas(c, calc, META), gerarResumoReuniao(c, calc, META)]);
}

export function folhas(o: unknown, pre: string[] = [], out: string[][] = []): string[][] {
  if (o === null || typeof o !== "object") {
    out.push(pre);
    return out;
  }
  if (Array.isArray(o)) o.forEach((v, i) => folhas(v, [...pre, String(i)], out));
  else for (const [k, v] of Object.entries(o as Record<string, unknown>)) folhas(v, [...pre, k], out);
  return out;
}

export type Solto = Record<string, unknown>;
export const pegar = (o: unknown, c: string[]): unknown => c.reduce<unknown>((a, k) => (a as Solto | null)?.[k], o);
export function por(o: unknown, c: string[], v: unknown): void {
  const pai = c.slice(0, -1).reduce<unknown>((a, k) => (a as Solto)[k], o) as Solto;
  pai[c[c.length - 1] as string] = v;
}

export const OPCOES = ["titulo_nao_cumprido", "recolhido", "mensal", "trimestral", "safra", "laudo", "vistoria", "ficha_remota", "conducao", "semeadura", "plantio", "savanica", "florestal", "reserva_legal", "app", "servidao_averbada", "nenhum", "permanente", "trinta_anos", "desconto", "simples", "especie", "dinheiro", "materia_seca", "carbono", "supressao", "incendio", "acordo", "ajuizamento", "trajetoria", "resultado", "triagem", "completo", "cerrado_denso", "cerradao"];

export function alternativas(v: unknown): unknown[] {
  if (typeof v === "number") return [v * 1.1 + 0.01, v * 0.9, v + 1];
  if (typeof v === "boolean") return [!v];
  if (v === null) return [1, 0.5, "2020-01-01", "texto", ...OPCOES];
  if (typeof v === "string") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return [`${Number(v.slice(0, 4)) + 1}${v.slice(4)}`, `${Number(v.slice(0, 4)) - 1}${v.slice(4)}`];
    return ["", `${v} alterado`, ...OPCOES.filter((o) => o !== v)];
  }
  return [];
}

export function situacoes(): { nome: string; caso: Caso }[] {
  const moral = exemploSupressao91();
  Object.assign(moral.danoMoral, {
    contribuicaoCausal: "texto do critério",
    situacaoSocioeconomica: "texto do critério",
    extensaoPerenidade: "texto do critério",
    gravidadeCulpa: "texto do critério",
    proveitoObtido: "texto do critério",
    valorArbitrado: 50000,
    dataBase: "2026-12-10",
  });
  // 1.5.4: calendário de pagamento e respostas em bloco, para que cada campo chegue ao resumo ou à memória.
  moral.pacote.parcelamento = { parcelas: 3, primeiroVencimento: "2027-01-10", periodicidade: "anual" };
  moral.rito.emBloco = { aplicado: true, fonte: "laudo", evidencia: "laudo hipotético" };

  const marco = exemploSupressao91();
  const m = marcoCarbonoVazio("m1");
  Object.assign(m, { rotulo: "Marco de 3 anos", data: "2029-12-10", tipo: "resultado", precoProtocoloUSD: 6, cambioNaData: 5.6, fatorAtualizacao: 1.1, fonte: "medição hipotética" });
  m.projeto = { previstoTCO2: 100, estoqueMedidoTCO2: 80, metodo: "inventário hipotético" };
  m.areaRecuperada = { previstoTCO2: 100, estoqueMedidoTCO2: 90, metodo: "inventário hipotético" };
  marco.contaCarbono.marcos.push(m);
  marco.contaCarbono.projeto.linhaDeBaseTCO2 = 10;
  marco.contaCarbono.areaRecuperada.linhaDeBaseTCO2 = 10;

  const triagem = exemploSupressao91();
  triagem.modo = "triagem";
  triagem.fitofisionomia.id = "cerrado_denso";
  for (const p of [triagem.recuperacao.custoPorHa, triagem.compensacao.custoPorHa, triagem.conferencia.custoPlantioPorHa, triagem.clima.preco, triagem.clima.supressao.estoqueCarbono]) {
    Object.assign(p, { valor: null, fonte: "", dataBase: null, tabela: null });
  }

  const fogoTriagem = exemploIncendio93();
  fogoTriagem.modo = "triagem";
  for (const p of [fogoTriagem.clima.incendio.fatorCombustao, fogoTriagem.clima.incendio.fatorEmissao, fogoTriagem.clima.preco]) {
    Object.assign(p, { valor: null, fonte: "", dataBase: null, tabela: null });
  }

  const intervalos = exemploSupressao91();
  intervalos.perda.intervalosPassados = [
    { anos: 1, deficitMedio: 1, fonte: "imagem hipotética" },
    { anos: 2, deficitMedio: 0.8, fonte: "imagem hipotética" },
  ];

  const dinheiro = exemploSupressao91();
  dinheiro.compensacao.forma = "dinheiro";

  // Rito, limite de viabilidade e referência de arbitramento preenchidos.
  const nt026 = exemploSupressao91();
  nt026.rito.areaAppHa = 1;
  nt026.rito.areaReservaLegalHa = 2;
  nt026.rito.areaSemAutorizacaoHa = 7;
  nt026.rito.fonteAreas = "CAR hipotético";
  for (const k of ["appEmNascente", "veredaAreaUmida", "ucProtecaoIntegral", "reincidencia", "fraudeDocumental", "quebraEmbargo", "potencialRegeneracao", "lavouraSemRegenerantes", "imovelAcima1000ha", "maisDeUmaComarca", "fogoAssociado", "fogoLimpeza", "fogoEscapou"] as const) nt026.rito[k] = { resposta: "nao", evidencia: "evidência hipotética" };
  nt026.conferencia.valorTerra = { valor: 5837, fonte: "VTN hipotético", dataBase: "2026-12-10", tabela: null };
  nt026.viabilidade = { caixaDocumentado: { valor: 20000, fonte: "extratos hipotéticos", dataBase: "2026-12-10", tabela: null }, limiteAlterado: 25000, justificativa: "justificativa hipotética", conversao: nt026.viabilidade.conversao };
  nt026.danoMoral.referencia = { classes: [{ id: "k1", areaHa: 10, regime: "fora", fg: 1, ff: 1 }], fv: 1, fi: 0.9, conduta: { adesaoVoluntaria: true, isolamento60dias: false, carRetificado: true, compensacaoPrimeiroAno: false }, pisoReais: { valor: 1000, fonte: "piso hipotético", dataBase: "2026-12-10", tabela: null }, reducao: { valor: 0.1, criterios: ["semProveito"], motivacao: "motivação hipotética" } };

  // Versão 1.2.0: situações particulares (NT 026/2026, seções 3.7, 4, 5.1, 5.2, 5.4, 7.1, 8.2 e Anexo III).
  const particulares = exemploSupressao91();
  particulares.area.jaDegradadaHa = 2;
  particulares.area.obrigacoesPreexistentes = "termo anterior hipotético";
  particulares.recuperacao.monitoramento = { valor: 3000, fonte: "orçamento hipotético", dataBase: "2026-12-10", tabela: null };
  particulares.compensacao.custosAdicionais = {
    terraOuServidao: { valor: 4000, fonte: "orçamento hipotético", dataBase: "2026-12-10", tabela: null },
    garantia: { valor: 1000, fonte: "orçamento hipotético", dataBase: "2026-12-10", tabela: null },
    monitoramento: { valor: 2000, fonte: "orçamento hipotético", dataBase: "2026-12-10", tabela: null },
  };
  particulares.compensacao.snuc = { areaCumpridaHa: 1, perdaSatisfeita: "parte da perda passada (hipotético)", prova: "termo de compensação hipotético" };
  particulares.deducoes = [{ id: "d1", tipo: "projeto_orgao_ambiental", esfera: "administrativa", parcela: "proveito", descricao: "pagamento hipotético", valor: 1000, prova: "guia hipotética", multa: false, dataPagamento: null }];
  // 1.5.14: com a data do pagamento, os juros do valor já pago entram na conta
  const pagoComData = clonarCaso(particulares);
  pagoComData.deducoes[0]!.dataPagamento = "2025-12-10";
  pagoComData.compensacao.forma = "dinheiro";
  pagoComData.deducoes.push({ ...pagoComData.deducoes[0]!, id: "d2", parcela: "restauracao", valor: 500 });
  carregarAtualizacao(pagoComData, pagoComData.marcos.t0, TABELAS.series);
  const autorizada = exemploSupressao91();
  autorizada.autorizacaoPosterior = { data: "2025-12-10", areaCobertaHa: 4, conferida: { resposta: "sim", evidencia: "vistoria hipotética" }, documento: "autorização hipotética" };
  const antecipada = exemploSupressao91();
  antecipada.perda.inicioAntecipado = { data: "2025-12-10", deficitNoAcordo: 0.8, prova: "relatório técnico hipotético" };
  const troca = exemploRevisao92();
  for (const rv of troca.revisoes) rv.trocaTecnica = { nova: "plantio", custoPorHa: 16000, motivo: "indicadores hipotéticos não atingidos" };

  // Versão 1.5.2: fonte do orçamento, custo em dinheiro por terceiro e conversão motivada do excedente.
  const orcamento = exemploSupressao91();
  orcamento.compensacao.forma = "dinheiro";
  orcamento.compensacao.custoPorHa = { valor: 8000, fonte: "orçamento local hipotético", dataBase: "2026-12-10", tabela: null };
  orcamento.recuperacao.custoPorHa = { valor: 3000, fonte: "orçamento local hipotético", dataBase: "2026-12-10", tabela: null };
  orcamento.orcamentos.recuperacao = { ...orcamento.orcamentos.recuperacao, fonte: "orcamento_local", prazoAnos: 3, incluiManutencaoMonitoramento: true, responsavelTecnico: "Eng. hipotético", art: "ART hipotética" };
  orcamento.orcamentos.compensacao = { ...orcamento.orcamentos.compensacao, fonte: "orcamento_local", prazoAnos: 4, incluiManutencaoMonitoramento: true, responsavelTecnico: "Eng. hipotético", art: "ART hipotética", insumosProprios: true, orcamentoTerceiro: { valor: 9000, fonte: "orçamento de terceiro hipotético", dataBase: "2026-12-10", tabela: null }, referenciaRegional: { valor: 9500, fonte: "referência regional hipotética", dataBase: "2026-12-10", tabela: null }, quadroA7PorHa: { valor: 9600, fonte: "Quadro A7 hipotético", dataBase: "2026-12-10", tabela: null } };
  orcamento.viabilidade.limiteAlterado = 1000;
  orcamento.viabilidade.justificativa = "limite hipotético";
  orcamento.danoMoral.valorArbitrado = 20000;
  orcamento.danoMoral.dataBase = "2026-12-10";
  orcamento.viabilidade.conversao = { dano_moral: { converter: true, motivacao: "decisão hipotética" }, compensacao: { converter: true, motivacao: "decisão hipotética" }, clima: { converter: true, motivacao: "decisão hipotética" } };

  // Sem orçamento de terceiro: vale o maior entre a referência regional e o Quadro A7.
  const semTerceiro = clonarCaso(orcamento);
  semTerceiro.orcamentos.compensacao.orcamentoTerceiro = { valor: null, fonte: "", dataBase: null, tabela: null };

  const pacote = exemploSupressao91();
  pacote.conferencia.valorTerra = { valor: 5837, fonte: "NT 026/2026, seção 7.2", dataBase: null, tabela: null };
  pacote.rito.areaSemAutorizacaoHa = 10;
  pacote.rito.areaAppHa = 0;
  pacote.rito.areaReservaLegalHa = 0;
  for (const k of ["veredaAreaUmida", "ucProtecaoIntegral", "reincidencia", "fraudeDocumental", "quebraEmbargo", "imovelAcima1000ha", "lavouraSemRegenerantes"] as const) pacote.rito[k] = { resposta: "nao", evidencia: "exemplo" };
  pacote.rito.potencialRegeneracao = { resposta: "sim", evidencia: "exemplo" };
  pacote.pacote.usoAtual = "pastagem";
  pacote.pacote.municipio = "ARAGUAINA";
  pacote.pacote.isolamento = { data: "2026-06-10", naoIsolada: false, prova: "fotografias georreferenciadas (exemplo)", inicioRecuperacao: { resposta: "sim", evidencia: "regenerantes (exemplo)" } };
  pacote.pacote.marcoCobertura = "nao_atingido";
  const pacoteFaixa1 = aplicarPadroesDasNotas(pacote, TABELAS);
  const pacoteSimples = clonarCaso(pacoteFaixa1);
  pacoteSimples.compensacao.permanencia = "trinta_anos";
  const restauracao = exemploSupressao91();
  restauracao.restauracaoAtiva = ATIVA(10, 3);
  const serie = exemploSupressao91();
  serie.clima.cambio = { valor: null, fonte: "", dataBase: null, tabela: null };
  carregarAtualizacao(serie, serie.marcos.t0, TABELAS.series);
  const serieTriagem = exemploSupressao91();
  serieTriagem.modo = "triagem";
  serieTriagem.atualizacao.mesBase = "2026-09";
  const manual = exemploSupressao91();
  manual.atualizacao.fatorIpca = { valor: 1.02, fonte: "índice informado (exemplo)", dataBase: "2026-11-30", tabela: null };
  manual.atualizacao.jurosPercentual = { valor: 3, fonte: "taxa informada (exemplo)", dataBase: "2026-11-30", tabela: null };
  manual.atualizacao.fatorIpcaProveito = { valor: 1.05, fonte: "índice informado (exemplo)", dataBase: "2026-11-30", tabela: null };
  manual.atualizacao.selicPreCorte = { valor: 4, fonte: "Selic informada (exemplo)", dataBase: "2024-08-29", tabela: null };
  manual.atualizacao.selicPreCorteProveito = { valor: 5, fonte: "Selic informada (exemplo)", dataBase: "2024-08-29", tabela: null };
  manual.atualizacao.jurosProveito = { valor: 3.5, fonte: "taxa informada (exemplo)", dataBase: "2026-11-30", tabela: null };
  const afastado = exemploSupressao91();
  afastado.danoMoral.valorArbitrado = 20000;
  afastado.danoMoral.afastamento = { afastar: true, hipotese: "baixo_impacto" as const, documento: "laudo hipotético", semFimEconomico: true, foraBiomaDoArt225: true, naoSoRecomposicao: true, motivacao: "motivação hipotética" };
  const projeto = exemploSupressao91();
  projeto.recuperacao.projetoAprovado = { existe: "sim", processo: "0001/2026 (exemplo)", orgao: "órgão ambiental (exemplo)", orcamento: { valor: 25000, fonte: "projeto aprovado (exemplo)", dataBase: "2026-09-30", tabela: null }, prazoAnos: 5 };
  const dissuasao = exemploSupressao91();
  dissuasao.proveito.estado = "nao_apurado";
  dissuasao.proveito.prova = "";
  dissuasao.dissuasao = { arrendamentoPorHaAno: { valor: 300, fonte: "arrendamento regional (exemplo)", dataBase: "2026-11-30", tabela: null }, anos: 3 };
  const outras = clonarCaso(nt026);
  outras.rito.outrasNoImovel = { resposta: "sim", areaHa: 95 };
  return [
    { nome: "1.5.0: outras supressões no imóvel", caso: outras },
    { nome: "1.5.1: projeto de recuperação aprovado", caso: projeto },
    { nome: "1.5.0: estimativa de arrendamento (ficha)", caso: dissuasao },
    { nome: "1.5.0: fator e juros informados à mão", caso: manual },
    { nome: "1.5.2: dano moral coletivo afastado", caso: afastado },
    { nome: "1.5.0: câmbio, IPCA e juros pelas séries", caso: serie },
    { nome: "1.5.0: data-base informada, em triagem", caso: serieTriagem },
    { nome: "1.4.0: pacote da faixa 1", caso: pacoteFaixa1 },
    { nome: "1.4.0: pacote sem proteção permanente", caso: pacoteSimples },
    { nome: "1.3.0: restauração ativa", caso: restauracao },
    { nome: "1.2.0: situações particulares", caso: particulares },
    { nome: "1.5.14: valor já pago, com a data", caso: pagoComData },
    { nome: "1.2.0: autorização posterior", caso: autorizada },
    { nome: "1.2.0: início antecipado", caso: antecipada },
    { nome: "1.2.0: troca de técnica no marco", caso: troca },
    { nome: "exemplo 9.1", caso: exemploSupressao91() },
    { nome: "exemplo 9.2", caso: exemploRevisao92() },
    { nome: "exemplo 9.3", caso: exemploIncendio93() },
    { nome: "9.1 com dano moral arbitrado", caso: moral },
    { nome: "9.1 com marco da conta de carbono", caso: marco },
    { nome: "9.1 em triagem", caso: triagem },
    { nome: "9.3 em triagem", caso: fogoTriagem },
    { nome: "9.1 com perda passada por intervalos", caso: intervalos },
    { nome: "9.1 com compensação em dinheiro", caso: dinheiro },
    { nome: "9.1 com rito, viabilidade e referência de arbitramento", caso: nt026 },
    { nome: "9.1 com orçamento, custo de terceiro e conversão do excedente", caso: orcamento },
    { nome: "9.1 com custo em dinheiro pela referência regional e Quadro A7", caso: semTerceiro },
  ];
}

/** Caminho sem os índices de lista, para juntar o mesmo campo de itens diferentes. */
export const campo = (c: string[]): string => c.filter((p) => !/^\d+$/.test(p)).join(".");

export function efeitos<C>(casos: { nome: string; caso: C }[], saidaDe: (c: C) => string): Map<string, string[]> {
  const efeito = new Map<string, string[]>();
  for (const { nome, caso } of casos) {
    const referencia = saidaDe(caso);
    for (const c of folhas(caso)) {
      const chave = campo(c);
      if (!efeito.has(chave)) efeito.set(chave, []);
      for (const alt of alternativas(pegar(caso, c))) {
        const copia = JSON.parse(JSON.stringify(caso)) as C;
        por(copia, c, alt);
        let nova: string;
        try {
          nova = saidaDe(copia);
        } catch (erro) {
          nova = `falha: ${String(erro)}`;
        }
        if (nova !== referencia) {
          efeito.get(chave)?.push(nome);
          break;
        }
      }
    }
  }
  return efeito;
}

/** Identificam o arquivo ou o item da lista; não são entradas do cálculo. */
export const SEM_EFEITO_MODULOS = new Set(["schemaVersion", "modulo", "nota", "id", "agua.fichas.id", "proveito.pagamentosFederais.id",
  // a recuperação é executada em espécie: o preço de quem executa por outro só entra na compensação paga em dinheiro
  "orcamentos.recuperacao.insumosProprios", ...["orcamentoTerceiro", "referenciaRegional", "quadroA7PorHa"].flatMap((k) => ["valor", "fonte", "dataBase", "tabela"].map((c) => `orcamentos.recuperacao.${k}.${c}`))]);

/** Orçamento local do responsável, com o preço de terceiro, a referência regional e o Quadro A7 informados (NT 027 e NT 028, seção 3.2). */
export const ORCAMENTO_LOCAL = (alvo: { orcamentos: OrcamentosDoCaso }, comTerceiro: "terceiro" | "regional" | "quadro"): void => {
  const p = (valor: number, fonte: string) => ({ valor, fonte, dataBase: "2026-12-10", tabela: null });
  const nada = { valor: null, fonte: "", dataBase: null, tabela: null };
  const base = { fonte: "orcamento_local" as const, incluiManutencaoMonitoramento: true, responsavelTecnico: "Eng. hipotético", art: "ART hipotética" };
  alvo.orcamentos.recuperacao = { ...alvo.orcamentos.recuperacao, ...base, prazoAnos: 3 };
  alvo.orcamentos.compensacao = {
    ...alvo.orcamentos.compensacao, ...base, prazoAnos: 4, insumosProprios: true,
    orcamentoTerceiro: comTerceiro === "terceiro" ? p(9000, "orçamento de terceiro hipotético") : nada,
    referenciaRegional: comTerceiro !== "quadro" ? p(9500, "referência regional hipotética") : nada,
    quadroA7PorHa: p(9600, "Quadro A7 hipotético"),
  };
};

