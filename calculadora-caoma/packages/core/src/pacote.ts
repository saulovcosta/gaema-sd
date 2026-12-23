/**
 * Desmatamento: pacote da faixa 1 e quadros de negociação (NT 026/2026, seções 5.1, 5.9, 7.2, 8.1 e 8.2;
 * Anexo III, Quadros A5, A8, A9 e A12). Só conta: nenhum percentual reduz parcela material. A redução vem
 * de menos tempo de perda (linha e coluna do Quadro A5), do arbitramento do dano moral coletivo e da forma
 * de cumprir.
 */
import { avaliarAfastamento } from "./danoMoral";
import { dmcNasContas, PENDENCIA_ARBITRAR, somarDmc, type DmcNasContas } from "./dmcContas";
import { ent, notaAbatido, numero, Registro, saldoDaParcela, vazio } from "./apoio";
import type { Circunstancia, ResultadoRito } from "./comum";
import { anosEntre, dataBR, dataValida } from "./datas";
import { hectares, num, numCurto, reais, reaisUnitario } from "./formato";
import { TAXA_DESCONTO } from "./constantes";
import type { Calculo, Caso, DataISO, Numero, Parametro } from "./tipos";

export const SECOES_PACOTE = {
  faixa: "NT 026/2026, seção 5.1",
  a5: "NT 026/2026, Anexo III, Quadro A5",
  a12: "NT 026/2026, Anexo III, Quadro A12, e seção 8.2",
  dmc: "NT 026/2026, seção 5.9",
  r1: "NT 026/2026, seção 7.2",
  desembolsos: "NT 026/2026, seção 8.1",
  clima: "NT 026/2026, seção 5.7, e Quadro A11",
  cenarios: "NT 026/2026, seções 5.2 e 9.1",
  referencias: "NT 026/2026, Anexo III, Quadros A8 e A9",
} as const;

export type UsoAtual = "pastagem" | "lavoura" | "abandono" | "outro";
export type LinhaA5 = 1 | 3 | 5 | 10;
export type ColunaA5 = 10 | 15 | 25;
export type ResultadoMarcoCobertura = "nao_verificado" | "atingido" | "nao_atingido" | "lenta";

/** Linha do Quadro A5 copiada para o caso pelo botão "Usar padrões das notas" (fatores com desconto e simples). */
export interface LinhaQuadroA5 {
  linha: LinhaA5;
  desconto: Record<ColunaA5, number>;
  simples: Record<ColunaA5, number>;
}

export interface QuadroA5DoCaso {
  linhas: LinhaQuadroA5[];
  fonte: string;
  versao: string;
}

export interface CondutaDmc {
  /** Adesão voluntária antes de instaurado procedimento: 0,10. */
  adesaoVoluntaria: boolean;
  /** Isolamento comprovado da área em até 60 dias da adesão: 0,05. */
  isolamento60dias: boolean;
  /** CAR retificado com o passivo declarado: 0,05, provisório até a análise do cadastro. */
  carRetificado: boolean;
  /** Compensação implantada no primeiro ano, com o marco M1 cumprido: 0,05, provisório até M1. */
  compensacaoPrimeiroAno: boolean;
}

export const COMPONENTES_CONDUTA: { id: keyof CondutaDmc; rotulo: string; peso: number; provisorio: boolean }[] = [
  { id: "adesaoVoluntaria", rotulo: "Adesão voluntária antes de instaurado procedimento", peso: 0.1, provisorio: false },
  { id: "isolamento60dias", rotulo: "Isolamento comprovado da área em até 60 dias da adesão", peso: 0.05, provisorio: false },
  { id: "carRetificado", rotulo: "CAR retificado com o passivo declarado (provisório até a análise do cadastro)", peso: 0.05, provisorio: true },
  { id: "compensacaoPrimeiroAno", rotulo: "Compensação implantada no primeiro ano, com o marco M1 cumprido (provisório até M1)", peso: 0.05, provisorio: true },
];

/** Dados do passo 1 e do pacote (versão 1.4.0 do esquema). */
export interface PacoteCaso {
  usoAtual: UsoAtual | null;
  municipio: string | null;
  /** Aptidão da tabela de Valores de Terra Nua usada para o município. */
  aptidao: "pastagem_plantada" | "lavoura_boa" | "lavoura_regular" | "lavoura_restrita" | "silvicultura_pastagem_natural" | "preservacao";
  /**
   * Isolamento comprovado. `inicioRecuperacao` (versão 1.5.6): há regenerantes ou outro sinal de início da recuperação
   * depois do isolamento? Só com "sim" e evidência a linha do Quadro A5 sai do isolamento (NT 026/2026, seção 5.3).
   */
  isolamento: { data: DataISO | null; naoIsolada: boolean; prova: string; inicioRecuperacao: Circunstancia };
  recuperacaoPactuada: ColunaA5;
  /** Responsável alega incapacidade: o limite passa a ser o caixa documentado, quando menor. */
  alegaIncapacidade: boolean;
  /** Faixa 2: pré-precificar a trajetória (seção 8.2). */
  prePrecificar: boolean;
  marcoCobertura: ResultadoMarcoCobertura;
  /** Faixa 1: a parcela climática em dinheiro só por escolha. */
  climaEmDinheiro: boolean;
  quadroA5: QuadroA5DoCaso | null;
  /** Calendário de pagamento informado pelo técnico (versão 1.5.4). Vazio = sem calendário. */
  parcelamento: Parcelamento;
  /** Marcos de cobertura do saldo garantido, como na cláusula de referência (NT 026/2026, Anexo IV, e seção 8.2). */
  marcosCobertura: MarcoCobertura[];
  /** Alternativa escolhida e motivação, preenchida pelo órgão de execução; só na ficha (NT 026/2026, seção 8.1; versão 1.5.6). */
  alternativaEscolhida: string;
}

export type Periodicidade = "mensal" | "trimestral" | "semestral" | "anual" | "safra";

export interface Parcelamento {
  parcelas: number | null;
  primeiroVencimento: DataISO | null;
  periodicidade: Periodicidade;
}

export interface MarcoCobertura {
  id: string;
  /** Ano ou data do marco de cobertura. */
  data: DataISO | null;
  indicador: string;
  limiar: string;
  metodo: string;
  responsavelTecnico: string;
}

export function marcoCoberturaVazio(id: string): MarcoCobertura {
  return { id, data: null, indicador: "", limiar: "", metodo: "", responsavelTecnico: "" };
}

export function pacoteVazio(): PacoteCaso {
  return {
    usoAtual: null,
    municipio: null,
    aptidao: "pastagem_plantada",
    isolamento: { data: null, naoIsolada: false, prova: "", inicioRecuperacao: { resposta: "nao_apurado", evidencia: "" } },
    recuperacaoPactuada: 15,
    alegaIncapacidade: false,
    prePrecificar: false,
    marcoCobertura: "nao_verificado",
    climaEmDinheiro: false,
    quadroA5: null,
    parcelamento: { parcelas: null, primeiroVencimento: null, periodicidade: "anual" },
    marcosCobertura: [marcoCoberturaVazio("cobertura-1")],
    alternativaEscolhida: "",
  };
}

export function condutaVazia(): CondutaDmc {
  return { adesaoVoluntaria: false, isolamento60dias: false, carRetificado: false, compensacaoPrimeiroAno: false };
}

export interface CelulaA12 {
  linha: LinhaA5;
  coluna: ColunaA5;
  fator: number;
  hectares: number;
  reais: number | null;
}

