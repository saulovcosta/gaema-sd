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
import type { Bloco, Documento } from "@caoma/core";
import { ajustarTabela, alineaDoItem, documentoComHifenComum, fracoesPorConteudo } from "./tabela";
import { CABECALHO_CAOMA, ENDERECO_CAOMA, PROPORCAO_CABECALHO } from "./cabecalho";

type Conteudo = Record<string, unknown>;

const CM = 28.3465;
const LARGURA_UTIL = (21 - 5) * CM;

const COR_ESTADO: Record<string, string> = {
  quantificada: "#E2EFDA",
  "zero comprovado": "#E2EFDA",
  "pendente de prova": "#FFF2CC",
  "exige perícia": "#FCE4D6",
  "não aplicável": "#EDEDED",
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

function bloco(b: Bloco, quadro: { n: number }): Conteudo {
  switch (b.tipo) {
    case "titulo":
      return { text: b.nivel === 3 ? b.texto : b.texto.toLocaleUpperCase("pt-BR"), style: b.nivel === 3 ? "t3" : "t2", headlineLevel: b.nivel };
    case "paragrafo":
      return { text: b.texto, style: b.destaque ? "destaque" : "corpo" };
    case "lista":
      return {
        stack: b.itens.map((i, k) => {
          const a = alineaDoItem(i, k);
          return { columns: [{ text: a.letra, width: 0.75 * CM }, { text: a.texto, style: "item" }], margin: [1.25 * CM, 0, 0, 4] };
        }),
        margin: [0, 0, 0, 6],
      };
    case "aviso":
      return {
        table: { widths: ["*"], body: [[{ text: b.texto, style: "aviso", fillColor: "#F2F2F2" }]] },
        layout: { hLineWidth: () => 0, vLineWidth: (i: number) => (i === 0 ? 3 : 0), vLineColor: () => "#000000", paddingTop: () => 6, paddingBottom: () => 6, paddingLeft: () => 9, paddingRight: () => 8 },
        margin: [0, 6, 0, 12],
      };
    case "tabela": {
      quadro.n += 1;
      b = ajustarTabela(b);
      const colunas = b.cabecalho.length;
      const widths = fracoesPorConteudo(b).map((f) => f * LARGURA_UTIL - 8.5);
      const tam = colunas >= 7 ? 8 : 9;
      // Coluna estreita (menos de 5 cm) não é justificada: sem hifenização, o justificado abre buracos.
      const alinhar = (i: number): string => ((widths[i] ?? 0) >= 5 * CM ? "justify" : "left");
      return {
        stack: [
          { text: `Quadro ${quadro.n}. ${b.legenda}`, style: "legenda", headlineLevel: 4 },
          {
            table: {
              headerRows: 1,
              dontBreakRows: true,
              widths,
              body: [
                b.cabecalho.map((c) => ({ text: c, style: "cabecalho", fontSize: tam, fillColor: "#D9D9D9" })),
                ...b.linhas.map((l) => l.map((c, i) => ({ text: c, style: "celula", fontSize: tam, alignment: alinhar(i), ...(COR_ESTADO[c.trim()] ? { fillColor: COR_ESTADO[c.trim()] } : {}) }))),
              ],
            },
            layout: { hLineWidth: () => 0.5, vLineWidth: () => 0.5, hLineColor: () => "#000000", vLineColor: () => "#000000", paddingTop: () => 2, paddingBottom: () => 2, paddingLeft: () => 4, paddingRight: () => 4 },
          },
          { text: "Fonte: Calculadora CAOMA de Dano Ambiental, com os dados do caso.", style: "fonteQuadro" },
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
  return {
    pageSize: "A4",
    pageMargins: [3 * CM, 3.4 * CM, 2 * CM, 2.4 * CM],
    info: { title: doc.titulo, subject: doc.subtitulo, creator: "Calculadora CAOMA de Dano Ambiental" },
    images: { cabecalho: CABECALHO_CAOMA },
    header: () => ({ image: "cabecalho", width: LARGURA_UTIL, height: LARGURA_UTIL * PROPORCAO_CABECALHO, margin: [3 * CM, 0.9 * CM, 2 * CM, 0] }),
    footer: (pagina: number, total: number) => ({
      stack: [
        { text: ENDERECO_CAOMA.join("\n"), style: "rodape", alignment: "center", margin: [0, 0, 0, 3] },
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
    pageBreakBefore: (no: { headlineLevel?: number; startPosition: { top: number } }, seguintes: unknown[]) =>
      Boolean(no.headlineLevel) && (seguintes.length === 0 || no.startPosition.top > (no.headlineLevel === 4 ? 700 : 660)),
    content: [
      { text: doc.titulo.toLocaleUpperCase("pt-BR"), style: "titulo" },
      { text: doc.subtitulo, style: "subtitulo" },
      { canvas: [{ type: "line", x1: 0, y1: 0, x2: LARGURA_UTIL, y2: 0, lineWidth: 0.5 }], margin: [0, 0, 0, 16] },
      ...doc.blocos.map((b) => bloco(b, quadro)),
    ],
    defaultStyle: { font: "Serifa", fontSize: 12, lineHeight: 1.15, color: "#000000", alignment: "justify" },
    styles: {
      titulo: { bold: true, alignment: "center", margin: [0, 0, 0, 6] },
      subtitulo: { fontSize: 11, alignment: "center", margin: [0, 0, 0, 10] },
      t2: { bold: true, alignment: "left", margin: [0, 18, 0, 9] },
      t3: { bold: true, alignment: "left", margin: [0, 13, 0, 7] },
      corpo: { leadingIndent: 1.25 * CM, margin: [0, 0, 0, 6] },
      destaque: { bold: true, leadingIndent: 1.25 * CM, margin: [0, 0, 0, 6] },
      item: { alignment: "justify" },
      aviso: { bold: true, fontSize: 11 },
      legenda: { bold: true, fontSize: 11, alignment: "left", margin: [0, 10, 0, 4] },
      cabecalho: { bold: true, alignment: "center", lineHeight: 1 },
      celula: { lineHeight: 1 },
      fonteQuadro: { fontSize: 10, alignment: "left", margin: [0, 3, 0, 8] },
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
