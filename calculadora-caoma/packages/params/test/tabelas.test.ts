import { describe, expect, it } from "vitest";
import { LISTA_DE_TABELAS, TABELAS, validarTabela } from "../src/index";

describe("Tabelas de triagem", () => {
  it("todas têm forma válida: id, versão, fonte, data-base declarada e itens com fonte", () => {
    for (const t of LISTA_DE_TABELAS) expect(validarTabela(t), t.id).toEqual([]);
  });

  it("valores conferem com o Quadro A7 da NT 026/2026", () => {
    const valor = (tabela: keyof typeof TABELAS, id: string): number | null => TABELAS[tabela].itens.find((i) => i.id === id)?.valor ?? null;
    // Portaria Ibama nº 118/2022 corrigida pelo IPCA (7.695,82 ÷ 6.407,93); a NT 026/2026 arredonda ao real (Quadro A7).
    const fator = 7695.82 / 6407.93;
    const base: [string, number, number][] = [["plantio.savanica", 16132.5, 19375], ["semeadura.savanica", 15561, 18689], ["conducao.savanica", 1580.5, 1898], ["plantio.florestal", 15106, 18142], ["semeadura.florestal", 17948.5, 21556], ["conducao.florestal", 2905, 3489]];
    for (const [id, portaria, quadroA7] of base) {
      const item = TABELAS.custos.itens.find((i) => i.id === id)!;
      expect((item as { valorPortaria?: number }).valorPortaria).toBe(portaria);
      expect(item.valor).toBe(Math.round(portaria * fator * 100) / 100);
      expect(Math.round(item.valor as number)).toBe(quadroA7);
    }
    expect(TABELAS.custos.correcao).toEqual(expect.objectContaining({ indiceInicial: 6407.93, indiceFinal: 7695.82, mesInicial: "2022-10", mesFinal: "2026-09" }));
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
