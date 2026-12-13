/** 1.5.2, J11: a ficha e a memória não trazem "trava", "35%" nem "0,65"; o piso é "de metade da referência". */
import { aplicarPadroesDasNotas, calcularCaso, exemploSupressao91, gerarFicha, gerarMemoria } from "@caoma/core";
import { TABELAS } from "@caoma/params";
import { describe, expect, it } from "vitest";

const META = { dataEmissao: "2026-12-13", versaoAplicativo: "1.5.2" };

describe("1.5.2, J11: termos fora da ficha e da memória", () => {
  const caso = aplicarPadroesDasNotas(exemploSupressao91(), TABELAS);
  const calculo = calcularCaso(caso);
  const texto = (d: unknown): string => JSON.stringify(d);
  for (const [nome, doc] of [["ficha", gerarFicha(caso, calculo, META)], ["memória", gerarMemoria(caso, calculo, META)]] as const) {
    it(`a ${nome} não usa "trava", "35%" nem "0,65"`, () => {
      expect(texto(doc)).not.toMatch(/trava|35 ?%|0,65/i);
    });
  }
  it("a ficha traz o piso de metade da referência e a frase da Súmula 362", () => {
    const t = texto(gerarFicha(caso, calculo, META));
    expect(t).toContain("Piso de metade da referência");
    expect(t).toContain("Súmula 362 do STJ");
  });
});
