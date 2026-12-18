/** Versão 1.5.8: proposta e resumo dos casos novos de faixa 1 do incêndio e da mineração, renderizados em PDF. */
import { calcularIncendio, calcularMineracao, gerarPropostaIncendio, gerarPropostaMineracao, gerarResumoReuniaoModulo } from "@caoma/core";
import { describe, expect, it } from "vitest";
import { incendio158, mineracao158 } from "../../../../packages/core/test/apoio-modulos";
import { pdfEmTexto } from "./v150.test";

const META = { dataEmissao: "2026-12-18", versaoAplicativo: "1.5.8" };

describe("E.2: proposta sem página final só com o encerramento; resumo em uma página", () => {
  it("incêndio e mineração novos de faixa 1", async () => {
    const i = incendio158();
    const m = mineracao158();
    const ki = calcularIncendio(i);
    const km = calcularMineracao(m);
    for (const doc of [gerarPropostaIncendio(i, ki, META), gerarPropostaMineracao(m, km, META)]) {
      const { porPagina, texto } = await pdfEmTexto(doc);
      const ultima = porPagina[porPagina.length - 1] ?? "";
      expect(ultima.indexOf("ENCERRAMENTO"), doc.titulo).toBeGreaterThan(200);
      expect(texto).toContain("custo estimado de");
    }
    for (const [c, k] of [[i, ki], [m, km]] as const) {
      const { paginas } = await pdfEmTexto(gerarResumoReuniaoModulo(c, k as never, META));
      expect(paginas).toBe(1);
    }
  }, 60000);
});
