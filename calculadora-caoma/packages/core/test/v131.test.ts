/** Versão 1.3.1 (auditoria de 11/12/2026): resultados finais das notas, fecho da memória e mineração. */
import { describe, expect, it } from "vitest";
import { TABELAS } from "../../params/src/index";
import {
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  calcularCaso,
  calcularIncendio,
  calcularMineracao,
  casoVazio,
  exemploIncendioNT027,
  exemploMineracaoNT028,
  exemploSupressao91,
  gerarClausulas,
  gerarFicha,
  gerarMemoria,
  gerarMemoriaIncendio,
  gerarMemoriaMineracao,
  type Documento,
} from "../src/index";

const META = { dataEmissao: "2026-12-11", versaoAplicativo: "1.3.1" };
const r = (v: number | undefined): number => Math.round(v ?? NaN);
const txt = (d: Documento): string => JSON.stringify(d.blocos);

describe("Resultado final igual ao das notas", () => {
  it("NT 026, seção 9.1: R$ 37.500, R$ 59.720 e R$ 77.870", () => {
    const c = calcularCaso(exemploSupressao91());
    expect(c.cenarios?.lista.map((x) => r(x.esforcoTotal.valor))).toEqual([37500, 59720, 77870]);
  });
  it("NT 027, Quadro 3: cerca de R$ 7.601, ou R$ 760 por hectare queimado", () => {
    const c = calcularIncendio(aplicarReferenciasIncendio(exemploIncendioNT027(), TABELAS));
    expect(r(c.cenarios[0]?.esforco.valor)).toBe(7601);
    expect(r(c.cenarios[0]?.esforcoPorHa?.valor)).toBe(760);
  });
  it("NT 028, Quadro 3: R$ 70.854 com condução (R$ 35.427/ha) e R$ 96.450 com plantio total (R$ 48.225/ha)", () => {
    const m = calcularMineracao(aplicarReferenciasMineracao(exemploMineracaoNT028(), TABELAS));
    expect(r(m.cenarios[0]?.esforco.valor)).toBe(70854);
    expect(r(m.cenarios[0]?.esforcoPorHa?.valor)).toBe(35427);
    const pl = exemploMineracaoNT028();
    pl.compensacao.tecnica = "plantio";
    pl.compensacao.formacao = "savanica";
    const mp = calcularMineracao(aplicarReferenciasMineracao(pl, TABELAS));
    // A nota soma as parcelas já arredondadas: R$ 96.450. A conta com precisão total dá R$ 96.449,41.
    expect(Math.abs((mp.cenarios[0]?.esforco.valor ?? NaN) - 96450)).toBeLessThanOrEqual(1);
    expect(r(mp.cenarios[0]?.esforcoPorHa?.valor)).toBe(48225);
  });
  it("dano moral coletivo sempre fora da soma", () => {
    const i = exemploIncendioNT027();
    i.danoMoral = { ...i.danoMoral, valorArbitrado: 100000, dataBase: "2026-12-01" };
    expect(r(calcularIncendio(aplicarReferenciasIncendio(i, TABELAS)).cenarios[0]?.esforco.valor)).toBe(7601);
    const m = exemploMineracaoNT028();
    m.danoMoral = { ...m.danoMoral, valorArbitrado: 100000, dataBase: "2026-12-01" };
    expect(r(calcularMineracao(aplicarReferenciasMineracao(m, TABELAS)).cenarios[0]?.esforco.valor)).toBe(70854);
  });
});

