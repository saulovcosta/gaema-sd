/**
 * Versão 1.5.10: cada módulo cita a própria nota para os juros por parcela anual da perda passada paga em dinheiro
 * (NT 026/2026, seção 5.5; NT 027/2026, seção 3.5; NT 028/2026, seção 3.6, frase nova conferida contra as notas
 * de 19/12/2026). Nenhum número muda. Fauna com resposta "não" na lista "O que fica fora da conta" da proposta do
 * incêndio.
 */
import { describe, expect, it } from "vitest";
import {
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  calcularIncendio,
  calcularMineracao,
  exemploIncendioNT027,
  exemploMineracaoNT028,
  gerarFichaModulo,
  gerarMemoriaIncendio,
  gerarMemoriaMineracao,
  gerarPropostaIncendio,
  gerarPropostaMineracao,
  gerarQuesitos,
  gerarResumoReuniaoModulo,
  REGRAS_DE_APLICACAO,
  type LinhaAtualizacao,
} from "../src/index";
import { T } from "./apoio-coerencia";
import { incendio158, mineracao158 } from "./apoio-modulos";

const META = { dataEmissao: "2026-12-19", versaoAplicativo: "1.5.10" };
const PP = "Compensação paga em dinheiro: parte da perda anterior ao acordo";
const linhasPP = (cens: { atualizacao?: { linhas: LinhaAtualizacao[] } | null }[]) => cens.flatMap((c) => c.atualizacao?.linhas ?? []).filter((l) => l.parcela === PP);

function incendio40() {
  const c = incendio158();
  c.datas.fogo = "2025-09-15";
  return aplicarReferenciasIncendio(c, T);
}
function mineracao() {
  const m = mineracao158({ semProveito: true });
  m.datas.inicioLavra = "2024-03-01";
  return aplicarReferenciasMineracao(m, T);
}
const todos = (docs: { blocos: unknown }[]) => JSON.stringify(docs.map((d) => d.blocos));

