/**
 * Restauração ativa (versão 1.3.0): NT 026/2026, seção 5.4; NT 027/2026 e NT 028/2026, seção 3.2.
 * O investimento cumpre em espécie a recuperação, a compensação em área receptora adicional e, por medição
 * nos marcos, o clima; nunca reduz a medida do dano.
 */
import { describe, expect, it } from "vitest";
import { TABELAS } from "../../params/src/index";
import {
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  calcularCaso,
  calcularIncendio,
  calcularMineracao,
  exemploIncendioNT027,
  exemploMineracaoNT028,
  exemploSupressao91,
  gerarMemoria,
  gerarMemoriaIncendio,
  gerarMemoriaMineracao,
  importarQualquer,
  type RestauracaoAtiva,
} from "../src/index";

const META = { dataEmissao: "2026-12-11", versaoAplicativo: "teste" };
const calcI = (c: ReturnType<typeof exemploIncendioNT027>) => calcularIncendio(aplicarReferenciasIncendio(c, TABELAS));
const calcM = (c: ReturnType<typeof exemploMineracaoNT028>) => calcularMineracao(aplicarReferenciasMineracao(c, TABELAS));
const valores = (parcelas: { id: string; valor: { valor: number } | null }[]) => parcelas.map((p) => [p.id, p.valor?.valor ?? null]);

function ativa(extra: Partial<RestauracaoAtiva> = {}): RestauracaoAtiva {
  return {
    tecnica: "plantio",
    areaLesadaHa: null,
    areaReceptoraHa: null,
    custoComprovado: { valor: 50000, fonte: "notas fiscais (exemplo)", dataBase: "2026-09-30", tabela: null },
    diagnosticoReceptora: "pastagem sem regenerantes (exemplo)",
    receptoraPedeIntervencao: { resposta: "sim", evidencia: "parecer (exemplo)" },
    marcos: "3, 5 e 10 anos (exemplo)",
    ganhoRelativo: null,
    parecerGanho: "",
    ...extra,
  };
}

describe("Restauração ativa: nunca reduz a medida do dano", () => {
  it("sem restauração informada, nada é registrado", () => {
    expect(calcI(exemploIncendioNT027()).restauracao.quitacao).toEqual([]);
    expect(calcM(exemploMineracaoNT028()).restauracao.quitacao).toEqual([]);
    expect(calcularCaso(exemploSupressao91()).restauracao.quitacao).toEqual([]);
  });
  it("incêndio: as parcelas não mudam com a restauração ativa", () => {
    const base = calcI(exemploIncendioNT027());
    const c = exemploIncendioNT027();
    c.restauracaoAtiva = ativa({ areaLesadaHa: 100, areaReceptoraHa: 50 });
    expect(valores(calcI(c).parcelas)).toEqual(valores(base.parcelas));
  });
  it("mineração: as parcelas não mudam com a restauração ativa", () => {
    const base = calcM(exemploMineracaoNT028());
    const c = exemploMineracaoNT028();
    c.restauracaoAtiva = ativa({ areaLesadaHa: 2, areaReceptoraHa: 3 });
    expect(valores(calcM(c).parcelas)).toEqual(valores(base.parcelas));
  });
  it("desmatamento: a compensação exigida e o custo não mudam com a restauração ativa", () => {
    const base = calcularCaso(exemploSupressao91());
    const c = exemploSupressao91();
    c.restauracaoAtiva = ativa({ areaLesadaHa: 10, areaReceptoraHa: 6 });
    const r = calcularCaso(c);
    expect(r.compensacao?.areaExigida.valor).toBe(base.compensacao?.areaExigida.valor);
    expect(r.compensacao?.custoProjeto?.valor).toBe(base.compensacao?.custoProjeto?.valor);
    expect(r.problemas.map((p) => p.codigo)).toContain("restauracao.naoAbate");
  });
});

describe("Restauração ativa: o que cumpre em espécie, na ordem da nota", () => {
  it("desmatamento 9.1: 10 ha restaurados na área atingida quitam a recuperação; a compensação vem depois, e o clima por medição", () => {
    const c = exemploSupressao91();
    c.restauracaoAtiva = ativa({ areaLesadaHa: 10 });
    const q = calcularCaso(c).restauracao.quitacao;
    expect(q.map((x) => x.parcela)).toEqual(["Recuperação da área atingida", "Compensação (área receptora adicional)", "Dano climático"]);
    expect(q[0]!.situacao).toBe("quitado em espécie");
    expect(q[1]!.situacao).toBe("não alcançada");
    expect(q[2]!.situacao).toBe("a verificar nos marcos");
  });
  it("área receptora menor que a exigida: compensação quitada em parte, com o que falta", () => {
    const c = exemploSupressao91();
    const exigida = calcularCaso(c).compensacao!.areaExigida.valor;
    c.restauracaoAtiva = ativa({ areaReceptoraHa: exigida / 2 });
    const q = calcularCaso(c).restauracao.quitacao[1]!;
    expect(q.situacao).toBe("quitado em parte");
    expect(q.detalhe).toContain("faltam");
  });
  it("incêndio: o clima só pelo ganho de CO₂ adicional à rebrota", () => {
    const c = exemploIncendioNT027();
    c.restauracaoAtiva = ativa({ areaReceptoraHa: 1 });
    expect(calcI(c).restauracao.quitacao[2]!.detalhe).toContain("CO₂ adicional à rebrota");
  });
});

