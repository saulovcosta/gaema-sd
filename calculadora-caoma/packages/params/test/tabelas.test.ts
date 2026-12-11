import { describe, expect, it } from "vitest";
import { LISTA_DE_TABELAS, TABELAS, validarTabela } from "../src/index";

describe("Tabelas de triagem", () => {
  it("todas têm forma válida: id, versão, fonte, data-base declarada e itens com fonte", () => {
    for (const t of LISTA_DE_TABELAS) expect(validarTabela(t), t.id).toEqual([]);
  });

  it("valores conferem com o Quadro A7 da Nota Técnica v8.2", () => {
    const valor = (tabela: keyof typeof TABELAS, id: string): number | null => TABELAS[tabela].itens.find((i) => i.id === id)?.valor ?? null;
    expect(valor("custos", "savanica.plantio")).toBe(19375);
    expect(valor("custos", "savanica.semeadura")).toBe(18689);
    expect(valor("custos", "savanica.conducao")).toBe(1898);
    expect(valor("custos", "florestal.plantio")).toBe(18142);
    expect(valor("custos", "florestal.semeadura")).toBe(21556);
    expect(valor("custos", "florestal.conducao")).toBe(3489);
    expect(valor("estoques", "cerrado_denso_tipico_ralo")).toBe(39.92);
    expect(valor("estoques", "cerradao")).toBe(49.76);
    expect(valor("estoques", "mata_ciliar_galeria")).toBe(98.27);
    expect(valor("preco", "preco_minimo_usd")).toBe(5);
    expect(valor("fogo", "fc.savanica")).toBe(0.73);
    expect(valor("fogo", "fe.savanica")).toBe(1613);
    expect(valor("fogo", "fc.florestal")).toBe(0.32);
    expect(valor("fogo", "fe.florestal")).toBe(1580);
  });

  it("o câmbio não tem valor padrão", () => {
    expect(TABELAS.preco.itens.find((i) => i.id === "cambio")?.valor).toBeNull();
  });

  it("não há tabela de redutor temporal, abatimento por conduta nem fração do valor da terra", () => {
    const texto = JSON.stringify(LISTA_DE_TABELAS.map((t) => [t.id, t.itens.map((i) => i.id)]));
    expect(texto).not.toMatch(/redutor|abatimento|vtn|fracao_terra/i);
  });

  it("detecta tabela defeituosa", () => {
    expect(validarTabela({ id: "x", itens: [{ id: "a", valor: "1" }] }).length).toBeGreaterThan(0);
  });
});
