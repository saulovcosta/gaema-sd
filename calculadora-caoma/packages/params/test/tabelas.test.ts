import { describe, expect, it } from "vitest";
import { LISTA_DE_TABELAS, TABELAS, validarTabela } from "../src/index";

describe("Tabelas de triagem", () => {
  it("todas têm forma válida: id, versão, fonte, data-base declarada e itens com fonte", () => {
    for (const t of LISTA_DE_TABELAS) expect(validarTabela(t), t.id).toEqual([]);
  });

  it("valores conferem com o Quadro A7 da NT 026/2026", () => {
    const valor = (tabela: Exclude<keyof typeof TABELAS, "vtn" | "series" | "municipios">, id: string): number | null => TABELAS[tabela].itens.find((i) => i.id === id)?.valor ?? null;
    // Portaria Ibama nº 118/2022 corrigida pelo IPCA até o último mês da série (nov/2026: 7.734,33 ÷ 6.407,93); a NT 026/2026 arredonda ao real (Quadro A7).
    const fator = 7734.33 / 6407.93;
    const base: [string, number, number][] = [["plantio.savanica", 16132.5, 19472], ["semeadura.savanica", 15561, 18782], ["conducao.savanica", 1580.5, 1908], ["plantio.florestal", 15106, 18233], ["semeadura.florestal", 17948.5, 21664], ["conducao.florestal", 2905, 3506]];
    for (const [id, portaria, quadroA7] of base) {
      const item = TABELAS.custos.itens.find((i) => i.id === id)!;
      expect((item as { valorPortaria?: number }).valorPortaria).toBe(portaria);
      expect(item.valor).toBe(Math.round(portaria * fator * 100) / 100);
      expect(Math.round(item.valor as number)).toBe(quadroA7);
    }
    expect(TABELAS.custos.correcao).toEqual(expect.objectContaining({ indiceInicial: 6407.93, indiceFinal: 7734.33, mesInicial: "2022-10", mesFinal: "2026-11" }));
    // D.4: a correção vai até o último mês do IPCA da série embutida; rode scripts/atualizar-custos.mjs depois de atualizar as séries.
    expect(TABELAS.custos.correcao?.mesFinal).toBe(TABELAS.series.ipcaIndice.atualizadoAte);
    expect(TABELAS.custos.correcao?.indiceFinal).toBe(TABELAS.series.ipcaIndice.valores[TABELAS.series.ipcaIndice.atualizadoAte]);
    expect(TABELAS.custos.versao).toContain("2026-11");
    expect(valor("estoques", "cerrado_denso_tipico_ralo")).toBe(39.92);
    expect(valor("estoques", "cerradao")).toBe(49.76);
    expect(valor("estoques", "mata_ciliar_galeria")).toBe(98.27);
    expect(valor("preco", "preco_minimo_usd")).toBe(5);
    expect(valor("fogo", "fc.savanica")).toBe(0.73);
    expect(valor("fogo", "fe.savanica")).toBe(1613);
    expect(valor("fogo", "fc.florestal")).toBe(0.32);
    expect(valor("fogo", "fe.florestal")).toBe(1580);
  });

  it("1.5.0: séries de PTAX, IPCA, taxa legal e Selic desde 2008, com fonte e 'atualizado até'", () => {
    const s = TABELAS.series;
    expect(s.extraidoEm).toBe("2026-12-12");
    expect(s.ptax.valores["2008-01-02"]).toBe(1.7722);
    expect(s.ptax.valores["2020-03-13"]).toBe(4.7362);
    expect(s.ptax.valores["2020-03-15"]).toBeUndefined();
    expect(s.ptax.atualizadoAte).toBe("2026-12-11");
    expect(s.ipcaIndice.valores["2026-11"]).toBe(7734.33);
    expect(s.ipcaIndice.valores["2007-12"]).toBeDefined();
    expect(s.taxaLegal.valores["2024-08"]).toBeDefined();
    expect(s.taxaLegal.valores["2024-07"]).toBeUndefined();
    expect(s.selic.valores["2026-12"]).toBeUndefined();
    for (const k of ["ptax", "ipcaIndice", "ipcaVariacao", "taxaLegal", "selic"] as const) expect(s[k].fonte.length, k).toBeGreaterThan(20);
    expect(TABELAS.preco.itens.find((i) => i.id === "cambio")).toBeUndefined();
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

  it("1.4.0: Valores de Terra Nua 2026 da Receita Federal, 74 municípios do Tocantins", () => {
    expect(TABELAS.vtn.linhas).toHaveLength(74);
    const linha = (m: string) => TABELAS.vtn.linhas.find((l) => l.municipio === m);
    expect(linha("ARAGUAINA")).toMatchObject({ lavoura_boa: 21785.04, pastagem_plantada: 10892.52, preservacao: 5446.26 });
    expect(linha("PALMAS")).toMatchObject({ pastagem_plantada: 8117.95 });
    expect(linha("FORTALEZA DO TABOCAO")?.lavoura_restrita).toBeNull();
    expect(TABELAS.vtn.mediaEstadualNt026.pastagem_plantada).toBe(5837);
  });
});
