/** 1.5.1, parte J5: varredura da memória e da ficha dos seis exemplos. */
import { describe, expect, it } from "vitest";
import { aplicarPadroesDasNotas, calcularCaso, exemploSupressao91, gerarMemoria } from "@caoma/core";
import { TABELAS } from "@caoma/params";
import { memoriasDosExemplos, pdfEmTexto, temPdftotext } from "./v150.test";

describe("1.5.1, J5: varredura dos documentos dos exemplos", () => {
  it("sem ponto duplo, sem 'a definir no termo', sem valor em reais com data-base não informada", () => {
    for (const { nome, doc } of memoriasDosExemplos()) {
      const t = JSON.stringify(doc.blocos);
      expect(t, `${nome}: ponto duplo`).not.toMatch(/[^.\d]\.\.(?!\.)/);
      expect(t, `${nome}: a definir no termo`).not.toMatch(/a definir no termo/i);
      expect(t, `${nome}: data-base não informada`).not.toMatch(/data-base: não informada/);
      expect(t, `${nome}: fonte genérica em cada quadro`).not.toContain("Fonte: Calculadora CAOMA de Dano Ambiental, com os dados do caso.");
    }
  });
});

describe("1.5.1, break-ui: órgão de execução longo no rodapé do PDF", () => {
  it.skipIf(!temPdftotext)("com cinco linhas, uma delas longa, toda página ainda mostra 'Página X de Y'", async () => {
    const c = aplicarPadroesDasNotas(exemploSupressao91(), TABELAS);
    const orgao = "Promotoria de Justiça Regional Ambiental da Bacia do Alto e Médio Tocantins, com atuação nas comarcas de Araguaína, Colinas do Tocantins, Guaraí e Wanderlândia\nRua de Exemplo, nº 1.234, Setor Central, Edifício Sede, 3º andar, sala 301, Araguaína/TO, CEP 77000-000\nTelefone (63) 0000-0000\nLinha quatro de exemplo\nLinha cinco de exemplo";
    const { porPagina } = await pdfEmTexto(gerarMemoria(c, calcularCaso(c), { dataEmissao: "2026-12-13", versaoAplicativo: "teste", orgao }));
    porPagina.forEach((p, i) => expect(p, `página ${i + 1}`).toMatch(/Página \d+ de \d+/));
  }, 60000);
});
