/** Decisão de 13/12/2026: "propter rem" em itálico na célula do Quadro A13, no PDF e no Word. */
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Packer } from "docx";
import { describe, expect, it } from "vitest";
import { aplicarPadroesDasNotas, calcularCaso, exemploSupressao91, gerarFicha } from "@caoma/core";
import { TABELAS } from "@caoma/params";
import { montarDocx } from "./docx";
import { definicaoPdf } from "./pdf";
import { trechosComItalico } from "./tabela";

const META = { dataEmissao: "2026-12-13", versaoAplicativo: "1.5.2" };
const ficha = () => {
  const c = aplicarPadroesDasNotas(exemploSupressao91(), TABELAS);
  return gerarFicha(c, calcularCaso(c), META);
};

function achar(no: unknown, saida: { text: unknown; italics?: boolean }[]): void {
  if (Array.isArray(no)) return no.forEach((x) => achar(x, saida));
  if (no && typeof no === "object") {
    const o = no as Record<string, unknown>;
    if (typeof o.text === "string" && o.text.includes("propter rem")) saida.push({ text: o.text, italics: o.italics === true });
    Object.values(o).forEach((v) => achar(v, saida));
  }
}

describe("propter rem em itálico nas células", () => {
  it("o divisor separa só a expressão", () => {
    expect(trechosComItalico("Natureza propter rem, servidão")).toEqual([
      { texto: "Natureza ", italico: false },
      { texto: "propter rem", italico: true },
      { texto: ", servidão", italico: false },
    ]);
    expect(trechosComItalico("sem expressão")).toEqual([{ texto: "sem expressão", italico: false }]);
  });
  it("PDF: a expressão vira trecho com italics", () => {
    const achados: { text: unknown; italics?: boolean }[] = [];
    achar(definicaoPdf(ficha()), achados);
    expect(achados.length).toBeGreaterThan(0);
    expect(achados.every((a) => a.italics && a.text === "propter rem")).toBe(true);
  });
  it("Word: a expressão fica numa execução com <w:i/>", async () => {
    const buf = await Packer.toBuffer(montarDocx(ficha()));
    const arq = join(mkdtempSync(join(tmpdir(), "caoma-docx-")), "f.docx");
    writeFileSync(arq, buf);
    const xml = execFileSync("unzip", ["-p", arq, "word/document.xml"]).toString("utf8");
    const runs = xml.match(/<w:r>.*?<\/w:r>/gs)?.filter((r) => r.includes("propter rem")) ?? [];
    expect(runs.length).toBeGreaterThan(0);
    expect(runs.every((r) => /<w:i\/>|<w:i w:val="true"\/>/.test(r))).toBe(true);
    expect(runs.every((r) => /<w:t[^>]*>propter rem<\/w:t>/.test(r))).toBe(true);
  });
});
