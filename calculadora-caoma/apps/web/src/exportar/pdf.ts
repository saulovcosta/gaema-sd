/** Desenha em PDF o documento que o núcleo montou. Nenhum texto ou número nasce aqui. */
import type { Bloco, Documento } from "@caoma/core";

type Conteudo = Record<string, unknown>;

function bloco(b: Bloco): Conteudo {
  switch (b.tipo) {
    case "titulo":
      return { text: b.texto, style: b.nivel === 1 ? "t1" : b.nivel === 2 ? "t2" : "t3", headlineLevel: b.nivel };
    case "paragrafo":
      return { text: b.texto, style: b.destaque ? "destaque" : "corpo" };
    case "lista":
      return { ul: b.itens.map((i) => ({ text: i, style: "corpo" })), margin: [0, 0, 0, 6] };
    case "aviso":
      return {
        table: { widths: ["*"], body: [[{ text: b.texto, style: "aviso" }]] },
        layout: { hLineColor: () => "#B8A253", vLineColor: () => "#B8A253", paddingTop: () => 6, paddingBottom: () => 6, paddingLeft: () => 8, paddingRight: () => 8 },
        margin: [0, 4, 0, 8],
      };
    case "tabela": {
      const colunas = b.cabecalho.length;
      return {
        stack: [
          { text: b.legenda, style: "legenda" },
          {
            table: {
              headerRows: 1,
              widths: colunas <= 2 ? ["35%", "*"] : Array.from({ length: colunas }, (_, i) => (i === 0 ? "22%" : "*")),
              body: [b.cabecalho.map((c) => ({ text: c, style: "cabecalho" })), ...b.linhas.map((l) => l.map((c) => ({ text: c, style: "celula" })))],
            },
            layout: {
              hLineWidth: () => 0.5,
              vLineWidth: () => 0,
              hLineColor: () => "#9AA39F",
              paddingTop: () => 4,
              paddingBottom: () => 4,
              paddingLeft: () => 3,
              paddingRight: () => 5,
            },
          },
        ],
        margin: [0, 4, 0, 10],
      };
    }
  }
}

/** Definição do PDF (formato do pdfmake). Função pura: pode ser conferida em teste. */
export function definicaoPdf(doc: Documento): Conteudo {
  return {
    pageSize: "A4",
    pageMargins: [50, 56, 50, 56],
    info: { title: doc.titulo, subject: doc.subtitulo, creator: "Calculadora CAOMA de Dano Ambiental" },
    footer: (pagina: number, total: number) => ({
      columns: [
        { text: doc.rodape, style: "rodape", width: "*" },
        { text: `Página ${pagina} de ${total}`, style: "rodape", alignment: "right", width: 80 },
      ],
      margin: [50, 16, 50, 0],
    }),
    content: [{ text: doc.titulo, style: "titulo" }, { text: doc.subtitulo, style: "subtitulo" }, ...doc.blocos.map(bloco)],
    defaultStyle: { font: "Roboto", fontSize: 10, lineHeight: 1.25, color: "#1D2521" },
    styles: {
      titulo: { fontSize: 17, bold: true, color: "#12352A", margin: [0, 0, 0, 2] },
      subtitulo: { fontSize: 10, color: "#3A4440", margin: [0, 0, 0, 12] },
      t1: { fontSize: 14, bold: true, color: "#12352A", margin: [0, 12, 0, 5] },
      t2: { fontSize: 12, bold: true, color: "#12352A", margin: [0, 10, 0, 4] },
      t3: { fontSize: 10.5, bold: true, margin: [0, 8, 0, 3] },
      corpo: { margin: [0, 0, 0, 6], alignment: "justify" },
      destaque: { bold: true, margin: [0, 0, 0, 6] },
      aviso: { bold: true, fontSize: 10 },
      legenda: { bold: true, fontSize: 9.5, margin: [0, 0, 0, 3] },
      cabecalho: { bold: true, fontSize: 8.5, color: "#12352A" },
      celula: { fontSize: 8.5 },
      rodape: { fontSize: 7.5, color: "#3A4440" },
    },
  };
}

export async function gerarPdf(doc: Documento): Promise<Blob> {
  const [{ default: pdfMake }, { default: fontes }] = await Promise.all([import("pdfmake/build/pdfmake"), import("pdfmake/build/vfs_fonts")]);
  pdfMake.addVirtualFileSystem(fontes);
  return pdfMake.createPdf(definicaoPdf(doc)).getBlob();
}
