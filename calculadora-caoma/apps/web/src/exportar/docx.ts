/**
 * Desenha em DOCX (Word) o documento que o núcleo montou, no padrão de formatação das notas
 * técnicas do CAOMA: Times New Roman 12, texto justificado com recuo de 1,25 cm na primeira linha,
 * entrelinha 1,15, margens de 3 cm (superior e esquerda) e 2 cm (inferior e direita), títulos
 * numerados em negrito, quadros com "Quadro N." acima, cabeçalho sombreado, bordas pretas e
 * "Fonte:" abaixo. Hifenização automática em português, para o justificado não abrir buracos.
 *
 * Recursos de leitura (visual law): cabeçalho de identificação com filete em todas as páginas,
 * quadro "Em resumo" no início (vem do núcleo), avisos em caixa sombreada com barra lateral e a
 * situação de cada parcela com fundo de cor e o nome escrito (a cor nunca é a única informação).
 * Cabeçalho e endereço institucionais das notas do CAOMA, com uso autorizado pelo coordenador do
 * CAOMA (DEC-045); a linha de identificação da calculadora fica no rodapé.
 * Nenhum texto ou número nasce aqui.
 */
import { trechosComLigacao, type Bloco, type Documento, type LigacaoDoTexto } from "@caoma/core";
import { ajustarTabela, alineaDoItem, documentoComHifenComum, fracoesPorConteudo, trechosComItalico } from "./tabela";
import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Footer,
  Header,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TabStopType,
  TextRun,
  WidthType,
  HeadingLevel,
  ImageRun,
  LineRuleType,
} from "docx";
import { bytesDoCabecalho, ENDERECO_CAOMA, PROPORCAO_CABECALHO } from "./cabecalho";

const FONTE = "Times New Roman";
const CORPO = 24; // 12 pt
const LINHA = 276; // 1,15
const RECUO = 709; // 1,25 cm
const LARGURA_UTIL = 9071; // A4 com margens de 3 e 2 cm, em twips
const IDIOMA = { value: "pt-BR" };

const borda = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
const bordas = { top: borda, bottom: borda, left: borda, right: borda };

/** Fundo da situação da parcela; o texto continua escrito na célula. */
/** Cor da situação pelo nome escrito no começo da célula ("quantificada: R$ 19.000"). */
function corEstado(c: string): string | undefined {
  const k = Object.keys(COR_ESTADO).find((e) => c.trim() === e || c.trim().startsWith(`${e}:`));
  return k ? COR_ESTADO[k] : undefined;
}

const COR_ESTADO: Record<string, string> = {
  quantificada: "E2EFDA",
  "zero comprovado": "E2EFDA",
  "pendente de prova": "FFF2CC",
  "exige perícia": "FCE4D6",
  "não se aplica": "EDEDED",
  "sem indício": "EDEDED",
  "a arbitrar pelo órgão de execução": "DDEBF7",
};

function run(texto: string, o: { negrito?: boolean; italico?: boolean; tamanho?: number; cor?: string } = {}): TextRun {
  return new TextRun({ text: texto, bold: o.negrito, italics: o.italico, size: o.tamanho ?? CORPO, font: FONTE, color: o.cor ?? "000000", language: IDIOMA });
}

function corpo(texto: string, o: { negrito?: boolean; recuo?: boolean; ligacoes?: LigacaoDoTexto[] } = {}): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { before: 0, after: 120, line: LINHA },
    indent: { firstLine: o.recuo === false ? 0 : RECUO },
    children: trechosComLigacao(texto, o.ligacoes).map((x) => (x.url ? new ExternalHyperlink({ link: x.url, children: [run(x.texto, { negrito: o.negrito, cor: "1F4E79" })] }) : run(x.texto, { negrito: o.negrito }))),
  });
}

/** Coluna estreita (menos de 5 cm) vai à esquerda: justificar poucas palavras abre buracos. */
const LARGURA_JUSTIFICA = 2835;

