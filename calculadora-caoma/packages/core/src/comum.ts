/**
 * Peças comuns aos três módulos (NT 026/2026, NT 027/2026 e NT 028/2026):
 * nomes das notas, respostas em três estados, faixa do rito, atribuição sugerida,
 * estados de parcela e a convenção de compensação de 20,25 hectares-ano por hectare.
 *
 * Nada aqui lê relógio, rede ou armazenamento.
 */
import { ganhoPonderado } from "./regua";

export type ModuloId = "desmatamento" | "incendio" | "mineracao";

export interface DescricaoModulo {
  id: ModuloId;
  /** Nome da nota na interface: número e ano, sem versão. */
  nota: string;
  titulo: string;
  resumo: string;
}

export const MODULOS: Record<ModuloId, DescricaoModulo> = {
  desmatamento: {
    id: "desmatamento",
    nota: "NT 026/2026",
    titulo: "Desmatamento ilegal",
    resumo: "Supressão de vegetação nativa sem autorização ou em área de preservação permanente ou de reserva legal.",
  },
  incendio: {
    id: "incendio",
    nota: "NT 027/2026",
    titulo: "Incêndio florestal e queimada ilegal",
    resumo: "Incêndio florestal ou queimada ilegal que não esteja ligada a desmatamento.",
  },
  mineracao: {
    id: "mineracao",
    nota: "NT 028/2026",
    titulo: "Mineração ilegal",
    resumo: "Pesquisa, lavra ou extração mineral sem licença ou em desacordo com ela, inclusive garimpo e extração de areia, cascalho, argila e pedra.",
  },
};

export const LISTA_MODULOS: DescricaoModulo[] = [MODULOS.desmatamento, MODULOS.incendio, MODULOS.mineracao];

/**
 * Detecta referência a versão de nota técnica do CAOMA ("Nota Técnica CAOMA v1.0",
 * "NT 026/2026, versão 1.0"). Não alcança versão de ferramenta externa citada perto
 * do nome da nota ("Calculadora de Carbono do IPAM, versão 2.1"), nem a versão do aplicativo:
 * a versão tem de vir colada ao nome da nota.
 */
export const VERSAO_DE_NOTA =
  /\b(?:NT\s*\d{3}\/\d{4}|Nota\s+T[ée]cnica(?:\s+CAOMA)?(?:\s+sobre\s+[^,.;:\n]{1,80})?)\s*,?\s*(?:v\.?\s?|vers[ãa]o\s+)\d+(?:[.,]\d+)+/i;

export function citaVersaoDeNota(texto: string): boolean {
  return VERSAO_DE_NOTA.test(texto);
}

// ---------------------------------------------------------------------------
// Respostas em três estados
// ---------------------------------------------------------------------------

/** "Não apurado" nunca equivale a "não": registra pendência e diligência. */
export type Resposta = "sim" | "nao" | "nao_apurado";

export interface Circunstancia {
  resposta: Resposta;
  /** De onde vem a resposta: parecer, imagem, vistoria, documento. */
  evidencia: string;
}

/**
 * Pergunta única da unidade de conservação (versão 1.5.18; NT 026/2026, seção 5.1; NT 027/2026, seção 5): não; sim, de
 * uso sustentável (faixa 2); sim, de proteção integral (faixa 3). A resposta fica guardada nas duas circunstâncias do rito.
 */
export type RespostaUc = "nao" | "uso_sustentavel" | "protecao_integral" | "nao_apurado";

export const OPCOES_UNIDADE_CONSERVACAO: { valor: RespostaUc; rotulo: string }[] = [
  { valor: "nao", rotulo: "Não" },
  { valor: "uso_sustentavel", rotulo: "Sim, de uso sustentável (faixa 2)" },
  { valor: "protecao_integral", rotulo: "Sim, de proteção integral (faixa 3)" },
  { valor: "nao_apurado", rotulo: "Não apurado" },
];

