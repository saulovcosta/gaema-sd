/**
 * Desenha em PDF o documento que o núcleo montou, no mesmo padrão das notas técnicas do CAOMA
 * usado no Word: fonte serifada de métricas iguais às da Times New Roman (Liberation Serif, licença
 * SIL OFL 1.1, em ./fontes), 12 pt, justificado, recuo de 1,25 cm, margens de 3 e 2 cm, quadros
 * numerados com cabeçalho sombreado e "Fonte:" abaixo.
 *
 * Recursos de leitura (visual law): cabeçalho de identificação com filete em todas as páginas,
 * avisos em caixa sombreada com barra lateral, situação das parcelas com fundo de cor e o nome
 * escrito, título nunca isolado no pé da página e quadros que cabem na largura útil. Cabeçalho e
 * endereço institucionais das notas do CAOMA, com uso autorizado pelo coordenador do CAOMA (DEC-045).
 * Nenhum texto ou número nasce aqui.
 */
import { trechosComLigacao, type Bloco, type Documento } from "@caoma/core";
import { ajustarTabela, alineaDoItem, documentoComHifenComum, fracoesPorConteudo, trechosComItalico } from "./tabela";
import { CABECALHO_CAOMA, ENDERECO_CAOMA, PROPORCAO_CABECALHO } from "./cabecalho";

type Conteudo = Record<string, unknown>;

const CM = 28.3465;
const LARGURA_UTIL = (21 - 5) * CM;

/** Cor da situação pelo nome escrito no começo da célula ("quantificada: R$ 19.000"). */
function corEstado(c: string): string | undefined {
  const k = Object.keys(COR_ESTADO).find((e) => c.trim() === e || c.trim().startsWith(`${e}:`));
  return k ? COR_ESTADO[k] : undefined;
}

const COR_ESTADO: Record<string, string> = {
  quantificada: "#E2EFDA",
  "zero comprovado": "#E2EFDA",
  "pendente de prova": "#FFF2CC",
  "exige perícia": "#FCE4D6",
  "não se aplica": "#EDEDED",
  "sem indício": "#EDEDED",
  "a arbitrar pelo órgão de execução": "#DDEBF7",
};

/** Larguras em pontos, somando a largura útil; a primeira coluna é mais larga. */
export function largurasPdf(n: number): number[] {
  if (n <= 1) return [LARGURA_UTIL - 8.5];
  if (n === 2) return [LARGURA_UTIL * 0.32 - 8.5, LARGURA_UTIL * 0.68 - 8.5];
  const fracao = n >= 7 ? 0.17 : n >= 5 ? 0.2 : 0.26;
  const primeira = LARGURA_UTIL * fracao;
  const resto = (LARGURA_UTIL - primeira) / (n - 1);
  // 2 × 4 pt de margem interna por célula e 0,5 pt de borda.
  return [primeira, ...Array.from({ length: n - 1 }, () => resto)].map((w) => w - 8.5);
}

/** Texto de célula: expressões latinas em itálico (trecho com `italics`) e hífen sem quebra nos outros trechos. */
type Trecho = string | { text: string; noWrap?: true; italics?: true };
export function textoDaCelula(t: string): string | Trecho[] {
  const trechos = trechosComItalico(t);
  if (!trechos.some((x) => x.italico)) return semQuebraNoHifen(t);
  return trechos.flatMap((x): Trecho[] => (x.italico ? [{ text: x.texto, italics: true }] : [semQuebraNoHifen(x.texto)].flat()));
}

/**
 * Palavra composta com hífen ("data-base", "hectares-ano") não se parte na linha: a Liberation Serif não tem o
 * glifo do hífen inseparável (U+2011), então a palavra vai como trecho com noWrap, com o hífen comum.
 */
