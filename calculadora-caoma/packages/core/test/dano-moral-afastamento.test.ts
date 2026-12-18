/** 1.5.2, parte B e J3 e J4: afastamento motivado do dano moral coletivo e correção só desde o arbitramento. */
import { describe, expect, it } from "vitest";
import { TABELAS } from "../../params/src/index";
import {
  aplicarPadroesDasNotas,
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  avaliarAfastamento,
  calcularCaso,
  calcularExtrasDesmatamento,
  calcularIncendio,
  calcularMineracao,
  exemploIncendioNT027,
  exemploMineracaoNT028,
  exemploSupressao91,
  FRASE_CORRECAO_DMC,
  gerarFicha,
  gerarMemoria,
  type AfastamentoDmc,
  type Caso,
} from "../src/index";

const META = { dataEmissao: "2026-12-13", versaoAplicativo: "teste" };
const completo = (): AfastamentoDmc => ({
  afastar: true,
  hipotese: "baixo_impacto",
  documento: "Laudo técnico nº 1/2026 (exemplo)",
  semFimEconomico: true,
  foraBiomaDoArt225: true,
  naoSoRecomposicao: true,
  motivacao: "Atividade eventual, sem ganho econômico, comprovada pelo laudo (exemplo).",
});

function caso91(f?: (c: Caso) => void): Caso {
  const c = exemploSupressao91();
  c.conferencia.valorTerra = { valor: 5837, fonte: "VTN hipotético", dataBase: null, tabela: null };
  c.danoMoral.referencia.classes = [{ id: "k", areaHa: 10, regime: "fora", fg: 1, ff: 1 }];
  c.danoMoral.referencia.fv = 1;
  c.danoMoral.referencia.fi = 1;
  f?.(c);
  return aplicarPadroesDasNotas(c, TABELAS);
}
const extras = (c: Caso) => calcularExtrasDesmatamento(c, calcularCaso(c));