export function lerUnidadeConservacao(integral: Circunstancia, sustentavel: Circunstancia): RespostaUc {
  if (integral.resposta === "sim") return "protecao_integral";
  if (integral.resposta === "nao" && sustentavel.resposta === "sim") return "uso_sustentavel";
  if (integral.resposta === "nao" && sustentavel.resposta === "nao") return "nao";
  return "nao_apurado";
}

export function gravarUnidadeConservacao(resposta: RespostaUc, evidencia: string): { integral: Circunstancia; sustentavel: Circunstancia } {
  const c = (r: Resposta): Circunstancia => ({ resposta: r, evidencia });
  if (resposta === "protecao_integral") return { integral: c("sim"), sustentavel: c("nao") };
  if (resposta === "uso_sustentavel") return { integral: c("nao"), sustentavel: c("sim") };
  if (resposta === "nao") return { integral: c("nao"), sustentavel: c("nao") };
  return { integral: c("nao_apurado"), sustentavel: c("nao_apurado") };
}

/** Resposta do critério do uso sustentável: com proteção integral, a faixa 3 já vale, e o critério fica respondido. */
export function respostaUsoSustentavel(integral: Circunstancia, sustentavel: Circunstancia): Resposta {
  return integral.resposta === "sim" ? "nao" : sustentavel.resposta;
}

/** A resposta antiga afastou só a proteção integral, e falta confirmar o uso sustentável. */
export const AVISO_CONFIRMAR_USO_SUSTENTAVEL = "A resposta anterior tratava só da proteção integral. Confirme se a área está em unidade de conservação de uso sustentável.";

export function circunstancia(resposta: Resposta = "nao_apurado", evidencia = ""): Circunstancia {
  return { resposta, evidencia };
}

export const NOME_RESPOSTA: Record<Resposta, string> = { sim: "sim", nao: "não", nao_apurado: "não apurado" };

/** "ou" em três estados: basta um "sim"; só é "não" se todos forem "não". */
export function ouTres(...r: Resposta[]): Resposta {
  if (r.includes("sim")) return "sim";
  if (r.every((x) => x === "nao")) return "nao";
  return "nao_apurado";
}

/** "e" em três estados: basta um "não"; só é "sim" se todos forem "sim". */
export function eTres(...r: Resposta[]): Resposta {
  if (r.includes("nao")) return "nao";
  if (r.every((x) => x === "sim")) return "sim";
  return "nao_apurado";
}

/** Compara um número com um limite; sem número, a resposta é "não apurado". */
export function limiteTres(valor: number | null, limite: number, sentido: ">=" | ">" | "<" | "<="): Resposta {
  if (valor === null || !Number.isFinite(valor)) return "nao_apurado";
  const ok = sentido === ">=" ? valor >= limite : sentido === ">" ? valor > limite : sentido === "<" ? valor < limite : valor <= limite;
  return ok ? "sim" : "nao";
}

// ---------------------------------------------------------------------------
// Faixa do rito
// ---------------------------------------------------------------------------

export type Faixa = 1 | 2 | 3;

export interface CriterioFaixa {
  id: string;
  /** Pergunta como aparece na tela. */
  pergunta: string;
  resposta: Resposta;
  evidencia: string;
  /** Faixa a que a resposta "sim" leva. */
  seSim: Faixa;
  /** Faixa a que a resposta "não" leva. */
  seNao: Faixa;
  /** O que fazer para responder, se estiver "não apurado". */
  diligencia: string;
  /** Trecho da nota que dá o critério. */
  fonte: string;
}

export interface PendenciaRito {
  id: string;
  pergunta: string;
  diligencia: string;
  /** Faixa a que o critério pode levar, conforme a resposta. */
  podeLevarA: Faixa;
}

export interface ResultadoRito {
  /** Faixa aplicável. Quando há pendência que muda o enquadramento, é a mais exigente possível. */
  faixa: Faixa;
  /** Faixa se todas as pendências se resolvessem a favor da menor. */
  faixaMinima: Faixa;
  definitiva: boolean;
  /** Critérios presentes que fixaram a faixa. */
  motivos: string[];
  /** Todos os critérios, com a resposta e a evidência, para a memória. */
  criterios: CriterioFaixa[];
  pendencias: PendenciaRito[];
  regra: string;
  fonte: string;
}

