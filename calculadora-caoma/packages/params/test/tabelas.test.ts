import { describe, expect, it } from "vitest";
import { LISTA_DE_TABELAS, TABELAS, validarTabela } from "../src/index";

describe("Tabelas de triagem", () => {
  it("todas têm forma válida: id, versão, fonte, data-base declarada e itens com fonte", () => {
    for (const t of LISTA_DE_TABELAS) expect(validarTabela(t), t.id).toEqual([]);
  });

  it("valores conferem com o Quadro A7 da NT 026/2026", () => {
    const valor = (tabela: Exclude<keyof typeof TABELAS, "vtn">, id: string): number | null => TABELAS[tabela].itens.find((i) => i.id === id)?.valor ?? null;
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

  it("o câmbio de referência é o divulgado com a calculadora (NT 026/2026, seção 5.1), com data e fonte", () => {
    const c = TABELAS.preco.itens.find((i) => i.id === "cambio");
    expect(c?.dataBase).toBe("2026-11-30");
    expect(c?.fonte).toContain("Banco Central");
  });

  it("não há tabela de redutor temporal, abatimento por conduta nem fração do valor da terra", () => {
    const texto = JSON.stringify(LISTA_DE_TABELAS.map((t) => [t.id, t.itens.map((i) => i.id)]));
    expect(texto).not.toMatch(/redutor|abatimento|vtn|fracao_terra/i);
  });

  it("detecta tabela defeituosa", () => {
    expect(validarTabela({ id: "x", itens: [{ id: "a", valor: "1" }] }).length).toBeGreaterThan(0);
  });

  it("1.4.0: Quadro A5 da NT 026/2026, com os 12 fatores com desconto e os 12 da contabilidade simples", () => {
    const a5: Record<string, [number, number]> = { "t1.r10": [0.35, 0.43], "t1.r15": [0.42, 0.57], "t1.r25": [0.54, 0.84], "t3.r10": [0.43, 0.53], "t3.r15": [0.5, 0.67], "t3.r25": [0.63, 0.94], "t5.r10": [0.52, 0.63], "t5.r15": [0.59, 0.77], "t5.r25": [0.72, 1.04], "t10.r10": [0.78, 0.88], "t10.r15": [0.85, 1.01], "t10.r25": [0.97, 1.28] };
    for (const [id, [d, s]] of Object.entries(a5)) {
      const it = TABELAS.quadroA5.itens.find((i) => i.id === id);
      expect([it?.valor, it?.valorSimples], id).toEqual([d, s]);
    }
  });

  it("1.4.0: Valores de Terra Nua 2026 da Receita Federal, 74 municípios do Tocantins, e câmbio de referência com fonte", () => {
    expect(TABELAS.vtn.linhas).toHaveLength(74);
    const linha = (m: string) => TABELAS.vtn.linhas.find((l) => l.municipio === m);
    expect(linha("ARAGUAINA")).toMatchObject({ lavoura_boa: 21785.04, pastagem_plantada: 10892.52, preservacao: 5446.26 });
    expect(linha("PALMAS")).toMatchObject({ pastagem_plantada: 8117.95 });
    expect(linha("FORTALEZA DO TABOCAO")?.lavoura_restrita).toBeNull();
    expect(TABELAS.vtn.mediaEstadualNt026.pastagem_plantada).toBe(5837);
    const cambio = TABELAS.preco.itens.find((i) => i.id === "cambio");
    expect(cambio?.valor).toBe(5.5501);
    expect(cambio?.fonte).toContain("PTAX");
  });
});
