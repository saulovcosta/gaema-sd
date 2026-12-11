import { describe, expect, it } from "vitest";
import { TABELAS } from "../../params/src/index";
import {
  aplicarReferenciasIncendio,
  calcularIncendio,
  calcularMineracao,
  aplicarReferenciasMineracao,
  CIRCUNSTANCIAS_DM_INCENDIO,
  CIRCUNSTANCIAS_DM_MINERACAO,
  exemploIncendioNT027,
  exemploMineracaoNT028,
  gerarMemoriaIncendio,
  gerarMemoriaMineracao,
  importarQualquer,
  VERSAO_ESQUEMA_INCENDIO,
  type CasoIncendio,
} from "../src/index";

const meta = { dataEmissao: "2026-12-11", versaoAplicativo: "teste" };
const texto = (d: { blocos: unknown[] }): string => JSON.stringify(d.blocos);

describe("Circunstâncias do dano moral coletivo (NT 027, seção 3.7; NT 028, seção 3.8)", () => {
  it("as listas seguem a ordem das notas: 7 no incêndio e 8 na mineração", () => {
    expect(CIRCUNSTANCIAS_DM_INCENDIO.map((x) => x.id)).toEqual(["fumaca", "ucTerritorio", "reincidencia", "proibicao", "comunicacao", "apoioCombate", "adesao"]);
    expect(CIRCUNSTANCIAS_DM_MINERACAO).toHaveLength(8);
  });
  it("marcar uma circunstância não muda nenhum valor", () => {
    const base = exemploIncendioNT027();
    const marcado = exemploIncendioNT027();
    for (const x of CIRCUNSTANCIAS_DM_INCENDIO) marcado.danoMoral.circunstancias[x.id] = { resposta: "sim", evidencia: "teste" };
    const a = calcularIncendio(aplicarReferenciasIncendio(base, TABELAS));
    const b = calcularIncendio(aplicarReferenciasIncendio(marcado, TABELAS));
    expect(b.parcelas.map((p) => p.valor?.valor ?? null)).toEqual(a.parcelas.map((p) => p.valor?.valor ?? null));
  });
  it("fumaça marcada gera o aviso de delimitação", () => {
    const c = exemploIncendioNT027();
    c.danoMoral.circunstancias.fumaca = { resposta: "sim", evidencia: "relato" };
    expect(calcularIncendio(aplicarReferenciasIncendio(c, TABELAS)).problemas.some((p) => p.codigo === "dm.fumaca")).toBe(true);
  });
  it("a memória lista as circunstâncias, com resposta e evidência", () => {
    const c = exemploMineracaoNT028();
    c.danoMoral.circunstancias.mercurio = { resposta: "sim", evidencia: "laudo (exemplo)" };
    const t = texto(gerarMemoriaMineracao(c, calcularMineracao(aplicarReferenciasMineracao(c, TABELAS)), meta));
    expect(t).toContain("O uso de mercúrio");
    expect(t).toContain("laudo (exemplo)");
    expect(t).toContain("sem redução automática");
    const i = exemploIncendioNT027();
    expect(texto(gerarMemoriaIncendio(i, calcularIncendio(aplicarReferenciasIncendio(i, TABELAS)), meta))).toContain("A fumaça sobre núcleos urbanos");
  });
  it("arquivo do esquema 2, sem as circunstâncias, abre com todas como não apurado", () => {
    const velho = JSON.parse(JSON.stringify(exemploIncendioNT027())) as Record<string, unknown> & { danoMoral: Record<string, unknown> };
    velho.schemaVersion = 2;
    delete velho.danoMoral.circunstancias;
    const r = importarQualquer({ aplicativo: "calculadora-caoma", schemaVersion: 2, caso: velho });
    const c = r.caso as CasoIncendio;
    expect(c.schemaVersion).toBe(VERSAO_ESQUEMA_INCENDIO);
    expect(Object.keys(c.danoMoral.circunstancias)).toHaveLength(7);
    expect(c.danoMoral.circunstancias.reincidencia?.resposta).toBe("nao_apurado");
  });
});