describe("Fecho da memória", () => {
  const d = exemploSupressao91();
  const docs = (): Documento[] => {
    const i = aplicarReferenciasIncendio(exemploIncendioNT027(), TABELAS);
    const m = aplicarReferenciasMineracao(exemploMineracaoNT028(), TABELAS);
    const v = casoVazio("vazio");
    return [gerarMemoria(d, calcularCaso(d), META), gerarMemoria(v, calcularCaso(v), META), gerarFicha(d, calcularCaso(d), META), gerarClausulas(d, calcularCaso(d), META), gerarMemoriaIncendio(i, calcularIncendio(i), META), gerarMemoriaMineracao(m, calcularMineracao(m), META)];
  };
  it("todo documento termina no Encerramento, em prosa, com versão, data e aviso", () => {
    for (const doc of docs()) {
      const ult = doc.blocos[doc.blocos.length - 1];
      const pen = doc.blocos[doc.blocos.length - 2];
      expect(pen).toEqual({ tipo: "titulo", nivel: 2, texto: "Encerramento" });
      expect(ult?.tipo).toBe("paragrafo");
      const t = ult && "texto" in ult ? ult.texto : "";
      for (const trecho of ["11/12/2026", "versão 1.3.1", "não tem caráter normativo", "Documento de apoio gerado pela Calculadora CAOMA de Dano Ambiental, versão 1.3.1."]) expect(t, trecho).toContain(trecho);
    }
  });
  it("o aviso sai do rodapé e aparece uma vez no Em resumo e uma no Encerramento", () => {
    const t = txt(docs()[0] as Documento);
    expect(t.split("Documento de apoio gerado pela Calculadora CAOMA de Dano Ambiental, versão 1.3.1").length - 1).toBe(2);
  });
  it("A.18 traz a frase da independência das instâncias mesmo sem dedução", () => {
    expect(txt(gerarMemoria(d, calcularCaso(d), META))).toContain("A independência das instâncias separa as sanções e não multiplica a reparação; os critérios de medida são os mesmos em todas as esferas (CF, art. 225, § 3º; NT 026/2026, seção 7.1).");
  });
  it("A.16 nunca fica vazio, e a fonte repetida remete ao quadro em que apareceu", () => {
    const t = txt(gerarMemoria(d, calcularCaso(d), META));
    const depois = t.slice(t.indexOf("A.16."));
    expect(depois).toMatch(/Demais números|Entradas ainda|Nenhuma entrada adicional/);
    expect(t).toMatch(/mesma fonte do Quadro \d+|premissas do Quadro A5 \(ver Quadro \d+\)/);
  });
  it("memória vazia: tabelas de triagem 'nenhuma ainda' e diligência da Promotoria local", () => {
    const v = casoVazio("vazio");
    const t = txt(gerarMemoria(v, calcularCaso(v), META));
    expect(t).toContain("nenhuma ainda: faltam as entradas do item 3");
    expect(t).not.toContain("todos os valores foram informados no caso");
    expect(t).toContain("Medir a área suprimida e verificar se alcança mais de uma comarca");
  });
});

describe("Mineração", () => {
  it("aviso da esfera federal com a atuação do MPTO e a atuação conjunta com o MPF", () => {
    const m = aplicarReferenciasMineracao(exemploMineracaoNT028(), TABELAS);
    expect(txt(gerarMemoriaMineracao(m, calcularMineracao(m), META))).toContain("A comunicação não suspende nem exclui a atuação do MPTO na reparação ambiental; se a lavra atingir outro bem da União, examina-se atuação conjunta com o MPF (NT 028/2026, seção 2.3)");
  });
  it("grande escala ou degradação fora do polígono: linha do Gaema, frente de solos degradados", () => {
    for (const ajustar of [(c: ReturnType<typeof exemploMineracaoNT028>) => (c.atribuicao.grandeEscala = { resposta: "sim", evidencia: "x" }), (c: ReturnType<typeof exemploMineracaoNT028>) => (c.rito.efeitoExterno = { resposta: "sim", evidencia: "x" })]) {
      const c = exemploMineracaoNT028();
      for (const anuencia of ["nao", "sim", "nao_apurado"] as const) {
      c.atribuicao.anuenciaPromotorNatural = { resposta: anuencia, evidencia: "" };
      ajustar(c);
      const a = calcularMineracao(aplicarReferenciasMineracao(c, TABELAS)).atribuicao;
      const g = a.sugestoes.find((x) => x.orgao === "gaema");
      expect(g?.nome).toBe("Gaema, frente de solos degradados");
      expect(`${g?.regra} (${g?.fonte})`).toContain("sem critério automático de área");
      expect(g?.fonte).toBe("Portaria GAEMA nº 001/2026, art. 17, IV");
      }
    }
  });
});
