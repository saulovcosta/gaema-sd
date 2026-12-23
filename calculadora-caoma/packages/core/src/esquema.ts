/**
 * Esquema versionado do arquivo do caso (JSON), com migração entre versões.
 *
 * schemaVersion 1: formato inicial, plano, com percentuais de 0 a 100 e uma só data-base.
 * schemaVersion 2: formato atual, por passos, com frações de 0 a 1 e fonte e data-base por valor.
 *
 * Importar um arquivo antigo produz o mesmo resultado que o caso equivalente no formato atual.
 */
import { normalizarOrcamentoFonte } from "./orcamento";
import { deducaoVazia, TIPOS_DEDUCAO, type DeducaoOutraEsfera, type TipoDeducao } from "./apoio";
import { casoVazio, marcoCarbonoVazio, parametroVazio, revisaoVazia } from "./exemplos";
import type { Caso, ClasseArbitramento, IntervaloPassado, Parametro } from "./tipos";
import type { CompensacaoModulo, CorrecaoIpca, ParteTecnica, RestauracaoAtiva } from "./apoio";
import { marcoCoberturaVazio, type PacoteCaso } from "./pacote";
import { NOTA_DESMATAMENTO, VERSAO_ESQUEMA } from "./tipos";
import { normalizarAfastamento, normalizarReducao } from "./danoMoral";
import { casoIncendioVazio, estratoVazio, itemCombateVazio, NOTA_INCENDIO, VERSAO_ESQUEMA_INCENDIO, type CasoIncendio } from "./incendio";
import { AVISO_CUSTO_DA_LAVRA, casoMineracaoVazio, componenteVazio, fichaHidricaVazia, linhaVazia, NOTA_MINERACAO, pagamentoVazio, VERSAO_ESQUEMA_MINERACAO, type CasoMineracao } from "./mineracao";

export const IDENTIFICADOR_ARQUIVO = "calculadora-caoma-dano-ambiental";

export interface ArquivoCaso {
  aplicativo: typeof IDENTIFICADOR_ARQUIVO;
  schemaVersion: number;
  caso: Caso;
}

export interface ResultadoImportacao {
  caso: Caso;
  versaoOrigem: number;
  avisos: string[];
}

export class ErroDeImportacao extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroDeImportacao";
  }
}

type Objeto = Record<string, unknown>;