export function semQuebraNoHifen(t: string): string | (string | { text: string; noWrap: true })[] {
  const re = /[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+/gu;
  if (!re.test(t)) return t;
  re.lastIndex = 0;
  const partes: (string | { text: string; noWrap: true })[] = [];
  let ultimo = 0;
  for (const m of t.matchAll(re)) {
    const i = m.index ?? 0;
    if (i > ultimo) partes.push(t.slice(ultimo, i));
    partes.push({ text: m[0], noWrap: true });
    ultimo = i + m[0].length;
  }
  if (ultimo < t.length) partes.push(t.slice(ultimo));
  return partes;
}

/** Marca o título do Encerramento ("fecho") e o primeiro nó do bloco anterior ("antes-do-fecho"). */
function marcarFecho(nos: Conteudo[], blocos: Bloco[]): Conteudo[] {
  const i = blocos.findIndex((b) => b.tipo === "titulo" && b.texto === "Encerramento");
  if (i <= 0) return nos;
  const r = [...nos];
  // Título e texto do Encerramento num bloco só, inseparável e fora da regra dos títulos.
  const titulo = { ...(r[i] as Conteudo), id: "fecho" };
  delete (titulo as { headlineLevel?: number }).headlineLevel;
  r.splice(i, 2, { stack: [titulo, ...(r[i + 1] ? [r[i + 1] as Conteudo] : [])], unbreakable: true });
  const ant = r[i - 1] as Conteudo & { stack?: Conteudo[] };
  const tab = ant.stack?.[1] as (Conteudo & { table?: { body: unknown[][]; headerRows?: number } }) | undefined;
  if (ant.stack && tab?.table && tab.table.body.length >= 4) {
    // Quadro no fim: as duas últimas linhas, com o cabeçalho repetido, podem descer com o Encerramento.
    const corpo = tab.table.body;
    const cab = corpo.slice(0, 1);
    const parte1 = { ...tab, table: { ...tab.table, body: corpo.slice(0, -2) } };
    // A marca vai na primeira célula de dados: o nó do quadro não tem posição própria no pdfmake.
    const finais = corpo.slice(-2).map((linha, k) => (k === 0 ? linha.map((c, j) => (j === 0 ? { ...(c as Conteudo), id: "antes-do-fecho" } : c)) : linha));
    const parte2 = { ...tab, table: { ...tab.table, body: [...cab, ...finais] } };
    r[i - 1] = { ...ant, stack: [ant.stack[0] as Conteudo, parte1, parte2, ...ant.stack.slice(2)] };
  } else if (ant.stack && ant.stack.length) ant.stack = [{ ...(ant.stack[0] as Conteudo), id: "antes-do-fecho" }, ...ant.stack.slice(1)];
  else if (i >= 2 && blocos[i - 2]?.tipo === "titulo") {
    // Parágrafo único depois de um título: o título desce junto, para não ficar sozinho no pé da página.
    r[i - 2] = { stack: [r[i - 2] as Conteudo, ant], id: "antes-do-fecho" } as Conteudo;
    r.splice(i - 1, 1);
  } else r[i - 1] = { ...ant, id: "antes-do-fecho" };
  return r;
}

function bloco(b: Bloco, quadro: { n: number }): Conteudo {
  switch (b.tipo) {
    case "titulo":
      return { text: b.nivel === 3 ? b.texto : b.texto.toLocaleUpperCase("pt-BR"), style: b.nivel === 3 ? "t3" : "t2", headlineLevel: b.nivel };
    case "paragrafo":
      return { text: b.ligacoes ? trechosComLigacao(b.texto, b.ligacoes).map((x) => (x.url ? { text: x.texto, link: x.url, decoration: "underline", color: "#1F4E79" } : { text: x.texto })) : semQuebraNoHifen(b.texto), style: b.destaque ? "destaque" : "corpo" };
    case "lista":
      return {
        stack: b.itens.map((i, k) => {
          const a = alineaDoItem(i, k);
          return { columns: [{ text: a.letra, width: 0.75 * CM }, { text: semQuebraNoHifen(a.texto), style: "item" }], margin: [1.25 * CM, 0, 0, 4] };
        }),
        margin: [0, 0, 0, 6],
      };
    case "aviso":
      return {
        table: { widths: ["*"], body: [[{ text: semQuebraNoHifen(b.texto), style: "aviso", fillColor: "#F2F2F2" }]] },
        layout: { hLineWidth: () => 0, vLineWidth: (i: number) => (i === 0 ? 3 : 0), vLineColor: () => "#000000", paddingTop: () => 6, paddingBottom: () => 6, paddingLeft: () => 9, paddingRight: () => 8 },
        margin: [0, 6, 0, 12],
      };
    case "tabela": {
      quadro.n += 1;
      b = ajustarTabela(b);
      const colunas = b.cabecalho.length;
      const widths = fracoesPorConteudo(b).map((f) => f * LARGURA_UTIL - 8.5);
      const tam = colunas >= 4 ? 8 : 9;
      // Coluna estreita (menos de 5 cm) não é justificada: sem hifenização, o justificado abre buracos.
      const alinhar = (i: number): string => ((widths[i] ?? 0) >= 5 * CM ? "justify" : "left");
      return {
        stack: [
          { text: `Quadro ${quadro.n}. ${b.legenda}`, style: "legenda", headlineLevel: 4 },
          {
            table: {
              headerRows: 1,
              dontBreakRows: false,
              widths,
              body: [
                b.cabecalho.map((c) => ({ text: semQuebraNoHifen(c), style: "cabecalho", fontSize: tam, fillColor: "#D9D9D9" })),
                ...b.linhas.map((l) => l.map((c, i) => ({ text: textoDaCelula(c), style: "celula", fontSize: tam, alignment: alinhar(i), ...(corEstado(c) ? { fillColor: corEstado(c) } : {}) }))),
              ],
            },
            layout: { hLineWidth: () => 0.5, vLineWidth: () => 0.5, hLineColor: () => "#000000", vLineColor: () => "#000000", paddingTop: () => 1.5, paddingBottom: () => 1.5, paddingLeft: () => 4, paddingRight: () => 4 },
          },
        ],
        margin: [0, 4, 0, 6],
      };
    }
  }
}

/** Definição do PDF (formato do pdfmake). Função pura: pode ser conferida em teste. */
export function definicaoPdf(doc: Documento): Conteudo {
  doc = documentoComHifenComum(doc);
  const quadro = { n: 0 };
  // Margem de baixo acompanha o rodapé: com o órgão de execução em três linhas, a mesma de antes (2,4 cm); só com o nome da calculadora, menor.
  // Linhas reais do rodapé: cada linha longa quebra a cerca de 115 caracteres no corpo 8 (largura útil de 16 cm).
  const linhasRodape = (doc.rodapeLinhas ?? ENDERECO_CAOMA).reduce((s, l) => s + Math.max(1, Math.ceil(l.length / 115)), 0);
  const margemBaixo = Math.max(1.6 * CM, 2.4 * CM + (linhasRodape - 3) * 10.5);
  // Limites de posição dos títulos e das legendas: mesmos 114 e 74 pontos acima do fim da área útil de antes.
  const fimUtil = 841.89 - margemBaixo;
  return {
    pageSize: "A4",
    pageMargins: [3 * CM, 3.4 * CM, 2 * CM, margemBaixo],
    info: { title: doc.titulo, subject: doc.subtitulo, creator: "Calculadora CAOMA de Dano Ambiental" },
    images: { cabecalho: CABECALHO_CAOMA },
    header: () => ({ image: "cabecalho", width: LARGURA_UTIL, height: LARGURA_UTIL * PROPORCAO_CABECALHO, margin: [3 * CM, 0.9 * CM, 2 * CM, 0] }),
    footer: (pagina: number, total: number) => ({
      stack: [
        { text: (doc.rodapeLinhas ?? ENDERECO_CAOMA).join("\n"), style: "rodape", alignment: "center", margin: [0, 0, 0, 3] },
        { canvas: [{ type: "line", x1: 0, y1: 0, x2: LARGURA_UTIL, y2: 0, lineWidth: 0.5 }] },
        {
          columns: [...(doc.marca ? [{ text: doc.marca, style: "rodape", bold: true, alignment: "left" as const, width: "auto" as const }] : []), { text: `Página ${pagina} de ${total}`, style: "rodape", alignment: "right", width: "*" }],
          margin: [0, 4, 0, 0],
        },
      ],
      margin: [3 * CM, 4, 2 * CM, 0],
    }),
    // Título ou legenda de quadro nunca fica sozinho no pé da página.
    // O título de seção pede espaço para a legenda e as primeiras linhas do quadro que o segue.
    // O Encerramento nunca fica sozinho na última página: se não couber na página do último bloco, o bloco desce com ele.
    // pdfmake 0.3: o segundo argumento traz funções que devolvem os nós da página.
    pageBreakBefore: (no: { id?: string; headlineLevel?: number; startPosition: { top: number } }, ctx: { getFollowingNodesOnPage: () => { id?: string }[] }) => {
      const seguintes = ctx.getFollowingNodesOnPage();
      if (no.id === "antes-do-fecho" && !seguintes.some((s) => s.id === "fecho")) return true;
      return Boolean(no.headlineLevel) && (seguintes.length === 0 || no.startPosition.top > (no.headlineLevel === 4 ? fimUtil - 74 : fimUtil - 114));
    },
    content: [
      { text: doc.titulo.toLocaleUpperCase("pt-BR"), style: "titulo" },
      { text: doc.subtitulo, style: "subtitulo" },
      { canvas: [{ type: "line", x1: 0, y1: 0, x2: LARGURA_UTIL, y2: 0, lineWidth: 0.5 }], margin: [0, 0, 0, 16] },
      ...marcarFecho(doc.blocos.map((b) => bloco(b, quadro)), doc.blocos),
    ],
    defaultStyle: { font: "Serifa", fontSize: 12, lineHeight: 1.15, color: "#000000", alignment: "justify" },
    styles: {
      titulo: { bold: true, alignment: "center", margin: [0, 0, 0, 6] },
      subtitulo: { fontSize: 11, alignment: "center", margin: [0, 0, 0, 10] },
      t2: { bold: true, alignment: "left", margin: [0, 12, 0, 6] },
      t3: { bold: true, alignment: "left", margin: [0, 8, 0, 4] },
      corpo: { leadingIndent: 1.25 * CM, margin: [0, 0, 0, 4] },
      destaque: { bold: true, leadingIndent: 1.25 * CM, margin: [0, 0, 0, 4] },
      item: { alignment: "justify" },
      aviso: { bold: true, fontSize: 11 },
      legenda: { bold: true, fontSize: 11, alignment: "left", margin: [0, 5, 0, 2] },
      cabecalho: { bold: true, alignment: "center", lineHeight: 1 },
      celula: { lineHeight: 1 },
      fonteQuadro: { fontSize: 10, alignment: "left", margin: [0, 2, 0, 5] },
      rodape: { fontSize: 8, alignment: "left" },
      cabecalhoPagina: { fontSize: 8, alignment: "left" },
    },
  };
}

export async function gerarPdf(doc: Documento): Promise<Blob> {
  const [{ default: pdfMake }, fontes] = await Promise.all([import("pdfmake/build/pdfmake"), import("./fontes-pdf")]);
  pdfMake.addVirtualFileSystem(fontes.VFS);
  pdfMake.addFonts({ Serifa: fontes.FAMILIA });
  return pdfMake.createPdf(definicaoPdf(doc)).getBlob();
}
