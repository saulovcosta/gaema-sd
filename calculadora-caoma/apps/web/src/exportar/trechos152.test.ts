/** Decisão de 13/12/2026: a fração da área por técnica fica, e a memória mostra os hectares de cada trecho. */
import { describe, expect, it } from "vitest";
import { calcularCaso, exemploSupressao91, gerarMemoria } from "@caoma/core";

const META = { dataEmissao: "2026-12-13", versaoAplicativo: "1.5.2" };

describe("hectares de cada trecho ao lado da fração por técnica", () => {
  it("a memória lista os hectares de cada técnica quando há duas ou mais", () => {
    const c = exemploSupressao91();
    c.area.hectares = 10;
    c.recuperacao.tecnicas = [{ tecnica: "conducao", fracao: 0.35 }, { tecnica: "plantio", fracao: 0.65 }];
    const m = JSON.stringify(gerarMemoria(c, calcularCaso(c), META));
    expect(m).toContain("Trechos por técnica");
    expect(m).toContain("3,5 ha (35% de 10 ha)");
    expect(m).toContain("6,5 ha (65% de 10 ha)");
  });
  it("com uma só técnica, não há linha de trechos", () => {
    const c = exemploSupressao91();
    const m = JSON.stringify(gerarMemoria(c, calcularCaso(c), META));
    expect(m).not.toContain("Trechos por técnica");
  });
});
