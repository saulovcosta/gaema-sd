/** 1.5.3, B.5: a comparação do `npm run atualizar-series` mostra o que entrou e recusa série que regride ou chega vazia. */
import { describe, expect, it } from "vitest";

const caminho = new URL("../../../scripts/diferenca-series.mjs", import.meta.url).href;
const serie = (ate: string, valores: Record<string, number>) => ({ atualizadoAte: ate, valores });
const base = (extra: Record<string, unknown> = {}) => ({
  extraidoEm: "2026-12-12",
  ptax: serie("2026-12-11", { "2026-12-10": 5.1, "2026-12-11": 5.2 }),
  ipcaIndice: serie("2026-11", { "2026-10": 100, "2026-11": 101 }),
  ipcaVariacao: serie("2026-11", { "2026-11": 1 }),
  taxaLegal: serie("2026-12", { "2026-12": 0.6 }),
  selic: serie("2026-11", { "2026-11": 1 }),
  ...extra,
});

describe("diferença entre séries", () => {
  it("mostra os pontos novos e o novo fim de cada série", async () => {
    const { diferencaSeries, defeitosDaSerieNova } = await import(/* @vite-ignore */ caminho);
    const novo = base({ extraidoEm: "2027-01-13", ipcaIndice: serie("2026-12", { "2026-10": 100, "2026-11": 101, "2026-12": 102 }) });
    const linhas: string[] = diferencaSeries(base(), novo);
    expect(linhas[0]).toBe("Extração: 2026-12-12 → 2027-01-13");
    expect(linhas.find((l) => l.startsWith("ipcaIndice"))).toBe("ipcaIndice: até 2026-11 → 2026-12; 1 ponto(s) novo(s) (2026-12 a 2026-12)");
    expect(defeitosDaSerieNova(base(), novo)).toEqual([]);
  });
  it("avisa quando um valor já existente muda", async () => {
    const { diferencaSeries } = await import(/* @vite-ignore */ caminho);
    const novo = base({ selic: serie("2026-11", { "2026-11": 1.1 }) });
    expect((diferencaSeries(base(), novo) as string[]).find((l) => l.startsWith("selic"))).toContain("1 valor(es) já existente(s) MUDOU(ARAM): 2026-11");
  });
  it("recusa série vazia ou com data final que recuou", async () => {
    const { defeitosDaSerieNova } = await import(/* @vite-ignore */ caminho);
    expect(defeitosDaSerieNova(base(), base({ ptax: serie("2026-12-11", {}) }))).toEqual(["ptax: série vazia"]);
    expect(defeitosDaSerieNova(base(), base({ taxaLegal: serie("2026-11", { "2026-11": 0.5 }) }))).toEqual(["taxaLegal: a data final recuou de 2026-12 para 2026-11"]);
  });
});