/**
 * Enquadramento: prevalece a faixa mais exigente cujo critério estiver presente, e o dado que falta
 * não equivale à ausência do critério. Com pendência capaz de mudar a faixa, a faixa aplicável é a
 * mais exigente possível até a diligência, e a menor possível fica registrada.
 */
/**
 * `suspensos`: critérios criados depois que o caso foi salvo (versão 1.5.14). Sem resposta, ficam como pendência e não
 * mudam a faixa sozinhos.
 */
export function enquadrar(criterios: CriterioFaixa[], regra: string, fonte: string, suspensos: string[] = []): ResultadoRito {
  let minima: Faixa = 1;
  let maxima: Faixa = 1;
  const motivos: string[] = [];
  const pendencias: PendenciaRito[] = [];
  for (const c of criterios) {
    if (c.resposta === "nao_apurado") {
      const baixa = Math.min(c.seSim, c.seNao) as Faixa;
      const alta = Math.max(c.seSim, c.seNao) as Faixa;
      minima = Math.max(minima, baixa) as Faixa;
      if (!suspensos.includes(c.id)) maxima = Math.max(maxima, alta) as Faixa;
      if (alta > baixa) pendencias.push({ id: c.id, pergunta: c.pergunta, diligencia: c.diligencia, podeLevarA: alta });
      continue;
    }
    const f = c.resposta === "sim" ? c.seSim : c.seNao;
    minima = Math.max(minima, f) as Faixa;
    maxima = Math.max(maxima, f) as Faixa;
    if (f > 1) motivos.push(`${c.pergunta} ${NOME_RESPOSTA[c.resposta]} (leva à faixa ${f}).`);
  }
  // Pendência que não pode passar da faixa já fixada por critério presente não muda o enquadramento.
  const relevantes = pendencias.filter((p) => p.podeLevarA > minima);
  return { faixa: maxima, faixaMinima: minima, definitiva: maxima === minima && !relevantes.some((p) => suspensos.includes(p.id)), motivos, criterios, pendencias: relevantes, regra, fonte };
}

export const NOME_FAIXA: Record<Faixa, string> = {
  1: "Faixa 1, rito simplificado",
  2: "Faixa 2, rito com diagnóstico",
  3: "Faixa 3, protocolo completo",
};

// ---------------------------------------------------------------------------
// Atribuição sugerida
// ---------------------------------------------------------------------------

export type Orgao = "local" | "regional" | "gaema" | "caoma";

export const NOME_ORGAO: Record<Orgao, string> = {
  local: "Promotoria de Justiça com atribuição local",
  regional: "Promotoria de Justiça Regional Ambiental",
  gaema: "Gaema",
  caoma: "CAOMA (apoio técnico, sem atribuição de execução)",
};

export interface CondicaoAtribuicao {
  descricao: string;
  resposta: Resposta;
  diligencia: string;
}

export interface RegraAtribuicao {
  orgao: Exclude<Orgao, "local" | "caoma">;
  /** Nome da frente, quando houver (por exemplo, "frente de desmatamentos"). */
  frente?: string;
  /** Basta uma condição presente. */
  condicoes: CondicaoAtribuicao[];
  /** Exigência adicional, como a anuência do promotor natural. */
  requisito?: CondicaoAtribuicao;
  fonte: string;
}

export interface Sugestao {
  orgao: Orgao;
  nome: string;
  situacao: "sugerida" | "pendente";
  regra: string;
  fonte: string;
  diligencias: string[];
}

export interface ResultadoAtribuicao {
  sugestoes: Sugestao[];
  observacoes: string[];
  fonte: string;
}

export const FONTE_ATRIBUICAO = "Resolução CPJ nº 003/2026; Portaria GAEMA nº 001/2026";

/**
 * Atribuição sugerida pelos critérios objetivos das normas. A faixa do rito não entra aqui:
 * ela mede a profundidade do diagnóstico e não define, por si, a atribuição.
 */
