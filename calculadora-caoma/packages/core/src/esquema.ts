/**
 * Esquema versionado do arquivo do caso (JSON), com migração entre versões.
 *
 * schemaVersion 1: formato inicial, plano, com percentuais de 0 a 100 e uma só data-base.
 * schemaVersion 2: formato atual, por passos, com frações de 0 a 1 e fonte e data-base por valor.
 *
 * Importar um arquivo antigo produz o mesmo resultado que o caso equivalente no formato atual.
 */
import { casoVazio, marcoCarbonoVazio, parametroVazio, revisaoVazia } from "./exemplos";
import type { Caso, IntervaloPassado, Parametro } from "./tipos";
import { VERSAO_ESQUEMA, VERSAO_NOTA } from "./tipos";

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
        `Campo "${aqui}" ignorado: a calculadora não aplica redutor temporal do carbono, fator de abatimento por conduta nem fração do valor da terra (Nota Técnica v8.2, seções 5.7, 7.2 e 8.3).`,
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
const REGIMES = ["reserva_legal", "app", "servidao_averbada", "nenhum"] as const;

/** Leva um objeto no formato 2 (possivelmente incompleto) ao tipo Caso, com padrões seguros. */
function normalizarV2(dados: Objeto, avisos: string[]): Caso {
  const modelo = casoVazio(typeof dados.id === "string" && dados.id ? dados.id : "importado");
  const c = moldar(modelo, dados, "", avisos);
  c.schemaVersion = VERSAO_ESQUEMA;
  c.versaoNota = VERSAO_NOTA;
  c.modo = escolher(c.modo, ["triagem", "completo"] as const, "triagem");
  c.evento = escolher(c.evento, ["supressao", "incendio"] as const, "supressao");
  c.area.hectares = numeroOuNulo(c.area.hectares);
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
    area: { hectares: numeroOuNulo(v1.areaHa), fonte: texto(v1.fonteArea) || fonteGeral },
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
    },
    recuperacao: {
      tecnica: escolher(v1.tecnica, TECNICAS, null),
      custoPorHa: par(v1.custoRecuperacaoPorHa, v1.fonteCusto, true),
    },
    compensacao: {
      forma: projeto.emDinheiro === true ? "dinheiro" : "especie",
      contabilidade: projeto.contabilidadeSimples === true ? "simples" : "desconto",
      areaProjetoHa: numeroOuNulo(projeto.areaHa),
      ganho: pct(projeto.ganhoPct),
      prazoAnos: numeroOuNulo(projeto.prazoAnos),
      permanencia: projeto.permanente === false ? "trinta_anos" : "permanente",
      tecnica: escolher(projeto.tecnica, TECNICAS, null),
      custoPorHa: par(projeto.custoPorHa, projeto.fonteCusto, true),
      fonte: texto(projeto.fonte) || fonteGeral,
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

const MIGRACOES: Record<number, (dados: Objeto) => Objeto> = {
  1: migrar1para2,
  2: migrar2para3,
};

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
export function nomeDoArquivo(caso: Caso, sufixo: string, extensao: string): string {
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
