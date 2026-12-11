/**
 * Apoio comum aos módulos de incêndio e de mineração: números com proveniência,
 * pendências por passo, parcelas e trajetória da perda em hectares-ano.
 */
import { HA_ANO_POR_HA_PROJETO, GANHO_PROJETO, NOME_ESTADO, estadoEmAberto, type EstadoParcela } from "./comum";
import { haAno, hectares, num, numCurto, reais } from "./formato";
import type { Entrada, Numero, Parametro, Unidade } from "./tipos";

export function ent(nome: string, valor: string, fonte = "", dataBase: string | null = null, tabela: string | null = null): Entrada {
  return { nome, valor, fonte, dataBase, tabela };
}

export function entP(nome: string, p: Parametro, valor: string): Entrada {
  return ent(nome, valor, p.fonte, p.dataBase, p.tabela ? `${p.tabela.id} ${p.tabela.versao}` : null);
}

export function numero(
  id: string,
  rotulo: string,
  valor: number,
  unidade: Unidade,
  formula: string,
  conta: string,
  entradas: Entrada[],
  secao: string,
  observacao?: string,
): Numero {
  return observacao === undefined
    ? { id, rotulo, valor, unidade, formula, conta, entradas, secao }
    : { id, rotulo, valor, unidade, formula, conta, entradas, secao, observacao };
}

export function vazio(texto: string | null | undefined): boolean {
  return !texto || texto.trim() === "";
}

/** Pendência ou aviso, ligado ao passo em que se resolve. */
export interface Aviso {
  nivel: "erro" | "aviso" | "info";
  passo: string;
  codigo: string;
  mensagem: string;
  secao?: string;
}

export class Registro {
  readonly lista: Aviso[] = [];
  erro(passo: string, codigo: string, mensagem: string, secao?: string): void {
    this.lista.push(secao ? { nivel: "erro", passo, codigo, mensagem, secao } : { nivel: "erro", passo, codigo, mensagem });
  }
  aviso(passo: string, codigo: string, mensagem: string, secao?: string): void {
    this.lista.push(secao ? { nivel: "aviso", passo, codigo, mensagem, secao } : { nivel: "aviso", passo, codigo, mensagem });
  }
  info(passo: string, codigo: string, mensagem: string, secao?: string): void {
    this.lista.push(secao ? { nivel: "info", passo, codigo, mensagem, secao } : { nivel: "info", passo, codigo, mensagem });
  }
}

// ---------------------------------------------------------------------------
// Parcelas
// ---------------------------------------------------------------------------

export type Natureza = "fazer" | "dinheiro" | "registro";

export interface Parcela {
  id: string;
  nome: string;
  estado: EstadoParcela;
  /** Valor em reais, só quando quantificada (ou zero comprovado). */
  valor: Numero | null;
  /** Medida física, quando houver (ha-ano, ha, tCO2). */
  fisico: Numero[];
  natureza: Natureza;
  /** Por que está neste estado. */
  motivo: string;
  /** O que falta fazer, quando em aberto. */
  diligencia: string;
  secao: string;
}

export function rotuloParcela(p: Parcela): string {
  if (p.estado === "quantificada" && p.valor) return reais(p.valor.valor);
  if (p.estado === "zero_comprovado") return "R$ 0 (zero comprovado)";
  return NOME_ESTADO[p.estado];
}

export function parcial(parcelas: Parcela[]): Parcela[] {
  return parcelas.filter((p) => estadoEmAberto(p.estado));
}

// ---------------------------------------------------------------------------
// Trajetória da perda: déficit d durante a espera w, queda linear de d até r em T, resíduo r depois
// ---------------------------------------------------------------------------

export interface Trajeto {
  area: number;
  d: number;
  r: number;
  /** Anos com o déficit inteiro, do evento até o início efetivo da recuperação. */
  espera: number;
  /** Horizonte de recuperação depois da espera. */
  T: number;
}

/** Perda acumulada (ha-ano) do evento até o ano x, dentro do horizonte da perda interina. */
export function perdaAte(t: Trajeto, x: number): number {
  const fim = t.espera + t.T;
  const ate = Math.max(0, Math.min(x, fim));
  if (ate <= t.espera) return t.area * t.d * ate;
  const u = ate - t.espera;
  const linear = t.T > 0 ? t.d * u + ((t.r - t.d) * u * u) / (2 * t.T) : 0;
  return t.area * (t.d * t.espera + linear);
}

/** Perda interina total: A × d × espera + A × (d + r) ÷ 2 × T. */
export function perdaInterina(t: Trajeto): number {
  return t.area * t.d * t.espera + (t.area * (t.d + t.r) * t.T) / 2;
}

/** Área de projeto para a perda interina: perda ÷ 20,25. */
export function areaParaPerda(perdaHaAno: number): number {
  return perdaHaAno / HA_ANO_POR_HA_PROJETO;
}

/** Área de projeto permanente para o resíduo: área equivalente ÷ 0,9. */
export function areaParaResiduo(areaEquivalente: number): number {
  return areaEquivalente / GANHO_PROJETO;
}

export { haAno, hectares, num, numCurto, reais };
