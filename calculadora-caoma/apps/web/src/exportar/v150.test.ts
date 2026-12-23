/**
 * 1.5.0, parte A: a memória não traz margem de negociação. Varredura do Word e do PDF das memórias dos seis
 * exemplos da tela inicial, com os padrões que a interface aplica.
 */
import {
  aplicarPadroesDasNotas,
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  calcularCaso,
  calcularIncendio,
  calcularMineracao,
  carregarAtualizacao,
  carregarQuadroA5,
  exemploIncendioNT027,
  exemploIncendioResidual,
  exemploMineracaoComProveito,
  exemploMineracaoNT028,
  exemploRevisao92,
  exemploSupressao91,
  gerarFicha,
  gerarMemoria,
  gerarMemoriaIncendio,
  gerarMemoriaMineracao,
  precoMinimoDaTabela,
  type Caso,
  type Documento,
} from "@caoma/core";
import { TABELAS } from "@caoma/params";
import { Packer } from "docx";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { montarDocx } from "./docx";
import { definicaoPdf } from "./pdf";

const META = { dataEmissao: "2026-12-12", versaoAplicativo: "1.5.0" };

/** Termos que não podem aparecer na memória (parte A do pedido da 1.5.0). */
export const TERMOS_DE_MARGEM: RegExp[] = [/\btrava\b/i, /\bpiso\b/i, /\bFi\b/, /componentes de conduta/i, /\bR1\b/, /\bR2\b/, /limite de viabilidade/i, /\bmargem\b/i, /\bdesconto\b/i];

function prepararDesmatamento(c: Caso): Caso {
  return c.modo === "triagem" ? aplicarPadroesDasNotas(c, TABELAS) : carregarAtualizacao(carregarQuadroA5(c, TABELAS), c.marcos.t0, TABELAS.series);
}

export function memoriasDosExemplos(): { nome: string; doc: Documento }[] {
  const ref = { precoMinimoUSD: precoMinimoDaTabela(TABELAS) };
  const des = (nome: string, c: Caso) => {
    const x = prepararDesmatamento(c);
    return { nome, doc: gerarMemoria(x, calcularCaso(x, ref), META) };
  };
  const inc = (nome: string, c: ReturnType<typeof exemploIncendioNT027>) => {
    const x = aplicarReferenciasIncendio(c, TABELAS);
    return { nome, doc: gerarMemoriaIncendio(x, calcularIncendio(x), META) };
  };
  const min = (nome: string, c: ReturnType<typeof exemploMineracaoNT028>) => {
    const x = aplicarReferenciasMineracao(c, TABELAS);
    return { nome, doc: gerarMemoriaMineracao(x, calcularMineracao(x), META) };
  };
  return [
    des("desmatamento 9.1", exemploSupressao91()),
    des("desmatamento 9.2", exemploRevisao92()),
    inc("incêndio NT 027", exemploIncendioNT027()),
    inc("incêndio com resíduo", exemploIncendioResidual()),
    min("mineração NT 028", exemploMineracaoNT028()),
    min("mineração com proveito", exemploMineracaoComProveito()),
  ];
}

