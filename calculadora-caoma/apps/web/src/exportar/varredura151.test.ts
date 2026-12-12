/** 1.5.1, parte J5: varredura da memória e da ficha dos seis exemplos. */
import { describe, expect, it } from "vitest";
import { memoriasDosExemplos } from "./v150.test";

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
