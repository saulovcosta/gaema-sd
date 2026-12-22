/**
 * Dano moral coletivo dentro das contas (versão 1.5.4).
 *
 * NT 026/2026, seções 7.2 e 8.1: o R1 e os dois desembolsos levam o dano moral coletivo arbitrado. NT 027/2026 e
 * NT 028/2026: a linha final do quadro é o "Subtotal antes do dano moral coletivo", e o dano moral coletivo, quando
 * arbitrado, soma-se ao desembolso. Três situações, sempre nomeadas:
 * - arbitrado: entra o valor arbitrado com motivação;
 * - referência a arbitrar (só no desmatamento, para simulação): entra a referência da seção 5.9, com a pendência de
 *   arbitramento;
 * - afastado com decisão motivada: entra com R$ 0 e a menção ao afastamento.
 * Sem valor arbitrado e sem referência, a parcela fica pendente e o total mostra só o subtotal antes dela.
 *
 * Linha da ação civil pública (NT 026/2026, seção 5.9; NT 027/2026 e NT 028/2026, seção 2): no
 * compromisso, o valor arbitrado em valor presente corrige-se desde o arbitramento (Súmula 362 do STJ) e a mora só
 * corre sobre parcela vencida e não paga; na ação, pedem-se também juros de mora desde o evento (Súmula 54 do STJ;
 * Tema Repetitivo 440). A linha é informativa: não entra na memória do compromisso.
 */
import { ent, numero } from "./apoio";
import { mesCurtoBR } from "./atualizacao";
import { dataBR, dataValida } from "./datas";
import { FRASE_CORRECAO_DMC } from "./danoMoral";
import { num, reais, reaisCentavos } from "./formato";
import type { DataISO, Numero, Parametro } from "./tipos";

export type OrigemDmc = "arbitrado" | "referencia" | "afastado" | "pendente";

export interface DmcNasContas {
  origem: OrigemDmc;
  /** Valor que entra nos totais; null quando pendente. */
  valor: Numero | null;
  /** Nome da parcela, como aparece na tela e nos documentos. */
  nome: string;
  /** Complemento dos rótulos dos totais: "com o dano moral coletivo arbitrado" etc. */
  com: string;
  /** Data-base do valor arbitrado, quando houver. */
  dataBase: DataISO | null;
  fundamentoAfastamento: string;
}

/** Pendência listada quando os totais usam a referência (NT 026/2026, seção 5.9). */
export const PENDENCIA_ARBITRAR = "Arbitrar o dano moral coletivo com motivação (NT 026/2026, seção 5.9).";

export const NOME_DMC: Record<OrigemDmc, string> = {
  arbitrado: "Dano moral coletivo arbitrado",
  referencia: "Dano moral coletivo, referência a arbitrar",
  afastado: "Dano moral coletivo afastado com decisão motivada",
  pendente: "Dano moral coletivo pendente de arbitramento",
};

export const COM_DMC: Record<OrigemDmc, string> = {
  arbitrado: "com o dano moral coletivo arbitrado",
  referencia: "com o dano moral coletivo, referência a arbitrar",
  afastado: "com o dano moral coletivo afastado (R$ 0)",
  pendente: "antes do dano moral coletivo, que falta arbitrar",
};

/** Frase do passo do dano moral coletivo e da memória (NT 026/2026, seção 5.9). */
export const TEXTO_JUROS_DMC = FRASE_CORRECAO_DMC;

/** Total sem o dano moral coletivo ainda não arbitrado, com o número que já existe (versão 1.5.5). */
export function maisDmcAArbitrar(valor: number): string {
  return `${reais(valor)}, mais o dano moral coletivo, que falta arbitrar`;
}

export function dmcNasContas(x: { origem: OrigemDmc; valor: number | null; dataBase?: DataISO | null; fundamentoAfastamento?: string; secao: string; abatido?: number }): DmcNasContas {
  const origem = x.origem === "afastado" ? "afastado" : x.valor === null ? "pendente" : x.origem;
  const abatido = origem === "arbitrado" ? Math.min(x.abatido ?? 0, x.valor ?? 0) : 0;
  const v = origem === "afastado" ? 0 : x.valor === null ? null : x.valor - abatido;
  const nome = abatido > 0.005 ? `${NOME_DMC[origem]}, descontado o já pago` : NOME_DMC[origem];
  const valor =
    v === null
      ? null
      : numero(
          "dmc.nasContas",
          nome,
          v,
          "R$",
          origem === "arbitrado" ? "valor arbitrado com motivação" : origem === "referencia" ? "referência de arbitramento da seção 5.9, para simulação" : "afastamento motivado",
          abatido > 0.005 ? `${reais(x.valor as number)} − ${reais(abatido)} = ${reais(v)}` : reais(v),
          origem === "arbitrado" && x.dataBase ? [ent("Data-base do arbitramento", dataBR(x.dataBase))] : [],
          x.secao,
          origem === "referencia" ? PENDENCIA_ARBITRAR : origem === "afastado" ? x.fundamentoAfastamento ?? "" : undefined,
        );
  return { origem, valor, nome, com: COM_DMC[origem], dataBase: x.dataBase ?? null, fundamentoAfastamento: x.fundamentoAfastamento ?? "" };
}

