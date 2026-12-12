/** 1.5.1, parte I-A e J8: só ficam na tela os links de ajuda abertos na conferência de 12/12/2026 (o do SGS respondeu 403 e saiu). */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("1.5.1: links da ajuda de substituição", () => {
  it("a ajuda leva só aos três endereços conferidos", () => {
    const src = readFileSync(new URL("./comum-ui.tsx", import.meta.url), "utf8");
    const links = [...new Set([...src.matchAll(/"(https:\/\/[^"]+)"/g)].map((m) => m[1]))].sort();
    expect(links).toEqual([
      "https://sidra.ibge.gov.br/tabela/1737",
      "https://www.bcb.gov.br/estabilidadefinanceira/historicocotacoes",
      "https://www3.bcb.gov.br/CALCIDADAO/publico/exibirFormCorrecaoValores.do?method=exibirFormCorrecaoValores",
    ]);
  });
});
