/**
 * Desenha em PDF o documento que o núcleo montou, no mesmo padrão das notas técnicas do CAOMA
 * usado no Word: fonte serifada de métricas iguais às da Times New Roman (Liberation Serif, licença
 * SIL OFL 1.1, em ./fontes), 12 pt, justificado, recuo de 1,25 cm, margens de 3 e 2 cm, quadros
 * numerados com cabeçalho sombreado e "Fonte:" abaixo. Nenhum texto ou número nasce aqui.
 */
import type { Bloco, Documento } from "@caoma/core";

type Conteudo = Record<string, unknown>;

const CM = 28.3465;
const LETRAS = "abcdefghijklmnopqrstuvwxyz";

function bloco(b: Bloco, quadro: { n: number }): Conteudo {
  switch (b.tipo) {
    case "titulo":
      return { text: b.nivel === 3 ? b.texto : b.texto.toLocaleUpperCase("pt-BR"), style: b.nivel === 3 ? "t3" : "t2", headlineLevel: b.nivel };
    case "paragrafo":
      return { text: b.texto, style: b.destaque ? "destaque" : "corpo" };
    case "lista":
      return {
        stack: b.itens.map((i, k) => ({ columns: [{ text: `${LETRAS[k % 26]})`, width: 0.75 * CM }, { text: i, style: "item" }], margin: [1.25 * CM, 0, 0, 4] })),
        margin: [0, 0, 0, 6],
      };
    case "aviso":
      return {
        table: { widths: ["*"], body: [[{ text: b.texto, style: "aviso" }]] },
        layout: { hLineColor: () => "#000000", vLineColor: () => "#000000", hLineWidth: () => 0.5, vLineWidth: () => 0.5, paddingTop: () => 5, paddingBottom: () => 5, paddingLeft: () => 6, paddingRight: () => 6 },
        margin: [0, 4, 0, 10],
      };
    case "tabela": {
      quadro.n += 1;
      const colunas = b.cabecalho.length;
      return {
        stack: [
          { text: `Quadro ${quadro.n}. ${b.legenda}`, style: "legenda" },
          {
            table: {
              headerRows: 1,
              dontBreakRows: true,
              widths: colunas <= 2 ? ["32%", "*"] : Array.from({ length: colunas }, (_, i) => (i === 0 ? "24%" : "*")),
              body: [b.cabecalho.map((c) => ({ text: c, style: "cabecalho", fillColor: "#D9D9D9" })), ...b.linhas.map((l) => l.map((c) => ({ text: c, style: "celula" })))],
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
  const quadro = { n: 0 };
  return {
    pageSize: "A4",
    pageMargins: [3 * CM, 3 * CM, 2 * CM, 2 * CM],
    info: { title: doc.titulo, subject: doc.subtitulo, creator: "Calculadora CAOMA de Dano Ambiental" },
    footer: (pagina: number, total: number) => ({
      columns: [
        { text: doc.rodape, style: "rodape", width: "*" },
        { text: `Página ${pagina} de ${total}`, style: "rodape", alignment: "right", width: 80 },
      ],
      margin: [3 * CM, 14, 2 * CM, 0],
    }),
    content: [{ text: doc.titulo.toLocaleUpperCase("pt-BR"), style: "titulo" }, { text: doc.subtitulo, style: "subtitulo" }, ...doc.blocos.map((b) => bloco(b, quadro))],
    defaultStyle: { font: "Serifa", fontSize: 12, lineHeight: 1.15, color: "#000000", alignment: "justify" },
    styles: {
      titulo: { bold: true, alignment: "center", margin: [0, 0, 0, 6] },
      subtitulo: { fontSize: 11, alignment: "center", margin: [0, 0, 0, 20] },
      t2: { bold: true, margin: [0, 18, 0, 9] },
      t3: { bold: true, margin: [0, 13, 0, 7] },
      corpo: { leadingIndent: 1.25 * CM, margin: [0, 0, 0, 6] },
      destaque: { bold: true, leadingIndent: 1.25 * CM, margin: [0, 0, 0, 6] },
      item: { alignment: "justify" },
      aviso: { bold: true, fontSize: 11 },
      legenda: { bold: true, fontSize: 11, margin: [0, 10, 0, 4] },
      cabecalho: { bold: true, fontSize: 9, alignment: "center", lineHeight: 1 },
      celula: { fontSize: 9, alignment: "justify", lineHeight: 1 },
      fonteQuadro: { fontSize: 10, margin: [0, 3, 0, 8] },
      rodape: { fontSize: 8, alignment: "left" },
    },
  };
}

export async function gerarPdf(doc: Documento): Promise<Blob> {
  const [{ default: pdfMake }, fontes] = await Promise.all([import("pdfmake/build/pdfmake"), import("./fontes-pdf")]);
  pdfMake.addVirtualFileSystem(fontes.VFS);
  pdfMake.addFonts({ Serifa: fontes.FAMILIA });
  return pdfMake.createPdf(definicaoPdf(doc)).getBlob();
}