function textoDoDocx(buf: Buffer): string {
  // document.xml é o primeiro arquivo grande do zip gerado pelo docx; lê-se pelo diretório central.
  const fim = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  let p = buf.readUInt32LE(fim + 16);
  const total = buf.readUInt16LE(fim + 10);
  for (let i = 0; i < total; i += 1) {
    const metodo = buf.readUInt16LE(p + 10);
    const tam = buf.readUInt32LE(p + 20);
    const nl = buf.readUInt16LE(p + 28);
    const ex = buf.readUInt16LE(p + 30);
    const co = buf.readUInt16LE(p + 32);
    const desl = buf.readUInt32LE(p + 42);
    const nome = buf.subarray(p + 46, p + 46 + nl).toString("utf8");
    if (nome === "word/document.xml") {
      const ini = desl + 30 + buf.readUInt16LE(desl + 26) + buf.readUInt16LE(desl + 28);
      const dados = buf.subarray(ini, ini + tam);
      const xml = (metodo === 0 ? dados : inflateRawSync(dados)).toString("utf8");
      return xml.replace(/<w:tab\/>/g, " ").replace(/<\/w:p>/g, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
    }
    p += 46 + nl + ex + co;
  }
  throw new Error("document.xml não encontrado");
}

export const temPdftotext = ((): boolean => {
  try {
    execFileSync("pdftotext", ["-v"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

export async function pdfEmTexto(doc: Documento): Promise<{ texto: string; paginas: number; porPagina: string[] }> {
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

function achados(texto: string): string[] {
  // "sem desconto" da convenção das NT 027 e 028 (seção 3.3) é texto literal da nota e quer dizer sem desconto temporal; não é margem de negociação.
  // 1.5.18: "sem desconto dos custos da lavra ilegal" é a regra do proveito da mineração (NT 028/2026, seção 3.7, e Anexo,
  // item h; REsp 1.923.855/SC). A frase fala do custo do infrator e fica fora da varredura das margens.
  const plano = texto
    .replace(/\s+/g, " ")
    .replace("13,5 no patamar), sem desconto.", "13,5 no patamar), [convenção literal].")
    .replaceAll(/sem desconto dos custos da lavra ilegal/gi, "[regra do proveito da mineração]");
  const r: string[] = [];
  for (const t of TERMOS_DE_MARGEM) {
    const m = new RegExp(t.source, t.flags.includes("g") ? t.flags : t.flags + "g");
    for (const x of plano.matchAll(m)) r.push(`${t.source}: …${plano.slice(Math.max(0, (x.index ?? 0) - 60), (x.index ?? 0) + 60)}…`);
  }
  return r;
}

describe("1.5.0, parte A: a memória não traz margem de negociação", () => {
  it("Word das seis memórias: nenhum termo de margem", async () => {
    for (const { nome, doc } of memoriasDosExemplos()) {
      const texto = textoDoDocx(await Packer.toBuffer(montarDocx(doc)));
      expect(achados(texto), nome).toEqual([]);
    }
  }, 60000);

  it.skipIf(!temPdftotext)("PDF das seis memórias: nenhum termo de margem", async () => {
    for (const { nome, doc } of memoriasDosExemplos()) {
      const { texto } = await pdfEmTexto(doc);
      expect(achados(texto), nome).toEqual([]);
    }
  }, 120000);

  it("a ficha recebe o que saiu da memória, com o aviso da Lei de Acesso à Informação e o Quadro A13", () => {
    const x = prepararDesmatamento(exemploSupressao91());
    const f = gerarFicha(x, calcularCaso(x, { precoMinimoUSD: precoMinimoDaTabela(TABELAS) }), META);
    const t = JSON.stringify(f.blocos);
    expect(f.titulo).toContain("CONFIDENCIAL");
    expect(t).toContain("Documento de trabalho do órgão de execução, preparatório da decisão. Não juntar aos autos antes da celebração do compromisso (Lei nº 12.527/2011, art. 7º, § 3º).");
    expect(t).toContain("Quadro A13");
    for (const termo of ["Piso de metade da referência", "R1", "Limite de viabilidade", "Componentes de conduta"]) expect(t, termo).toContain(termo);
  });
});

describe("1.5.0, parte G: páginas das memórias e hífen no PDF", () => {
  // 1.5.4, item E.2: a memória do desmatamento ganhou a página de rosto (uma página a mais); 1.5.7: incêndio e mineração também.
  it.skipIf(!temPdftotext)("1.5.14: 9.1 até 14 páginas e 9.2 até 15 (linha da unidade de conservação); incêndio e mineração até 11 (quadro da perda ano a ano), com a página de rosto; sem 'data- base' partido; última página com texto além do Encerramento", async () => {
    const limites: Record<string, number> = { "desmatamento 9.1": 14, "desmatamento 9.2": 15, "incêndio NT 027": 11, "incêndio com resíduo": 11, "mineração NT 028": 11, "mineração com proveito": 11 };
    for (const { nome, doc } of memoriasDosExemplos()) {
      const { paginas, porPagina, texto } = await pdfEmTexto(doc);
      expect(paginas, nome).toBeLessThanOrEqual(limites[nome] ?? 0);
      expect(texto, nome).not.toMatch(/data-\s*\n\s*base|data- base/);
      const ultima = (porPagina[paginas - 1] ?? "").split("\n").map((l) => l.trim()).filter((l) => l && !/Quadra 202 Norte|CEP: 77\.006|^Calculadora CAOMA de Dano Ambiental, versão|^Página \d+ de \d+$/.test(l));
      const antes = ultima.findIndex((l) => l === "ENCERRAMENTO");
      expect(antes, `${nome}: a última página não pode ter só o Encerramento`).toBeGreaterThan(0);
    }
  }, 180000);
});