describe("J3: afastamento motivado do dano moral coletivo", () => {
  it("sem hipótese, sem documento técnico ou sem uma das três negativas: recusado, com a lista do que falta", () => {
    for (const mudar of [
      (a: AfastamentoDmc) => (a.hipotese = null),
      (a: AfastamentoDmc) => (a.documento = "  "),
      (a: AfastamentoDmc) => (a.semFimEconomico = false),
      (a: AfastamentoDmc) => (a.foraBiomaDoArt225 = false),
      (a: AfastamentoDmc) => (a.naoSoRecomposicao = false),
      (a: AfastamentoDmc) => (a.motivacao = ""),
    ]) {
      const a = completo();
      mudar(a);
      const r = avaliarAfastamento(a, false);
      expect(r.estado).toBe("recusado");
      expect(r.faltas.length).toBeGreaterThan(0);
    }
  });

  it("fim econômico ou bioma do art. 225, § 4º, marcados como não satisfeitos: recusado; no desmatamento a recusa é erro bloqueante", () => {
    const c = caso91((x) => {
      x.danoMoral.afastamento = { ...completo(), semFimEconomico: false };
    });
    expect(extras(c).problemas.some((p) => p.codigo === "dmc.afastamento" && p.nivel === "erro")).toBe(true);
    expect(extras(c).pacote.dmc.origem).not.toBe("afastado");
  });

  it("completo: a parcela sai do total, o desembolso fica só com o proveito e a ficha registra o fundamento", () => {
    const sem = caso91((x) => (x.danoMoral.valorArbitrado = 20000));
    const c = caso91((x) => {
      x.danoMoral.valorArbitrado = 20000;
      x.danoMoral.dataBase = "2026-12-10";
      x.danoMoral.afastamento = completo();
    });
    const p = extras(c).pacote;
    expect(p.dmc.origem).toBe("afastado");
    expect(Math.round(p.dmc.valor?.valor ?? NaN)).toBe(0);
    expect(extras(sem).pacote.dmc.origem).toBe("arbitrado");
    expect(Math.round(p.desembolso?.valor ?? NaN)).toBe(Math.round(extras(sem).pacote.desembolso!.valor - 20000));
    const parcela = extras(c).parcelas.find((x) => x.id === "dano_moral")!;
    expect(parcela.estado).toBe("nao_aplicavel");
    expect(parcela.motivo).toContain("Afastada com decisão motivada");
    const ficha = JSON.stringify(gerarFicha(c, calcularCaso(c), META).blocos);
    expect(ficha).toContain("afastado motivadamente");
    expect(ficha).toContain("Lei nº 12.651/2012, art. 3º, X");
    // a memória registra só que foi afastada e o fundamento (a referência fica na ficha)
    const memoria = JSON.stringify(gerarMemoria(c, calcularCaso(c), META).blocos);
    expect(memoria).not.toContain("Referência de arbitramento");
  });

  it("faixa 3: afastamento indisponível", () => {
    const c = caso91((x) => {
      x.rito.reincidencia = { resposta: "sim", evidencia: "alerta anterior" };
      x.danoMoral.afastamento = completo();
    });
    expect(extras(c).rito.faixaMinima).toBe(3);
    expect(extras(c).pacote.dmc.origem).not.toBe("afastado");
    expect(avaliarAfastamento(completo(), true).estado).toBe("recusado");
  });

  it("a hipótese de menor lesividade cita o Decreto nº 6.514/2008, art. 5º, § 1º", () => {
    const a = { ...completo(), hipotese: "menor_lesividade" as const };
    expect(avaliarAfastamento(a, false).fundamento).toContain("Decreto nº 6.514/2008, art. 5º, § 1º");
  });

  it("incêndio e mineração: só o afastamento com prova técnica; completo, a parcela fica não aplicável", () => {
    const i = exemploIncendioNT027();
    i.danoMoral.valorArbitrado = 5000;
    i.danoMoral.dataBase = "2026-12-10";
    i.danoMoral.afastamento = { ...completo(), afastar: true };
    const ri = calcularIncendio(aplicarReferenciasIncendio(i, TABELAS));
    expect(ri.parcelas.find((x) => x.id === "dano_moral")?.estado).toBe("nao_aplicavel");
    i.danoMoral.afastamento.semFimEconomico = false;
    const rj = calcularIncendio(aplicarReferenciasIncendio(i, TABELAS));
    expect(rj.parcelas.find((x) => x.id === "dano_moral")?.estado).not.toBe("nao_aplicavel");
    expect(rj.problemas.some((p) => p.codigo === "dm.afastamento")).toBe(true);
    const m = exemploMineracaoNT028();
    m.danoMoral.valorArbitrado = 5000;
    m.danoMoral.afastamento = completo();
    const rm = calcularMineracao(aplicarReferenciasMineracao(m, TABELAS));
    expect(rm.parcelas.find((x) => x.id === "dano_moral")?.estado).toBe("nao_aplicavel");
  });
});

describe("J4: o dano moral coletivo não recebe correção nem juros desde o evento", () => {
  it("a atualização incide só sobre o clima em dinheiro e o proveito; a memória e a ficha trazem a frase da Súmula 362", () => {
    const c = caso91((x) => {
      x.marcos.t0 = "2020-03-15";
      x.danoMoral.valorArbitrado = 20000;
      x.danoMoral.dataBase = "2026-12-10";
    });
    const calc = calcularCaso(c);
    for (const cen of calc.cenarios!.lista) {
      const base = cen.atualizacao?.base.valor ?? 0;
      expect(Math.round(base)).toBe(Math.round(cen.saldoClimaReais.valor + (calc.proveito?.valor ?? 0)));
      expect(cen.atualizacao?.linhas.map((l) => l.parcela).join("|") ?? "").not.toMatch(/moral/i);
    }
    expect(JSON.stringify(gerarMemoria(c, calc, META).blocos)).toContain(FRASE_CORRECAO_DMC);
    expect(JSON.stringify(gerarFicha(c, calc, META).blocos)).toContain(FRASE_CORRECAO_DMC);
  });
});