export interface ResultadoPacote {
  faixa: 1 | 2 | 3;
  faixaDefinitiva: boolean;
  /** O pacote fechado (Quadro A5 e saldo garantido) se aplica: faixa 1, ou faixa 2 pré-precificada. */
  tabelado: boolean;
  tempoIsolamento: Numero | null;
  /** Linha exata do Quadro A5 (null entre duas linhas: ver `fatorA5`). */
  linha: LinhaA5 | null;
  /** Fator do Quadro A5 na coluna pactuada, com a interpolação da nota do quadro (versão 1.5.6). */
  fatorA5: FatorA5 | null;
  /** Passagem do fator do isolamento ao acordo (versão 1.5.18); nulo sem isolamento anterior ao acordo. */
  levado: FatorLevado | null;
  coluna: ColunaA5;
  permanente: boolean;
  convencao: string;
  fator: Numero | null;
  compensacaoHa: Numero | null;
  compensacaoReais: Numero | null;
  custoUnitario: number | null;
  saldoGarantido: { minimoHa: Numero; saldoHa: Numero; saldoReais: Numero | null; lentaHa: Numero; aImplantarHa: number; leitura: string } | null;
  quadroA12: CelulaA12[];
  clima: { debito: Numero | null; creditaveis: Numero | null; emEspecie: boolean; pendente: Numero | null; /** Clima em espécie sem parecer sobre a fixação: a apurar, com a emissão integral ao lado (versão 1.5.14). */ aApurar: Numero | null; /** Saldo climático previsto que já está no desembolso (compensação em dinheiro). */ saldoNoDesembolso: number };
  dmc: { valor: Numero | null; origem: "arbitrado" | "referencia" | "afastado" | "nenhum"; provisorios: { rotulo: string; diferenca: number }[]; contas: DmcNasContas };
  /** Subtotais antes do dano moral coletivo (NT 027/2026 e NT 028/2026: "Subtotal antes do dano moral coletivo"). */
  antesDmc: { desembolso: Numero; esforco: Numero | null; desembolsoClimaDinheiro: Numero | null; esforcoClimaDinheiro: Numero | null; doisDesembolsos: { dinheiro: Numero; especie: Numero } | null };
  /** Desembolso da forma adotada, com o dano moral coletivo (arbitrado, referência a arbitrar ou afastado). */
  desembolso: Numero | null;
  esforco: Numero | null;
  /** Configuração com o clima em dinheiro, para comparação. */
  desembolsoClimaDinheiro: Numero | null;
  esforcoClimaDinheiro: Numero | null;
  /** Dois desembolsos da seção 8.1: parcelas que admitem espécie convertidas em dinheiro × executadas em espécie. */
  doisDesembolsos: { dinheiro: Numero; especie: Numero } | null;
  valorTerraArea: Numero | null;
  r1: Numero | null;
  r1ClimaDinheiro: Numero | null;
  /** R2: esforço total com o dano moral coletivo ÷ VTN da área (informativo). */
  r2: Numero | null;
  r2ClimaDinheiro: Numero | null;
  /** Cada forma de cumprir com o dano moral coletivo somado (arbitrado, referência a arbitrar ou afastado). */
  cenariosComDmc: { id: string; desembolso: Numero | null; esforco: Numero | null }[];
  limite: Numero | null;
  excedente: { valor: number; haDmc: number | null; haDemais: number | null; conta: string; convertido: number; semDecisao: number } | null;
  comparacaoAcp: { diferencaHaAno: Numero; diferencaReais: Numero | null } | null;
  outrasReferencias: { ferramenta: string; porHa: string; quadro: string }[];
}

/** Aviso do excedente (NT 026/2026, seção 7.2). */
export const TEXTO_EXCEDENTE =
  "O desembolso acima do limite de viabilidade pode converter-se em hectares adicionais de restauração, por decisão motivada para cada parcela, começando pelo dano moral coletivo; o proveito provado não se converte; descumprida a obrigação no marco, o valor volta a ser exigível em dinheiro (NT 026/2026, seção 7.2).";

const S = SECOES_PACOTE;
/** Conta escrita do desembolso quando nenhuma parcela em dinheiro foi apurada: nunca "R$ 0 (proveito)". */
const SEM_PARCELA = "nenhuma parcela em dinheiro apurada";
const LINHAS: LinhaA5[] = [1, 3, 5, 10];
const COLUNAS: ColunaA5[] = [10, 15, 25];

/** Aviso e diligência do isolamento sem prova do início da recuperação (versão 1.5.6). */
export const AVISO_SEM_INICIO =
  "Isolamento sem prova do início da recuperação: a recuperação conta-se do acordo (NT 026/2026, seção 5.3, e fonte do Quadro A5)";
export const DILIGENCIA_INICIO = "Comprovar regenerantes na área isolada: vistoria, fotografias georreferenciadas ou imagem";
/** Frase da NT 026/2026, seção 8.2 (versão de 18/12/2026, 13h30), citada na memória. */
export const FRASE_PACOTE_TRAJETORIA =
  "No pacote, o intervalo entre o isolamento e o acordo segue a trajetória do Quadro A5, e o marco de cobertura confere essa premissa: a recuperação mais lenta, inclusive antes do acordo, aparece no indicador e se resolve pelo saldo garantido ou pela coluna de 25 anos.";

/**
 * Início da recuperação no pacote (NT 026/2026, seções 5.3 e 8.2; fonte do Quadro A5): o isolamento comprovado, se
 * houver prova do início da recuperação depois dele; senão, o acordo (área não isolada, ou isolada sem essa prova).
 */
export function inicioDaRecuperacao(caso: Caso): { data: DataISO | null; origem: "isolamento" | "acordo"; motivo: "comprovado" | "nao_isolada" | "nao" | "nao_apurado" | "sem_evidencia" | "sem_isolamento" } {
  const iso = caso.pacote?.isolamento;
  if (!iso) return { data: caso.marcos.t1, origem: "acordo", motivo: "sem_isolamento" };
  if (iso.naoIsolada) return { data: caso.marcos.t1, origem: "acordo", motivo: "nao_isolada" };
  if (!dataValida(iso.data)) return { data: null, origem: "acordo", motivo: "sem_isolamento" };
  const ir = iso.inicioRecuperacao ?? { resposta: "nao_apurado", evidencia: "" };
  if (ir.resposta === "sim" && !vazio(ir.evidencia)) return { data: iso.data, origem: "isolamento", motivo: "comprovado" };
  return { data: caso.marcos.t1, origem: "acordo", motivo: ir.resposta === "nao" ? "nao" : ir.resposta === "sim" ? "sem_evidencia" : "nao_apurado" };
}

/** Fonte da passagem do isolamento ao acordo (NT 026/2026, versão de 22/12/2026). */
export const FONTE_LEVADO_AO_ACORDO = "NT 026/2026, seção 4, e nota do Quadro A5";

/**
 * Isolamento comprovado antes do acordo (versão 1.5.18): o projeto de compensação só começa no acordo, e o fator do
 * Quadro A5, lido na linha do tempo até o isolamento, multiplica-se por 1,03 para cada ano entre as duas datas.
 */
export interface FatorLevado {
  /** Anos entre o isolamento comprovado e o acordo. */
  anos: number;
  multiplicador: number;
  /** Fator do Quadro A5 na linha do isolamento, antes da passagem. */
  noIsolamento: number;
  valor: number;
  conta: string;
  /** Linha própria da memória. */
  frase: string;
}

const anosPorExtenso = (n: number): string => `${numCurto(n, 2)} ${Math.abs(n - 1) < 0.005 ? "ano" : "anos"}`;

