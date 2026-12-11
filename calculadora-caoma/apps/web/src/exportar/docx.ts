/** Desenha em DOCX (Word) o documento que o núcleo montou. Nenhum texto ou número nasce aqui. */
import type { Bloco, Documento } from "@caoma/core";
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  Packer,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";

const FONTE = "Arial";
const VERDE = "12352A";

function paragrafo(texto: string, opcoes: { negrito?: boolean; tamanho?: number; depois?: number; justificado?: boolean; cor?: string } = {}): Paragraph {
  return new Paragraph({
    alignment: opcoes.justificado ? AlignmentType.JUSTIFIED : AlignmentType.LEFT,
    spacing: { after: opcoes.depois ?? 120, line: 300 },
    children: [new TextRun({ text: texto, bold: opcoes.negrito, size: opcoes.tamanho ?? 21, font: FONTE, color: opcoes.cor })],
  });
}

function celula(texto: string, cabecalho: boolean, largura: number): TableCell {
  return new TableCell({
    width: { size: largura, type: WidthType.PERCENTAGE },
    margins: { top: 60, bottom: 60, left: 80, right: 80 },
    children: [
      new Paragraph({
        spacing: { after: 0 },
        children: [new TextRun({ text: texto, bold: cabecalho, size: 17, font: FONTE, color: cabecalho ? VERDE : undefined })],
      }),
    ],
  });
}

function blocos(b: Bloco): (Paragraph | Table)[] {
  switch (b.tipo) {
    case "titulo":
      return [
        new Paragraph({
          heading: b.nivel === 1 ? HeadingLevel.HEADING_1 : b.nivel === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3,
          spacing: { before: 240, after: 100 },
          children: [new TextRun({ text: b.texto, bold: true, size: b.nivel === 1 ? 28 : b.nivel === 2 ? 24 : 22, font: FONTE, color: VERDE })],
        }),
      ];
    case "paragrafo":
      return [paragrafo(b.texto, { negrito: b.destaque, justificado: !b.destaque })];
    case "lista":
      return b.itens.map(
        (i) =>
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 60, line: 300 },
            children: [new TextRun({ text: i, size: 21, font: FONTE })],
          }),
      );
    case "aviso":
      return [
        new Paragraph({
          spacing: { before: 120, after: 160 },
          border: {
            top: { style: BorderStyle.SINGLE, size: 6, color: "B8A253", space: 4 },
            bottom: { style: BorderStyle.SINGLE, size: 6, color: "B8A253", space: 4 },
            left: { style: BorderStyle.SINGLE, size: 6, color: "B8A253", space: 4 },
            right: { style: BorderStyle.SINGLE, size: 6, color: "B8A253", space: 4 },
          },
          children: [new TextRun({ text: b.texto, bold: true, size: 21, font: FONTE })],
        }),
      ];
    case "tabela": {
      const n = b.cabecalho.length;
      const larguras = n <= 2 ? [35, 65] : Array.from({ length: n }, (_, i) => (i === 0 ? 22 : 78 / (n - 1)));
      return [
        paragrafo(b.legenda, { negrito: true, tamanho: 19, depois: 60 }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({ tableHeader: true, children: b.cabecalho.map((c, i) => celula(c, true, larguras[i] ?? 20)) }),
            ...b.linhas.map((l) => new TableRow({ children: l.map((c, i) => celula(c, false, larguras[i] ?? 20)) })),
          ],
        }),
        paragrafo("", { depois: 120 }),
      ];
    }
  }
}

/** Monta o arquivo Word. Função pura sobre o documento do núcleo. */
export function montarDocx(doc: Documento): Document {
  return new Document({
    creator: "Calculadora CAOMA de Dano Ambiental",
    title: doc.titulo,
    description: doc.subtitulo,
    styles: { default: { document: { run: { font: FONTE, size: 21 } } } },
    sections: [
      {
        properties: { page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                children: [
                  new TextRun({ text: `${doc.rodape}  Página `, size: 15, font: FONTE, color: "3A4440" }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 15, font: FONTE, color: "3A4440" }),
                ],
              }),
            ],
          }),
        },
        children: [
          new Paragraph({ heading: HeadingLevel.TITLE, spacing: { after: 60 }, children: [new TextRun({ text: doc.titulo, bold: true, size: 34, font: FONTE, color: VERDE })] }),
          paragrafo(doc.subtitulo, { cor: "3A4440", depois: 240 }),
          ...doc.blocos.flatMap(blocos),
        ],
      },
    ],
  });
}

export function gerarDocx(doc: Documento): Promise<Blob> {
  return Packer.toBlob(montarDocx(doc));
}