export function sugerirAtribuicao(
  regras: RegraAtribuicao[],
  local: { regra: string; fonte: string; diligencia?: string },
  observacoes: string[],
): ResultadoAtribuicao {
  const sugestoes: Sugestao[] = [];
  let alguemSuperior: Resposta = "nao";
  for (const r of regras) {
    const presente = ouTres(...r.condicoes.map((c) => c.resposta));
    const requisito = r.requisito ? r.requisito.resposta : "sim";
    const nome = r.frente ? `${NOME_ORGAO[r.orgao]}, ${r.frente}` : NOME_ORGAO[r.orgao];
    const presentes = r.condicoes.filter((c) => c.resposta === "sim").map((c) => c.descricao);
    const abertas = r.condicoes.filter((c) => c.resposta === "nao_apurado");
    if (presente === "sim" && requisito === "sim") {
      sugestoes.push({ orgao: r.orgao, nome, situacao: "sugerida", regra: presentes.join("; ") + (r.requisito ? `; ${r.requisito.descricao}` : ""), fonte: r.fonte, diligencias: [] });
      alguemSuperior = "sim";
    } else if (presente !== "nao" && requisito !== "nao") {
      const dil = [...abertas.map((c) => c.diligencia), ...(r.requisito && r.requisito.resposta !== "sim" ? [r.requisito.diligencia] : [])];
      const regra = presente === "sim" ? `${presentes.join("; ")}; falta: ${r.requisito?.descricao ?? ""}` : `Pode caber se: ${abertas.map((c) => c.descricao).join("; ")}`;
      sugestoes.push({ orgao: r.orgao, nome, situacao: "pendente", regra, fonte: r.fonte, diligencias: dil });
      if (alguemSuperior === "nao") alguemSuperior = "nao_apurado";
    }
  }
  if (alguemSuperior !== "sim") {
    sugestoes.unshift({
      orgao: "local",
      nome: NOME_ORGAO.local,
      situacao: alguemSuperior === "nao" ? "sugerida" : "pendente",
      regra: local.regra,
      fonte: local.fonte,
      diligencias: alguemSuperior !== "nao" && local.diligencia ? [local.diligencia] : [],
    });
  }
  return {
    sugestoes,
    observacoes: [
      "A faixa define o rito e a profundidade do diagnóstico. A atribuição se apura por critérios próprios, e um resultado não determina o outro.",
      "A complexidade técnica do cálculo não justifica declínio de atribuição da Promotoria local para a Regional (Resolução CPJ nº 003/2026, art. 4º, § 2º); nesses casos, aciona-se o apoio técnico do CAOMA.",
      "Os conflitos de atribuição são resolvidos pelo Procurador-Geral de Justiça, e os órgãos podem atuar em conjunto, com ciência e anuência recíprocas (Resolução CPJ nº 003/2026, art. 9º).",
      ...observacoes,
    ],
    fonte: FONTE_ATRIBUICAO,
  };
}

// ---------------------------------------------------------------------------
// Estados de parcela
// ---------------------------------------------------------------------------

/**
 * Estado de cada parcela da memória. Parcela sem prova nunca vira R$ 0: fica com o rótulo do estado,
 * e a memória sai parcial.
 */
/**
 * Estados da parcela. Versão 1.5.8: "sem indício" (resposta "não" com fonte: fora da conta, sem quitação) e "a arbitrar"
 * (dano moral coletivo, decisão do órgão de execução) não deixam a memória parcial.
 */
export type EstadoParcela = "quantificada" | "nao_aplicavel" | "zero_comprovado" | "sem_indicio" | "a_arbitrar" | "pendente_prova" | "exige_pericia";

export const NOME_ESTADO: Record<EstadoParcela, string> = {
  quantificada: "quantificada",
  nao_aplicavel: "não se aplica",
  zero_comprovado: "zero comprovado",
  sem_indicio: "sem indício: fora da conta, sem quitação",
  a_arbitrar: "a arbitrar pelo órgão de execução",
  pendente_prova: "pendente de prova",
  exige_pericia: "exige perícia",
};

