/** Versão 1.5.17: sem nexo fundamentado, resumo e proposta bloqueados; exemplo da NT 027 completo; decisão única do bloqueio. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as k from "../src/index";
import { T as T0 } from "./apoio-coerencia";

const T = { ...T0, series: { ...T0.series, hoje: "2026-12-22" } };
const META = { dataEmissao: "2026-12-22", versaoAplicativo: "1.5.17" };
const CASOS = JSON.parse(readFileSync(new URL("./bateria/casos.json", import.meta.url), "utf8").replace(/^\uFEFF/, "")) as Record<string, unknown>;
const texto = (d: k.Documento): string => d.blocos.flatMap((b) => (b.tipo === "lista" ? b.itens : b.tipo === "tabela" ? [b.legenda, ...b.linhas.map((l) => l.join(" | "))] : [b.texto])).join("\n");
const incendio = (id: string) => {
  const c = k.aplicarReferenciasIncendio(k.importarQualquer(JSON.stringify(CASOS[id])).caso as k.CasoIncendio, T);
  return { c, calc: k.calcularIncendio(c) };
};
const SEM_NEXO = ["I01", "I02", "I07", "I17"];

describe("1.5.17: incêndio sem nexo fundamentado", () => {
  it("na bateria, são só estes os casos sem nexo", () => {
    expect(Object.keys(CASOS).filter((id) => id.startsWith("I") && !incendio(id).calc.imputacao.permitida)).toEqual(SEM_NEXO);
  });
  it.each(SEM_NEXO)("%s: resumo e proposta trazem só a mensagem, a mesma nas duas", (id) => {
    const { c, calc } = incendio(id);
    const b = k.bloqueioParaResponsavel(calc);
    expect(b?.pendencias[0]).toMatchObject({ passo: "enquadrar", codigo: "nexo" });
    const [r, p] = [k.gerarResumoReuniaoModulo(c, calc, META), k.gerarPropostaIncendio(c, calc, META)];
    expect(r.blocos[0]).toEqual({ tipo: "aviso", texto: b!.mensagem });
    expect(p.blocos[0]).toEqual(r.blocos[0]);
    for (const d of [r, p]) expect(texto(d)).not.toMatch(/R\$|O que fazer na área|Recuperar \d|ação civil pública|\d ha\b/);
  });
  it.each(["I01", "I02", "I07"])("%s: memória e ficha seguem com a extensão do dano, sem imputação", (id) => {
    const { c, calc } = incendio(id);
    const m = k.gerarMemoriaIncendio(c, calc, META);
    expect(m.titulo).toContain("sem imputação");
    expect(texto(m)).toMatch(/R\$ \d/);
    expect(texto(k.gerarFichaModulo(c, calc, META))).toMatch(/R\$ \d/);
    expect(k.gerarQuesitos("incendio", c, META).blocos.length).toBeGreaterThan(2);
  });
  it("fundamentado o nexo, as duas peças voltam; nos demais casos e na mineração a regra é a dos erros de entrada", () => {
    const { c } = incendio("I01");
    c.nexo = { ...c.nexo, origem: "provavel", fundamentacao: "Hipotético: ponto de ignição na borda do imóvel." };
    const calc = k.calcularIncendio(c);
    expect(k.bloqueioParaResponsavel(calc)).toBeNull();
    expect(texto(k.gerarResumoReuniaoModulo(c, calc, META))).toMatch(/R\$ \d/);
    for (const id of Object.keys(CASOS).filter((x) => x.startsWith("M") || (x.startsWith("I") && !SEM_NEXO.includes(x)))) {
      const caso = k.importarQualquer(JSON.stringify(CASOS[id])).caso as never;
      const r = id.startsWith("M") ? k.calcularMineracao(k.aplicarReferenciasMineracao(caso, T)) : k.calcularIncendio(k.aplicarReferenciasIncendio(caso, T));
      expect(k.bloqueioParaResponsavel(r), id).toEqual(k.bloqueioDasPecas(r.problemas));
    }
  });
});

describe("1.5.17: exemplos da NT 027 completos", () => {
  it.each([["principal", k.exemploIncendioNT027], ["com 20% que não voltam", k.exemploIncendioResidual]] as const)("%s: nexo hipotético identificado, e o nexo não muda nenhum valor", (_n, criar) => {
    const c = k.aplicarReferenciasIncendio(criar(), T);
    expect(c.nexo.fundamentacao).toBe("Hipotético: ponto de ignição dentro do imóvel, em período de proibição do uso do fogo.");
    const com = k.calcularIncendio(c);
    expect(k.bloqueioParaResponsavel(com)).toBeNull();
    const sem = k.calcularIncendio({ ...c, nexo: { ...c.nexo, origem: null, fundamentacao: "" } });
    for (const x of ["perda", "compensacao", "clima", "parcelas", "cenarios", "rito", "atribuicao"] as const) expect(com[x], x).toEqual(sem[x]);
  });
  it("0,388 ha, R$ 736, R$ 6.865 e R$ 7.601", () => {
    const c = k.aplicarReferenciasIncendio(k.exemploIncendioNT027(), T);
    const r = k.calcularIncendio(c);
    expect(r.compensacao!.areaTotal.valor).toBeCloseTo(0.388, 3);
    expect(Math.round(r.compensacao!.custo!.valor)).toBe(736);
    const cen = r.cenarios.find((x) => Math.round(x.dinheiro.valor) === 6865);
    expect(cen).toBeDefined();
    expect(Math.round(cen!.esforco.valor)).toBe(7601);
  });
});

describe("1.5.17: desmatamento com a mesma decisão para tela e peças", () => {
  it.each(["D21", "D23"])("%s: o erro está no pacote, e a decisão única o alcança", (id) => {
    const c = k.importarQualquer(JSON.stringify(CASOS[id])).caso as k.Caso;
    const calc = k.calcularCaso(c, { precoMinimoUSD: k.precoMinimoDaTabela(T) });
    const ex = k.calcularExtrasDesmatamento(c, calc);
    expect(k.bloqueioDasPecas(calc.problemas)).toBeNull();
    expect(k.bloqueioDoDesmatamento(calc, ex)?.pendencias[0]?.codigo).toMatch(/dmc|danoMoral/i);
  });
});
