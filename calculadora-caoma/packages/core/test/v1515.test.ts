/** Versão 1.5.15: três correções (motivo da forma repetida, área zero na mineração, componente anterior à lavra). */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as k from "../src/index";
import { T as T0 } from "./apoio-coerencia";

const T = { ...T0, series: { ...T0.series, hoje: "2026-12-22" } };
const META = { dataEmissao: "2026-12-22", versaoAplicativo: "1.5.15" };
const CASOS = JSON.parse(readFileSync(new URL("./bateria/casos.json", import.meta.url), "utf8").replace(/^\uFEFF/, "")) as Record<string, unknown>;
type C = k.CasoIncendio | k.CasoMineracao;
function rodar(id: string, mexer?: (c: any) => void) {
  const c0 = k.importarQualquer(JSON.stringify(CASOS[id])).caso as C;
  mexer?.(c0);
  const c = c0.modulo === "incendio" ? k.aplicarReferenciasIncendio(c0, T) : k.aplicarReferenciasMineracao(c0, T);
  const calc = c.modulo === "incendio" ? k.calcularIncendio(c) : k.calcularMineracao(c);
  const prop = JSON.stringify((c.modulo === "incendio" ? k.gerarPropostaIncendio(c, calc as k.CalculoIncendio, META) : k.gerarPropostaMineracao(c, calc as k.CalculoMineracao, META)).blocos);
  return { c, calc, prop, bloqueio: k.bloqueioDasPecas(calc.problemas), erros: calc.problemas.filter((p) => p.nivel === "erro").map((p) => p.codigo) };
}
const perdaPassada = (calc: k.CalculoIncendio | k.CalculoMineracao) => calc.cenarios.at(-1)!.atualizacao!.linhas.find((l) => l.porAno)!;

describe("1.5.15: motivo da forma de cumprir repetida", () => {
  it("queima só em pastagem (I15): o motivo é a pastagem, e o ganho adicional não aparece", () => {
    const { prop } = rodar("I15");
    expect(prop).toContain("iguais à forma anterior, porque a queima restrita a pastagem ou palhada fica sem compensação e sem parcela climática.");
    expect(prop).not.toContain("ganho adicional produzido");
  });
  it("incêndio com clima e sem parecer (I03): o motivo continua o do parecer", () => {
    expect(rodar("I03").prop).toContain("igual à forma anterior, sem parecer de ganho adicional produzido pelo termo.");
  });
  it.each(Object.keys(CASOS).filter((x) => x.startsWith("M")))("mineração (%s): nunca fala em ganho adicional", (id) => {
    const { prop, calc } = rodar(id);
    expect(prop).not.toContain("ganho adicional");
    expect(calc.cenarios.flatMap((x) => x.notas).join(" ")).not.toContain("ganho adicional");
  });
  it("mineração com clima e sem conta de carbono (M03): cita a condição da seção 3.6", () => {
    expect(rodar("M03").prop).toContain("igual à forma anterior, sem conta de carbono com as condições da seção 3.6.");
  });
});

describe("1.5.15: área zero na mineração", () => {
  it.each([0, -1])("componente com %s ha: erro, peças retidas e nenhuma parcela dependente da área com valor", (a) => {
    const { calc, bloqueio, erros } = rodar("M03", (c) => {
      c.componentes[0].areaHa = a;
      c.componentes[0].vegetacaoSuprimidaHa = 0;
      c.recuperacao.orcamentoPorHa.valor = 40000;
      c.recuperacao.orcamentoTotal.valor = null;
    });
    expect(erros).toContain(`comp.${(calc as k.CalculoMineracao).linhas[0]!.componenteId}.area`);
    expect(bloqueio).not.toBeNull();
    for (const id of ["recuperacao", "compensacao", "clima"]) {
      const p = calc.parcelas.find((x) => x.id === id)!;
      expect(p.valor, id).toBeNull();
      expect(p.estado, id).toBe("pendente_prova");
    }
  });
  it("um componente com zero entre dois retém a soma, sem usar só o outro", () => {
    const { calc } = rodar("M03", (c) => c.componentes.push({ ...c.componentes[0], id: "zero", areaHa: 0, vegetacaoSuprimidaHa: 0 }));
    expect((calc as k.CalculoMineracao).areaDegradada).toBeNull();
    expect(calc.parcelas.find((x) => x.id === "clima")!.valor).toBeNull();
  });
  it("lavra sem vegetação suprimida continua com emissão zero: é dado informado", () => {
    const { calc } = rodar("M03", (c) => void (c.componentes[0].vegetacaoSuprimidaHa = 0));
    expect(calc.parcelas.find((x) => x.id === "clima")!.valor?.valor).toBe(0);
  });
});

describe("1.5.15: componente com início anterior ao da lavra", () => {
  it("acusa o conflito de datas, retém as peças e deixa a perda por apurar", () => {
    const { calc, bloqueio } = rodar("M03", (c) => void (c.linhas[0].inicioLavra = "2023-06-10"));
    expect(calc.problemas.find((p) => p.codigo.endsWith(".antesDaLavra"))?.mensagem).toMatch(/10\/06\/2023.*10\/06\/2024.*componente mais antigo/);
    expect(bloqueio).not.toBeNull();
    expect((calc as k.CalculoMineracao).perda).toBeNull();
  });
  it.each([null, "2024-06-10", "2025-06-10", "2026-03-01"])("início %s: os pesos dos anos somam 1", (d) => {
    const l = perdaPassada(rodar("M03", (c) => void (c.linhas[0].inicioLavra = d)).calc);
    expect(l.porAno!.reduce((s, x) => s + x.peso, 0)).toBeCloseTo(1, 9);
  });
  it("corrigida a data da lavra, os anos anteriores contam nos juros", () => {
    const l = perdaPassada(rodar("M03", (c) => void ((c.linhas[0].inicioLavra = "2023-06-10"), (c.datas.inicioLavra = "2023-06-10"))).calc);
    expect(l.porAno!.reduce((s, x) => s + x.peso, 0)).toBeCloseTo(1, 9);
    expect(l.jurosPercentual).toBeGreaterThan(perdaPassada(rodar("M03").calc).jurosPercentual);
  });
});
