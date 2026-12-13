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

/** Expressões latinas das notas que vão em itálico dentro das células dos quadros. */
export const EXPRESSOES_EM_ITALICO = ["propter rem"];

/** Divide o texto da célula em trechos, marcando o que vai em itálico. Sem expressão, devolve um trecho só. */
export function trechosComItalico(texto: string): { texto: string; italico: boolean }[] {
  const re = new RegExp(`(${EXPRESSOES_EM_ITALICO.join("|")})`, "gi");
  return texto.split(re).filter((x) => x !== "").map((x) => ({ texto: x, italico: EXPRESSOES_EM_ITALICO.includes(x.toLowerCase()) }));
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

/**
 * Frações da largura útil para cada coluna, proporcionais ao texto (versão 1.3.0): coluna de poucas palavras
 * ("faixa 3", "sim") fica estreita e a de texto longo fica larga, o que reduz a altura das linhas. Cada
 * coluna recebe ao menos a largura da palavra mais longa dela. Soma 1. Não muda texto nem número.
 */
export function fracoesPorConteudo(b: Tabela): number[] {
  const n = b.cabecalho.length;
  if (n <= 1) return [1];
  // Célula curta (valor, estado, "faixa 3") não se parte: conta inteira; nas longas, conta a palavra mais longa.
  const palavra = (t: string): number => (t.length <= 14 ? t.length : Math.min(16, Math.max(0, ...t.split(/\s+/).map((w) => w.length))));
  const media: number[] = [];
  const minimo: number[] = [];
  for (let j = 0; j < n; j += 1) {
    const celulas = b.linhas.map((l) => (l[j] ?? "").length);
    const m = celulas.length ? celulas.reduce((a, c) => a + Math.min(c, 400), 0) / celulas.length : 10;
    media.push(Math.pow(Math.max(m, 4), 0.8));
    // Largura mínima: a unidade mais longa da coluna, a cerca de 5 pt por letra em corpo 9, mais a margem
    // interna, sobre os 453 pt da largura útil. A palavra mais longa do cabeçalho também cabe.
    const pal = Math.max(palavra(b.cabecalho[j] ?? "") , ...b.linhas.map((l) => palavra(l[j] ?? "")));
    minimo.push(Math.min(0.3, (pal * 5 + 10) / 453));
  }
  // Distribui o que sobra dos mínimos na proporção do texto, sem deixar coluna abaixo do mínimo.
  const fr = new Array<number>(n).fill(0);
  const livres = new Set(Array.from({ length: n }, (_, j) => j));
  let resto = 1;
  for (let volta = 0; volta < n; volta += 1) {
    const soma = [...livres].reduce((a, j) => a + (media[j] ?? 0), 0);
    let fixou = false;
    for (const j of [...livres]) {
      const f = (resto * (media[j] ?? 0)) / soma;
      if (f < (minimo[j] ?? 0)) {
        fr[j] = minimo[j] ?? 0;
        resto -= fr[j] ?? 0;
        livres.delete(j);
        fixou = true;
      }
    }
    if (!fixou) {
      for (const j of livres) fr[j] = (resto * (media[j] ?? 0)) / soma;
      break;
    }
  }
  const total = fr.reduce((a, c) => a + c, 0);
  return fr.map((f) => f / total);
}

/**
 * Hífen comum em todo o texto (versão 1.3.1): o hífen não separável (U+2011) e o hífen tipográfico (U+2010),
 * vindos de texto colado, viram "-" no Word e no PDF ("data-base", "hectares-ano", "converte-se").
 */
export function hifenComum(t: string): string {
  return t.replace(/[‐‑]/g, "-");
}

export function documentoComHifenComum<D extends { titulo: string; subtitulo: string; rodape: string; blocos: Bloco[] }>(doc: D): D {
  const b = (x: Bloco): Bloco => {
    switch (x.tipo) {
      case "tabela":
        return { ...x, legenda: hifenComum(x.legenda), cabecalho: x.cabecalho.map(hifenComum), linhas: x.linhas.map((l) => l.map(hifenComum)) };
      case "lista":
        return { ...x, itens: x.itens.map(hifenComum) };
      default:
        return "texto" in x ? ({ ...x, texto: hifenComum(x.texto) } as Bloco) : x;
    }
  };
  return { ...doc, titulo: hifenComum(doc.titulo), subtitulo: hifenComum(doc.subtitulo), rodape: hifenComum(doc.rodape), blocos: doc.blocos.map(b) };
}
