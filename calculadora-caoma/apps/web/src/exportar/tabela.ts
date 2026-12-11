/**
 * Ajuste de leitura dos quadros, comum ao Word e ao PDF: quadro com muitas colunas e poucas linhas
 * é girado (cada coluna vira uma linha), para não partir palavras ao meio em colunas estreitas.
 * Não muda nenhum texto nem número: só a disposição.
 */
import type { Bloco } from "@caoma/core";

type Tabela = Extract<Bloco, { tipo: "tabela" }>;

export const MAX_COLUNAS_RETRATO = 7;

export function ajustarTabela(b: Tabela): Tabela {
  const n = b.cabecalho.length;
  const k = b.linhas.length;
  if (n <= MAX_COLUNAS_RETRATO || k === 0 || k > 4) return b;
  const cabecalho = ["Campo", ...b.linhas.map((l, i) => (k === 1 ? "Conteúdo" : l[0] || `Linha ${i + 1}`))];
  const inicio = k === 1 ? 0 : 1;
  const linhas = b.cabecalho.slice(inicio).map((c, j) => [c, ...b.linhas.map((l) => l[j + inicio] ?? "")]);
  return { ...b, cabecalho, linhas };
}

const ALINEA = /^\s*([a-z]{1,2})\)\s+/;

/**
 * Alínea de um item de lista: a do próprio texto, quando o item já a traz (quesitos e roteiro das notas),
 * ou a letra da posição. Nunca as duas.
 */
export function alineaDoItem(texto: string, posicao: number): { letra: string; texto: string } {
  const m = ALINEA.exec(texto);
  if (m) return { letra: `${m[1]})`, texto: texto.slice(m[0].length) };
  return { letra: `${"abcdefghijklmnopqrstuvwxyz"[posicao % 26]})`, texto };
}
