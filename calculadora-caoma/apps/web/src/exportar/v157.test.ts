/** Versão 1.5.7: o resumo para a reunião do incêndio e da mineração sai em uma página, também com pendências. */
import { TABELAS } from "@caoma/params";
import {
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  calcularIncendio,
  calcularMineracao,
  exemploIncendioNT027,
  exemploIncendioResidual,
  exemploMineracaoComProveito,
  exemploMineracaoNT028,
  gerarResumoReuniaoModulo,
} from "@caoma/core";
import { describe, expect, it } from "vitest";
import { pdfEmTexto } from "./v150.test";

const T = { ...TABELAS, series: { ...TABELAS.series, hoje: "2026-12-18" } };
const META = { dataEmissao: "2026-12-18", versaoAplicativo: "1.5.7" };

describe("Resumo dos módulos em uma página", () => {
  const incendios = [exemploIncendioNT027(), exemploIncendioResidual()].map((c) => aplicarReferenciasIncendio(c, T));
  const mercurio = exemploMineracaoNT028();
  mercurio.agua.toxico = { resposta: "sim", evidencia: "indício hipotético" };
  const mineracoes = [exemploMineracaoNT028(), exemploMineracaoComProveito(), mercurio].map((c) => aplicarReferenciasMineracao(c, T));
  it("incêndio (exemplos da NT 027) e mineração (exemplos da NT 028 e indício de mercúrio)", async () => {
    for (const c of incendios) {
      const { paginas, texto } = await pdfEmTexto(gerarResumoReuniaoModulo(c, calcularIncendio(c), META));
      expect(paginas, c.identificacao.procedimento).toBe(1);
      expect(texto).toMatch(/O que fazer na área/i);
      expect(texto).not.toContain("Nexo causal");
    }
    for (const c of mineracoes) {
      const { paginas } = await pdfEmTexto(gerarResumoReuniaoModulo(c, calcularMineracao(c), META));
      expect(paginas, c.identificacao.procedimento).toBe(1);
    }
  });
});
