import { describe, expect, it } from "vitest";
import { TABELAS } from "../../params/src/index";
import { aplicarReferenciasIncendio, aplicarReferenciasMineracao, calcularIncendio, calcularMineracao, exemploIncendioNT027, exemploMineracaoNT028, importarQualquer,
  VERSAO_ESQUEMA_INCENDIO, type CasoIncendio, type CasoMineracao } from "../src/index";

/** Arquivo gravado pela versão 0.3.0 (esquema 1 dos módulos novos), com a técnica de 2018. */
function arquivoAntigo(caso: CasoIncendio | CasoMineracao, tecnica: string): string {
  const velho = JSON.parse(JSON.stringify(caso)) as Record<string, unknown>;
  velho.schemaVersion = 1;
  velho.compensacao = { forma: "especie", tecnica, custoPorHa: { valor: 11177, fonte: "TNC 2018", dataBase: null, tabela: { id: "custos-referencia-2018", versao: "x", item: tecnica } } };
  return JSON.stringify({ aplicativo: "calculadora-caoma", schemaVersion: 1, caso: velho });
}

describe("Arquivos da 0.3.0 com a referência de 2018 (esquema 1)", () => {
  it("incêndio: plantio_savanico vira plantio + savânica, o custo de 2018 sai e a Portaria entra", () => {
    const r = importarQualquer(arquivoAntigo(exemploIncendioNT027(), "plantio_savanico"));
    const c = r.caso as CasoIncendio;
    expect(c.schemaVersion).toBe(VERSAO_ESQUEMA_INCENDIO);
    expect(c.compensacao.tecnica).toBe("plantio");
    expect(c.compensacao.formacao).toBe("savanica");
    expect(r.avisos.some((a) => a.includes("Portaria Ibama nº 118/2022"))).toBe(true);
    const calc = calcularIncendio(aplicarReferenciasIncendio(c, TABELAS));
    expect(Math.abs((calc.compensacao?.custo?.valor ?? NaN) - ((5 * 1.03 ** 2.5 + 3 * 1.03 ** 1.5 + 1.03 ** 0.5) / 24.594799) * 19471.82)).toBeLessThan(0.05);
  });
  it("mineração: conducao mantém a técnica e recebe R$ 1.907,65/ha (corrigido pelo IPCA até nov/2026)", () => {
    const r = importarQualquer(arquivoAntigo(exemploMineracaoNT028(), "conducao"));
    const c = r.caso as CasoMineracao;
    c.compensacao.formacao = c.compensacao.formacao ?? "savanica";
    const calc = calcularMineracao(aplicarReferenciasMineracao(c, TABELAS));
    expect(Math.abs((calc.compensacao?.custo?.valor ?? NaN) - (1.4645471 * 1907.65))).toBeLessThan(1);
  });
  it("correção pelo IPCA até outra data exige mês e número-índice", () => {
    const c = exemploIncendioNT027();
    c.compensacao.correcao = { mesFinal: "2026-10", indiceFinal: null };
    const calc = calcularIncendio(aplicarReferenciasIncendio(c, TABELAS));
    expect(calc.problemas.some((p) => p.codigo === "correcao.incompleta" && p.nivel === "erro")).toBe(true);
  });
});
