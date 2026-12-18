/**
 * Dano moral coletivo: redução motivada e afastamento motivado (versão 1.5.2).
 *
 * NT 026/2026, seção 5.9: a referência de arbitramento aplica o piso de metade (máx(Fi × (1 − r); 0,50)), com r
 * até 0,40: componentes de conduta, até 0,25, e redução motivada, até 0,15. A redução exige critério do
 * REsp 2.200.069/MT e motivação individual, e não se aplica na faixa 3. O mesmo julgado admite que o órgão de
 * execução deixe de exigir a parcela, motivadamente, se o compromissário provar por documento técnico atividade
 * eventual ou de baixo impacto (Lei nº 12.651/2012, art. 3º, X) ou infração de menor lesividade (Decreto
 * nº 6.514/2008, art. 5º, § 1º). Não cabe na faixa 3. NT 027/2026 e NT 028/2026: só o afastamento motivado.
 *
 * Nada aqui é automático: toda redução e todo afastamento dependem de marcação e de texto que não pode ficar vazio.
 */

export const LIMITE_CONDUTA = 0.25;
export const LIMITE_REDUCAO_MOTIVADA = 0.15;
export const LIMITE_R_TOTAL = 0.4;
/** Piso de metade da referência: o produto Fi × (1 − r) não fica abaixo de 0,50 (NT 026/2026, seção 5.9). */
export const PISO_DA_REFERENCIA = 0.5;

export const CRITERIOS_REDUCAO = [
  { id: "contribuicaoCausalParcial", rotulo: "Contribuição causal parcial" },
  { id: "menorGravidade", rotulo: "Menor gravidade da conduta" },
  { id: "baixaPerenidade", rotulo: "Baixa perenidade demonstrada pela regeneração em curso" },
  { id: "semProveito", rotulo: "Ausência de proveito" },
] as const;

export interface ReducaoMotivada {
  /** Valor da redução, de 0 a 0,15. Vazio = sem redução. */
  valor: number | null;
  /** Critérios do REsp 2.200.069/MT que a sustentam (ids de CRITERIOS_REDUCAO). */
  criterios: string[];
  motivacao: string;
}

export function reducaoVazia(): ReducaoMotivada {
  return { valor: null, criterios: [], motivacao: "" };
}

export interface ResultadoReducao {
  /** Valor que entra em r (0 quando não há redução, quando é recusada ou na faixa 3). */
  valor: number;
  estado: "sem_reducao" | "aplicada" | "recusada" | "faixa3";
  faltas: string[];
}

export function avaliarReducao(r: ReducaoMotivada | null | undefined, faixa3: boolean): ResultadoReducao {
  const v = r?.valor ?? null;
  if (v === null || v === 0) return { valor: 0, estado: "sem_reducao", faltas: [] };
  if (faixa3) return { valor: 0, estado: "faixa3", faltas: ["Na faixa 3 a redução motivada não se aplica."] };
  const faltas: string[] = [];
  if (!Number.isFinite(v) || v < 0 || v > LIMITE_REDUCAO_MOTIVADA) faltas.push(`A redução motivada vai de 0 a ${LIMITE_REDUCAO_MOTIVADA.toString().replace(".", ",")}.`);
  const marcados = (r?.criterios ?? []).filter((c) => CRITERIOS_REDUCAO.some((k) => k.id === c));
  if (marcados.length === 0) faltas.push("Marque ao menos um critério do REsp 2.200.069/MT que sustente a redução.");
  if (!(r?.motivacao ?? "").trim()) faltas.push("Escreva a motivação individual da redução.");
  return faltas.length ? { valor: 0, estado: "recusada", faltas } : { valor: v, estado: "aplicada", faltas: [] };
}

export type HipoteseAfastamento = "baixo_impacto" | "menor_lesividade";

export const HIPOTESES_AFASTAMENTO: { id: HipoteseAfastamento; rotulo: string; fonte: string }[] = [
  { id: "baixo_impacto", rotulo: "Atividade eventual ou de baixo impacto", fonte: "Lei nº 12.651/2012, art. 3º, X" },
  { id: "menor_lesividade", rotulo: "Infração de menor lesividade, com multa consolidada de até R$ 1.000,00", fonte: "Decreto nº 6.514/2008, art. 5º, § 1º" },
];