/** Anos entre o isolamento com início da recuperação comprovado e o acordo; nulo sem isolamento anterior ao acordo. */
export function anosDoIsolamentoAoAcordo(caso: Caso): number | null {
  const ini = inicioDaRecuperacao(caso);
  if (ini.origem !== "isolamento" || !dataValida(ini.data) || !dataValida(caso.marcos.t1)) return null;
  const n = anosEntre(ini.data as DataISO, caso.marcos.t1 as DataISO);
  return n !== null && n > 1e-9 ? n : null;
}

/** Um só lugar leva o fator do quadro à data do acordo, para o pacote, o saldo garantido e a memória. */
export function levarFatorAoAcordo(noIsolamento: number, anos: number | null, casas = 2): FatorLevado | null {
  if (anos === null || !(anos > 1e-9) || !Number.isFinite(noIsolamento)) return null;
  const multiplicador = Math.pow(1 + TAXA_DESCONTO, anos);
  const valor = noIsolamento * multiplicador;
  return {
    anos,
    multiplicador,
    noIsolamento,
    valor,
    conta: `${num(noIsolamento, casas)} × 1,03^${numCurto(anos, 2)} = ${num(noIsolamento, casas)} × ${num(multiplicador, 4)} = ${num(valor, 3)}`,
    frase: `O projeto começa no acordo, ${anosPorExtenso(anos)} depois do isolamento; a perda foi levada até essa data.`,
  };
}

/** Casas decimais do fator na tela e nos documentos: duas na linha exata do quadro, três se interpolado ou levado ao acordo. */
export function casasDoFator(x: { fatorA5?: FatorA5 | null; levado?: FatorLevado | null }): number {
  return x.fatorA5?.interpolado || x.levado ? 3 : 2;
}

/** Nota do Quadro A5 (NT 026/2026, versão de 18/12/2026, 14h20), citada na memória. */
export const REGRA_INTERPOLACAO_A5 =
  "Para tempo entre duas linhas, interpola-se linearmente; abaixo de 1 ano, usa-se a primeira linha, e acima de 10 anos o fator se calcula com as premissas declaradas do quadro.";
export const FONTE_INTERPOLACAO_A5 = "NT 026/2026, nota do Quadro A5";
/** Pendência do caso acima de 10 anos (versão 1.5.6). */
export const PENDENCIA_ACIMA_10 = "Calcular o fator com as premissas do Quadro A5 (caso acima de 10 anos)";

/** Fator do Quadro A5 para um tempo qualquer até o início da recuperação (nota do Quadro A5). */
export interface FatorA5 {
  valor: number;
  anos: number;
  inferior: LinhaA5;
  superior: LinhaA5;
  fInferior: number;
  fSuperior: number;
  interpolado: boolean;
  /** "linha de 3 anos" ou "entre as linhas de 3 e 5 anos (3,02 anos, interpolação linear)". */
  descricao: string;
  conta: string;
}

/** Linha exata do Quadro A5 (abaixo de 1 ano, a primeira); null entre duas linhas ou acima de 10 anos. */
export function linhaDoQuadroA5(anos: number): LinhaA5 | null {
  if (anos <= 1) return 1;
  for (const l of LINHAS) if (Math.abs(anos - l) < 1e-9) return l;
  return null;
}

/**
 * Fator do Quadro A5 pela nota do quadro: interpolação linear entre duas linhas; abaixo de 1 ano, a primeira linha;
 * acima de 10 anos, null (o fator se calcula com as premissas declaradas do quadro).
 */
export function fatorDoQuadroA5(tabela: QuadroA5DoCaso | null | undefined, anos: number, coluna: ColunaA5, permanente: boolean): FatorA5 | null {
  const linhas = Array.isArray(tabela?.linhas) ? tabela!.linhas : [];
  const em = (l: LinhaA5): number | null => {
    const lin = linhas.find((x) => x?.linha === l);
    const v = lin ? (permanente ? lin.desconto?.[coluna] : lin.simples?.[coluna]) : null;
    return v !== null && v !== undefined && Number.isFinite(v) ? v : null;
  };
  if (!Number.isFinite(anos) || anos < 0 || anos > 10 + 1e-9) return null;
  const exata = linhaDoQuadroA5(anos);
  if (exata !== null) {
    const f = em(exata);
    if (f === null) return null;
    const desc = anos < 1 - 1e-9 ? "primeira linha (1 ano), porque o tempo fica abaixo de 1 ano" : `linha de ${exata} ${exata === 1 ? "ano" : "anos"}`;
    return { valor: f, anos, inferior: exata, superior: exata, fInferior: f, fSuperior: f, interpolado: false, descricao: desc, conta: num(f, 2) };
  }
  let l0: LinhaA5 = 1;
  let l1: LinhaA5 = 3;
  for (let i = 0; i < LINHAS.length - 1; i++) {
    if (anos > LINHAS[i]! && anos < LINHAS[i + 1]!) {
      l0 = LINHAS[i]!;
      l1 = LINHAS[i + 1]!;
    }
  }
  const f0 = em(l0);
  const f1 = em(l1);
  if (f0 === null || f1 === null) return null;
  const valor = f0 + ((f1 - f0) * (anos - l0)) / (l1 - l0);
  return {
    valor,
    anos,
    inferior: l0,
    superior: l1,
    fInferior: f0,
    fSuperior: f1,
    interpolado: true,
    descricao: `entre as linhas de ${l0} e ${l1} anos (${numCurto(anos, 2)} anos, interpolação linear)`,
    conta: `${num(f0, 2)} + (${num(f1, 2)} − ${num(f0, 2)}) × (${numCurto(anos, 4)} − ${l0}) ÷ (${l1} − ${l0}) = ${num(valor, 4)}`,
  };
}

/** Valores dos Quadros A8 e A9 por hectare, só para leitura (base e composição diferentes; nada se soma). */
export const OUTRAS_REFERENCIAS: { ferramenta: string; porHa: string; quadro: string }[] = [
  { ferramenta: "Damnum 7.1, área passível de autorização", porHa: "R$ 43.852/ha", quadro: "Quadro A8" },
  { ferramenta: "Damnum 7.1, área protegida com reparação no local", porHa: "R$ 38.744/ha", quadro: "Quadro A8" },
  { ferramenta: "Calculadora de Carbono do IPAM, convertida ao preço do Protocolo (conta do CAOMA)", porHa: "R$ 4.727/ha", quadro: "Quadro A8" },
  { ferramenta: "Protocolo do CNJ (dano climático)", porHa: "R$ 4.037/ha", quadro: "Quadro A8" },
  { ferramenta: "Valor de referência de acordo da orientação do CAOMA sobre desmatamento", porHa: "R$ 876/ha", quadro: "Quadro A8" },
  { ferramenta: "SISCALC, do Ministério Público de Mato Grosso (dano interino)", porHa: "R$ 1.915/ha a R$ 9.986/ha", quadro: "Quadro A9" },
  { ferramenta: "Valor de compensação do Ministério Público de Mato Grosso", porHa: "R$ 12.928/ha", quadro: "Quadro A9" },
  { ferramenta: "Calculadora de Valoração Ambiental do Ministério Público de Goiás (área úmida)", porHa: "R$ 600.293/ha", quadro: "Quadro A9" },
  { ferramenta: "Ministério Público de Mato Grosso do Sul", porHa: "R$ 12.384/ha a R$ 91.191/ha", quadro: "Quadro A9" },
  { ferramenta: "Custo de reposição com fator de dano (Nota Técnica Ibama nº 40/2019)", porHa: "R$ 102.389/ha", quadro: "Quadro A9" },
  { ferramenta: "Nota técnica do Ibama no projeto Amazônia Protege (outro bioma)", porHa: "R$ 10.742/ha", quadro: "Quadro A9" },
  { ferramenta: "Portaria Ibama nº 118/2022, valor adotado pela Damnum", porHa: "R$ 11.539/ha", quadro: "Quadro A9" },
];