describe("1.3.1: campos obrigatórios da restauração ativa", () => {
  it("sem técnica, custo comprovado com fonte e data-base ou marcos, fica pendente de prova", () => {
    for (const falta of [{ tecnica: null }, { marcos: "" }, { custoComprovado: { valor: 50000, fonte: "", dataBase: "2026-09-30", tabela: null } }, { custoComprovado: { valor: 50000, fonte: "nota", dataBase: null, tabela: null } }] as Partial<RestauracaoAtiva>[]) {
      const c = exemploSupressao91();
      c.restauracaoAtiva = ativa({ areaLesadaHa: 10, ...falta });
      const r = calcularCaso(c);
      expect(r.restauracao.quitacao[0]!.situacao, JSON.stringify(falta)).toBe("pendente de prova");
      expect(r.problemas.map((p) => p.codigo)).toContain("restauracao.obrigatorios");
    }
  });
  it("área receptora sem diagnóstico: compensação pendente de prova", () => {
    const c = exemploSupressao91();
    c.restauracaoAtiva = ativa({ areaReceptoraHa: 1, diagnosticoReceptora: "" });
    expect(calcularCaso(c).restauracao.quitacao[1]!.situacao).toBe("pendente de prova");
  });
  it("com todos os campos: quitado em espécie", () => {
    const c = exemploSupressao91();
    c.restauracaoAtiva = ativa({ areaLesadaHa: 10 });
    expect(calcularCaso(c).restauracao.quitacao[0]!.situacao).toBe("quitado em espécie");
  });
});

describe("Restauração ativa: ganho maior só com parecer", () => {
  it("ganho sem parecer: avisa e a área exigida não muda", () => {
    const c = exemploSupressao91();
    const exigida = calcularCaso(c).compensacao!.areaExigida.valor;
    c.restauracaoAtiva = ativa({ areaReceptoraHa: exigida / 1.25, ganhoRelativo: 1.25 });
    const r = calcularCaso(c);
    expect(r.problemas.map((p) => p.codigo)).toContain("restauracao.parecer");
    expect(r.restauracao.fatorGanho).toBe(1);
    expect(r.restauracao.quitacao[1]!.situacao).toBe("quitado em parte");
  });
  it("ganho de 25% demonstrado em parecer: a área de projeto exigida diminui na proporção (÷ 1,25)", () => {
    const c = exemploSupressao91();
    const exigida = calcularCaso(c).compensacao!.areaExigida.valor;
    c.restauracaoAtiva = ativa({ areaReceptoraHa: exigida / 1.25, ganhoRelativo: 1.25, parecerGanho: "parecer técnico (exemplo)" });
    const r = calcularCaso(c);
    expect(r.restauracao.fatorGanho).toBe(1.25);
    expect(r.restauracao.quitacao[1]!.situacao).toBe("quitado em espécie");
    expect(r.compensacao!.areaExigida.valor).toBe(exigida);
  });
  it("área receptora sem necessidade de intervenção ativa e sem parecer: plantio não aumenta o crédito", () => {
    const c = exemploSupressao91();
    c.restauracaoAtiva = ativa({ areaReceptoraHa: 1, receptoraPedeIntervencao: { resposta: "nao", evidencia: "regeneração suficiente (exemplo)" } });
    expect(calcularCaso(c).problemas.map((p) => p.codigo)).toContain("restauracao.semCredito");
  });
  it("diagnóstico pede intervenção ativa e a compensação está orçada pela condução: avisa", () => {
    const c = exemploMineracaoNT028();
    c.compensacao.tecnica = "conducao";
    c.restauracaoAtiva = ativa({ areaReceptoraHa: 1 });
    expect(calcM(c).problemas.map((p) => p.codigo)).toContain("restauracao.orcamento");
  });
});

describe("Restauração ativa na memória e em arquivos antigos", () => {
  it("as três memórias mostram o bloco e dizem quitado em espécie", () => {
    const d = exemploSupressao91();
    d.restauracaoAtiva = ativa({ areaLesadaHa: 10 });
    const i = exemploIncendioNT027();
    i.restauracaoAtiva = ativa({ areaLesadaHa: 1 });
    const m = exemploMineracaoNT028();
    m.restauracaoAtiva = ativa({ areaLesadaHa: 1 });
    const textos = [
      JSON.stringify(gerarMemoria(d, calcularCaso(d), META).blocos),
      JSON.stringify(gerarMemoriaIncendio(aplicarReferenciasIncendio(i, TABELAS), calcI(i), META).blocos),
      JSON.stringify(gerarMemoriaMineracao(aplicarReferenciasMineracao(m, TABELAS), calcM(m), META).blocos),
    ];
    for (const t of textos) {
      expect(t).toContain("Restauração ativa (plantio, semeadura, enriquecimento)");
      expect(t).toContain("quitado em espécie");
      expect(t).toContain("nunca como abatido do dano");
    }
  });
  it("sem restauração informada, a memória não traz o bloco", () => {
    expect(JSON.stringify(gerarMemoria(exemploSupressao91(), calcularCaso(exemploSupressao91()), META).blocos)).not.toContain("Restauração ativa (plantio");
  });
  it("arquivo sem o bloco é aberto com o bloco vazio", () => {
    for (const ex of [exemploSupressao91(), exemploIncendioNT027(), exemploMineracaoNT028()]) {
      const bruto = JSON.parse(JSON.stringify(ex)) as Record<string, unknown>;
      delete bruto.restauracaoAtiva;
      const r = importarQualquer(bruto);
      expect((r.caso as { restauracaoAtiva: RestauracaoAtiva }).restauracaoAtiva.tecnica).toBeNull();
      expect((r.caso as { restauracaoAtiva: RestauracaoAtiva }).restauracaoAtiva.areaLesadaHa).toBeNull();
    }
  });
});
