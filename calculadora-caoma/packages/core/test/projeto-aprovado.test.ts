/** 1.5.1, parte J4: caso com projeto de recuperação aprovado pelo órgão ambiental (NT 026/2026, seção 2). */
import { describe, expect, it } from "vitest";
import { TABELAS } from "../../params/src/index";
import { aplicarPadroesDasNotas, calcularCaso, exemploSupressao91, gerarClausulas, gerarMemoria, type Caso } from "../src/index";

const META = { dataEmissao: "2026-12-12", versaoAplicativo: "teste" };
const preparar = (c: Caso): Caso => aplicarPadroesDasNotas(c, TABELAS);

function comProjeto(): Caso {
  const c = exemploSupressao91();
  c.recuperacao.projetoAprovado = {
    existe: "sim",
    processo: "0001/2026 (exemplo)",
    orgao: "órgão ambiental estadual (exemplo)",
    orcamento: { valor: 42000, fonte: "orçamento do projeto aprovado (exemplo)", dataBase: "2026-09-30", tabela: null },
    prazoAnos: 4,
  };
  return c;
}

describe("1.5.1, J4: projeto de recuperação aprovado", () => {
  const base = preparar(exemploSupressao91());
  const proj = preparar(comProjeto());
  const r0 = calcularCaso(base);
  const r1 = calcularCaso(proj);

  it("o orçamento do projeto substitui o custo de referência da recuperação, com a fonte", () => {
    const rec = r1.cenarios!.fazerParcelas.find((n) => n.id === "fazer.recuperacao")!;
    expect(rec.valor).toBe(42000);
    expect(rec.secao).toBe("NT 026/2026, seção 2");
    expect(rec.entradas[0]?.fonte).toBe("orçamento do projeto aprovado (exemplo)");
    expect(r0.cenarios!.fazerParcelas.find((n) => n.id === "fazer.recuperacao")!.valor).not.toBe(42000);
  });

  it("as demais parcelas e as três formas de cumprir não mudam", () => {
    expect(r1.cenarios!.pecuniaComum.map((n) => n.valor)).toEqual(r0.cenarios!.pecuniaComum.map((n) => n.valor));
    expect(r1.cenarios!.lista.map((x) => [x.id, x.pecunia.valor, x.saldoClimaReais.valor])).toEqual(r0.cenarios!.lista.map((x) => [x.id, x.pecunia.valor, x.saldoClimaReais.valor]));
    expect(r1.compensacao?.areaExigida.valor).toBe(r0.compensacao?.areaExigida.valor);
    expect(r1.clima?.valorIntegral.valor).toBe(r0.clima?.valorIntegral.valor);
  });

  it("a memória traz a linha do orçamento do projeto e as cláusulas trazem a de cumprimento do projeto", () => {
    const mem = JSON.stringify(gerarMemoria(proj, r1, META).blocos);
    expect(mem).toContain("Projeto de recuperação aprovado");
    expect(mem).toContain("0001/2026 (exemplo)");
    const cl = JSON.stringify(gerarClausulas(proj, r1, META).blocos);
    expect(cl).toContain("Cumprimento do projeto de recuperação aprovado");
    expect(cl).toContain("Projeto do caso: processo 0001/2026 (exemplo)");
  });

  it("sem orçamento informado, a calculadora pede o orçamento e não usa o projeto", () => {
    const c = comProjeto();
    c.recuperacao.projetoAprovado.orcamento.valor = null;
    const r = calcularCaso(preparar(c));
    expect(r.problemas.some((p) => p.codigo === "projeto.orcamento")).toBe(true);
  });
});