/** Soma dos componentes de conduta marcados, até 0,25 (seção 5.9). */
export function somaConduta(c: CondutaDmc | null | undefined, semProvisorios = false): number {
  if (!c) return 0;
  const s = COMPONENTES_CONDUTA.filter((k) => c[k.id] && !(semProvisorios && k.provisorio)).reduce((a, k) => a + k.peso, 0);
  return Math.min(0.25, s);
}

function valorParametro(p: Parametro | null | undefined): number | null {
  return p && p.valor !== null && Number.isFinite(p.valor) ? p.valor : null;
}

export function calcularPacote(
  caso: Caso,
  calculo: Calculo,
  e: { rito: ResultadoRito; dmcReferencia: Numero | null; dmcSemProvisorios: number | null; L: Registro; carbono: { fixacao: Parametro; fracao: Parametro }; abatidos?: Record<string, number> },
): ResultadoPacote {
  const L = e.L;
  const pc = caso.pacote ?? pacoteVazio();
  const A = caso.area.hectares;
  const faixa = e.rito.faixa;
  const tabelado = faixa === 1 || (faixa === 2 && pc.prePrecificar);
  const permanente = caso.compensacao.permanencia === "permanente";
  const convencao = permanente
    ? "Contabilidade com ponderação temporal de 3% ao ano e projeto permanente, com proteção permanente da área compensatória (NT 026/2026, seção 5.5 e Quadro A5)."
    : "Regra simples, usada sem proteção permanente da área compensatória da perda interina: a perda interina se compensa com 20,25 hectares-ano por hectare de projeto em 30 anos. O dano residual exige projeto com proteção permanente, na razão de 1 ÷ 0,9 (NT 026/2026, seção 5.5 e Quadro A5).";

  // Tempo até o início da recuperação: isolamento com prova do início da recuperação; senão, o acordo (versão 1.5.6).
  const t0 = caso.marcos.t0;
  const ini = inicioDaRecuperacao(caso);
  const fim = ini.data;
  if (tabelado && !pc.isolamento.naoIsolada && dataValida(pc.isolamento.data) && dataValida(caso.marcos.t1) && (pc.isolamento.data as string) < (caso.marcos.t1 as string) && ini.origem === "acordo") {
    if (ini.motivo === "nao") L.aviso("quando", "pacote.semInicio", `${AVISO_SEM_INICIO}.`, S.a5);
    else L.aviso("quando", "pacote.semInicio", `${AVISO_SEM_INICIO}. Diligência: ${DILIGENCIA_INICIO}${ini.motivo === "sem_evidencia" ? " (falta a evidência da resposta \"sim\")" : ""}.`, S.a5);
  }
  let tempoIsolamento: Numero | null = null;
  if (dataValida(t0) && dataValida(fim)) {
    const anos = anosEntre(t0 as DataISO, fim as DataISO) ?? 0;
    if (anos < 0) L.erro("quando", "pacote.isolamento", "A data do isolamento não pode ser anterior à do evento.", S.a12);
    else
      tempoIsolamento = numero(
        "pacote.tIsolamento",
        ini.origem === "isolamento" ? "Tempo entre o evento e o início da recuperação (isolamento comprovado)" : "Tempo entre o evento e o início da recuperação (acordo)",
        anos,
        "anos",
        ini.origem === "isolamento" ? "data do isolamento − tE" : "tA − tE",
        `${dataBR(fim)} − ${dataBR(t0)} = ${numCurto(anos, 2)} anos`,
        [ent("tE", dataBR(t0), caso.marcos.fonteT0), ini.origem === "isolamento" ? ent("Isolamento, com início da recuperação comprovado", dataBR(fim), `${pc.isolamento.prova}; ${pc.isolamento.inicioRecuperacao.evidencia}`) : ent("Acordo (tA)", dataBR(fim), pc.isolamento.naoIsolada ? "área não isolada" : AVISO_SEM_INICIO)],
        S.a12,
      );
  } else if (tabelado) {
    L.aviso("quando", "pacote.isolamento", "Informe a data do isolamento comprovado ou marque \"não isolada\": a linha do Quadro A5 sai desse tempo.", S.a12);
  }
  if (tabelado && !pc.isolamento.naoIsolada && pc.isolamento.data && vazio(pc.isolamento.prova)) L.aviso("quando", "pacote.isolamentoProva", "Isolamento sem prova registrada: a linha do Quadro A5 vale só com o isolamento comprovado.", S.a12);
  const anosA5 = tempoIsolamento ? tempoIsolamento.valor : null;
  const linha = anosA5 !== null && anosA5 <= 10 + 1e-9 ? linhaDoQuadroA5(anosA5) : null;
  if (anosA5 !== null && anosA5 > 10 + 1e-9) L.aviso("quando", "pacote.foraA5", `${PENDENCIA_ACIMA_10}. O Quadro A5 vai até 10 anos, e o caso passa à faixa 2: o fator sai da memória do cálculo, com as premissas declaradas do quadro (${FONTE_INTERPOLACAO_A5}).`, S.a5);
  const coluna = pc.recuperacaoPactuada ?? 15;
  const tabela = pc.quadroA5;
  const fatorA5 = (c: ColunaA5): FatorA5 | null => (anosA5 !== null ? fatorDoQuadroA5(tabela, anosA5, c, permanente) : null);
  const fA5 = fatorA5(coluna);
  if (tabelado && fA5?.interpolado) L.info("quando", "pacote.interpolacao", `Tempo até o início da recuperação de ${numCurto(fA5.anos, 2)} anos: ${fA5.descricao}, como manda a nota do Quadro A5: ${fA5.conta}.`, FONTE_INTERPOLACAO_A5);
  if (tabelado && !tabela) L.aviso("compensacao", "pacote.semA5", "O Quadro A5 não foi carregado: use o botão \"Usar padrões das notas\".", S.a5);

  const custoUnitario = valorParametro(caso.compensacao.custoPorHa);
  const fonteA5 = tabela ? `${tabela.fonte} (${tabela.versao})` : "";
  let fator: Numero | null = null;
  let compensacaoHa: Numero | null = null;
  // 1.5.18 (NT 026/2026, seção 4, e nota do Quadro A5): isolada a área antes do acordo, o fator vai à data do acordo.
  const anosAteAcordo = tabelado && permanente ? anosDoIsolamentoAoAcordo(caso) : null;
  const levado = fA5 ? levarFatorAoAcordo(fA5.valor, anosAteAcordo, fA5.interpolado ? 3 : 2) : null;
  const mult = levado?.multiplicador ?? 1;
  if (tabelado && fA5 && A !== null) {
    const f = fA5.valor * mult;
    {
      const nf = fA5.interpolado || levado ? num(f, 3) : num(f, 2);
      const fonteDoFator = fA5.interpolado ? `${S.a5}; ${FONTE_INTERPOLACAO_A5}` : S.a5;
      fator = numero(
        "pacote.fator",
        `Fator de compensação do Quadro A5 (${fA5.descricao} até o início da recuperação; recuperação em ${coluna} anos)${levado ? ", levado à data do acordo" : ""}`,
        f,
        "fator",
        `${fA5.interpolado ? "Quadro A5, interpolação linear entre duas linhas, na coluna da recuperação pactuada" : "Quadro A5, linha do início da recuperação e coluna da recuperação pactuada"}${levado ? ", multiplicado por 1,03 para cada ano entre o isolamento e o acordo" : ""}`,
        levado ? `${fA5.interpolado ? `${fA5.conta}; ` : ""}${levado.conta}` : fA5.conta,
        [
          ent("Quadro A5", fA5.interpolado ? `${num(fA5.fInferior, 2)} (${fA5.inferior} ${fA5.inferior === 1 ? "ano" : "anos"}) e ${num(fA5.fSuperior, 2)} (${fA5.superior} anos)` : num(fA5.valor, 2), fonteA5),
          ...(fA5.interpolado ? [ent("Regra da interpolação", REGRA_INTERPOLACAO_A5, FONTE_INTERPOLACAO_A5)] : []),
          ...(levado ? [ent("Anos entre o isolamento e o acordo", anosPorExtenso(levado.anos), `de ${dataBR(pc.isolamento.data)} a ${dataBR(caso.marcos.t1)}`)] : []),
        ],
        levado ? `${fonteDoFator}; ${FONTE_LEVADO_AO_ACORDO}` : fonteDoFator,
        `${permanente ? "Desconto de 3% ao ano e projeto permanente." : "Contabilidade simples (sem proteção permanente)."}${levado ? ` ${levado.frase}` : ""}`,
      );
      compensacaoHa = numero("pacote.compHa", "Compensação (hectares de projeto)", A * f, "ha", levado ? "A × fator do Quadro A5, levado à data do acordo" : "A × fator do Quadro A5", `${num(A, 2)} ha × ${nf} = ${num(A * f, 2)} ha`, [ent("Área (A)", hectares(A), caso.area.fonte)], levado ? `${S.a5}; ${FONTE_LEVADO_AO_ACORDO}` : S.a5);
    }
  } else if (calculo.compensacao) {
    const informada = caso.compensacao.areaProjetoHa;
    compensacaoHa = informada !== null ? numero("pacote.compHaInformada", "Área do projeto informada", informada, "ha", "informada no caso", hectares(informada), [ent("Área do projeto", hectares(informada), caso.compensacao.fonte)], S.a5) : calculo.compensacao.areaExigida;
  }
  if (levado && tabelado) L.info("quando", "pacote.levado", `${levado.frase} Fator: ${levado.conta}.`, FONTE_LEVADO_AO_ACORDO);
  const compensacaoReais =
    !fator && calculo.compensacao?.custoProjeto && caso.compensacao.forma === "especie"
      ? calculo.compensacao.custoProjeto
      : compensacaoHa && custoUnitario !== null
      ? numero("pacote.compReais", "Custo da compensação", compensacaoHa.valor * custoUnitario, "R$", "hectares de projeto × custo por hectare", `${num(compensacaoHa.valor, 2)} ha × ${reaisUnitario(custoUnitario)} = ${reais(compensacaoHa.valor * custoUnitario)}`, [ent("Custo por hectare", reaisUnitario(custoUnitario), caso.compensacao.custoPorHa.fonte)], S.a5)
      : null;

  // Saldo garantido da trajetória (seção 8.2): faixa 1 sempre; faixa 2 se pré-precificada; faixa 3 nunca.
  let saldoGarantido: ResultadoPacote["saldoGarantido"] = null;
  if (tabelado && fA5 && A !== null) {
    // Os três fatores vêm da mesma linha do quadro e vão à data do acordo pelo mesmo multiplicador.
    const cru10 = fatorA5(10)?.valor ?? null;
    const cru25 = fatorA5(25)?.valor ?? null;
    const f10 = cru10 === null ? null : cru10 * mult;
    const fCol = fA5.valor * mult;
    const f25 = cru25 === null ? null : cru25 * mult;
    if (f10 !== null && fCol !== null && f25 !== null) {
      const minimoHa = numero("pacote.minimo", "Compensação mínima, implantada desde logo (coluna de 10 anos)", A * f10, "ha", levado ? "A × fator do Quadro A5 na coluna de 10 anos, levado à data do acordo" : "A × fator do Quadro A5 na coluna de 10 anos", `${num(A, 2)} × ${num(f10, fA5.interpolado || levado ? 3 : 2)} = ${num(A * f10, 2)} ha`, [], levado ? `${S.a12}; ${FONTE_LEVADO_AO_ACORDO}` : S.a12);
      const saldoHa = numero("pacote.saldoHa", "Saldo garantido (até a coluna pactuada)", Math.max(0, A * fCol - A * f10), "ha", "compensação pactuada − compensação mínima", `${num(A * fCol, 2)} − ${num(A * f10, 2)} = ${num(Math.max(0, A * fCol - A * f10), 2)} ha`, [], S.a12);
      const lentaHa = numero("pacote.lentaHa", "Diferença se a trajetória for lenta (coluna de 25 anos)", Math.max(0, A * f25 - A * f10), "ha", "A × fator na coluna de 25 anos − compensação mínima", `${num(A * f25, 2)} − ${num(A * f10, 2)} = ${num(Math.max(0, A * f25 - A * f10), 2)} ha`, [], S.a12);
      const saldoReais = custoUnitario !== null ? numero("pacote.saldoReais", "Saldo garantido em reais", saldoHa.valor * custoUnitario, "R$", "saldo em hectares × custo por hectare", `${num(saldoHa.valor, 2)} × ${reaisUnitario(custoUnitario)} = ${reais(saldoHa.valor * custoUnitario)}`, [], S.a12) : null;
      const m = pc.marcoCobertura;
      const aImplantarHa = m === "atingido" ? 0 : m === "nao_atingido" ? saldoHa.valor : m === "lenta" ? lentaHa.valor : saldoHa.valor;
      const leitura =
        m === "atingido"
          ? "Marco de cobertura atingido no prazo: o saldo garantido se extingue."
          : m === "nao_atingido"
            ? `Marco de cobertura não atingido: o responsável implanta a diferença de ${hectares(saldoHa.valor)} no prazo fixado.`
            : m === "lenta"
              ? `Trajetória lenta no marco de cobertura: implanta-se a diferença até a coluna de 25 anos, ${hectares(lentaHa.valor)}.`
              : `Marco de cobertura ainda não verificado: se o indicador for atingido no prazo, o saldo se extingue; se não, implanta-se a diferença (${hectares(saldoHa.valor)}), ou a da coluna de 25 anos (${hectares(lentaHa.valor)}) se a trajetória for lenta.`;
      saldoGarantido = { minimoHa, saldoHa, saldoReais, lentaHa, aImplantarHa, leitura };
    }
  }

  // Quadro A12 do caso (seção 8.2): linhas 1, 3, 5 e 10 anos; colunas 10, 15 e 25 anos.
  const quadroA12: CelulaA12[] = [];
  if (tabela && A !== null) {
    for (const l of LINHAS)
      for (const c of COLUNAS) {
        const f = fatorDoQuadroA5(tabela, l, c, permanente)?.valor ?? null;
        if (f !== null) quadroA12.push({ linha: l, coluna: c, fator: f, hectares: A * f, reais: custoUnitario !== null ? A * f * custoUnitario : null });
      }
  }

  // Clima: em espécie pela conta de carbono no pacote; em dinheiro só por escolha.
  const debito = calculo.clima?.emissaoTotal ?? calculo.clima?.emissaoCO2 ?? null;
  const cp = e.carbono;
  const fix = valorParametro(cp.fixacao);
  const frac = valorParametro(cp.fracao);
  const estoque = valorParametro(caso.clima.supressao.estoqueCarbono);
  let creditaveis: Numero | null = null;
  if (compensacaoHa && fix !== null && frac !== null && estoque !== null && A !== null && caso.evento === "supressao") {
    // 1.5.12: compensação paga em dinheiro não tem projeto executado pelo responsável, e o projeto não gera crédito.
    const haProjeto = caso.compensacao.forma === "dinheiro" ? 0 : compensacaoHa.valor;
    const proj = haProjeto * fix;
    const rec = A * estoque * 3.67 * frac;
    creditaveis = numero("pacote.creditaveis", "Toneladas creditáveis previstas (projeto e área recuperada)", proj + rec, "tCO2", "hectares de projeto × fixação por hectare + A × C × 3,67 × fração recomposta", `${num(haProjeto, 2)} × ${num(fix, 1)} + ${num(A, 2)} × ${num(estoque, 2)} × 3,67 × ${num(frac, 2)} = ${num(proj + rec, 0)} tCO₂`, [ent("Fixação por hectare de projeto", `${num(fix, 1)} tCO₂/ha`, cp.fixacao.fonte), ent("Fração do estoque recomposta", num(frac, 2), cp.fracao.fonte)], S.clima, "Previsão: o crédito só se confirma pela medição nos marcos, com proteção permanente; a garantia cobre a emissão ainda não creditada.");
  }
  const climaEmEspecie = !pc.climaEmDinheiro && (tabelado || caso.compensacao.forma === "especie");
  // 1.5.12: o já pago ou executado em outra esfera sai do que falta cumprir; a parcela e o valor do dano ficam cheios.
  const ab = e.abatidos ?? {};
  const abClima = ab["clima"] ?? 0;
  const climaCheio = calculo.clima?.valorIntegral ?? null;
  const climaReais = climaCheio && abClima > 0 ? { ...climaCheio, valor: saldoDaParcela(climaCheio.valor, abClima) } : climaCheio;
  // Compensação em dinheiro com o clima pela conta de carbono: só a área recuperada credita, e o saldo previsto se paga.
  const conta = calculo.cenarios?.lista.find((x) => x.id === "conta_duas_areas");
  const climaSaldo = climaEmEspecie && caso.compensacao.forma === "dinheiro" && conta && !conta.pendente ? conta.saldoClimaReais.valor : 0;
  // 1.5.14 (NT 026/2026, seção 5.7): sem parecer sobre a fixação, não há crédito a prever, e a parcela fica a apurar.
  const semParecer = climaEmEspecie && !!conta?.pendente;
  if (climaEmEspecie && debito && creditaveis && creditaveis.valor < debito.valor) {
    L.aviso("clima", "pacote.climaSaldo", `As toneladas creditáveis previstas (${num(creditaveis.valor, 0)} tCO₂) não cobrem o débito (${num(debito.valor, 0)} tCO₂): o saldo é medido nos marcos e pago em dinheiro.`, S.clima);
  }

  // Dano moral coletivo: o arbitrado prevalece; sem ele, a referência da seção 5.9.
  const afastado = avaliarAfastamento(caso.danoMoral.afastamento, e.rito.faixa === 3);
  const dmArb = caso.danoMoral.valorArbitrado;
  const dmcValor = afastado.estado === "afastado" ? numero("pacote.dmc", "Dano moral coletivo afastado com decisão motivada", 0, "R$", "Afastamento motivado (REsp 2.200.069/MT)", reais(0), [], S.dmc, afastado.fundamento) : dmArb !== null ? numero("pacote.dmc", "Dano moral coletivo arbitrado", dmArb, "R$", "Arbitramento motivado", reais(dmArb), [], S.dmc) : e.dmcReferencia;
  const origem = afastado.estado === "afastado" ? "afastado" : dmArb !== null ? "arbitrado" : e.dmcReferencia ? "referencia" : "nenhum";
  const contas = dmcNasContas({ origem: origem === "nenhum" ? "pendente" : origem, valor: dmcValor?.valor ?? null, dataBase: caso.danoMoral.dataBase, fundamentoAfastamento: afastado.fundamento, secao: S.dmc, abatido: ab["dano_moral"] });
  if (origem === "referencia") L.aviso("proveito", "dmc.arbitrar", PENDENCIA_ARBITRAR, S.dmc);
  const provisorios: { rotulo: string; diferenca: number }[] = [];
  if (origem === "referencia" && e.dmcReferencia && e.dmcSemProvisorios !== null) {
    const dif = e.dmcSemProvisorios - e.dmcReferencia.valor;
    const conduta = caso.danoMoral.referencia.conduta;
    const marcados = COMPONENTES_CONDUTA.filter((k) => k.provisorio && conduta?.[k.id]);
    if (marcados.length && dif > 0.005) provisorios.push({ rotulo: `${marcados.map((k) => k.rotulo).join("; ")}: exigível no marco se não confirmado`, diferenca: dif });
  }

  // Desembolsos (seções 7.2 e 8.1): o dano moral coletivo entra no desembolso. Pendente, o total fica antes dele.
  const proveito = saldoDaParcela(calculo.proveito?.valor ?? 0, ab["proveito"]);
  /** Proveito sem prova fica fora da conta escrita, nunca como R$ 0. */
  const temProveito = calculo.proveito !== null;
  const dmc = contas.valor?.valor ?? 0;
  const com = contas.com;
  const recCheio = calculo.cenarios?.fazerParcelas[0]?.valor ?? null;
  const rec = recCheio === null ? null : saldoDaParcela(recCheio, ab["recomposicao"]);
  const comp = compensacaoReais ? saldoDaParcela(compensacaoReais.valor, ab["restauracao"]) : null;
  const compEmDinheiro = caso.compensacao.forma === "dinheiro";
  const fazer = rec !== null && comp !== null ? rec + (compEmDinheiro ? 0 : comp) : null;
  const partes = (comClima: boolean, comDmc: boolean): { v: number; conta: string } => {
    const itens: [string, number][] = [];
    if (comClima && climaReais) itens.push(["clima", climaReais.valor]);
    else if (climaSaldo > 0) itens.push(["saldo climático previsto", climaSaldo]);
    if (compEmDinheiro && comp !== null) itens.push(["compensação", comp]);
    if (temProveito) itens.push(["proveito", proveito]);
    if (comDmc && contas.valor) itens.push([contas.nome.toLowerCase(), dmc]);
    return { v: itens.reduce((a, [, x]) => a + x, 0), conta: itens.map(([n, x]) => `${reais(x)} (${n})`).join(" + ") || SEM_PARCELA };
  };
  /** Abatido nas parcelas pagas em dinheiro nesta forma de cumprir. */
  const abNoDinheiro = (comClima: boolean): number => (comClima ? abClima : Math.min(abClima, Math.max(0, (conta?.saldoClimaTCO2.valor ?? 0) * (calculo.clima?.precoReaisPorT.valor ?? 0)) * (climaEmEspecie && compEmDinheiro ? 1 : 0))) + (compEmDinheiro ? ab["restauracao"] ?? 0 : 0) + (ab["proveito"] ?? 0);
  const mkDes = (id: string, rotulo: string, comClima: boolean, comDmc = true): Numero => {
    const p = partes(comClima, comDmc);
    return numero(id, rotulo, p.v, "R$", comDmc ? `Parcelas pagas em dinheiro, ${com}` : "Parcelas pagas em dinheiro, antes do dano moral coletivo", p.conta === SEM_PARCELA ? SEM_PARCELA : `${p.conta} = ${reais(p.v)}`, [], S.desembolsos, notaAbatido(abNoDinheiro(comClima)));
  };
  const temClima = !!climaReais;
  const desembolso = mkDes("pacote.desembolso", `Desembolso em dinheiro ${com}, ${semParecer ? "clima a apurar" : climaEmEspecie ? "clima em espécie" : "clima em dinheiro"}`, !climaEmEspecie && temClima);
  const desembolsoClimaDinheiro = temClima ? mkDes("pacote.desembolsoClima", `Desembolso em dinheiro ${com}, clima em dinheiro`, true) : null;
  const mkEsf = (id: string, d: Numero | null, rotulo: string): Numero | null =>
    d && fazer !== null ? numero(id, rotulo, fazer + d.valor, "R$", "obrigações de fazer + desembolso", `${reais(fazer)} + ${reais(d.valor)} = ${reais(fazer + d.valor)}`, [], S.desembolsos) : null;
  const esforco = mkEsf("pacote.esforco", desembolso, semParecer ? `Soma das parcelas já apuradas ${com}, clima a apurar` : `Esforço total ${com}, ${climaEmEspecie ? "clima em espécie" : "clima em dinheiro"}`);
  const esforcoClimaDinheiro = mkEsf("pacote.esforcoClima", desembolsoClimaDinheiro, `Esforço total ${com}, clima em dinheiro`);
  const desembolsoAntes = mkDes("pacote.desembolsoAntesDmc", `Desembolso em dinheiro antes do dano moral coletivo, ${semParecer ? "clima a apurar" : climaEmEspecie ? "clima em espécie" : "clima em dinheiro"}`, !climaEmEspecie && temClima, false);
  const desembolsoClimaAntes = temClima ? mkDes("pacote.desembolsoClimaAntesDmc", "Desembolso em dinheiro antes do dano moral coletivo, clima em dinheiro", true, false) : null;
  const antesDmc = {
    desembolso: desembolsoAntes,
    esforco: mkEsf("pacote.esforcoAntesDmc", desembolsoAntes, `Subtotal antes do dano moral coletivo, ${semParecer ? "clima a apurar" : climaEmEspecie ? "clima em espécie" : "clima em dinheiro"}`),
    desembolsoClimaDinheiro: desembolsoClimaAntes,
    esforcoClimaDinheiro: mkEsf("pacote.esforcoClimaAntesDmc", desembolsoClimaAntes, "Subtotal antes do dano moral coletivo, clima em dinheiro"),
    doisDesembolsos:
      comp !== null && climaReais
        ? {
            dinheiro: numero("pacote.dDinheiroAntesDmc", "Parcelas que admitem espécie convertidas em dinheiro, antes do dano moral coletivo", comp + climaReais.valor + proveito, "R$", `compensação + clima${temProveito ? " + proveito" : ""}`, `${reais(comp)} + ${reais(climaReais.valor)}${temProveito ? ` + ${reais(proveito)}` : ""} = ${reais(comp + climaReais.valor + proveito)}`, [], S.desembolsos),
            especie: numero("pacote.dEspecieAntesDmc", "As mesmas parcelas executadas em espécie, antes do dano moral coletivo", proveito, "R$", "proveito", temProveito ? reais(proveito) : SEM_PARCELA, [], S.desembolsos, "A recuperação da própria área é sempre obrigação de fazer."),
          }
        : null,
  };
  const nomeDmc = contas.nome.toLowerCase();
  const doisDesembolsos =
    comp !== null && climaReais
      ? {
          dinheiro: numero("pacote.dDinheiro", `Parcelas que admitem espécie convertidas em dinheiro, ${com}`, comp + climaReais.valor + proveito + dmc, "R$", `compensação + clima${temProveito ? " + proveito" : ""}${contas.valor ? ` + ${nomeDmc}` : ""}`, `${reais(comp)} + ${reais(climaReais.valor)}${temProveito ? ` + ${reais(proveito)}` : ""}${contas.valor ? ` + ${reais(dmc)}` : ""} = ${reais(comp + climaReais.valor + proveito + dmc)}`, [], S.desembolsos),
          especie: numero("pacote.dEspecie", `As mesmas parcelas executadas em espécie, ${com}`, proveito + dmc, "R$", [...(temProveito ? ["proveito"] : []), ...(contas.valor ? [nomeDmc] : [])].join(" + "), [...(temProveito ? [reais(proveito)] : []), ...(contas.valor ? [reais(dmc)] : [])].join(" + ") + (temProveito && contas.valor ? ` = ${reais(proveito + dmc)}` : "") || SEM_PARCELA, [], S.desembolsos, "A recuperação da própria área é sempre obrigação de fazer."),
        }
      : null;

  // R1 e limite de viabilidade (seção 7.2).
  const vtn = valorParametro(caso.conferencia.valorTerra);
  const valorTerraArea = vtn !== null && A !== null && A > 0 ? numero("pacote.vtnArea", "Valor da Terra Nua da área afetada", vtn * A, "R$", "VTN por hectare × área", `${reais(vtn)} × ${num(A, 2)} ha = ${reais(vtn * A)}`, [ent("VTN por hectare", reais(vtn), caso.conferencia.valorTerra.fonte)], S.r1) : null;
  const cenarioR = (emDinheiro: boolean) => (emDinheiro ? "clima em dinheiro" : semParecer ? "clima a apurar" : "clima em espécie");
  const mkR = (id: string, nome: "R1" | "R2", d: Numero | null, emDinheiro: boolean): Numero | null =>
    d && valorTerraArea
      ? numero(id, `${nome}, ${cenarioR(emDinheiro)}: ${nome === "R1" ? "desembolso em dinheiro" : semParecer && !emDinheiro ? "soma das parcelas já apuradas" : "esforço total"} ${com} ÷ Valor da Terra Nua da área`, d.valor / valorTerraArea.valor, "razão", `${nome === "R1" ? "desembolso" : "esforço total"} ÷ VTN da área`, `${reais(d.valor)} ÷ ${reais(valorTerraArea.valor)} = ${num(d.valor / valorTerraArea.valor, 2)}`, [], S.r1, nome === "R2" ? "Informativo." : undefined)
      : null;
  const r1 = mkR("pacote.r1", "R1", desembolso, !climaEmEspecie);
  const r1ClimaDinheiro = climaEmEspecie ? mkR("pacote.r1Clima", "R1", desembolsoClimaDinheiro, true) : null;
  const r2 = mkR("pacote.r2", "R2", esforco, !climaEmEspecie);
  const r2ClimaDinheiro = climaEmEspecie ? mkR("pacote.r2Clima", "R2", esforcoClimaDinheiro, true) : null;
  const caixa = valorParametro(caso.viabilidade.caixaDocumentado);
  let limite: Numero | null = valorTerraArea;
  if (pc.alegaIncapacidade) {
    if (caixa === null) L.aviso("conferencia", "pacote.caixa", "O responsável alega incapacidade: informe o caixa documentado no período do parcelamento.", S.r1);
    else if (!valorTerraArea || caixa < valorTerraArea.valor) limite = numero("pacote.limite", "Limite de viabilidade (caixa documentado, menor que o VTN da área)", caixa, "R$", "caixa documentado", reais(caixa), [], S.r1);
  }
  const alt = caso.viabilidade.limiteAlterado;
  if (alt !== null && Number.isFinite(alt)) limite = numero("pacote.limiteAlterado", "Limite de viabilidade adotado (alterado, com justificativa)", alt, "R$", "informado, com justificativa", reais(alt), [ent("Justificativa", caso.viabilidade.justificativa || "não registrada")], S.r1, `Referência padrão: ${limite ? reais(limite.valor) : "não calculada"}.`);
  let excedente: ResultadoPacote["excedente"] = null;
  if (limite && desembolso.valor > limite.valor + 0.005) {
    const ex = desembolso.valor - limite.valor;
    const conv = caso.viabilidade.conversao;
    const marcada = (k: "dano_moral" | "compensacao" | "clima"): boolean => !!conv && conv[k].converter && conv[k].motivacao.trim() !== "";
    const convertiveis: { id: "dano_moral" | "compensacao" | "clima"; nome: string; valor: number }[] = [
      { id: "dano_moral", nome: "dano moral coletivo", valor: dmc },
      { id: "compensacao", nome: "compensação", valor: compEmDinheiro && comp !== null ? comp : 0 },
      { id: "clima", nome: "clima", valor: !climaEmEspecie && climaReais ? climaReais.valor : climaSaldo },
    ];
    let resto = ex;
    const feitas: { id: string; nome: string; valor: number }[] = [];
    for (const c of convertiveis) {
      if (!marcada(c.id) || c.valor <= 0 || resto <= 0) continue;
      const parte = Math.min(resto, c.valor);
      feitas.push({ id: c.id, nome: c.nome, valor: parte });
      resto -= parte;
    }
    const parteDmc = feitas.find((x) => x.id === "dano_moral")?.valor ?? 0;
    const demais = feitas.filter((x) => x.id !== "dano_moral").reduce((t, x) => t + x.valor, 0);
    const haDmc = custoUnitario && parteDmc > 0 ? parteDmc / custoUnitario : null;
    const haDemais = custoUnitario && demais > 0 ? demais / custoUnitario : null;
    excedente = {
      valor: ex,
      haDmc,
      haDemais,
      convertido: ex - resto,
      semDecisao: resto,
      conta:
        feitas.length === 0
          ? `${reais(desembolso.valor)} − ${reais(limite.valor)} = ${reais(ex)}: nenhuma parcela marcada para conversão com motivação; o valor segue em dinheiro`
          : `${reais(desembolso.valor)} − ${reais(limite.valor)} = ${reais(ex)}: ${feitas.map((x) => `${reais(x.valor)} do ${x.nome}${custoUnitario ? ` (${num(x.valor / custoUnitario, 2)} ha)` : ""}`).join(", ")}${resto > 0.005 ? `; ${reais(resto)} sem decisão motivada de conversão` : ""}${custoUnitario ? `, a ${reaisUnitario(custoUnitario)} por hectare` : ""}`,
    };
    L.info("resultado", "pacote.excedente", TEXTO_EXCEDENTE, S.r1);
  }

  // Acordo × ação civil pública (seções 5.2 e 9.1): horizonte comum.
  let comparacaoAcp: ResultadoPacote["comparacaoAcp"] = null;
  const dif = calculo.perda?.diferencaReferencia ?? null;
  if (dif) {
    const ganhoSimples = calculo.compensacao?.simples.memoria.find((m) => m.id === "simples.ganhoPorHa")?.valor ?? 20.25;
    const reaisDif = custoUnitario !== null ? numero("pacote.acpReais", "Diferença em reais (convenção simples e custo da compensação)", (dif.valor / ganhoSimples) * custoUnitario, "R$", "diferença em ha-ano ÷ ganho por hectare de projeto × custo por hectare", `${num(dif.valor, 1)} ÷ ${num(ganhoSimples, 2)} × ${reaisUnitario(custoUnitario)} = ${reais((dif.valor / ganhoSimples) * custoUnitario)}`, [], S.cenarios) : null;
    comparacaoAcp = { diferencaHaAno: dif, diferencaReais: reaisDif };
  }

  if (tabelado && !vazio(caso.compensacao.fonte) && caso.compensacao.areaProjetoHa !== null && compensacaoHa && Math.abs(caso.compensacao.areaProjetoHa - compensacaoHa.valor) > 0.05) {
    L.info("compensacao", "pacote.area", `Área de projeto informada (${hectares(caso.compensacao.areaProjetoHa)}) diferente da do Quadro A5 (${hectares(compensacaoHa.valor)}).`, S.a5);
  }

  return {
    faixa: e.rito.faixa,
    faixaDefinitiva: e.rito.definitiva,
    tabelado,
    tempoIsolamento,
    linha,
    fatorA5: tabelado ? fA5 : null,
    levado: tabelado ? levado : null,
    coluna,
    permanente,
    convencao,
    fator,
    compensacaoHa,
    compensacaoReais,
    custoUnitario,
    saldoGarantido,
    quadroA12,
    clima: {
      debito,
      creditaveis,
      emEspecie: climaEmEspecie,
      saldoNoDesembolso: climaSaldo,
      aApurar:
        semParecer && climaReais
          ? numero("pacote.climaAApurar", "Parcela climática a apurar: valor da emissão integral", climaReais.valor, "R$", `emissão × preço por tonelada em reais${abClima > 0 ? " − já pago em outra esfera" : ""}`, abClima > 0 ? `${reais(climaCheio!.valor)} − ${reais(abClima)} = ${reais(climaReais.valor)}` : reais(climaReais.valor), [], S.clima, "Falta o parecer sobre a fixação de carbono do projeto. O valor fica fora do desembolso e da soma até o parecer ou a escolha do pagamento em dinheiro.")
          : null,
      pendente:
        climaEmEspecie && !semParecer && climaReais && climaReais.valor - climaSaldo > 0.005
          ? numero(
              "pacote.climaPendente",
              `Saldo climático pendente de satisfação em espécie: ${reais(climaReais.valor - climaSaldo)} se o marco falhar`,
              climaReais.valor - climaSaldo,
              "R$",
              `valor integral da parcela climática${abClima > 0 ? " − já pago em outra esfera" : ""}${climaSaldo > 0 ? " − saldo previsto, já no desembolso" : ""}`,
              abClima > 0 || climaSaldo > 0 ? `${[climaCheio!.valor, abClima, climaSaldo].filter((v, i) => i === 0 || v > 0).map((v) => reais(v)).join(" − ")} = ${reais(climaReais.valor - climaSaldo)}` : reais(climaReais.valor),
              [],
              S.clima,
              "Enquanto as toneladas não forem verificadas, o saldo fica pendente: não vale R$ 0 nem está quitado. Se o marco falhar, o valor é exigível em dinheiro (NT 026/2026, seção 8.1).",
            )
          : null,
    },
    dmc: { valor: dmcValor, origem, provisorios, contas },
    desembolso,
    esforco,
    antesDmc,
    desembolsoClimaDinheiro,
    esforcoClimaDinheiro,
    doisDesembolsos,
    valorTerraArea,
    r1,
    r1ClimaDinheiro,
    r2,
    r2ClimaDinheiro,
    cenariosComDmc: (calculo.cenarios?.lista ?? []).map((x) => ({
      id: x.id,
      desembolso: x.pendente ? null : somarDmc(`pacote.cen.${x.id}.desembolso`, "Desembolso em dinheiro", x.pecunia, contas, S.desembolsos),
      esforco: x.pendente ? null : somarDmc(`pacote.cen.${x.id}.esforco`, "Esforço total (executar + pagar)", x.esforcoTotal, contas, S.desembolsos),
    })),
    limite,
    excedente,
    comparacaoAcp,
    outrasReferencias: OUTRAS_REFERENCIAS,
  };
}