/** Soma o dano moral coletivo a um total; pendente devolve null (o total fica no subtotal antes dele). */
export function somarDmc(id: string, rotulo: string, base: Numero | null, d: DmcNasContas, secao: string): Numero | null {
  if (!base || !d.valor) return null;
  const t = base.valor + d.valor.valor;
  return numero(id, `${rotulo} ${d.com}`, t, "R$", `subtotal antes do dano moral coletivo + ${d.nome.toLowerCase()}`, `${reais(base.valor)} + ${reais(d.valor.valor)} = ${reais(t)}`, [], secao);
}

export interface DmcNaAcao {
  valor: Numero;
  /** Juros de mora desde o evento até a data-base, em reais. */
  juros: Numero;
  /** Valor pedido na ação: valor do compromisso + juros desde o evento. */
  acao: Numero;
  /** Diferença entre os dois caminhos. */
  diferenca: Numero;
  ate: string;
  passos: string[];
}

/**
 * Juros de mora desde o evento sobre o dano moral coletivo, como se pediriam na ação civil pública. O valor está em
 * moeda do mês do arbitramento. A correção desde o arbitramento é igual nos dois caminhos e fica fora da diferença.
 * Juros: Selic menos IPCA, com piso zero, até 29/08/2024, e taxa legal desde 30/08/2024, pela rotina do intervalo só
 * de juros (`regimesDasSeries`), gravada em `atualizacao.jurosDmcAcao`. Devolve null sem valor ou sem os juros.
 */
export function dmcNaAcao(d: DmcNasContas, juros: Parametro | null | undefined, evento: DataISO | null | undefined, secao: string): DmcNaAcao | null {
  if (!d.valor || d.valor.valor <= 0 || !juros || juros.valor === null || !dataValida(evento)) return null;
  const v = d.valor.valor;
  const pct = juros.valor;
  const j = (v * pct) / 100;
  const ate = juros.dataBase ? mesCurtoBR(juros.dataBase.slice(0, 7)) : "a data-base";
  const passos = [
    d.origem === "referencia" ? `Referência a arbitrar: ${reaisCentavos(v)}.` : `Valor arbitrado: ${reaisCentavos(v)}${d.dataBase ? `, em ${dataBR(d.dataBase)}` : ""}.`,
    `Juros de mora desde o evento (${dataBR(evento)}) até ${ate}: ${juros.fonte}.`,
    `Juros em reais: ${reaisCentavos(v)} × ${num(pct, 4)}% = ${reaisCentavos(j)}.`,
    `Na ação civil pública: ${reaisCentavos(v)} + ${reaisCentavos(j)} = ${reaisCentavos(v + j)}. No compromisso: ${reaisCentavos(v)}, corrigido desde o arbitramento. Diferença: ${reaisCentavos(j)}.`,
  ];
  const entradas = [ent("Juros acumulados desde o evento", `${num(pct, 4)}%`, juros.fonte, juros.dataBase)];
  return {
    valor: d.valor,
    juros: numero("dmc.acao.juros", `Juros de mora desde o evento até ${ate}`, j, "R$", "valor × juros acumulados desde o evento", `${reais(v)} × ${num(pct, 4)}% = ${reais(j)}`, entradas, secao, "Súmula 54 do STJ. Tema Repetitivo 440."),
    acao: numero("dmc.acao.total", "Na ação civil pública, o dano moral coletivo com juros desde o evento", v + j, "R$", "valor + juros desde o evento", `${reais(v)} + ${reais(j)} = ${reais(v + j)}`, entradas, secao, "Linha informativa. Fica fora da memória do compromisso."),
    diferenca: numero("dmc.acao.diferenca", "Diferença entre a ação e o compromisso", j, "R$", "juros desde o evento", reais(j), [], secao, "A diferença favorece o acordo."),
    ate,
    passos,
  };
}

/** Cenário de incêndio ou de mineração com o dano moral coletivo somado ao desembolso e ao esforço. */
export interface CenarioComDmc {
  dmc: DmcNasContas;
  dinheiroComDmc: Numero | null;
  esforcoComDmc: Numero | null;
}

export function cenarioComDmc(id: string, dinheiro: Numero, esforco: Numero, d: DmcNasContas, secao: string): CenarioComDmc {
  return {
    dmc: d,
    dinheiroComDmc: somarDmc(`cen.${id}.dinheiroDmc`, "Desembolso em dinheiro", dinheiro, d, secao),
    esforcoComDmc: somarDmc(`cen.${id}.esforcoDmc`, "Esforço total (executar + pagar)", esforco, d, secao),
  };
}
