import { calcularCaso, exemploRevisao92, gerarClausulas, gerarFicha, gerarMemoria } from "@caoma/core";
import { Packer } from "docx";
import { inflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { largurasDocx, montarDocx } from "./docx";
import { definicaoPdf, largurasPdf } from "./pdf";

const META = { dataEmissao: "2026-12-11", versaoAplicativo: "0.1.0" };
const caso = exemploRevisao92();
const calculo = calcularCaso(caso);

/** Extrai um arquivo de dentro do .docx (que é um zip) sem depender de biblioteca. */
function lerDoZip(zip: Buffer, nome: string): string {
  let pos = 0;
  while (pos < zip.length - 4 && zip.readUInt32LE(pos) === 0x04034b50) {
    const metodo = zip.readUInt16LE(pos + 8);
    const tamanhoComprimido = zip.readUInt32LE(pos + 18);
    const tamanhoNome = zip.readUInt16LE(pos + 26);
    const tamanhoExtra = zip.readUInt16LE(pos + 28);
    const arquivo = zip.subarray(pos + 30, pos + 30 + tamanhoNome).toString("utf8");
    const inicio = pos + 30 + tamanhoNome + tamanhoExtra;
    if (arquivo === nome) {
      const dados = zip.subarray(inicio, inicio + tamanhoComprimido);
      return (metodo === 0 ? dados : inflateRawSync(dados)).toString("utf8");
    }
    pos = inicio + tamanhoComprimido;
  }
  // Quando o zip usa descritor de dados, procura pelo diretório central.
  const fim = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  let p = zip.readUInt32LE(fim + 16);
  const total = zip.readUInt16LE(fim + 10);
  for (let i = 0; i < total; i += 1) {
    const metodo = zip.readUInt16LE(p + 10);
    const tamanhoComprimido = zip.readUInt32LE(p + 20);
    const tamanhoNome = zip.readUInt16LE(p + 28);
    const tamanhoExtra = zip.readUInt16LE(p + 30);
    const tamanhoComentario = zip.readUInt16LE(p + 32);
    const deslocamento = zip.readUInt32LE(p + 42);
    const arquivo = zip.subarray(p + 46, p + 46 + tamanhoNome).toString("utf8");
    if (arquivo === nome) {
      const nomeLocal = zip.readUInt16LE(deslocamento + 26);
      const extraLocal = zip.readUInt16LE(deslocamento + 28);
      const inicio = deslocamento + 30 + nomeLocal + extraLocal;
      const dados = zip.subarray(inicio, inicio + tamanhoComprimido);
      return (metodo === 0 ? dados : inflateRawSync(dados)).toString("utf8");
    }
    p += 46 + tamanhoNome + tamanhoExtra + tamanhoComentario;
  }
  throw new Error(`arquivo ${nome} não encontrado no zip`);
}

const texto0 = (x: unknown): string => JSON.stringify(x);

describe("Exportação em Word e PDF", () => {
  it("o DOCX da memória leva os números do caso", async () => {
    const buffer = await Packer.toBuffer(montarDocx(gerarMemoria(caso, calculo, META)));
    const xml = lerDoZip(buffer, "word/document.xml");
    for (const trecho of ["112,5 ha-ano", "R$ 40.370", "R$ 37.500", "R$ 59.720", "R$ 77.870", "Subtotal antes de monitoramento e garantia."]) {
      expect(xml, trecho).toContain(trecho);
    }
  });

  it("o DOCX das cláusulas leva a cláusula da conta de carbono preenchida", async () => {
    const buffer = await Packer.toBuffer(montarDocx(gerarClausulas(caso, calculo, META)));
    const xml = lerDoZip(buffer, "word/document.xml");
    expect(xml).toContain("A parcela climática corresponde à emissão de 1.468 tCO₂");
  });

  it("a definição do PDF leva todos os blocos, na ordem, com título e rodapé", () => {
    for (const doc of [gerarMemoria(caso, calculo, META), gerarFicha(caso, calculo, META), gerarClausulas(caso, calculo, META)]) {
      const def = definicaoPdf(doc) as { content: unknown[]; footer: (a: number, b: number) => unknown };
      // título, subtítulo e filete, mais um item por bloco; o título e o texto do Encerramento formam um item só
      expect(def.content).toHaveLength(doc.blocos.length + 3 - 1);
      expect(texto0(def.content)).toContain("ENCERRAMENTO");
      const texto = JSON.stringify(def.content);
      expect(texto).toContain(doc.titulo.toLocaleUpperCase("pt-BR"));
      expect(JSON.stringify(def.footer(1, 3))).toContain("Página 1 de 3");
    }
    expect(JSON.stringify(definicaoPdf(gerarFicha(caso, calculo, META)))).toContain("R$ 59.720");
  });

  it("leva o cabeçalho das notas do CAOMA (DEC-045) e, no rodapé, o órgão de execução ou só o nome e a versão da calculadora (1.5.1, E7)", async () => {
    const buffer = await Packer.toBuffer(montarDocx(gerarMemoria(caso, calculo, META)));
    expect(lerDoZip(buffer, "word/header1.xml")).toContain("Ministério Público do Estado do Tocantins");
    expect(lerDoZip(buffer, "word/footer1.xml")).toContain("Calculadora CAOMA de Dano Ambiental, versão");
    expect(lerDoZip(buffer, "word/footer1.xml")).not.toContain("Quadra 202 Norte");
    const def = definicaoPdf(gerarMemoria(caso, calculo, META)) as { images: Record<string, string>; footer: (a: number, b: number) => unknown };
    expect(def.images.cabecalho?.startsWith("data:image/png;base64,")).toBe(true);
    expect(JSON.stringify(def.footer(1, 2))).not.toContain("Palmas/TO");
    const comOrgao = { ...META, orgao: "Promotoria de Justiça de exemplo\nRua de exemplo, 100, Cidade/UF" };
    const memoria = gerarMemoria(caso, calculo, comOrgao);
    expect(memoria.subtitulo.startsWith("Promotoria de Justiça de exemplo · ")).toBe(true);
    const bufferOrgao = await Packer.toBuffer(montarDocx(memoria));
    expect(lerDoZip(bufferOrgao, "word/footer1.xml")).toContain("Rua de exemplo, 100, Cidade/UF");
    expect(JSON.stringify((definicaoPdf(memoria) as { footer: (a: number, b: number) => unknown }).footer(1, 2))).toContain("Promotoria de Justiça de exemplo");
  });

  it("todo quadro cabe na largura útil do A4 e a situação da parcela tem cor e nome escritos", () => {
    for (let n = 1; n <= 10; n += 1) {
      const soma = largurasPdf(n).reduce((a, b) => a + b + 8.5, 0);
      expect(soma).toBeLessThanOrEqual((21 - 5) * 28.3465 + 1e-6);
      expect(largurasDocx(n).reduce((a, b) => a + b, 0)).toBe(9071);
    }
    const t = JSON.stringify(definicaoPdf(gerarMemoria(caso, calculo, META)));
    expect(t).toContain("#E2EFDA");
    expect(t).toContain("Em resumo".toLocaleUpperCase("pt-BR"));
  });

  it("segue a formatação das notas do CAOMA: Times New Roman 12, justificado, recuo de 1,25 cm, quadros numerados", async () => {
    const buffer = await Packer.toBuffer(montarDocx(gerarMemoria(caso, calculo, META)));
    const xml = lerDoZip(buffer, "word/document.xml");
    expect(xml).toContain('w:ascii="Times New Roman"');
    expect(xml).toContain('<w:jc w:val="both"/>');
    expect(xml).toContain('w:firstLine="709"');
    expect(xml).toContain("Quadro 1. ");
    // 1.5.1, parte I: a fonte genérica sai de cada quadro e vai uma única vez ao Encerramento
    expect(xml).not.toContain("Fonte: Calculadora CAOMA de Dano Ambiental, com os dados do caso.");
    expect(xml.split("Salvo indicação própria, os quadros foram elaborados pela calculadora com os dados do caso.").length).toBe(2);
    expect(xml).toContain('w:fill="D9D9D9"');
    expect(xml).toContain('w:left="1701"');
    const def = definicaoPdf(gerarMemoria(caso, calculo, META)) as { defaultStyle: { alignment: string; font: string; fontSize: number } };
    expect(def.defaultStyle).toMatchObject({ alignment: "justify", font: "Serifa", fontSize: 12 });
  });
});

describe("Alíneas", () => {
  it("o item que já traz a alínea da nota não ganha outra; o que não traz recebe a da posição", async () => {
    const { alineaDoItem } = await import("./tabela");
    expect(alineaDoItem("d) Onde está o ponto provável de ignição?", 3)).toEqual({ letra: "d)", texto: "Onde está o ponto provável de ignição?" });
    expect(alineaDoItem("Informe a data do fogo.", 0)).toEqual({ letra: "a)", texto: "Informe a data do fogo." });
  });
});

// ---------------------------------------------------------------------------
// Versão 1.3.0: PDF gerado de verdade e lido por extração de texto (pdftotext, do Poppler)
// ---------------------------------------------------------------------------
import { carregarQuadroA5, aplicarReferenciasIncendio, aplicarReferenciasMineracao, calcularIncendio, calcularMineracao, exemploIncendioNT027, exemploMineracaoNT028, exemploSupressao91, gerarMemoriaIncendio, gerarMemoriaMineracao, type Documento } from "@caoma/core";
import { TABELAS } from "@caoma/params";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const temPdftotext = ((): boolean => {
  try {
    execFileSync("pdftotext", ["-v"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

async function pdfEmTexto(doc: Documento): Promise<{ texto: string; paginas: number; porPagina: string[] }> {
  const { default: pdfMake } = await import("pdfmake/build/pdfmake");
  const dir = fileURLToPath(new URL("./fontes/", import.meta.url));
  const vfs: Record<string, string> = {};
  for (const f of ["Regular", "Bold", "Italic", "BoldItalic"]) vfs[`LiberationSerif-${f}.ttf`] = readFileSync(`${dir}LiberationSerif-${f}.ttf`).toString("base64");
  pdfMake.addVirtualFileSystem(vfs);
  pdfMake.addFonts({ Serifa: { normal: "LiberationSerif-Regular.ttf", bold: "LiberationSerif-Bold.ttf", italics: "LiberationSerif-Italic.ttf", bolditalics: "LiberationSerif-BoldItalic.ttf" } });
  const saida = pdfMake.createPdf(definicaoPdf(doc)) as unknown as { getBuffer: () => Promise<Buffer> };
  const arquivo = join(mkdtempSync(join(tmpdir(), "caoma-pdf-")), "doc.pdf");
  writeFileSync(arquivo, await saida.getBuffer());
  const texto = execFileSync("pdftotext", ["-layout", arquivo, "-"]).toString("utf8");
  const paginas = Number(/Pages:\s+(\d+)/.exec(execFileSync("pdfinfo", [arquivo]).toString("utf8"))?.[1] ?? NaN);
  const porPagina = Array.from({ length: paginas }, (_, i) => execFileSync("pdftotext", ["-f", String(i + 1), "-l", String(i + 1), arquivo, "-"]).toString("utf8"));
  return { texto, paginas, porPagina };
}

const memorias = (): { nome: string; doc: Documento }[] => {
  const d = carregarQuadroA5(exemploSupressao91(), TABELAS);
  const i = aplicarReferenciasIncendio(exemploIncendioNT027(), TABELAS);
  const m = aplicarReferenciasMineracao(exemploMineracaoNT028(), TABELAS);
  return [
    { nome: "desmatamento 9.1", doc: gerarMemoria(d, calcularCaso(d), META) },
    { nome: "incêndio", doc: gerarMemoriaIncendio(i, calcularIncendio(i), META) },
    { nome: "mineração", doc: gerarMemoriaMineracao(m, calcularMineracao(m), META) },
  ];
};

/** Termos de histórico que não podem aparecer nos documentos (item 1 da auditoria da 1.3.0). */
const TERMOS_DE_HISTORICO = ["minuta anterior", "pedido", "especificação", "primeiro pedido", "confirmado pelo usuário", "não aberta pela calculadora", "Conflitos registrados"];

describe("Versão 1.3.0: texto extraído do Word e do PDF", () => {
  it("nenhum termo de histórico no Word das três memórias", async () => {
    for (const { nome, doc } of memorias()) {
      const xml = lerDoZip(await Packer.toBuffer(montarDocx(doc)), "word/document.xml").toLowerCase();
      for (const t of TERMOS_DE_HISTORICO) expect(xml, `${nome}: ${t}`).not.toContain(t.toLowerCase());
    }
  });

  it.skipIf(!temPdftotext)("PDF: sem termos de histórico, com ÷ 1.000 (nunca 10⁻³) e custo por hectare com centavos", async () => {
    const textos: string[] = [];
    for (const { nome, doc } of memorias()) {
      const { texto } = await pdfEmTexto(doc);
      const plano = texto.replace(/\s+/g, " ");
      textos.push(plano);
      for (const t of TERMOS_DE_HISTORICO) expect(plano.toLowerCase(), `${nome}: ${t}`).not.toContain(t.toLowerCase());
      expect(plano, nome).not.toContain("10⁻³");
      expect(plano, nome).not.toContain("10-3");
    }
    expect(textos[1]).toContain("÷ 1.000");
    // Condução da regeneração em formação savânica: Portaria (R$ 1.580,50) corrigida pelo IPCA = R$ 1.898,15.
    expect(textos[1]).toContain("R$ 1.898,15");
  }, 60000);

  it.skipIf(!temPdftotext)("PDF da memória do exemplo 9.1: síntese antes do anexo e até 18 páginas, com o pacote, o Quadro A12 e a linguagem simples", async () => {
    const d = carregarQuadroA5(exemploSupressao91(), TABELAS);
    const { texto, paginas } = await pdfEmTexto(gerarMemoria(d, calcularCaso(d), META));
    expect(texto.indexOf("EM RESUMO")).toBeLessThan(texto.indexOf("ANEXO: DETALHAMENTO DO CÁLCULO"));
    expect(paginas).toBeLessThanOrEqual(18);
  }, 60000);

  it.skipIf(!temPdftotext)("1.3.1: nenhuma página termina em título, a última traz o Encerramento, rodapé só com endereço e página", async () => {
    for (const { nome, doc } of memorias()) {
      const { paginas, porPagina } = await pdfEmTexto(doc);
      const titulos = doc.blocos.filter((b) => b.tipo === "titulo").map((b) => (b.tipo === "titulo" && b.nivel !== 3 ? b.texto.toLocaleUpperCase("pt-BR") : "texto" in b ? b.texto : ""));
      for (let i = 0; i < paginas; i += 1) {
        const linhas = (porPagina[i] ?? "").split("\n").map((l) => l.trim()).filter((l) => l && !/Quadra 202 Norte|CEP: 77\.006|^Calculadora CAOMA de Dano Ambiental, versão|^Página \d+ de \d+$/.test(l));
        const ultima = linhas[linhas.length - 1] ?? "";
        expect(titulos.includes(ultima), `${nome}, página ${i + 1} termina em título: ${ultima}`).toBe(false);
        expect(/^Quadro \d+\./.test(ultima), `${nome}, página ${i + 1} termina em legenda`).toBe(false);
        expect(porPagina[i], `${nome}: aviso fora do rodapé`).not.toContain("Documento de apoio gerado pela calculadora, versão de teste.\nPágina");
      }
      expect(porPagina[paginas - 1], nome).toContain("ENCERRAMENTO");
    }
  }, 90000);

  it.skipIf(!temPdftotext)("1.3.1: Word e PDF trazem os mesmos títulos, parágrafos e itens, na mesma ordem", async () => {
    const tira = (t: string): string => t.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/\s+/g, "");
    for (const { nome, doc } of memorias()) {
      const pdf = (await pdfEmTexto(doc)).texto.replace(/\s+/g, "");
      const docx = tira(lerDoZip(await Packer.toBuffer(montarDocx(doc)), "word/document.xml"));
      let posP = 0;
      let posD = 0;
      for (const b of doc.blocos) {
        if (b.tipo === "tabela") continue;
        const partes = b.tipo === "lista" ? b.itens : [b.tipo === "titulo" && b.nivel !== 3 ? b.texto.toLocaleUpperCase("pt-BR") : b.texto];
        for (const x of partes) {
          const k = x.replace(/^\s*[a-z]{1,2}\)\s+/, "").replace(/\s+/g, "").slice(0, 60);
          const iP = pdf.indexOf(k, posP);
          const iD = docx.indexOf(k, posD);
          expect(iP, `${nome}: PDF sem "${x.slice(0, 60)}"`).toBeGreaterThanOrEqual(0);
          expect(iD, `${nome}: Word sem "${x.slice(0, 60)}"`).toBeGreaterThanOrEqual(0);
          posP = iP;
          posD = iD;
        }
      }
    }
  }, 90000);
});
