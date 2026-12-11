/**
 * Desenha em DOCX (Word) o documento que o núcleo montou, no padrão de formatação das notas
 * técnicas do CAOMA: Times New Roman 12, texto justificado com recuo de 1,25 cm na primeira linha,
 * entrelinha 1,15, margens de 3 cm (superior e esquerda) e 2 cm (inferior e direita), títulos
 * numerados em negrito, quadros com "Quadro N." acima, cabeçalho sombreado, bordas pretas,
 * células justificadas (menos o cabeçalho) e "Fonte:" abaixo. Sem a marca institucional.
 * Nenhum texto ou número nasce aqui.
 */
import type { Bloco, Documento } from "@caoma/core";
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  HeadingLevel,
} from "docx";

const FONTE = "Times New Roman";
const CORPO = 24; // 12 pt
const LINHA = 276; // 1,15
const RECUO = 709; // 1,25 cm
const LARGURA_UTIL = 9071; // A4 com margens de 3 e 2 cm, em twips

const borda = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
const bordas = { top: borda, bottom: borda, left: borda, right: borda };

function run(texto: string, o: { negrito?: boolean; italico?: boolean; tamanho?: number } = {}): TextRun {
  return new TextRun({ text: texto, bold: o.negrito, italics: o.italico, size: o.tamanho ?? CORPO, font: FONTE, color: "000000" });
}

function corpo(texto: string, o: { negrito?: boolean; recuo?: boolean } = {}): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { before: 0, after: 120, line: LINHA },
    indent: { firstLine: o.recuo === false ? 0 : RECUO },
    children: [run(texto, { negrito: o.negrito })],
  });
}

function celula(texto: string, cabecalho: boolean, largura: number): TableCell {
  return new TableCell({
    width: { size: largura, type: WidthType.DXA },
    borders: bordas,
    shading: cabecalho ? { type: ShadingType.CLEAR, fill: "D9D9D9", color: "auto" } : undefined,
    margins: { top: 40, bottom: 40, left: 80, right: 80 },
    children: [
      new Paragraph({
        alignment: cabecalho ? AlignmentType.CENTER : AlignmentType.JUSTIFIED,
        spacing: { before: 0, after: 0, line: 240 },
        children: [run(texto, { negrito: cabecalho, tamanho: 18 })],
      }),
    ],
  });
}

function larguras(n: number): number[] {
  if (n <= 2) return [Math.round(LARGURA_UTIL * 0.32), LARGURA_UTIL - Math.round(LARGURA_UTIL * 0.32)];
  const primeira = Math.round(LARGURA_UTIL * 0.24);
  const resto = Math.floor((LARGURA_UTIL - primeira) / (n - 1));
  return [primeira, ...Array.from({ length: n - 1 }, () => resto)];
}

const LETRAS = "abcdefghijklmnopqrstuvwxyz";

function blocos(b: Bloco, quadro: { n: number }): (Paragraph | Table)[] {
  switch (b.tipo) {
    case "titulo":
      return [
        new Paragraph({
          heading: b.nivel === 1 ? HeadingLevel.HEADING_1 : b.nivel === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3,
          keepNext: true,
          alignment: AlignmentType.JUSTIFIED,
          spacing: b.nivel === 3 ? { before: 260, after: 140, line: LINHA } : { before: 360, after: 180, line: LINHA },
          children: [run(b.nivel === 3 ? b.texto : b.texto.toLocaleUpperCase("pt-BR"), { negrito: true })],
        }),
      ];
    case "paragrafo":
      return [corpo(b.texto, { negrito: b.destaque })];
    case "lista":
      return b.itens.map(
        (i, k) =>
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { before: 0, after: 80, line: LINHA },
            indent: { left: 1134, hanging: 425 },
            children: [run(`${LETRAS[k % 26]}) ${i}`)],
          }),
      );
    case "aviso":
      return [
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing: { before: 120, after: 160, line: LINHA },
          border: { top: { ...borda, space: 4 }, bottom: { ...borda, space: 4 }, left: { ...borda, space: 4 }, right: { ...borda, space: 4 } },
          children: [run(b.texto, { negrito: true })],
        }),
      ];
    case "tabela": {
      quadro.n += 1;
      const w = larguras(b.cabecalho.length);
      return [
        new Paragraph({ keepNext: true, alignment: AlignmentType.JUSTIFIED, spacing: { before: 200, after: 80, line: LINHA }, children: [run(`Quadro ${quadro.n}. ${b.legenda}`, { negrito: true, tamanho: 22 })] }),
        new Table({
          width: { size: LARGURA_UTIL, type: WidthType.DXA },
          columnWidths: w,
          alignment: AlignmentType.CENTER,
          rows: [
            new TableRow({ tableHeader: true, children: b.cabecalho.map((c, i) => celula(c, true, w[i] ?? 1000)) }),
            ...b.linhas.map((l) => new TableRow({ cantSplit: true, children: l.map((c, i) => celula(c, false, w[i] ?? 1000)) })),
          ],
        }),
        new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { before: 60, after: 200, line: LINHA }, children: [run("Fonte: Calculadora CAOMA de Dano Ambiental, com os dados do caso.", { tamanho: 20 })] }),
      ];
    }
  }
}

/** Monta o arquivo Word. Função pura sobre o documento do núcleo. */
export function montarDocx(doc: Documento): Document {
  const quadro = { n: 0 };
  return new Document({
    creator: "Calculadora CAOMA de Dano Ambiental",
    title: doc.titulo,
    description: doc.subtitulo,
    styles: { default: { document: { run: { font: FONTE, size: CORPO }, paragraph: { alignment: AlignmentType.JUSTIFIED, spacing: { line: LINHA } } } } },
    sections: [
      {
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1701, bottom: 1134, left: 1701, right: 1134 } } },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.JUSTIFIED,
                children: [run(`${doc.rodape} Página `, { tamanho: 16 }), new TextRun({ children: [PageNumber.CURRENT], size: 16, font: FONTE })],
              }),
            ],
          }),
        },
        children: [
          new Paragraph({ heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER, spacing: { after: 120, line: LINHA }, children: [run(doc.titulo.toLocaleUpperCase("pt-BR"), { negrito: true })] }),
          new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 400, line: LINHA }, children: [run(doc.subtitulo, { tamanho: 22 })] }),
          ...doc.blocos.flatMap((b) => blocos(b, quadro)),
        ],
      },
    ],
  });
}

export function gerarDocx(doc: Documento): Promise<Blob> {
  return Packer.toBlob(montarDocx(doc));
}