describe("1.5.10: cada módulo cita a própria nota", () => {
  it("ficha: a juntada depois do acordo cita a nota do módulo (NT 027, seção 2.3; NT 028, seção 2.4), item resolvido", () => {
    const c = incendio40();
    const f = JSON.stringify(gerarFichaModulo(c, calcularIncendio(c), META).blocos);
    expect(f).toContain("acompanha os autos no controle do Conselho Superior do Ministério Público (NT 027/2026, seção 2.3).");
    const m = mineracao();
    const fm = JSON.stringify(gerarFichaModulo(m, calcularMineracao(m), META).blocos);
    expect(fm).toContain("acompanha os autos no controle do Conselho Superior do Ministério Público (NT 028/2026, seção 2.4).");
  });

  it("varredura: nenhum documento do incêndio ou da mineração cita a NT 026/2026 nem o módulo de desmatamento (exemplos das NT, casos de faixa 1, sem respostas e com intervalos)", () => {
    const incs = [aplicarReferenciasIncendio(exemploIncendioNT027(), T), incendio40(), aplicarReferenciasIncendio(incendio158({ semRespostas: true }), T), aplicarReferenciasIncendio(incendio158({ sobreposto: true }), T)];
    const mins = [aplicarReferenciasMineracao(exemploMineracaoNT028(), T), mineracao(), aplicarReferenciasMineracao(mineracao158(), T), aplicarReferenciasMineracao(mineracao158({ garimpo: true }), T)];
    for (const c of incs) {
      const r = calcularIncendio(c);
      const t = todos([gerarMemoriaIncendio(c, r, META), gerarPropostaIncendio(c, r, META), gerarFichaModulo(c, r, META), gerarResumoReuniaoModulo(c, r, META), gerarQuesitos("incendio", c, META)]);
      expect(t).not.toContain("NT 026/2026");
      expect(t).not.toContain("módulo de desmatamento");
    }
    for (const m of mins) {
      const r = calcularMineracao(m);
      const t = todos([gerarMemoriaMineracao(m, r, META), gerarPropostaMineracao(m, r, META), gerarFichaModulo(m, r, META), gerarResumoReuniaoModulo(m, r, META), gerarQuesitos("mineracao", m, META)]);
      expect(t).not.toContain("NT 026/2026");
      expect(t).not.toContain("módulo de desmatamento");
    }
  });

  it("incêndio: nota do quadro cita a NT 027/2026, seção 3.5; nenhum documento cita a NT 026 nem o módulo de desmatamento", () => {
    const c = incendio40();
    const r = calcularIncendio(c);
    const mem = JSON.stringify(gerarMemoriaIncendio(c, r, META).blocos);
    expect(mem).toContain("Súmula 54 do STJ; NT 027/2026, seção 3.5)");
    const t = todos([gerarMemoriaIncendio(c, r, META), gerarPropostaIncendio(c, r, META), gerarFichaModulo(c, r, META), gerarResumoReuniaoModulo(c, r, META), gerarQuesitos("incendio", c, META)]);
    expect(t).not.toContain("NT 026/2026");
    expect(t).not.toContain("módulo de desmatamento");
  });

  it("mineração: nota do quadro cita a NT 028/2026, seção 3.6; nenhum documento cita a NT 026 nem o módulo de desmatamento", () => {
    const m = mineracao();
    const r = calcularMineracao(m);
    const mem = JSON.stringify(gerarMemoriaMineracao(m, r, META).blocos);
    expect(mem).toContain("Súmula 54 do STJ; NT 028/2026, seção 3.6)");
    const t = todos([gerarMemoriaMineracao(m, r, META), gerarPropostaMineracao(m, r, META), gerarFichaModulo(m, r, META), gerarResumoReuniaoModulo(m, r, META), gerarQuesitos("mineracao", m, META)]);
    expect(t).not.toContain("NT 026/2026");
    expect(t).not.toContain("módulo de desmatamento");
  });

  it("fração da perda passada na conta ponderada, com a taxa de antes: incêndio de 40 ha com R$ 1.850,29 a 5,1404%; mineração (lavra desde 01/03/2024) com R$ 325,76 a 12,1929%", () => {
    for (const l of linhasPP(calcularIncendio(incendio40()).cenarios)) {
      expect(Math.abs(l.valor - 1850.29)).toBeLessThanOrEqual(0.01);
      expect(l.jurosPercentual).toBeCloseTo(5.140438, 6);
    }
    const lm = linhasPP(calcularMineracao(mineracao()).cenarios);
    expect(lm.length).toBeGreaterThan(0);
    for (const l of lm) {
      expect(Math.abs(l.valor - 325.76)).toBeLessThanOrEqual(0.01);
      expect(l.jurosPercentual).toBeCloseTo(12.1929, 4);
    }
  });

  it("regra termos-iniciais cita a seção de cada nota", () => {
    const r = REGRAS_DE_APLICACAO.find((x) => x.id === "termos-iniciais")!;
    for (const s of ["NT 026/2026, seções 3.5 e 5.5", "NT 027/2026, seção 3.5", "NT 028/2026, seções 3.6 e 3.7"]) expect(r.fonte).toContain(s);
  });

  it("proposta do incêndio: fauna com resposta \"não\" em \"O que fica fora da conta\"; com \"sim\" ou \"não apurado\", segue como antes", () => {
    const c = incendio40();
    const t = JSON.stringify(gerarPropostaIncendio(c, calcularIncendio(c), META).blocos);
    expect(t).toContain("3. O que fica fora da conta");
    expect(t).toContain("Mortandade de fauna silvestre: sem indício, fora da conta e sem quitação.");
    const s = incendio158();
    s.mortandadeFauna = { resposta: "sim", evidencia: "vistoria hipotética" };
    const cs = aplicarReferenciasIncendio(s, T);
    const ts = JSON.stringify(gerarPropostaIncendio(cs, calcularIncendio(cs), META).blocos);
    expect(ts).not.toContain("Mortandade de fauna silvestre: sem indício");
    expect(ts).toContain("Mortandade de fauna silvestre (avaliação própria): exige perícia");
  });
});