/**
 * Recuperação em dinheiro (versão 1.5.8): a calculadora não converte a recuperação da área atingida por conta própria.
 * A substituição pecuniária é excepcional, com laudo de inviabilidade e decisão motivada, e não tem conta aqui.
 */
export const ERRO_RECUPERACAO_DINHEIRO =
  "A calculadora não converte a recuperação da área atingida em dinheiro por conta própria, em nenhuma faixa. A substituição pecuniária é excepcional, depende de laudo que demonstre a inviabilidade da recuperação e de decisão motivada, e não tem valor calculado aqui. Desmarque a opção e informe a recuperação em espécie.";

/**
 * Autonomia das notas (versão 1.5.8): no incêndio e na mineração, a fonte do preço do carbono vinda da tabela comum
 * cita a seção do próprio módulo, e não a NT 026/2026.
 */
export function fontePrecoDoModulo(p: import("./tipos").Parametro, secao: string): import("./tipos").Parametro {
  if (!p.fonte.includes("NT 026/2026")) return p;
  return { ...p, fonte: p.fonte.replace(/NT 026\/2026, seção 3\.5 e Quadro A7/g, secao).replace(/NT 026\/2026[^;]*/g, secao) };
}

/** Estado que deixa a memória parcial. */
export function estadoEmAberto(e: EstadoParcela): boolean {
  return e === "pendente_prova" || e === "exige_pericia";
}

// ---------------------------------------------------------------------------
// Compensação sem desconto (NT 027/2026 e NT 028/2026, seção 3.3; NT 026/2026, seção 9.1)
// ---------------------------------------------------------------------------

/** Ganho do projeto: 90% da condição de referência, medido em relação à linha de base do próprio projeto. */
export const GANHO_PROJETO = 0.9;
/** Anos de ganho gradual (linear) até o patamar. */
export const ANOS_SUBIDA = 15;
/** Anos no patamar. */
export const ANOS_PATAMAR = 15;

/** Hectares-ano devolvidos por hectare de projeto: 0,9 × 15 ÷ 2 + 0,9 × 15 = 6,75 + 13,5 = 20,25, sem desconto. */
export const HA_ANO_POR_HA_PROJETO = (GANHO_PROJETO * ANOS_SUBIDA) / 2 + GANHO_PROJETO * ANOS_PATAMAR;

/** Hectares-ano devolvidos por hectare de projeto com proteção permanente, trazidos ao acordo a 3% ao ano: 24,59. */
export const HA_ANO_POR_HA_PERMANENTE = ganhoPonderado(GANHO_PROJETO, ANOS_SUBIDA);

/** Convenção da compensação: transcrição literal das NT 027/2026 e NT 028/2026, seção 3.3. */
export const TEXTO_CONVENCAO =
  "O padrão é o projeto com proteção permanente, por servidão ambiental averbada ou instrumento equivalente. Nele, o tempo é ponderado a 3% ao ano, com cada ano contado pelo meio: a perda passada é capitalizada até o acordo, a perda futura e o déficit permanente são descontados até a mesma data, e cada hectare de projeto devolve 24,59 hectares-ano. Sem proteção permanente, usa-se a conta simples, sem ponderação, num horizonte de 30 anos, em que cada hectare devolve 20,25 hectares-ano (6,75 na subida e 13,5 no patamar).";

/** Motivos de duas formas de cumprir coincidirem (versão 1.5.15), para as notas do cenário e a proposta. */
export const CLIMA_PENDENTE = "porque a parcela climática ainda está pendente";
export const CLIMA_JA_CUMPRIDO = "porque a parcela climática já foi cumprida em outra esfera";
export function motivoSemCompensacao(custo: { valor: number } | null, abatido = 0): string {
  if (!custo) return "porque a compensação ainda está pendente";
  return abatido > 0 ? "porque a compensação já foi cumprida em outra esfera" : "porque a compensação apurada é zero";
}
