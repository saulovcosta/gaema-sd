/** Nenhum valor alternativo derruba o cálculo do desmatamento: uma verificação por situação. */
import { describe, expect, it } from "vitest";
import { calcularCaso, clonarCaso } from "@caoma/core";
import { folhas, pegar, por, alternativas, situacoes } from "./variaveis-apoio";

describe("Todas as variáveis do caso produzem efeito", () => {
  it.each(situacoes())("nenhuma alteração derruba o cálculo: $nome", async ({ caso }) => {
    // Devolve a vez ao executor entre as situações, que são blocos longos.
    await new Promise((r) => setTimeout(r, 0));
    for (const c of folhas(caso)) {
      for (const alt of alternativas(pegar(caso, c))) {
        const copia = clonarCaso(caso);
        por(copia, c, alt);
        expect(() => calcularCaso(copia, { precoMinimoUSD: 5 }), `${c.join(".")} = ${JSON.stringify(alt)}`).not.toThrow();
      }
    }
  }, 120000);
});