function celula(texto: string, cabecalho: boolean, largura: number, tamanho: number): TableCell {
  const cor = cabecalho ? "D9D9D9" : corEstado(texto);
  return new TableCell({
    width: { size: largura, type: WidthType.DXA },
    borders: bordas,
    shading: cor ? { type: ShadingType.CLEAR, fill: cor, color: "auto" } : undefined,
    margins: { top: 40, bottom: 40, left: 80, right: 80 },
    children: [
      new Paragraph({
        alignment: cabecalho ? AlignmentType.CENTER : largura >= LARGURA_JUSTIFICA ? AlignmentType.JUSTIFIED : AlignmentType.LEFT,
        spacing: { before: 0, after: 0, line: 240 },
        children: trechosComItalico(texto).map((t) => run(t.texto, { negrito: cabecalho, tamanho, italico: t.italico })),
      }),
    ],
  });
}

/** Larguras que somam a largura útil: a primeira coluna (o nome da linha) fica mais larga. */
/** Larguras em twips a partir das frações do conteúdo, somando exatamente a largura útil. */
export function largurasDocxDe(fracoes: number[]): number[] {
  const lista = fracoes.map((f) => Math.floor(f * LARGURA_UTIL));
  lista[lista.length - 1] = (lista[lista.length - 1] ?? 0) + (LARGURA_UTIL - lista.reduce((a, b) => a + b, 0));
  return lista;
}

export function largurasDocx(n: number): number[] {
  if (n <= 1) return [LARGURA_UTIL];
  if (n === 2) return [Math.round(LARGURA_UTIL * 0.32), LARGURA_UTIL - Math.round(LARGURA_UTIL * 0.32)];
  const fracao = n >= 7 ? 0.17 : n >= 5 ? 0.2 : 0.26;
  const primeira = Math.round(LARGURA_UTIL * fracao);
  const resto = Math.floor((LARGURA_UTIL - primeira) / (n - 1));
  const lista = [primeira, ...Array.from({ length: n - 1 }, () => resto)];
  lista[lista.length - 1] = (lista[lista.length - 1] ?? 0) + (LARGURA_UTIL - lista.reduce((a, b) => a + b, 0));
  return lista;
}


function blocos(b: Bloco, quadro: { n: number }): (Paragraph | Table)[] {
  switch (b.tipo) {
    case "titulo":
      return [
        new Paragraph({
          heading: b.nivel === 1 ? HeadingLevel.HEADING_1 : b.nivel === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3,
          keepNext: true,
          keepLines: true,
          alignment: AlignmentType.LEFT,
          spacing: b.nivel === 3 ? { before: 260, after: 140, line: LINHA } : { before: 360, after: 180, line: LINHA },
          children: [run(b.nivel === 3 ? b.texto : b.texto.toLocaleUpperCase("pt-BR"), { negrito: true })],
        }),
      ];
    case "paragrafo":
      return [corpo(b.texto, { negrito: b.destaque, ligacoes: b.ligacoes })];
    case "lista":
      return b.itens.map(
        (i, k) =>
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { before: 0, after: 80, line: LINHA },
            indent: { left: 1134, hanging: 425 },
            children: [run(`${alineaDoItem(i, k).letra} ${alineaDoItem(i, k).texto}`)],
          }),
      );
    case "aviso":
      return [
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing: { before: 160, after: 200, line: LINHA },
          indent: { left: 113, right: 113 },
          shading: { type: ShadingType.CLEAR, fill: "F2F2F2", color: "auto" },
          border: { left: { style: BorderStyle.SINGLE, size: 24, color: "000000", space: 6 } },
          children: [run(b.texto, { negrito: true })],
        }),
      ];
    case "tabela": {
      quadro.n += 1;
      b = ajustarTabela(b);
      const n = b.cabecalho.length;
      const w = largurasDocxDe(fracoesPorConteudo(b));
      const tamanho = n >= 4 ? 16 : 18;
      return [
        new Paragraph({ keepNext: true, keepLines: true, alignment: AlignmentType.LEFT, spacing: { before: 200, after: 80, line: LINHA }, children: [run(`Quadro ${quadro.n}. ${b.legenda}`, { negrito: true, tamanho: 22 })] }),
        new Table({
          width: { size: LARGURA_UTIL, type: WidthType.DXA },
          columnWidths: w,
          layout: TableLayoutType.FIXED,
          alignment: AlignmentType.CENTER,
          rows: [
            new TableRow({ tableHeader: true, cantSplit: true, children: b.cabecalho.map((c, i) => celula(c, true, w[i] ?? 1000, tamanho)) }),
            ...b.linhas.map((l) => new TableRow({ cantSplit: true, children: l.map((c, i) => celula(c, false, w[i] ?? 1000, tamanho)) })),
          ],
        }),
        new Paragraph({ alignment: AlignmentType.LEFT, spacing: { before: 0, after: 200, line: LINHA }, children: [] }),
      ];
    }
  }
}