export interface AfastamentoDmc {
  /** O compromissário pede o afastamento. Nunca vem marcado. */
  afastar: boolean;
  hipotese: HipoteseAfastamento | null;
  /** Documento técnico juntado ao procedimento. */
  documento: string;
  /** Confirma: a conduta não visou ganho econômico à custa da coletividade. */
  semFimEconomico: boolean;
  /** Confirma: a área não está em bioma do art. 225, § 4º, da Constituição (no Tocantins, a porção amazônica). */
  foraBiomaDoArt225: boolean;
  /** Confirma: o pedido não se apoia só na possibilidade de recompor a área. */
  naoSoRecomposicao: boolean;
  /** Motivação escrita do órgão de execução. */
  motivacao: string;
}

export function afastamentoVazio(): AfastamentoDmc {
  return { afastar: false, hipotese: null, documento: "", semFimEconomico: false, foraBiomaDoArt225: false, naoSoRecomposicao: false, motivacao: "" };
}

export interface ResultadoAfastamento {
  estado: "inativo" | "afastado" | "recusado";
  faltas: string[];
  /** Fundamento legal da hipótese, quando afastado. */
  fundamento: string;
}

export function avaliarAfastamento(a: AfastamentoDmc | null | undefined, faixa3: boolean): ResultadoAfastamento {
  if (!a || !a.afastar) return { estado: "inativo", faltas: [], fundamento: "" };
  if (faixa3) return { estado: "recusado", faltas: ["Na faixa 3 o afastamento do dano moral coletivo não está disponível."], fundamento: "" };
  const faltas: string[] = [];
  const h = HIPOTESES_AFASTAMENTO.find((x) => x.id === a.hipotese);
  if (!h) faltas.push("Indique a hipótese: atividade eventual ou de baixo impacto, ou infração de menor lesividade.");
  if (!a.documento.trim()) faltas.push("Indique o documento técnico juntado ao procedimento.");
  if (!a.semFimEconomico) faltas.push("Confirme que a conduta não visou ganho econômico à custa da coletividade.");
  if (!a.foraBiomaDoArt225) faltas.push("Confirme que a área não está em bioma do art. 225, § 4º, da Constituição.");
  if (!a.naoSoRecomposicao) faltas.push("Confirme que o pedido não se apoia só na possibilidade de recompor a área.");
  if (!a.motivacao.trim()) faltas.push("Escreva a motivação do órgão de execução.");
  if (faltas.length) return { estado: "recusado", faltas, fundamento: "" };
  return { estado: "afastado", faltas: [], fundamento: `${h!.rotulo} (${h!.fonte}); REsp 2.200.069/MT` };
}

/** Normaliza o afastamento lido de arquivo: tipos certos, nada marcado por omissão. */
export function normalizarAfastamento(x: unknown): AfastamentoDmc {
  const o = (typeof x === "object" && x !== null ? x : {}) as Record<string, unknown>;
  const h = o.hipotese;
  return {
    afastar: o.afastar === true,
    hipotese: h === "baixo_impacto" || h === "menor_lesividade" ? h : null,
    documento: typeof o.documento === "string" ? o.documento : "",
    semFimEconomico: o.semFimEconomico === true,
    foraBiomaDoArt225: o.foraBiomaDoArt225 === true,
    naoSoRecomposicao: o.naoSoRecomposicao === true,
    motivacao: typeof o.motivacao === "string" ? o.motivacao : "",
  };
}

export function normalizarReducao(x: unknown): ReducaoMotivada {
  const o = (typeof x === "object" && x !== null ? x : {}) as Record<string, unknown>;
  const v = typeof o.valor === "number" && Number.isFinite(o.valor) ? o.valor : null;
  const crit = Array.isArray(o.criterios) ? o.criterios.filter((c): c is string => typeof c === "string") : [];
  return { valor: v, criterios: crit, motivacao: typeof o.motivacao === "string" ? o.motivacao : "" };
}

/**
 * Frase da correção e dos juros do dano moral coletivo (NT 026/2026, seção 5.9; NT 027/2026 e NT 028/2026, seção 2): no compromisso, valor presente corrigido desde o arbitramento; na ação, também juros desde o evento.
 */
export const FRASE_CORRECAO_DMC =
  "No compromisso, o dano moral coletivo é arbitrado em valor presente e corrigido desde o arbitramento (Súmula 362 do STJ). A mora só corre sobre parcela vencida e não paga. Na ação civil pública, pede-se também juros de mora desde o evento (Súmula 54 do STJ; Tema Repetitivo 440; AgInt no REsp 1.990.643/PR).";
