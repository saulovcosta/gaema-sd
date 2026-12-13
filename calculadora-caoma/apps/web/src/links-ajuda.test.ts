/** 1.5.1, parte I-A e complemento (A, C.1): só ficam os endereços abertos na conferência de 13/12/2026 (o do SGS respondeu 403 e saiu). */
import { readFileSync } from "node:fs";
import { ENDERECOS_FONTES } from "@caoma/core";
import { describe, expect, it } from "vitest";

describe("1.5.1: links da ajuda de substituição", () => {
  it("a ajuda leva só aos cinco endereços conferidos, todos vindos do núcleo", () => {
    const src = readFileSync(new URL("./comum-ui.tsx", import.meta.url), "utf8");
    expect([...src.matchAll(/"(https:\/\/[^"]+)"/g)]).toEqual([]);
    expect(Object.values(ENDERECOS_FONTES).sort()).toEqual([
      "https://dadosabertos.bcb.gov.br/dataset/4390-taxa-de-juros---selic-acumulada-no-mes",
      "https://sidra.ibge.gov.br/tabela/1737",
      "https://www.bcb.gov.br/estabilidadefinanceira/historicocotacoes",
      "https://www3.bcb.gov.br/CALCIDADAO/publico/exibirFormCorrecaoValores.do?method=exibirFormCorrecaoValores&aba=1",
      "https://www3.bcb.gov.br/CALCIDADAO/publico/exibirFormCorrecaoValores.do?method=exibirFormCorrecaoValores&aba=6",
    ]);
    expect(src).not.toContain("sgspub");
  });
});