/** Monta o arquivo Word. Função pura sobre o documento do núcleo. */
export function montarDocx(doc: Documento): Document {
  doc = documentoComHifenComum(doc);
  const quadro = { n: 0 };
  const filete = { style: BorderStyle.SINGLE, size: 8, color: "000000", space: 4 };
  return new Document({
    creator: "Calculadora CAOMA de Dano Ambiental",
    title: doc.titulo,
    description: doc.subtitulo,
    hyphenation: { autoHyphenation: true, hyphenationZone: 357 },
    styles: { default: { document: { run: { font: FONTE, size: CORPO, language: IDIOMA }, paragraph: { alignment: AlignmentType.JUSTIFIED, spacing: { line: LINHA, lineRule: LineRuleType.AUTO } } } } },
    sections: [
      {
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 2438, bottom: 1474, left: 1701, right: 1134, header: 454, footer: 397 } } },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 0, line: 240, lineRule: LineRuleType.AUTO },
                children: [new ImageRun({ type: "png", data: bytesDoCabecalho(), transformation: { width: 605, height: Math.round(605 * PROPORCAO_CABECALHO) }, altText: { name: "Cabeçalho", title: "Caoma, Centro de Apoio Operacional de Urbanismo, Habitação e Meio Ambiente; Ministério Público do Estado do Tocantins", description: "Logotipo do Caoma e do Ministério Público do Estado do Tocantins" } })],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              ...(doc.rodapeLinhas ?? ENDERECO_CAOMA).map((linha) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [run(linha, { tamanho: 16 })] })),
              new Paragraph({
                alignment: AlignmentType.LEFT,
                tabStops: [{ type: TabStopType.RIGHT, position: LARGURA_UTIL }],
                border: { top: { ...filete, size: 4 } },
                spacing: { before: 60 },
                children: [...(doc.marca ? [run(doc.marca, { tamanho: 16, negrito: true })] : []), run("\tPágina ", { tamanho: 16 }), new TextRun({ children: [PageNumber.CURRENT], size: 16, font: FONTE }), run(" de ", { tamanho: 16 }), new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, font: FONTE })],
              }),
            ],
          }),
        },
        children: [
          new Paragraph({ heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER, spacing: { before: 120, after: 120, line: LINHA }, children: [run(doc.titulo.toLocaleUpperCase("pt-BR"), { negrito: true })] }),
          new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 360, line: LINHA }, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "000000", space: 8 } }, children: [run(doc.subtitulo, { tamanho: 22 })] }),
          ...doc.blocos.flatMap((b) => blocos(b, quadro)),
        ],
      },
    ],
  });
}

export function gerarDocx(doc: Documento): Promise<Blob> {
  return Packer.toBlob(montarDocx(doc));
}