function ehObjeto(x: unknown): x is Objeto {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

/** Campos de funções que a nota examinou e NÃO adota: são ignorados na importação, com aviso. */
const CAMPO_VEDADO = /redutor|abatimento|fracao.?vtn|fracao.?terra|vtn|desconto.?conduta/i;

function procurarVedados(dados: unknown, caminho: string, avisos: string[]): void {
  if (Array.isArray(dados)) {
    dados.forEach((item, i) => procurarVedados(item, `${caminho}[${i}]`, avisos));
    return;
  }
  if (!ehObjeto(dados)) return;
  for (const [chave, valor] of Object.entries(dados)) {
    const aqui = caminho ? `${caminho}.${chave}` : chave;
    if (CAMPO_VEDADO.test(chave)) {
      avisos.push(
        `Campo "${aqui}" ignorado: a calculadora não aplica redutor temporal do carbono, fator de abatimento por conduta nem fração do valor da terra (NT 026/2026, seções 5.7, 7.2 e 8.3; a referência de arbitramento do dano moral coletivo tem campos próprios).`,
      );
    } else {
      procurarVedados(valor, aqui, avisos);
    }
  }
}

/**
 * Copia de `dados` só as chaves que existem em `modelo`, com o mesmo tipo.
 * Chave desconhecida é descartada com aviso; chave ausente fica com o padrão do modelo.
 */
/** Campos opcionais (versão 1.5.8): ausentes no caso em branco, preservados e normalizados quando presentes. */
/** Campos derivados da atualização (séries), recalculados ao abrir o caso (versão 1.5.9). */
const CAMPOS_DERIVADOS = new Set(["atualizacao.limites", "atualizacao.jurosDesde", "atualizacao.jurosDmcAcao", "atualizacao.jurosAno", "atualizacao.jurosPagos"]);
const CAMPOS_OPCIONAIS = new Set(["recuperacao.inviavelLaudo", "proveito.dataRealizacao", "rito.area2000", "rito.ucPerguntaNova", "rito.ucSustentavelNova"]);

function moldar<T>(modelo: T, dados: unknown, caminho: string, avisos: string[]): T {
  if (!ehObjeto(modelo)) return modelo;
  if (!ehObjeto(dados)) return modelo;
  const saida: Objeto = {};
  for (const [chave, padrao] of Object.entries(modelo as Objeto)) {
    const valor = dados[chave];
    const aqui = caminho ? `${caminho}.${chave}` : chave;
    if (valor === undefined) {
      saida[chave] = padrao;
    } else if (Array.isArray(padrao)) {
      saida[chave] = Array.isArray(valor) ? valor : padrao; // itens moldados depois, por tipo
    } else if (ehObjeto(padrao)) {
      saida[chave] = moldar(padrao, valor, aqui, avisos);
    } else if (padrao === null) {
      // Campo que aceita nulo: número, texto ou objeto de origem de tabela.
      saida[chave] = valor;
    } else if (typeof valor === typeof padrao) {
      saida[chave] = valor;
    } else if (valor === null) {
      saida[chave] = padrao;
    } else {
      avisos.push(`Campo "${aqui}" tinha tipo inesperado e voltou ao padrão.`);
      saida[chave] = padrao;
    }
  }
  for (const chave of Object.keys(dados)) {
    const onde = caminho ? `${caminho}.${chave}` : chave;
    // 1.5.8: campos opcionais que o caso em branco não traz, preservados quando vêm no arquivo.
    if (!(chave in (modelo as Objeto)) && CAMPOS_OPCIONAIS.has(onde)) {
      saida[chave] = dados[chave];
      continue;
    }
    // Campos derivados que a calculadora recalcula ao abrir o caso: ignorados sem aviso.
    if (!(chave in (modelo as Objeto)) && CAMPOS_DERIVADOS.has(onde)) continue;
    if (!(chave in (modelo as Objeto)) && !CAMPO_VEDADO.test(chave)) {
      avisos.push(`Campo desconhecido "${caminho ? `${caminho}.` : ""}${chave}" ignorado.`);
    }
  }
  return saida as T;
}

function numeroOuNulo(x: unknown): number | null {
  return typeof x === "number" && Number.isFinite(x) ? x : null;
}

function textoOuNulo(x: unknown): string | null {
  return typeof x === "string" && x !== "" ? x : null;
}

function escolher<T extends string>(x: unknown, opcoes: readonly T[], padrao: T): T;
function escolher<T extends string>(x: unknown, opcoes: readonly T[], padrao: null): T | null;
function escolher<T extends string>(x: unknown, opcoes: readonly T[], padrao: T | null): T | null {
  return typeof x === "string" && (opcoes as readonly string[]).includes(x) ? (x as T) : padrao;
}

function normalizarParametro(p: Parametro): Parametro {
  const tabela =
    ehObjeto(p.tabela) && typeof p.tabela.id === "string" && typeof p.tabela.versao === "string" && typeof p.tabela.item === "string"
      ? { id: p.tabela.id, versao: p.tabela.versao, item: p.tabela.item }
      : null;
  return {
    valor: numeroOuNulo(p.valor),
    fonte: typeof p.fonte === "string" ? p.fonte : "",
    dataBase: textoOuNulo(p.dataBase),
    tabela,
  };
}

const TECNICAS = ["conducao", "semeadura", "plantio"] as const;
const REGIMES = ["reserva_legal", "app", "app_e_reserva_legal", "servidao_averbada", "nenhum"] as const;

/** Leva um objeto no formato 2 (possivelmente incompleto) ao tipo Caso, com padrões seguros. */
function normalizarV2(dados: Objeto, avisos: string[]): Caso {
  const modelo = casoVazio(typeof dados.id === "string" && dados.id ? dados.id : "importado");
  const c = moldar(modelo, dados, "", avisos);
  c.schemaVersion = VERSAO_ESQUEMA;
  c.modulo = "desmatamento";
  c.nota = NOTA_DESMATAMENTO;
  c.proveito.estado = escolher(c.proveito.estado, ["inexistente", "nao_apurado", "comprovado"] as const, "nao_apurado");
  if ("dataRealizacao" in c.proveito) c.proveito.dataRealizacao = textoOuNulo(c.proveito.dataRealizacao);
  if ("inviavelLaudo" in c.recuperacao) {
    const x = ehObjeto(c.recuperacao.inviavelLaudo) ? (c.recuperacao.inviavelLaudo as unknown as Objeto) : {};
    c.recuperacao.inviavelLaudo = { marcado: x.marcado === true, laudo: typeof x.laudo === "string" ? x.laudo : "" };
  }
  const ref = c.danoMoral.referencia;
  ref.classes = (ref.classes as unknown[]).filter(ehObjeto).map((x, i) => {
    const k = moldar<ClasseArbitramento>({ id: `classe-${i + 1}`, areaHa: null, regime: "fora", fg: null, ff: null }, x, `danoMoral.referencia.classes[${i}]`, avisos);
    k.areaHa = numeroOuNulo(k.areaHa);
    k.fg = numeroOuNulo(k.fg);
    k.ff = numeroOuNulo(k.ff);
    k.regime = escolher(k.regime, ["fora", "reserva_legal", "app"] as const, "fora");
    return k;
  });
  ref.fv = numeroOuNulo(ref.fv);
  ref.fi = numeroOuNulo(ref.fi);
  const brutoRef = (ehObjeto(dados.danoMoral) && ehObjeto((dados.danoMoral as Objeto).referencia) ? ((dados.danoMoral as Objeto).referencia as Objeto) : {}) as Objeto;
  if (typeof brutoRef.ajusteConduta === "number" && brutoRef.ajusteConduta > 0) avisos.push("O arquivo trazia só a soma dos ajustes de conduta do dano moral coletivo: marque, um a um, os componentes que se aplicam (adesão, isolamento, CAR, compensação no primeiro ano).");
  delete (ref as unknown as Objeto).ajusteConduta;
  for (const k of ["adesaoVoluntaria", "isolamento60dias", "carRetificado", "compensacaoPrimeiroAno"] as const) ref.conduta[k] = ref.conduta[k] === true;
  c.pacote = normalizarPacote(c.pacote);
  ref.pisoReais = normalizarParametro(ref.pisoReais);
  ref.reducao = normalizarReducao(ref.reducao);
  c.danoMoral.afastamento = normalizarAfastamento(c.danoMoral.afastamento);
  for (const k of ["areaAppHa", "areaReservaLegalHa", "areaSemAutorizacaoHa", "areaIrregularImovelHa"] as const) c.rito[k] = numeroOuNulo(c.rito[k]);
  c.rito.outrasNoImovel = { resposta: escolher(c.rito.outrasNoImovel?.resposta, ["sim", "nao", "nao_apurado"] as const, "nao_apurado"), areaHa: numeroOuNulo(c.rito.outrasNoImovel?.areaHa) };
  if (!ehObjeto((c.rito as unknown as Objeto).appEmNascente)) (c.rito as unknown as Objeto).appEmNascente = { resposta: "nao_apurado", evidencia: "" };
  normalizarCircunstancias(c.rito);
  {
    const e = ehObjeto((c.rito as unknown as Objeto).emBloco) ? ((c.rito as unknown as Objeto).emBloco as Objeto) : {};
    c.rito.emBloco = { aplicado: e.aplicado === true, fonte: escolher(e.fonte, ["ficha_remota", "car", "auto_infracao", "vistoria", "declaracao", "laudo", "outra"] as const, null) ?? "", evidencia: typeof e.evidencia === "string" ? e.evidencia : "" };
  }
  c.viabilidade.caixaDocumentado = normalizarParametro(c.viabilidade.caixaDocumentado);
  c.viabilidade.limiteAlterado = numeroOuNulo(c.viabilidade.limiteAlterado);
  {
    const cv = ehObjeto((c.viabilidade as unknown as Objeto).conversao) ? ((c.viabilidade as unknown as Objeto).conversao as Objeto) : {};
    const um = (k: string): { converter: boolean; motivacao: string } => {
      const o = ehObjeto(cv[k]) ? (cv[k] as Objeto) : {};
      return { converter: o.converter === true, motivacao: typeof o.motivacao === "string" ? o.motivacao : "" };
    };
    c.viabilidade.conversao = { dano_moral: um("dano_moral"), compensacao: um("compensacao"), clima: um("clima") };
  }
  c.modo = escolher(c.modo, ["triagem", "completo"] as const, "triagem");
  c.evento = escolher(c.evento, ["supressao", "incendio"] as const, "supressao");
  c.area.hectares = numeroOuNulo(c.area.hectares);
  c.area.jaDegradadaHa = numeroOuNulo(c.area.jaDegradadaHa);
  c.perda.inicioAntecipado.data = textoOuNulo(c.perda.inicioAntecipado.data);
  c.perda.inicioAntecipado.deficitNoAcordo = numeroOuNulo(c.perda.inicioAntecipado.deficitNoAcordo);
  c.recuperacao.monitoramento = normalizarParametro(c.recuperacao.monitoramento);
  c.autorizacaoPosterior.data = textoOuNulo(c.autorizacaoPosterior.data);
  c.autorizacaoPosterior.areaCobertaHa = numeroOuNulo(c.autorizacaoPosterior.areaCobertaHa);
  normalizarCircunstancias(c.autorizacaoPosterior);
  for (const k of ["terraOuServidao", "garantia", "monitoramento"] as const) c.compensacao.custosAdicionais[k] = normalizarParametro(c.compensacao.custosAdicionais[k]);
  c.compensacao.snuc.areaCumpridaHa = numeroOuNulo(c.compensacao.snuc.areaCumpridaHa);
  c.deducoes = normalizarDeducoes(dados.deducoes, avisos);
  c.correcaoCustos = normalizarCorrecao(dados.correcaoCustos);
  normalizarAtualizacao(c);
  c.recuperacao.projetoAprovado = normalizarProjeto(c.recuperacao.projetoAprovado);
  c.recuperacao.emDinheiro = c.recuperacao.emDinheiro === true;
  const orc = ehObjeto((dados as Objeto).orcamentos) ? ((dados as Objeto).orcamentos as Objeto) : {};
  c.orcamentos = { recuperacao: normalizarOrcamentoFonte(orc.recuperacao), compensacao: normalizarOrcamentoFonte(orc.compensacao) };
  c.dissuasao.arrendamentoPorHaAno = normalizarParametro(c.dissuasao.arrendamentoPorHaAno);
  c.dissuasao.anos = numeroOuNulo(c.dissuasao.anos);
  c.recuperacao.tecnicas = normalizarTecnicas((c.recuperacao as unknown as Objeto).tecnicas);
  c.compensacao.tecnicas = normalizarTecnicas((c.compensacao as unknown as Objeto).tecnicas);
  c.restauracaoAtiva = normalizarRestauracao(c.restauracaoAtiva);
  c.recuperacao.custoPorHa = trocarTabelaAntiga(c.recuperacao.custoPorHa, avisos, "da recuperação");
  c.compensacao.custoPorHa = trocarTabelaAntiga(c.compensacao.custoPorHa, avisos, "da restauração adicional");
  c.conferencia.custoPlantioPorHa = trocarTabelaAntiga(c.conferencia.custoPlantioPorHa, avisos, "do plantio (conferência)");
  c.fitofisionomia.id = textoOuNulo(c.fitofisionomia.id);
  c.fitofisionomia.formacao = escolher(c.fitofisionomia.formacao, ["savanica", "florestal"] as const, null);
  c.marcos.t0 = textoOuNulo(c.marcos.t0);
  c.marcos.t1 = textoOuNulo(c.marcos.t1);
  c.marcos.tipoT1 = escolher(c.marcos.tipoT1, ["acordo", "ajuizamento"] as const, "acordo");
  c.perda.deficitInicial = numeroOuNulo(c.perda.deficitInicial);
  c.perda.deficitResidual = numeroOuNulo(c.perda.deficitResidual);
  c.perda.prazoRecuperacaoAnos = numeroOuNulo(c.perda.prazoRecuperacaoAnos);
  c.perda.esperaAnos = numeroOuNulo(c.perda.esperaAnos) ?? 0;
  c.perda.referencia = {
    esperaAnos: numeroOuNulo(c.perda.referencia.esperaAnos),
    duracaoAnos: numeroOuNulo(c.perda.referencia.duracaoAnos),
    fonte: typeof c.perda.referencia.fonte === "string" ? c.perda.referencia.fonte : "",
  };
  c.perda.intervalosPassados = (c.perda.intervalosPassados as unknown[]).filter(ehObjeto).map(
    (i): IntervaloPassado => ({
      anos: numeroOuNulo(i.anos),
      deficitMedio: numeroOuNulo(i.deficitMedio),
      fonte: typeof i.fonte === "string" ? i.fonte : "",
    }),
  );
  c.recuperacao.tecnica = escolher(c.recuperacao.tecnica, TECNICAS, null);
  c.recuperacao.custoPorHa = normalizarParametro(c.recuperacao.custoPorHa);
  c.compensacao.forma = escolher(c.compensacao.forma, ["especie", "dinheiro"] as const, "especie");
  c.compensacao.contabilidade = escolher(c.compensacao.contabilidade, ["desconto", "simples"] as const, "desconto");
  c.compensacao.permanencia = escolher(c.compensacao.permanencia, ["permanente", "trinta_anos"] as const, "permanente");
  c.compensacao.tecnica = escolher(c.compensacao.tecnica, TECNICAS, null);
  c.compensacao.areaProjetoHa = numeroOuNulo(c.compensacao.areaProjetoHa);
  c.compensacao.ganho = numeroOuNulo(c.compensacao.ganho);
  c.compensacao.prazoAnos = numeroOuNulo(c.compensacao.prazoAnos);
  c.compensacao.custoPorHa = normalizarParametro(c.compensacao.custoPorHa);
  c.clima.preco = normalizarParametro(c.clima.preco);
  c.clima.cambio = normalizarParametro(c.clima.cambio);
  c.clima.supressao.estoqueCarbono = normalizarParametro(c.clima.supressao.estoqueCarbono);
  c.clima.incendio.materialCombustivel = normalizarParametro(c.clima.incendio.materialCombustivel);
  c.clima.incendio.unidadeMaterial = escolher(c.clima.incendio.unidadeMaterial, ["materia_seca", "carbono"] as const, null);
  c.clima.incendio.fatorCombustao = normalizarParametro(c.clima.incendio.fatorCombustao);
  c.clima.incendio.fatorEmissao = normalizarParametro(c.clima.incendio.fatorEmissao);
  for (const area of [c.contaCarbono.projeto, c.contaCarbono.areaRecuperada]) {
    area.regimeProtecao = escolher(area.regimeProtecao, REGIMES, null);
    area.linhaDeBaseTCO2 = numeroOuNulo(area.linhaDeBaseTCO2);
  }
  c.contaCarbono.projeto.fixacaoPrevistaTCO2PorHa = normalizarParametro(c.contaCarbono.projeto.fixacaoPrevistaTCO2PorHa);
  c.contaCarbono.areaRecuperada.fracaoEstoqueRecomposta = normalizarParametro(c.contaCarbono.areaRecuperada.fracaoEstoqueRecomposta);
  c.contaCarbono.marcos = (c.contaCarbono.marcos as unknown[]).filter(ehObjeto).map((m, i) => {
    const marco = moldar(marcoCarbonoVazio(typeof m.id === "string" && m.id ? m.id : `marco-${i + 1}`), m, `contaCarbono.marcos[${i}]`, avisos);
    marco.tipo = escolher(marco.tipo, ["trajetoria", "resultado"] as const, "trajetoria");
    marco.data = textoOuNulo(marco.data);
    marco.precoProtocoloUSD = numeroOuNulo(marco.precoProtocoloUSD);
    marco.cambioNaData = numeroOuNulo(marco.cambioNaData);
    marco.fatorAtualizacao = numeroOuNulo(marco.fatorAtualizacao);
    for (const med of [marco.projeto, marco.areaRecuperada]) {
      med.previstoTCO2 = numeroOuNulo(med.previstoTCO2);
      med.estoqueMedidoTCO2 = numeroOuNulo(med.estoqueMedidoTCO2);
    }
    return marco;
  });
  c.proveito.rendaPorHaAno = normalizarParametro(c.proveito.rendaPorHaAno);
  c.proveito.anos = numeroOuNulo(c.proveito.anos);
  c.danoMoral.valorArbitrado = numeroOuNulo(c.danoMoral.valorArbitrado);
  c.danoMoral.dataBase = textoOuNulo(c.danoMoral.dataBase);
  c.conferencia.valorServicos = normalizarParametro(c.conferencia.valorServicos);
  c.conferencia.valorTerra = normalizarParametro(c.conferencia.valorTerra);
  c.conferencia.custoPlantioPorHa = normalizarParametro(c.conferencia.custoPlantioPorHa);
  c.conferencia.multaInformada = numeroOuNulo(c.conferencia.multaInformada);
  c.revisoes = (c.revisoes as unknown[]).filter(ehObjeto).map((r, i) => {
    const rev = moldar(revisaoVazia(typeof r.id === "string" && r.id ? r.id : `revisao-${i + 1}`), r, `revisoes[${i}]`, avisos);
    rev.data = textoOuNulo(rev.data);
    rev.deficitMedioObservado = numeroOuNulo(rev.deficitMedioObservado);
    rev.deficitNoMarco = numeroOuNulo(rev.deficitNoMarco);
    rev.deficitResidualProjetado = numeroOuNulo(rev.deficitResidualProjetado);
    rev.prazoRestanteAnos = numeroOuNulo(rev.prazoRestanteAnos);
    rev.compensacaoSatisfeitaHaAno = numeroOuNulo(rev.compensacaoSatisfeitaHaAno);
    rev.trocaTecnica.nova = escolher(rev.trocaTecnica.nova, ["conducao", "semeadura", "plantio"] as const, null);
    rev.trocaTecnica.custoPorHa = numeroOuNulo(rev.trocaTecnica.custoPorHa);
    return rev;
  });
  return c;
}

// ---------------------------------------------------------------------------
// Migração 1 → 2
// ---------------------------------------------------------------------------

function pct(x: unknown): number | null {
  const n = numeroOuNulo(x);
  return n === null ? null : n / 100;
}

function texto(x: unknown): string {
  return typeof x === "string" ? x : "";
}

/**
 * Formato 1 (plano): percentuais de 0 a 100, uma única data-base para os valores em
 * dinheiro, uma única fonte geral e uma só declaração de não comercialização.
 */
function migrar1para2(v1: Objeto): Objeto {
  const dataBase = textoOuNulo(v1.dataBase);
  const fonteGeral = texto(v1.fonteGeral);
  const par = (valor: unknown, fonte: unknown, monetario: boolean): Parametro => ({
    valor: numeroOuNulo(valor),
    fonte: texto(fonte) || fonteGeral,
    dataBase: monetario ? dataBase : null,
    tabela: null,
  });
  const projeto = ehObjeto(v1.projeto) ? v1.projeto : {};
  const carbono = ehObjeto(v1.carbono) ? v1.carbono : {};
  const incendio = ehObjeto(v1.incendio) ? v1.incendio : {};
  const proveito = ehObjeto(v1.proveito) ? v1.proveito : {};
  const naoComercializacao = v1.naoComercializacao === true;
  const base = casoVazio(texto(v1.id) || "importado");
  const v2: Caso = {
    ...base,
    modo: v1.modo === "triagem" ? "triagem" : "completo",
    identificacao: {
      procedimento: texto(v1.procedimento),
      poligono: texto(v1.poligono),
      versaoCalculo: texto(v1.versaoCalculo) || "1",
      observacoes: texto(v1.observacoes),
    },
    evento: v1.evento === "incendio" ? "incendio" : "supressao",
    area: { hectares: numeroOuNulo(v1.areaHa), fonte: texto(v1.fonteArea) || fonteGeral, jaDegradadaHa: null, obrigacoesPreexistentes: "" },
    fitofisionomia: {
      id: null,
      descricao: texto(v1.fitofisionomia),
      formacao: escolher(v1.formacao, ["savanica", "florestal"] as const, null),
    },
    marcos: {
      t0: textoOuNulo(v1.dataEvento),
      fonteT0: texto(v1.fonteDataEvento) || fonteGeral,
      t1: textoOuNulo(v1.dataAcordo),
      tipoT1: v1.ajuizamento === true ? "ajuizamento" : "acordo",
      fonteT1: texto(v1.fonteDataAcordo) || fonteGeral,
    },
    perda: {
      deficitInicial: pct(v1.deficitInicialPct),
      deficitResidual: pct(v1.deficitResidualPct),
      prazoRecuperacaoAnos: numeroOuNulo(v1.prazoRecuperacaoAnos),
      esperaAnos: 0,
      referencia: { esperaAnos: null, duracaoAnos: null, fonte: "" },
      fonte: texto(v1.fonteDeficit) || fonteGeral,
      residualIncluiCarbono: false,
      intervalosPassados: [],
      inicioAntecipado: { data: null, deficitNoAcordo: null, prova: "" },
    },
    recuperacao: {
      tecnica: escolher(v1.tecnica, TECNICAS, null),
      custoPorHa: par(v1.custoRecuperacaoPorHa, v1.fonteCusto, true),
      monitoramento: { valor: null, fonte: "", dataBase: null, tabela: null },
      projetoAprovado: { existe: "nao_apurado", processo: "", orgao: "", orcamento: { valor: null, fonte: "", dataBase: null, tabela: null }, prazoAnos: null },
      tecnicas: [],
      emDinheiro: false,
    },
    compensacao: {
      tecnicas: [],
      forma: projeto.emDinheiro === true ? "dinheiro" : "especie",
      contabilidade: projeto.contabilidadeSimples === true ? "simples" : "desconto",
      areaProjetoHa: numeroOuNulo(projeto.areaHa),
      ganho: pct(projeto.ganhoPct),
      prazoAnos: numeroOuNulo(projeto.prazoAnos),
      permanencia: projeto.permanente === false ? "trinta_anos" : "permanente",
      tecnica: escolher(projeto.tecnica, TECNICAS, null),
      custoPorHa: par(projeto.custoPorHa, projeto.fonteCusto, true),
      fonte: texto(projeto.fonte) || fonteGeral,
      custosAdicionais: { terraOuServidao: { valor: null, fonte: "", dataBase: null, tabela: null }, garantia: { valor: null, fonte: "", dataBase: null, tabela: null }, monitoramento: { valor: null, fonte: "", dataBase: null, tabela: null } },
      snuc: { areaCumpridaHa: null, perdaSatisfeita: "", prova: "" },
    },
    clima: {
      preco: par(carbono.precoUSD, carbono.fontePreco, true),
      cambio: par(carbono.cambio, carbono.fonteCambio, true),
      supressao: { estoqueCarbono: par(carbono.estoqueTCHa, carbono.fonteEstoque, false) },
      incendio: {
        materialCombustivel: par(incendio.materialSecoTHa, incendio.fonteMaterial, false),
        unidadeMaterial: incendio.materialSecoTHa === undefined || incendio.materialSecoTHa === null ? null : "materia_seca",
        fatorCombustao: par(incendio.fatorCombustao, incendio.fonteFatores, false),
        fatorEmissao: par(incendio.fatorEmissao, incendio.fonteFatores, false),
        acrescimoDemaisGases: incendio.acrescimoDemaisGases === true,
      },
    },
    contaCarbono: {
      projeto: {
        regimeProtecao: escolher(v1.protecaoProjeto, REGIMES, null),
        usoNaDataDoAcordo: texto(v1.usoProjetoNaDataDoAcordo),
        linhaDeBaseTCO2: numeroOuNulo(v1.linhaDeBaseProjetoTCO2) ?? 0,
        declaracaoNaoComercializacao: naoComercializacao,
        fixacaoPrevistaTCO2PorHa: par(projeto.tco2PorHa, projeto.fonteTco2, false),
      },
      areaRecuperada: {
        regimeProtecao: escolher(v1.protecaoAreaRecuperada, REGIMES, null),
        usoNaDataDoAcordo: texto(v1.usoAreaNaDataDoAcordo),
        linhaDeBaseTCO2: numeroOuNulo(v1.linhaDeBaseAreaTCO2) ?? 0,
        declaracaoNaoComercializacao: naoComercializacao,
        fracaoEstoqueRecomposta: { valor: pct(v1.estoqueRecompostoPct), fonte: texto(v1.fonteEstoqueRecomposto) || fonteGeral, dataBase: null, tabela: null },
      },
      medidasPrevencaoManejo: v1.medidasPrevencaoManejo === true,
      marcos: [],
    },
    proveito: {
      estado: numeroOuNulo(proveito.rendaPorHaAno) !== null ? "comprovado" : "nao_apurado",
      rendaPorHaAno: par(proveito.rendaPorHaAno, proveito.fonte, true),
      anos: numeroOuNulo(proveito.anos),
      medida: texto(proveito.medida),
      prova: texto(proveito.prova),
    },
    conferencia: {
      valorServicos: v1.valorServicos === undefined ? parametroVazio() : par(v1.valorServicos, v1.fonteValorServicos, true),
      vExcluiEmissao: v1.valorServicosExcluiEmissao === true,
      valorTerra: v1.valorTerra === undefined ? parametroVazio() : par(v1.valorTerra, v1.fonteValorTerra, true),
      custoPlantioPorHa: v1.custoPlantioPorHa === undefined ? parametroVazio() : par(v1.custoPlantioPorHa, v1.fonteCusto, true),
      multaInformada: numeroOuNulo(v1.multa),
    },
  };
  return v2 as unknown as Objeto;
}

/**
 * Esquema 3: a perda futura ganhou o tempo de espera (D) e o cenário de referência (seção 5.3 da nota).
 * Arquivo do esquema 2 não tem esses campos: entra com espera zero e sem cenário de referência,
 * o que dá exatamente o mesmo resultado de antes (os padrões vêm do caso em branco).
 */
function migrar2para3(v2: Objeto): Objeto {
  return v2;
}

/**
 * Esquema 4: as três notas (NT 026, 027 e 028/2026). O caso de desmatamento ganhou o módulo, o nome
 * da nota sem versão, o rito e a atribuição, o limite de viabilidade, o estado do proveito e a
 * referência de arbitramento do dano moral coletivo. Nenhum valor antigo muda.
 */
function migrar3para4(v3: Objeto): Objeto {
  const c: Objeto = { ...v3 };
  delete c.versaoNota;
  c.modulo = "desmatamento";
  c.nota = NOTA_DESMATAMENTO;
  if (ehObjeto(c.proveito) && c.proveito.estado === undefined) {
    const pv = c.proveito as Objeto;
    const renda = ehObjeto(pv.rendaPorHaAno) ? (pv.rendaPorHaAno as Objeto).valor : null;
    c.proveito = { ...pv, estado: typeof renda === "number" ? "comprovado" : "nao_apurado" };
  }
  return c;
}

const MIGRACOES: Record<number, (dados: Objeto) => Objeto> = {
  1: migrar1para2,
  2: migrar2para3,
  3: migrar3para4,
  // 4 → 5 (versão 1.2.0): campos novos com valor vazio; o molde os preenche.
  4: (v4: Objeto): Objeto => ({ ...v4 }),
  // 5 → 6 (versão 1.3.0): custos pela Portaria corrigida pelo IPCA; data-base dos custos.
  5: (v5: Objeto): Objeto => ({ ...v5 }),
  // 6 → 7 (versão 1.4.0): passo 1 e pacote da faixa 1; componentes de conduta por caixas de seleção.
  6: (v6: Objeto): Objeto => ({ ...v6 }),
  7: (v7: Objeto): Objeto => ({ ...v7 }),
  8: (v8: Objeto): Objeto => ({ ...v8 }),
  // 9 → 10 (versão 1.5.1): Selic até 29/08/2024 e juros do proveito na atualização; o molde os preenche.
  9: (v9: Objeto): Objeto => ({ ...v9 }),
  // 10 → 11 (versão 1.5.2): redução motivada e afastamento do dano moral coletivo; fonte do orçamento; excedente por parcela.
  10: (v10: Objeto): Objeto => ({ ...v10 }),
  // 11 → 12 (versão 1.5.4): parcelamento, marcos de cobertura e respostas em bloco; o molde os preenche.
  11: (v11: Objeto): Objeto => ({ ...v11 }),
  // 12 → 13 (versão 1.5.6): prova do início da recuperação depois do isolamento ("não apurado") e alternativa escolhida (vazia); o molde as preenche.
  12: (v12: Objeto): Objeto => ({ ...v12 }),
  // 13 → 14 (versão 1.5.8): data de realização do proveito e recuperação inviável por laudo, campos opcionais.
  13: (v13: Objeto): Objeto => ({ ...v13 }),
  // 14 → 15 (versão 1.5.14): unidade de conservação de proteção integral ("não apurado") e data do pagamento na dedução; o molde os preenche.
  14: (v14: Objeto): Objeto => ({ ...v14, rito: { ...(ehObjeto(v14.rito) ? v14.rito : {}), ucPerguntaNova: true } }),
  // 15 → 16 (versão 1.5.18): a pergunta da unidade de conservação passa a ter três respostas.
  15: (v15: Objeto): Objeto => ({ ...v15, rito: ritoComUsoSustentavel(v15.rito) }),
};

/**
 * Caso salvo antes da resposta sobre o uso sustentável (versão 1.5.18). Com proteção integral, a faixa 3 já vale, e a
 * resposta fica "não". Nos demais, fica "não apurado" e pendente só dessa confirmação, sem mudar a faixa sozinha.
 */
function ritoComUsoSustentavel(rito: unknown): Objeto {
  const r = ehObjeto(rito) ? rito : {};
  if (ehObjeto(r.ucUsoSustentavel)) return r;
  const integral = ehObjeto(r.ucProtecaoIntegral) ? r.ucProtecaoIntegral : {};
  if (integral.resposta === "sim") return { ...r, ucUsoSustentavel: { resposta: "nao", evidencia: typeof integral.evidencia === "string" ? integral.evidencia : "" } };
  return { ...r, ucUsoSustentavel: { resposta: "nao_apurado", evidencia: "" }, ucSustentavelNova: true };
}

/** Resposta em três estados: valor desconhecido volta a "não apurado". */
function normalizarCircunstancias(obj: unknown): void {
  if (Array.isArray(obj)) return obj.forEach(normalizarCircunstancias);
  if (!ehObjeto(obj)) return;
  for (const v of Object.values(obj)) {
    if (ehObjeto(v) && "resposta" in v && "evidencia" in v && Object.keys(v).length === 2) {
      v.resposta = escolher(v.resposta, ["sim", "nao", "nao_apurado"] as const, "nao_apurado");
      v.evidencia = typeof v.evidencia === "string" ? v.evidencia : "";
    } else normalizarCircunstancias(v);
  }
}

/** Projeto de recuperação aprovado: resposta em três estados, orçamento com fonte e data-base. */
function normalizarProjeto(x: unknown): import("./apoio").ProjetoAprovado {
  const o = ehObjeto(x) ? x : {};
  return {
    existe: escolher(o.existe, ["sim", "nao", "nao_apurado"] as const, "nao_apurado"),
    processo: typeof o.processo === "string" ? o.processo : "",
    orgao: typeof o.orgao === "string" ? o.orgao : "",
    orcamento: normalizarParametro((ehObjeto(o.orcamento) ? o.orcamento : {}) as unknown as Parametro),
    prazoAnos: numeroOuNulo(o.prazoAnos),
  };
}

/** Data-base da atualização: "AAAA-MM" ou vazio; parâmetros com valor, fonte e data-base. */
function normalizarAtualizacao(c: { atualizacao: import("./atualizacao").AtualizacaoClima }): void {
  const a = ehObjeto(c.atualizacao) ? (c.atualizacao as unknown as Objeto) : {};
  const mes = typeof a.mesBase === "string" && /^\d{4}-\d{2}$/.test(a.mesBase) ? a.mesBase : null;
  c.atualizacao = {
    mesBase: mes,
    fatorIpca: normalizarParametro((ehObjeto(a.fatorIpca) ? a.fatorIpca : {}) as unknown as Parametro),
    jurosPercentual: normalizarParametro((ehObjeto(a.jurosPercentual) ? a.jurosPercentual : {}) as unknown as Parametro),
    fatorIpcaProveito: normalizarParametro((ehObjeto(a.fatorIpcaProveito) ? a.fatorIpcaProveito : {}) as unknown as Parametro),
    selicPreCorte: normalizarParametro((ehObjeto(a.selicPreCorte) ? a.selicPreCorte : {}) as unknown as Parametro),
    selicPreCorteProveito: normalizarParametro((ehObjeto(a.selicPreCorteProveito) ? a.selicPreCorteProveito : {}) as unknown as Parametro),
    jurosProveito: normalizarParametro((ehObjeto(a.jurosProveito) ? a.jurosProveito : {}) as unknown as Parametro),
    combate: (Array.isArray(a.combate) ? a.combate : [])
      .filter((x): x is Objeto => ehObjeto(x) && typeof x.id === "string")
      .map((x) => ({
        id: x.id as string,
        selic: normalizarParametro((ehObjeto(x.selic) ? x.selic : {}) as unknown as Parametro),
        fator: normalizarParametro((ehObjeto(x.fator) ? x.fator : {}) as unknown as Parametro),
        juros: normalizarParametro((ehObjeto(x.juros) ? x.juros : {}) as unknown as Parametro),
      })),
    ...(ehObjeto(a.limites) && typeof a.limites.mesBase === "string" && typeof a.limites.fimSeries === "string" && typeof a.limites.fimPtax === "string"
      ? { limites: { mesBase: a.limites.mesBase, fimSeries: a.limites.fimSeries, fimPtax: a.limites.fimPtax, ...(typeof a.limites.hoje === "string" ? { hoje: a.limites.hoje } : {}) } }
      : {}),
    ...(ehObjeto(a.jurosDmcAcao) && typeof a.jurosDmcAcao.valor === "number" ? { jurosDmcAcao: normalizarParametro(a.jurosDmcAcao as unknown as Parametro) } : {}),
  };
}

/** Parâmetros (valor, fonte, data-base, tabela) em qualquer profundidade. */
function normalizarParametros(obj: unknown): void {
  if (Array.isArray(obj)) return obj.forEach(normalizarParametros);
  if (!ehObjeto(obj)) return;
  for (const [k, v] of Object.entries(obj)) {
    if (ehObjeto(v) && "valor" in v && "fonte" in v && "dataBase" in v && "tabela" in v) obj[k] = normalizarParametro(v as unknown as Parametro);
    else normalizarParametros(v);
  }
}

function numerosOuNulo<T extends object>(o: T, chaves: (keyof T)[]): void {
  for (const k of chaves) (o as Record<keyof T, unknown>)[k] = numeroOuNulo((o as Record<keyof T, unknown>)[k]);
}

function normalizarDeducoes(dados: unknown, avisos: string[]): DeducaoOutraEsfera[] {
  return lista(dados, (id) => deducaoVazia(id), "deducoes", avisos).map((x) => {
    x.esfera = escolher(x.esfera, ["administrativa", "penal", "civel"] as const, "administrativa");
    const bruto = x as unknown as Record<string, unknown>;
    const tipos = Object.keys(TIPOS_DEDUCAO) as TipoDeducao[];
    if (typeof bruto.tipo === "string" && (tipos as string[]).includes(bruto.tipo)) x.tipo = bruto.tipo as TipoDeducao;
    else {
      // Arquivo anterior à 1.3.1: o tipo vem da marca de multa e da esfera; acordo cível fica sem tipo, com aviso.
      x.tipo = bruto.multa === true ? "multa_administrativa" : x.esfera === "penal" ? "prestacao_pecuniaria" : x.esfera === "administrativa" ? "projeto_orgao_ambiental" : null;
      avisos.push(`Dedução ${x.id}: confira o tipo do pagamento ou da execução atribuído (${x.tipo ? TIPOS_DEDUCAO[x.tipo].nome : "nenhum"}); só os tipos reparatórios se abatem.`);
    }
    if (x.tipo) x.esfera = TIPOS_DEDUCAO[x.tipo].esfera;
    x.valor = numeroOuNulo(x.valor);
    x.multa = x.multa === true;
    x.dataPagamento = textoOuNulo(x.dataPagamento);
    x.parcela = typeof x.parcela === "string" ? x.parcela : "";
    return x;
  });
}

function lista<T>(dados: unknown, modelo: (id: string) => T, caminho: string, avisos: string[]): T[] {
  if (!Array.isArray(dados)) return [];
  return dados.filter(ehObjeto).map((x, i) => moldar(modelo(typeof x.id === "string" && x.id ? x.id : `${caminho}-${i + 1}`), x, `${caminho}[${i}]`, avisos));
}

export function normalizarIncendio(bruto: Objeto, avisos: string[]): CasoIncendio {
  // Esquema 13 (versão 1.5.18): a pergunta da unidade de conservação passa a ter três respostas.
  const dados: Objeto = { ...bruto, rito: ritoComUsoSustentavel(bruto.rito) };
  const c = moldar(casoIncendioVazio(typeof dados.id === "string" && dados.id ? dados.id : "importado"), dados, "", avisos);
  c.modulo = "incendio";
  c.schemaVersion = VERSAO_ESQUEMA_INCENDIO;
  c.municipio = typeof c.municipio === "string" && c.municipio.trim() ? c.municipio : null;
  c.alternativaEscolhida = typeof c.alternativaEscolhida === "string" ? c.alternativaEscolhida : "";
  c.nota = NOTA_INCENDIO;
  c.estratos = lista(dados.estratos, estratoVazio, "estratos", avisos);
  for (const e of c.estratos) {
    numerosOuNulo(e, ["areaHa", "sobrepostaHa", "d", "esperaAnos", "T", "r"]);
    e.formacao = escolher(e.formacao, ["savanica", "florestal"] as const, null);
    e.confianca = escolher(e.confianca, ["alta", "media", "baixa"] as const, null);
    e.unidadeMaterial = escolher(e.unidadeMaterial, ["materia_seca", "carbono"] as const, null);
    e.intervalos = (Array.isArray(e.intervalos) ? e.intervalos : []).filter(ehObjeto).map((iv) => ({ anos: numeroOuNulo(iv.anos), deficitMedio: numeroOuNulo(iv.deficitMedio), fonte: typeof iv.fonte === "string" ? iv.fonte : "" }));
  }
  c.deducoes = normalizarDeducoes(dados.deducoes, avisos);
  c.combate.itens = lista(ehObjeto(dados.combate) ? dados.combate.itens : [], itemCombateVazio, "combate.itens", avisos);
  for (const i of c.combate.itens) {
    numerosOuNulo(i, ["valor", "jaRessarcido"]);
    i.tipo = escolher(i.tipo, ["direto", "rateio"] as const, "direto");
    i.natureza = escolher(i.natureza, ["combate", "prejuizo_terceiro"] as const, "combate");
    i.data = textoOuNulo(i.data);
  }
  c.nexo.origem = escolher(c.nexo.origem, ["confirmada", "provavel", "indeterminada"] as const, null);
  c.compensacao.forma = escolher(c.compensacao.forma, ["especie", "dinheiro"] as const, "especie");
  normalizarCompensacaoModulo(c.compensacao, avisos);
  c.proveito.estado = escolher(c.proveito.estado, ["inexistente", "nao_apurado", "comprovado"] as const, "nao_apurado");
  if ("dataRealizacao" in c.proveito) c.proveito.dataRealizacao = textoOuNulo(c.proveito.dataRealizacao);
  numerosOuNulo(c.recuperacao, ["areaIntervencaoHa"]);
  c.recuperacao.referencia = escolher(c.recuperacao.referencia, ["conducao", ""] as const, "");
  numerosOuNulo(c.rito, ["areaCumulativaHa"]);
  numerosOuNulo(c.clima.ganhoAdicional, ["tCO2"]);
  numerosOuNulo(c.danoMoral, ["valorArbitrado"]);
  c.danoMoral.afastamento = normalizarAfastamento(c.danoMoral.afastamento);
  numerosOuNulo(c, ["multaInformada"]);
  c.datas.fogo = textoOuNulo(c.datas.fogo);
  c.datas.acordo = textoOuNulo(c.datas.acordo);
  c.datas.tipoT1 = escolher(c.datas.tipoT1, ["acordo", "ajuizamento"] as const, "acordo");
  c.restauracaoAtiva = normalizarRestauracao(c.restauracaoAtiva);
  normalizarCircunstancias(c);
  c.orcamentos = { recuperacao: normalizarOrcamentoFonte(c.orcamentos?.recuperacao), compensacao: normalizarOrcamentoFonte(c.orcamentos?.compensacao) };
  normalizarParametros(c);
  normalizarAtualizacao(c);
  c.recuperacao.projetoAprovado = normalizarProjeto(c.recuperacao.projetoAprovado);
  c.recuperacao.emDinheiro = c.recuperacao.emDinheiro === true;
  return c;
}

export function normalizarMineracao(bruto: Objeto, avisos: string[]): CasoMineracao {
  // Esquema 14 (versão 1.5.18; NT 028/2026, seção 3.7): o proveito é a receita da venda. O custo operacional dos
  // arquivos anteriores sai do caso, e o aviso explica por que o valor mudou.
  let dados = bruto;
  if (ehObjeto(bruto.proveito)) {
    const { custoPorM3, ...proveito } = bruto.proveito;
    const custo = ehObjeto(custoPorM3) ? custoPorM3.valor : null;
    if (typeof custo === "number" && Number.isFinite(custo) && custo !== 0 && proveito.medida === "lucro_venda") avisos.push(AVISO_CUSTO_DA_LAVRA);
    if (proveito.medida === "lucro_venda") proveito.medida = "receita_venda";
    dados = { ...bruto, proveito };
  }
  const c = moldar(casoMineracaoVazio(typeof dados.id === "string" && dados.id ? dados.id : "importado"), dados, "", avisos);
  c.modulo = "mineracao";
  c.schemaVersion = VERSAO_ESQUEMA_MINERACAO;
  c.municipio = typeof c.municipio === "string" && c.municipio.trim() ? c.municipio : null;
  c.alternativaEscolhida = typeof c.alternativaEscolhida === "string" ? c.alternativaEscolhida : "";
  c.nota = NOTA_MINERACAO;
  c.componentes = lista(dados.componentes, (id) => componenteVazio(id), "componentes", avisos);
  for (const k of c.componentes) {
    numerosOuNulo(k, ["areaHa", "vegetacaoSuprimidaHa"]);
    k.tipo = escolher(k.tipo, ["cava", "cava_alagada", "pilha", "acesso", "patio", "beneficiamento", "margem", "outro"] as const, "outro");
  }
  c.linhas = lista(dados.linhas, (id) => linhaVazia(id, ""), "linhas", avisos);
  for (const l of c.linhas) {
    numerosOuNulo(l, ["d", "T", "r", "peso"]);
    l.inicioLavra = textoOuNulo(l.inicioLavra);
    l.confianca = escolher(l.confianca, ["alta", "media", "baixa"] as const, null);
  }
  c.recuperacao.emDinheiro = c.recuperacao.emDinheiro === true;
  c.agua.fichas = lista(ehObjeto(dados.agua) ? dados.agua.fichas : [], fichaHidricaVazia, "agua.fichas", avisos);
  for (const f of c.agua.fichas) f.fonteCessada = escolher(f.fonteCessada, ["sim", "nao", "nao_apurado"] as const, "nao_apurado");
  c.proveito.pagamentosFederais = lista(ehObjeto(dados.proveito) ? dados.proveito.pagamentosFederais : [], pagamentoVazio, "proveito.pagamentosFederais", avisos);
  for (const pg of c.proveito.pagamentosFederais) {
    numerosOuNulo(pg, ["valor"]);
    pg.tipo = escolher(pg.tipo, ["restituicao", "cfem"] as const, "restituicao");
    pg.identidadeReconhecida = pg.identidadeReconhecida === true;
    pg.situacao = escolher(pg.situacao, ["recolhido", "titulo_nao_cumprido"] as const, "recolhido");
  }
  c.agregacao.regra = (c.agregacao.regra as string) === "soma" ? "pesos" : escolher(c.agregacao.regra, ["maior_por_componente", "pesos"] as const, "maior_por_componente");
  c.compensacao.forma = escolher(c.compensacao.forma, ["especie", "dinheiro"] as const, "especie");
  normalizarCompensacaoModulo(c.compensacao, avisos);
  c.proveito.estado = escolher(c.proveito.estado, ["inexistente", "nao_apurado", "comprovado"] as const, "nao_apurado");
  if ("dataRealizacao" in c.proveito) c.proveito.dataRealizacao = textoOuNulo(c.proveito.dataRealizacao);
  c.proveito.medida = escolher(c.proveito.medida, ["receita_venda", "custos_evitados"] as const, null);
  c.proveito.origemPreco = escolher(c.proveito.origemPreco, ["nota_venda", "preco_oficial"] as const, null);
  numerosOuNulo(c.reconformacao, ["DAnos"]);
  c.reconformacao.dataConclusao = textoOuNulo(c.reconformacao.dataConclusao);
  numerosOuNulo(c.volumes, ["movimentadoM3", "aproveitavelM3", "vendidoM3"]);
  numerosOuNulo(c.clima.contaCarbono, ["fixacaoPrevistaTCO2"]);
  numerosOuNulo(c.atribuicao, ["supressaoAppHa", "supressaoSemAutorizacaoHa"]);
  numerosOuNulo(c.danoMoral, ["valorArbitrado"]);
  c.danoMoral.afastamento = normalizarAfastamento(c.danoMoral.afastamento);
  numerosOuNulo(c, ["multaInformada"]);
  c.orcamentos = { recuperacao: normalizarOrcamentoFonte(c.orcamentos?.recuperacao), compensacao: normalizarOrcamentoFonte(c.orcamentos?.compensacao) };
  c.deducoes = normalizarDeducoes(dados.deducoes, avisos);
  c.datas.inicioLavra = textoOuNulo(c.datas.inicioLavra);
  c.datas.acordo = textoOuNulo(c.datas.acordo);
  c.atividade.substancia = escolher(c.atividade.substancia, ["agregados", "ouro", "outra"] as const, null);
  c.restauracaoAtiva = normalizarRestauracao(c.restauracaoAtiva);
  normalizarCircunstancias(c);
  normalizarParametros(c);
  return c;
}

/**
 * Compensação dos módulos de incêndio e de mineração. O esquema 1 tinha a técnica e a formação juntas
 * ("plantio_savanico") e a referência de custo de 2018; o esquema 2 separa técnica e formação e usa a
 * Portaria Ibama nº 118/2022. O custo vindo da tabela antiga é apagado, para a referência nova entrar.
 */
function normalizarCompensacaoModulo(comp: CompensacaoModulo, avisos: string[]): void {
  const bruto = comp as unknown as Objeto;
  const antiga = typeof bruto.tecnica === "string" ? bruto.tecnica : null;
  if (antiga === "plantio_florestal" || antiga === "plantio_savanico") {
    comp.tecnica = "plantio";
    comp.formacao = antiga === "plantio_florestal" ? "florestal" : "savanica";
  } else comp.tecnica = escolher(comp.tecnica, ["conducao", "plantio", "semeadura", "outra"] as const, null);
  comp.formacao = escolher(comp.formacao, ["savanica", "florestal"] as const, null);
  comp.forma = escolher(comp.forma, ["especie", "dinheiro"] as const, "especie");
  comp.permanencia = escolher(comp.permanencia, ["permanente", "trinta_anos"] as const, "permanente");
  const at = ehObjeto(bruto.atualizacao) ? (bruto.atualizacao as Objeto) : null;
  if (at && typeof at.fator === "number" && at.fator !== 1) avisos.push("O arquivo trazia um fator de atualização livre do custo da compensação. A referência é a Portaria Ibama nº 118/2022 corrigida pelo IPCA: para outra data, informe o mês e o número-índice do IPCA.");
  delete bruto.atualizacao;
  comp.correcao = normalizarCorrecao(bruto.correcao);
  comp.tecnicas = normalizarTecnicas(bruto.tecnicas);
  comp.custoPorHa = normalizarParametro(comp.custoPorHa);
  comp.custoPorHa = trocarTabelaAntiga(comp.custoPorHa, avisos, "da compensação");
}

/** Tabelas de custo que deixaram de existir: o valor sai, para a Portaria corrigida pelo IPCA entrar. */
const TABELAS_ANTIGAS = ["custos-referencia-2018", "custos-ibama-118-cerrado", "custos-recuperacao"];

function trocarTabelaAntiga(p: Parametro, avisos: string[], onde: string): Parametro {
  if (!p.tabela || !TABELAS_ANTIGAS.includes(p.tabela.id)) return p;
  avisos.push(`O custo por hectare ${onde} vinha de outra tabela; a referência é a Portaria Ibama nº 118/2022 corrigida pelo IPCA. Confira a técnica e a formação.`);
  return { valor: null, fonte: "", dataBase: null, tabela: null };
}

/** Passo 1 e pacote da faixa 1 (versão 1.4.0). */
function normalizarPacote(x: PacoteCaso): PacoteCaso {
  x.usoAtual = escolher(x.usoAtual, ["pastagem", "lavoura", "abandono", "outro"] as const, null);
  x.municipio = typeof x.municipio === "string" && x.municipio.trim() ? x.municipio : null;
  x.aptidao = escolher(x.aptidao, ["pastagem_plantada", "lavoura_boa", "lavoura_regular", "lavoura_restrita", "silvicultura_pastagem_natural", "preservacao"] as const, "pastagem_plantada");
  x.isolamento.data = textoOuNulo(x.isolamento.data);
  x.isolamento.naoIsolada = x.isolamento.naoIsolada === true;
  x.alternativaEscolhida = typeof x.alternativaEscolhida === "string" ? x.alternativaEscolhida : "";
  const ir = (ehObjeto(x.isolamento.inicioRecuperacao) ? x.isolamento.inicioRecuperacao : {}) as Partial<import("./comum").Circunstancia>;
  x.isolamento.inicioRecuperacao = { resposta: escolher(ir.resposta, ["sim", "nao", "nao_apurado"] as const, "nao_apurado"), evidencia: typeof ir.evidencia === "string" ? ir.evidencia : "" };
  x.recuperacaoPactuada = ([10, 15, 25] as const).includes(x.recuperacaoPactuada) ? x.recuperacaoPactuada : 15;
  x.marcoCobertura = escolher(x.marcoCobertura, ["nao_verificado", "atingido", "nao_atingido", "lenta"] as const, "nao_verificado");
  for (const k of ["alegaIncapacidade", "prePrecificar", "climaEmDinheiro"] as const) x[k] = x[k] === true;
  if (x.quadroA5 !== null && !(ehObjeto(x.quadroA5) && Array.isArray((x.quadroA5 as unknown as Objeto).linhas))) x.quadroA5 = null;
  // 1.5.4: parcelamento e marcos de cobertura.
  const pc = x.parcelamento;
  const n = numeroOuNulo(pc.parcelas);
  pc.parcelas = n !== null && Number.isInteger(n) && n >= 1 && n <= 240 ? n : null;
  pc.primeiroVencimento = textoOuNulo(pc.primeiroVencimento);
  pc.periodicidade = escolher(pc.periodicidade, ["mensal", "trimestral", "semestral", "anual", "safra"] as const, "anual");
  const lista = (Array.isArray(x.marcosCobertura) ? (x.marcosCobertura as unknown[]) : []).filter(ehObjeto);
  x.marcosCobertura = lista.map((m, i) => {
    const t = (k: string): string => (typeof m[k] === "string" ? (m[k] as string) : "");
    return { id: t("id") || `cobertura-${i + 1}`, data: textoOuNulo(m.data), indicador: t("indicador"), limiar: t("limiar"), metodo: t("metodo"), responsavelTecnico: t("responsavelTecnico") };
  });
  if (x.marcosCobertura.length === 0) x.marcosCobertura = [marcoCoberturaVazio("cobertura-1")];
  return x;
}

/** Restauração ativa (versão 1.3.0): arquivo sem o bloco recebe o bloco vazio pelo molde. */
function normalizarRestauracao(r: RestauracaoAtiva): RestauracaoAtiva {
  r.tecnica = escolher(r.tecnica, ["plantio", "semeadura", "enriquecimento"] as const, null);
  numerosOuNulo(r, ["areaLesadaHa", "areaReceptoraHa", "ganhoRelativo"]);
  for (const k of ["diagnosticoReceptora", "marcos", "parecerGanho"] as const) r[k] = typeof r[k] === "string" ? r[k] : "";
  return r;
}

/** Técnicas combinadas (versão 1.4.0): só condução, semeadura ou plantio, cada uma com a fração da área. */
function normalizarTecnicas(x: unknown): ParteTecnica[] {
  if (!Array.isArray(x)) return [];
  return x.filter(ehObjeto).map((t) => ({ tecnica: escolher(t.tecnica, ["conducao", "semeadura", "plantio"] as const, "conducao"), fracao: numeroOuNulo(t.fracao) }));
}

function normalizarCorrecao(x: unknown): CorrecaoIpca {
  const o = ehObjeto(x) ? x : {};
  const mes = typeof o.mesFinal === "string" && /^\d{4}-\d{2}$/.test(o.mesFinal) ? o.mesFinal : null;
  return { mesFinal: mes, indiceFinal: numeroOuNulo(o.indiceFinal) };
}

/** Caso de qualquer dos três módulos. */
export type CasoQualquer = Caso | CasoIncendio | CasoMineracao;

export interface ResultadoImportacaoQualquer {
  caso: CasoQualquer;
  versaoOrigem: number;
  avisos: string[];
}

/** Avisos da conversão que explicam mudança de valor: aparecem também ao abrir caso guardado no aparelho (versão 1.5.18). */
export const AVISOS_DE_MUDANCA_DE_VALOR: readonly string[] = [AVISO_CUSTO_DA_LAVRA];

/** Converte o incêndio guardado pelas versões anteriores (dentro do desmatamento) para o módulo da NT 027/2026. */
function incendioDoDesmatamento(antigo: Caso, avisos: string[]): CasoIncendio {
  const c = casoIncendioVazio(antigo.id);
  c.identificacao = { ...antigo.identificacao };
  c.datas = { fogo: antigo.marcos.t0, fonteFogo: antigo.marcos.fonteT0, acordo: antigo.marcos.t1, tipoT1: antigo.marcos.tipoT1, fonteAcordo: antigo.marcos.fonteT1 };
  const inc = antigo.clima.incendio;
  c.estratos = [
    {
      ...estratoVazio("e1"),
      nome: antigo.fitofisionomia.descricao || "Estrato único",
      formacao: antigo.fitofisionomia.formacao,
      areaHa: antigo.area.hectares,
      d: antigo.perda.deficitInicial,
      r: antigo.perda.deficitResidual,
      T: antigo.perda.prazoRecuperacaoAnos,
      esperaAnos: null,
      fonte: antigo.perda.fonte,
      material: inc.materialCombustivel,
      unidadeMaterial: inc.unidadeMaterial,
      fatorCombustao: inc.fatorCombustao,
      fatorEmissao: inc.fatorEmissao,
    },
  ];
  c.clima.preco = antigo.clima.preco;
  c.clima.cambio = antigo.clima.cambio;
  c.clima.acrescimoDemaisGases = inc.acrescimoDemaisGases;
  c.danoMoral = { ...c.danoMoral, ...antigo.danoMoral };
  avisos.push(
    "Este caso de incêndio foi feito no desmatamento, como na nota anterior. Agora o incêndio tem módulo próprio (NT 027/2026): o caso foi convertido. Confira o tempo de espera (D, do fogo ao início efetivo da recuperação) e o horizonte de regeneração (T) do estrato. A rebrota espontânea não gera mais crédito climático.",
  );
  return c;
}

/** Lê um arquivo de caso de qualquer módulo. */
export function importarQualquer(entrada: string | unknown): ResultadoImportacaoQualquer {
  let bruto: unknown = entrada;
  if (typeof entrada === "string") {
    try {
      bruto = JSON.parse(entrada);
    } catch {
      throw new ErroDeImportacao("O arquivo não é um JSON válido.");
    }
  }
  if (!ehObjeto(bruto)) throw new ErroDeImportacao("O arquivo não contém um caso da calculadora.");
  const dados = ehObjeto(bruto.caso) ? bruto.caso : bruto;
  const modulo = dados.modulo;
  if (modulo === "incendio" || modulo === "mineracao") {
    const versao = ehObjeto(bruto.caso) ? (bruto.schemaVersion ?? dados.schemaVersion) : dados.schemaVersion;
    const atual = modulo === "incendio" ? VERSAO_ESQUEMA_INCENDIO : VERSAO_ESQUEMA_MINERACAO;
    const v = typeof versao === "number" ? versao : NaN;
    if (!Number.isInteger(v) || v < 1) throw new ErroDeImportacao("O arquivo não informa a versão do esquema (schemaVersion).");
    if (v > atual) throw new ErroDeImportacao(`O arquivo foi gravado por uma versão mais nova da calculadora (esquema ${v}). Atualize o aplicativo.`);
    const avisos: string[] = [];
    const caso = modulo === "incendio" ? normalizarIncendio(dados, avisos) : normalizarMineracao(dados, avisos);
    return { caso, versaoOrigem: v, avisos };
  }
  const r = importarCaso(bruto);
  if (r.caso.evento === "incendio") {
    const avisos = [...r.avisos];
    return { caso: incendioDoDesmatamento(r.caso, avisos), versaoOrigem: r.versaoOrigem, avisos };
  }
  return r;
}

/** Arquivo de qualquer módulo, com envelope. */
export function exportarQualquer(caso: CasoQualquer): string {
  if (caso.modulo === "desmatamento") return exportarCaso(caso);
  return JSON.stringify({ aplicativo: IDENTIFICADOR_ARQUIVO, schemaVersion: caso.schemaVersion, caso }, null, 2);
}

/** Lê um arquivo de caso (texto JSON ou objeto), migra e devolve o caso no formato atual. */
export function importarCaso(entrada: string | unknown): ResultadoImportacao {
  let bruto: unknown = entrada;
  if (typeof entrada === "string") {
    try {
      bruto = JSON.parse(entrada);
    } catch {
      throw new ErroDeImportacao("O arquivo não é um JSON válido.");
    }
  }
  if (!ehObjeto(bruto)) throw new ErroDeImportacao("O arquivo não contém um caso da calculadora.");
  // Aceita o envelope { aplicativo, schemaVersion, caso } ou o caso solto.
  const dadosIniciais = ehObjeto(bruto.caso) ? bruto.caso : bruto;
  const versaoDeclarada = ehObjeto(bruto.caso) ? (bruto.schemaVersion ?? bruto.caso.schemaVersion) : bruto.schemaVersion;
  if (typeof versaoDeclarada !== "number" || !Number.isInteger(versaoDeclarada) || versaoDeclarada < 1) {
    throw new ErroDeImportacao("O arquivo não informa a versão do esquema (schemaVersion).");
  }
  if (versaoDeclarada > VERSAO_ESQUEMA) {
    throw new ErroDeImportacao(
      `O arquivo foi gravado por uma versão mais nova da calculadora (esquema ${versaoDeclarada}; esta versão lê até o esquema ${VERSAO_ESQUEMA}). Atualize o aplicativo.`,
    );
  }
  const avisos: string[] = [];
  procurarVedados(dadosIniciais, "", avisos);
  let dados: Objeto = dadosIniciais;
  for (let versao = versaoDeclarada; versao < VERSAO_ESQUEMA; versao += 1) {
    const migrar = MIGRACOES[versao];
    if (!migrar) throw new ErroDeImportacao(`Não há migração do esquema ${versao} para o ${versao + 1}.`);
    dados = migrar(dados);
  }
  if (versaoDeclarada < VERSAO_ESQUEMA) {
    avisos.push(`Arquivo do esquema ${versaoDeclarada} convertido para o esquema ${VERSAO_ESQUEMA}. Confira as fontes e as datas-base antes de usar.`);
  }
  const caso = normalizarV2(dados, avisos);
  return { caso, versaoOrigem: versaoDeclarada, avisos };
}

/** Texto JSON do caso, com envelope e versão do esquema. */
export function exportarCaso(caso: Caso): string {
  const arquivo: ArquivoCaso = { aplicativo: IDENTIFICADOR_ARQUIVO, schemaVersion: VERSAO_ESQUEMA, caso };
  return JSON.stringify(arquivo, null, 2);
}

/** Nome sugerido para o arquivo, sem caracteres problemáticos. */
export function nomeDoArquivo(caso: { identificacao: { procedimento: string; poligono: string } }, sufixo: string, extensao: string): string {
  const limpar = (t: string): string =>
    t
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^A-Za-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase();
  const partes = [limpar(caso.identificacao.procedimento) || "caso", limpar(caso.identificacao.poligono), sufixo].filter(Boolean);
  return `${partes.join("_")}.${extensao}`;
}
