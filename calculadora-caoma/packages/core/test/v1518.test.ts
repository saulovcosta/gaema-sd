/**
 * Versão 1.5.18: a calculadora acompanha as NT 026, 027 e 028/2026 revistas em 22/12/2026. Proveito da mineração pela
 * receita da venda; Fi acima de 1 na faixa 3; fator do Quadro A5 levado do isolamento ao acordo; unidade de conservação
 * com três respostas; página de rosto do incêndio sem nexo.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TABELAS } from "@caoma/params";
import * as k from "../src/index";
import { fatorComDesconto } from "../src/formulas";
import { casoExpresso, T as T0 } from "./apoio-coerencia";

const T = { ...T0, series: { ...T0.series, hoje: "2026-12-22" } };
const META = { dataEmissao: "2026-12-22", versaoAplicativo: "1.5.18" };
const CASOS = JSON.parse(readFileSync(new URL("./bateria/casos.json", import.meta.url), "utf8").replace(/^\uFEFF/, "")) as Record<string, { caso: Record<string, unknown> }>;
const texto = (d: k.Documento): string => d.blocos.flatMap((b) => (b.tipo === "lista" ? b.itens : b.tipo === "tabela" ? [b.legenda, ...b.linhas.map((l) => l.join(" | "))] : [b.texto])).join("\n");
const r0 = (v: number | null | undefined): number => Math.round(v ?? NaN);

/** Exemplo da seção 9.1 da NT 026, na faixa 1, com a referência do dano moral coletivo de R$ 8.756. */
function caso91(f?: (c: k.Caso) => void): k.Caso {
  const c = k.exemploSupressao91();
  c.conferencia.valorTerra = { valor: 5837, fonte: "NT 026/2026, seção 7.2", dataBase: null, tabela: null };
  c.rito.areaAppHa = 0;
  c.rito.areaReservaLegalHa = 0;
  c.rito.areaSemAutorizacaoHa = 10;
  c.rito.potencialRegeneracao = { resposta: "sim", evidencia: "exemplo 9.1" };
  c.pacote.usoAtual = "pastagem";
  c.pacote.isolamento = { data: null, naoIsolada: true, prova: "", inicioRecuperacao: { resposta: "nao_apurado", evidencia: "" } };
  c.danoMoral.referencia.classes = [{ id: "k", areaHa: 10, regime: "fora", fg: 1, ff: 1 }];
  c.danoMoral.referencia.fv = 1;
  c.danoMoral.referencia.fi = 1;
  f?.(c);
  return k.aplicarPadroesDasNotas(c, TABELAS);
}
const desmatamento = (c: k.Caso) => {
  const calc = k.calcularCaso(c, { precoMinimoUSD: k.precoMinimoDaTabela(TABELAS) });
  return { calc, ex: k.calcularExtrasDesmatamento(c, calc) };
};

describe("Teste 1: exemplos das três notas", () => {
  it("NT 026, seção 9.1: 5,0 ha, R$ 9.500 por condução e R$ 95.000 por plantio", () => {
    const { ex } = desmatamento(caso91());
    expect(ex.pacote.compensacaoHa?.valor).toBeCloseTo(5, 9);
    expect(r0(ex.pacote.compensacaoReais?.valor)).toBe(9500);
    expect(r0((ex.pacote.compensacaoHa?.valor ?? NaN) * 19000)).toBe(95000);
    expect(ex.pacote.levado).toBeNull();
  });
  it("NT 027, seção 6: 0,388 ha, R$ 736, R$ 6.865 e R$ 7.601", () => {
    const r = k.calcularIncendio(k.aplicarReferenciasIncendio(k.exemploIncendioNT027(), T));
    expect(r.compensacao!.areaTotal.valor).toBeCloseTo(0.388, 3);
    expect(r0(r.compensacao!.custo!.valor)).toBe(736);
    expect(r0(r.clima!.valorIntegral.valor)).toBe(6865);
    expect(r0(r.cenarios[0]!.esforco.valor)).toBe(7601);
  });
  it("NT 028, seção 6: 1,465 ha, R$ 2.780, R$ 28.376, R$ 8.074 e R$ 70.854; com o proveito provado, R$ 120.000", () => {
    const r = k.calcularMineracao(k.aplicarReferenciasMineracao(k.exemploMineracaoNT028(), T));
    expect(r.compensacao!.areaTotal.valor).toBeCloseTo(1.465, 3);
    expect(r0(r.compensacao!.custo!.valor)).toBe(2780);
    expect(r0(r.clima!.valorIntegral.valor)).toBe(8074);
    expect(r0(r.cenarios[0]!.esforco.valor)).toBe(70854);
    const plantio = k.exemploMineracaoNT028();
    plantio.compensacao.tecnica = "plantio";
    plantio.compensacao.formacao = "savanica";
    expect(Math.abs((k.calcularMineracao(k.aplicarReferenciasMineracao(plantio, T)).compensacao!.custo!.valor ?? NaN) - 28376)).toBeLessThanOrEqual(1);
    const p = k.calcularMineracao(k.aplicarReferenciasMineracao(k.exemploMineracaoComProveito(), T));
    const bruto = p.parcelas.find((x) => x.id === "proveito")!.valor!;
    expect(bruto.valor).toBe(30000 * 4);
    expect(k.exemploMineracaoComProveito().proveito.precoPorM3.fonte).toContain("preço hipotético");
  });
});

describe("Teste 2: isolamento anterior ao acordo (NT 026, seção 4, e nota do Quadro A5)", () => {
  // Evento em 10/12/2023 e isolamento um ano depois, com início da recuperação comprovado. Recuperação pactuada em 15 anos.
  const com = (acordo: string, f?: (c: k.Caso) => void) =>
    desmatamento(
      caso91((c) => {
        c.marcos.t1 = acordo;
        c.pacote.isolamento = { data: "2024-12-10", naoIsolada: false, prova: "imagem datada (hipotética)", inicioRecuperacao: { resposta: "sim", evidencia: "regenerantes em vistoria (hipotética)" } };
        f?.(c);
      }),
    );
  const premissas = { d: 1, r: 0.1, g: 0.9, tp: 15, espera: 0, permanente: true };
  const noIsolamento = fatorComDesconto({ ...premissas, td: 1, tR: 15 }).total;

  it("a conta do quadro dá 0,417 na linha de 1 ano; levada dois anos, 0,442; quatro anos, 0,469", () => {
    expect(noIsolamento.toFixed(3)).toBe("0.417");
    expect((noIsolamento * 1.03 ** 2).toFixed(3)).toBe("0.442");
    expect((noIsolamento * 1.03 ** 4).toFixed(3)).toBe("0.469");
  });
  it.each([
    ["2024-12-10", 0, "0.417"],
    ["2026-12-10", 2, "0.442"],
    ["2028-12-10", 4, "0.469"],
  ])("acordo em %s (%i anos depois do isolamento): a memória confere com %s, na data do acordo", (acordo, n, esperado) => {
    const { calc, ex } = com(acordo);
    const conta = calc.compensacao!.desconto.fatorTotal.valor;
    expect(conta.toFixed(3)).toBe(esperado);
    expect(conta).toBeCloseTo(noIsolamento * 1.03 ** n, 9);
    // O pacote usa o fator do quadro publicado, com duas casas, e o leva à data do acordo.
    expect(ex.pacote.fatorA5?.valor).toBe(0.42);
    expect(ex.pacote.fator?.valor).toBeCloseTo(0.42 * 1.03 ** n, 9);
    expect(ex.pacote.compensacaoHa?.valor).toBeCloseTo(10 * 0.42 * 1.03 ** n, 9);
    expect(calc.compensacao!.areaExigida.valor).toBeCloseTo(10 * 0.42 * 1.03 ** n, 9);
    expect(calc.compensacao!.desconto.areaTotal.observacao).toContain("data-base na data do acordo");
  });
  it("com o isolamento na data do acordo, o fator é o do Quadro A5, sem linha a mais", () => {
    const { ex, calc } = com("2024-12-10");
    expect(ex.pacote.levado).toBeNull();
    expect(ex.pacote.fator?.valor).toBe(0.42);
    expect(texto(k.gerarMemoria(caso91((c) => void (c.marcos.t1 = "2024-12-10")), calc, META))).not.toContain("a perda foi levada até essa data");
  });
  it("a memória traz a linha própria, e o saldo garantido recebe o mesmo multiplicador", () => {
    const c = caso91((x) => {
      x.pacote.isolamento = { data: "2024-12-10", naoIsolada: false, prova: "imagem datada (hipotética)", inicioRecuperacao: { resposta: "sim", evidencia: "regenerantes em vistoria (hipotética)" } };
    });
    const { calc, ex } = desmatamento(c);
    const pk = ex.pacote;
    expect(pk.levado?.anos).toBeCloseTo(2, 9);
    expect(pk.levado?.frase).toBe("O projeto começa no acordo, 2 anos depois do isolamento; a perda foi levada até essa data.");
    expect(pk.levado?.conta).toBe("0,42 × 1,03^2 = 0,42 × 1,0609 = 0,446");
    expect(pk.saldoGarantido?.minimoHa.valor).toBeCloseTo(10 * 0.34 * 1.0609, 9);
    expect(pk.saldoGarantido?.saldoHa.valor).toBeCloseTo(10 * (0.42 - 0.34) * 1.0609, 9);
    expect(pk.saldoGarantido?.lentaHa.valor).toBeCloseTo(10 * (0.54 - 0.34) * 1.0609, 9);
    const m = texto(k.gerarMemoria(c, calc, META));
    expect(m).toContain("O projeto começa no acordo, 2 anos depois do isolamento; a perda foi levada até essa data.");
    expect(m).toContain("0,42 × 1,03^2 = 0,42 × 1,0609 = 0,446");
    expect(m).toContain("Fator da conta: 0,442; fator do quadro, levado à data do acordo: 0,446");
    expect(m).not.toContain("capitalizada até o isolamento");
    const f = texto(k.gerarFicha(c, calc, META, { sensibilidade: true }));
    expect(f).toContain("O Quadro A12 mostra os fatores do Quadro A5 com o acordo na data do isolamento.");
  });
  it("sem isolamento provado, nada muda: 5,0 ha pela linha do acordo", () => {
    for (const inicio of ["nao", "nao_apurado"] as const) {
      const { ex } = com("2026-12-10", (c) => void (c.pacote.isolamento.inicioRecuperacao = { resposta: inicio, evidencia: inicio === "nao" ? "vistoria (hipotética)" : "" }));
      expect(ex.pacote.levado).toBeNull();
      expect(ex.pacote.compensacaoHa?.valor).toBeCloseTo(5, 9);
    }
  });
  it("sem proteção permanente, a conta simples não pondera o tempo, e o fator segue o do quadro", () => {
    const { ex } = com("2026-12-10", (c) => void (c.compensacao.permanencia = "trinta_anos"));
    expect(ex.pacote.levado).toBeNull();
    expect(ex.pacote.fator?.valor).toBe(0.57);
  });
  it("modo completo, fora do pacote: a perda passada, a futura e o resíduo chegam à data do acordo com o mesmo resultado", () => {
    for (const [acordo, n] of [["2026-12-10", 2], ["2028-12-10", 4], ["2030-12-10", 6]] as const) {
      // Faixa 2, sem pré-precificação: vale a contabilidade detalhada, com o início comprovado informado pelo técnico.
      const c = caso91((x) => {
        x.modo = "completo";
        x.marcos.t1 = acordo;
        x.pacote.usoAtual = "lavoura";
        x.pacote.prePrecificar = false;
        x.perda.prazoRecuperacaoAnos = 15;
        x.perda.inicioAntecipado = { data: "2024-12-10", deficitNoAcordo: 1 - (0.9 * n) / 15, prova: "vistoria (hipotética)" };
      });
      const calc = k.calcularCaso(k.carregarQuadroA5(c, TABELAS), { precoMinimoUSD: k.precoMinimoDaTabela(TABELAS) });
      expect(calc.problemas.filter((p) => p.nivel === "erro").map((p) => p.codigo)).toEqual([]);
      expect(k.calcularExtrasDesmatamento(c, calc).pacote.tabelado).toBe(false);
      expect(calc.compensacao!.desconto.fatorTotal.valor).toBeCloseTo(noIsolamento * 1.03 ** n, 9);
    }
  });
  it("paga em dinheiro, a compensação não conta duas vezes os anos entre o isolamento e o acordo", () => {
    const { calc } = com("2026-12-10", (c) => void (c.compensacao.forma = "dinheiro"));
    const V = calc.compensacao!.custoProjeto!.valor;
    expect(V).toBeCloseTo(10 * 0.42 * 1.0609 * 1900, 6);
    const cen = calc.cenarios!.lista[0]!;
    const pp = cen.atualizacao!.linhas.find((l) => l.parcela === k.PARCELA_PERDA_PASSADA)!;
    // O denominador da fração é a mesma perda da conta, na data do acordo: (passada + futura + resíduo) ÷ 24,59 = 0,442.
    expect(pp.fracao!.den / 10 / 24.59).toBeCloseTo(noIsolamento * 1.0609, 3);
    // Perda passada sem capitalização: 1 ano com perda integral e 2 anos na queda de 100% para 88%.
    expect(pp.fracao!.num / 10).toBeCloseTo(1 + 2 * (1 + 0.88) / 2, 6);
    // A ponderação de 3% da perda passada, que os juros substituem, sai uma vez só e cobre os três anos até o acordo.
    const capitalizada = 1.03 ** 2.5 + ((1 + 0.94) / 2) * 1.03 ** 1.5 + ((0.94 + 0.88) / 2) * 1.03 ** 0.5;
    expect(pp.ponderacaoRetirada! / V).toBeCloseTo((capitalizada - pp.fracao!.num / 10) / (pp.fracao!.den / 10), 6);
    expect(pp.valor + pp.ponderacaoRetirada!).toBeLessThan(V);
  });
});

describe("Teste 3: Fi na faixa 3 (NT 026, seção 5.9)", () => {
  const ref = (fi: number, faixa3: boolean, f?: (c: k.Caso) => void) => {
    const c = caso91((x) => {
      x.danoMoral.referencia.fi = fi;
      if (faixa3) x.rito.reincidencia = { resposta: "sim", evidencia: "procedimento anterior (hipotético)" };
      f?.(x);
    });
    const { ex, calc } = desmatamento(c);
    return { c, calc, ex, valor: ex.pacote.dmc.valor!.valor };
  };
  it("referência de R$ 8.756 com Fi 1, fora e dentro da faixa 3", () => {
    expect(r0(ref(1, false).valor)).toBe(8756);
    expect(r0(ref(1, true).valor)).toBe(8756);
  });
  it("faixa 3 com Fi 1,25: R$ 10.945", () => {
    const x = ref(1.25, true);
    expect(x.ex.rito.faixaMinima).toBe(3);
    expect(Math.abs(x.valor - 10945)).toBeLessThanOrEqual(1);
    expect(x.valor).toBeCloseTo(10 * 5837 * 0.15 * 1.25, 6);
  });
  it("faixa 3 com Fi 0,85: R$ 8.756, e a memória diz que foi usado 1 e por quê", () => {
    const x = ref(0.85, true);
    expect(r0(x.valor)).toBe(8756);
    const entrada = x.ex.pacote.dmc.valor!.entradas.find((e) => e.nome === "Fi")!;
    expect(entrada.valor).toBe("1");
    expect(entrada.fonte).toBe(`Fi informado de 0,85. ${k.TEXTO_FI_FAIXA3}`);
    const f = texto(k.gerarFicha(x.c, x.calc, META, { sensibilidade: true }));
    expect(f).toContain(`0,85, informada. ${k.TEXTO_FI_FAIXA3}`);
    expect(f).toContain("O Fi acima de 1 se aplica, para que o caso mais grave não tenha referência menor");
  });
  it("na faixa 3, os descontos de conduta e a redução motivada continuam fora", () => {
    const x = ref(1.25, true, (c) => void (c.danoMoral.referencia.conduta = { adesaoVoluntaria: true, isolamento60dias: true, carRetificado: true, compensacaoPrimeiroAno: true }));
    expect(Math.abs(x.valor - 10945)).toBeLessThanOrEqual(1);
  });
  it("fora da faixa 3, o Fi informado vale como antes: R$ 5.582 com 0,85 e os quatro componentes de conduta", () => {
    const x = ref(0.85, false, (c) => void (c.danoMoral.referencia.conduta = { adesaoVoluntaria: true, isolamento60dias: true, carRetificado: true, compensacaoPrimeiroAno: true }));
    expect(r0(x.valor)).toBe(5582);
  });
  it("Fi fora de 0,85 a 1,25 é erro em qualquer faixa", () => {
    expect(ref(1.4, true).ex.problemas.some((p) => p.codigo === "dmc.fi" && p.nivel === "erro")).toBe(true);
  });
});

describe("Teste 4: proveito da mineração pela receita da venda (NT 028, seção 3.7; REsp 1.923.855/SC)", () => {
  const antigo = (): Record<string, unknown> => {
    const c = JSON.parse(JSON.stringify(k.exemploMineracaoComProveito())) as Record<string, any>;
    c.schemaVersion = 13;
    c.proveito.medida = "lucro_venda";
    c.proveito.precoPorM3 = { valor: 10, fonte: "notas fiscais (hipotéticas)", dataBase: "2026-09-30", tabela: null };
    c.proveito.custoPorM3 = { valor: 6, fonte: "planilha de custos (hipotética)", dataBase: "2026-09-30", tabela: null };
    return { aplicativo: "calculadora-caoma-dano-ambiental", schemaVersion: 13, caso: c };
  };
  it("30.000 m³ a R$ 10,00, com custo antigo de R$ 6,00: R$ 300.000, com o aviso ao abrir", () => {
    const r = k.importarQualquer(JSON.stringify(antigo()));
    const c = r.caso as k.CasoMineracao;
    expect(r.versaoOrigem).toBe(13);
    expect(c.schemaVersion).toBe(14);
    expect(c.proveito.medida).toBe("receita_venda");
    expect("custoPorM3" in c.proveito).toBe(false);
    expect(r.avisos).toContain("Este caso descontava custos. A NT 028 não admite mais o desconto; o proveito foi recalculado.");
    expect(k.AVISOS_DE_MUDANCA_DE_VALOR).toContain(k.AVISO_CUSTO_DA_LAVRA);
    expect(r.avisos.join(" ")).not.toContain("Campo desconhecido");
    const calc = k.calcularMineracao(k.aplicarReferenciasMineracao(c, T));
    const p = calc.parcelas.find((x) => x.id === "proveito")!.valor!;
    expect(p.valor).toBe(300000);
    const m = texto(k.gerarMemoriaMineracao(k.aplicarReferenciasMineracao(c, T), calc, META));
    expect(m).toContain("Proveito: receita da venda do minério");
    expect(m).toContain("30.000 m³ × R$ 10,00 = R$ 300.000");
    expect(m).toContain("NT 028/2026, seção 3.7; REsp 1.923.855/SC");
    expect(m).not.toMatch(/lucro com a venda|custo operacional|preço − custo/i);
    expect(m).not.toContain("NT 026");
  });
  it("sem custo no arquivo antigo, ou com custo zero, o caso abre sem o aviso", () => {
    for (const custo of [null, 0]) {
      const a = antigo() as { caso: { proveito: { custoPorM3: { valor: number | null } } } };
      a.caso.proveito.custoPorM3.valor = custo;
      expect(k.importarQualquer(JSON.stringify(a)).avisos).not.toContain(k.AVISO_CUSTO_DA_LAVRA);
    }
  });
  it("o abatimento do que a União já recuperou continua, e a alternativa dos custos evitados não se soma", () => {
    const c = k.exemploMineracaoComProveito();
    c.proveito.pagamentosFederais = [{ ...k.pagamentoVazio("p"), tipo: "restituicao", objeto: "cascalho do período", valor: 20000, documento: "guia (hipotética)", identidadeReconhecida: true, decisao: "decisão (hipotética)" }];
    expect(k.calcularMineracao(k.aplicarReferenciasMineracao(c, T)).parcelas.find((x) => x.id === "proveito")!.valor!.valor).toBe(120000 - 20000);
    const e = k.exemploMineracaoComProveito();
    e.proveito.medida = "custos_evitados";
    e.proveito.custosEvitados = { valor: 15000, fonte: "orçamento do licenciamento (hipotético)", dataBase: "2026-09-30", tabela: null };
    expect(k.calcularMineracao(k.aplicarReferenciasMineracao(e, T)).parcelas.find((x) => x.id === "proveito")!.valor!.valor).toBe(15000);
  });
  it("os 14 casos da bateria com custo abrem com o aviso; M02, com custo zero, sem ele", () => {
    const comAviso = Object.keys(CASOS).filter((id) => id.startsWith("M") && k.importarQualquer(JSON.stringify(CASOS[id])).avisos.includes(k.AVISO_CUSTO_DA_LAVRA));
    expect(comAviso).toEqual(["M03", "M04", "M05", "M06", "M07", "M08", "M09", "M10", "M11", "M12", "M13", "M14", "M15", "M16"]);
  });
});

describe("Teste 5: unidade de conservação com três respostas (NT 026, seção 5.1; NT 027, seção 5)", () => {
  const uc = (r: k.RespostaUc) => k.gravarUnidadeConservacao(r, "sobreposição com os limites (hipotética)");
  it("a pergunta única lê e grava as duas circunstâncias", () => {
    for (const r of ["nao", "uso_sustentavel", "protecao_integral", "nao_apurado"] as const) {
      const x = uc(r);
      expect(k.lerUnidadeConservacao(x.integral, x.sustentavel)).toBe(r);
    }
    expect(k.OPCOES_UNIDADE_CONSERVACAO.map((o) => o.rotulo)).toEqual(["Não", "Sim, de uso sustentável (faixa 2)", "Sim, de proteção integral (faixa 3)", "Não apurado"]);
  });
  it.each([
    ["nao", 1, true],
    ["uso_sustentavel", 2, true],
    ["protecao_integral", 3, true],
  ] as const)("desmatamento, resposta %s: faixa %i", (r, faixa, definitiva) => {
    const c = caso91((x) => {
      const g = uc(r);
      x.rito.ucProtecaoIntegral = g.integral;
      x.rito.ucUsoSustentavel = g.sustentavel;
    });
    const rito = k.ritoDesmatamento(c);
    expect(rito.faixa).toBe(faixa);
    expect(rito.definitiva).toBe(definitiva);
  });
  it.each([
    ["nao", 1],
    ["uso_sustentavel", 2],
    ["protecao_integral", 3],
  ] as const)("incêndio, resposta %s: faixa %i", (r, faixa) => {
    const c = k.exemploIncendioNT027();
    const g = uc(r);
    c.rito.ucProtecaoIntegral = g.integral;
    c.rito.ucUsoSustentavel = g.sustentavel;
    const calc = k.calcularIncendio(k.aplicarReferenciasIncendio(c, T));
    expect(calc.rito.faixa).toBe(faixa);
    expect(calc.rito.definitiva).toBe(true);
  });
  it("caso novo sem resposta: não apurado nunca vale não, e a faixa fica na mais exigente possível", () => {
    const c = caso91((x) => {
      const g = uc("nao_apurado");
      x.rito.ucProtecaoIntegral = g.integral;
      x.rito.ucUsoSustentavel = g.sustentavel;
    });
    const rito = k.ritoDesmatamento(c);
    expect(rito.faixa).toBe(3);
    expect(rito.faixaMinima).toBe(1);
  });
  it("desmatamento salvo antes, com 'não' para a proteção integral: pendente só da confirmação, sem perder os valores", () => {
    const novo = caso91();
    const velho = JSON.parse(JSON.stringify(novo)) as Record<string, any>;
    delete velho.rito.ucUsoSustentavel;
    velho.schemaVersion = 15;
    const r = k.importarCaso(JSON.stringify({ aplicativo: "calculadora-caoma-dano-ambiental", schemaVersion: 15, caso: velho }));
    expect(r.caso.schemaVersion).toBe(16);
    expect(r.caso.rito.ucProtecaoIntegral.resposta).toBe("nao");
    expect(r.caso.rito.ucUsoSustentavel).toEqual({ resposta: "nao_apurado", evidencia: "" });
    expect(r.caso.rito.ucSustentavelNova).toBe(true);
    const rito = k.ritoDesmatamento(r.caso);
    expect(rito.faixa).toBe(1);
    expect(rito.definitiva).toBe(false);
    expect(rito.pendencias.map((p) => p.id)).toEqual(["ucSustentavel"]);
    const a = desmatamento(novo).ex.pacote;
    const b = desmatamento(k.aplicarPadroesDasNotas(r.caso, TABELAS)).ex.pacote;
    for (const campo of ["compensacaoHa", "compensacaoReais", "desembolso", "esforco"] as const) expect(b[campo]?.valor).toBe(a[campo]?.valor);
    expect(k.avisosDeRecalculo(k.aplicarPadroesDasNotas(r.caso, TABELAS), r.versaoOrigem, r.caso.pacote.quadroA5)).toEqual([k.AVISO_UC_TRES_RESPOSTAS]);
    // Respondida a pergunta, a faixa fica definitiva.
    const g = uc("nao");
    r.caso.rito.ucProtecaoIntegral = g.integral;
    r.caso.rito.ucUsoSustentavel = g.sustentavel;
    expect(k.ritoDesmatamento(r.caso).definitiva).toBe(true);
  });
  it("desmatamento salvo antes, com 'sim' para a proteção integral: continua na faixa 3, sem pendência nova", () => {
    const velho = JSON.parse(JSON.stringify(caso91((x) => void (x.rito.ucProtecaoIntegral = { resposta: "sim", evidencia: "limites do parque (hipotético)" })))) as Record<string, any>;
    delete velho.rito.ucUsoSustentavel;
    const r = k.importarCaso(JSON.stringify({ aplicativo: "calculadora-caoma-dano-ambiental", schemaVersion: 15, caso: velho }));
    expect(r.caso.rito.ucUsoSustentavel.resposta).toBe("nao");
    expect(k.lerUnidadeConservacao(r.caso.rito.ucProtecaoIntegral, r.caso.rito.ucUsoSustentavel)).toBe("protecao_integral");
    const rito = k.ritoDesmatamento(r.caso);
    expect(rito.faixa).toBe(3);
    expect(rito.pendencias.some((p) => p.id === "ucSustentavel")).toBe(false);
  });
  it("incêndio salvo antes: mesma regra, com o esquema 13 e o aviso", () => {
    const velho = JSON.parse(JSON.stringify(k.exemploIncendioNT027())) as Record<string, any>;
    delete velho.rito.ucUsoSustentavel;
    velho.schemaVersion = 12;
    const r = k.importarQualquer(JSON.stringify({ aplicativo: "calculadora-caoma-dano-ambiental", schemaVersion: 12, caso: velho }));
    const c = r.caso as k.CasoIncendio;
    expect(c.schemaVersion).toBe(13);
    expect(c.rito.ucSustentavelNova).toBe(true);
    const calc = k.calcularIncendio(k.aplicarReferenciasIncendio(c, T));
    expect(calc.rito.faixa).toBe(1);
    expect(calc.rito.definitiva).toBe(false);
    expect(calc.rito.pendencias.map((p) => p.id)).toEqual(["ucSustentavel"]);
    expect(r0(calc.cenarios[0]!.esforco.valor)).toBe(7601);
    expect(k.avisosDeRecalculo(k.aplicarReferenciasIncendio(c, T), r.versaoOrigem)).toEqual([k.AVISO_UC_TRES_RESPOSTAS]);
  });
  it("respostas em bloco e ficha remota alcançam as duas circunstâncias", () => {
    expect(k.PADRAO_FAIXA1_EM_BLOCO.filter((x) => x.campo.startsWith("uc")).map((x) => `${x.campo}:${x.resposta}`)).toEqual(["ucProtecaoIntegral:nao", "ucUsoSustentavel:nao"]);
    expect(k.PADRAO_FAIXA1_INCENDIO.filter((x) => String(x.campo).startsWith("uc")).map((x) => `${String(x.campo)}:${x.resposta}`)).toEqual(["ucProtecaoIntegral:nao", "ucUsoSustentavel:nao"]);
    expect(k.COLUNAS_FICHA_REMOTA).toContain("uc_uso_sustentavel");
    const c = casoExpresso({ id: "bloco", ha: 6, t0: "2023-12-10", t1: "2026-12-18", isolamento: null });
    expect(k.lerUnidadeConservacao(c.rito.ucProtecaoIntegral, c.rito.ucUsoSustentavel)).toBe("nao");
    expect(k.ritoDesmatamento(c).definitiva).toBe(true);
  });
});

describe("Item E: página de rosto do incêndio sem nexo causal", () => {
  it("sem nexo: 'Medidas estimadas para a área', sem atribuir a medida a ninguém", () => {
    const c = k.aplicarReferenciasIncendio(k.exemploIncendioNT027(), T);
    c.nexo = { ...c.nexo, origem: null, fundamentacao: "" };
    const calc = k.calcularIncendio(c);
    const m = texto(k.gerarMemoriaIncendio(c, calc, META));
    expect(m).toContain("Medidas estimadas para a área | Recuperação de 10,00 ha");
    expect(m).toContain("Estimativa da extensão do dano, sem imputação (NT 027/2026, seções 2.2 e 3.2).");
    expect(m).not.toContain("O que o responsável faz");
  });
  it("com nexo e na mineração, o rótulo fica como estava", () => {
    const c = k.aplicarReferenciasIncendio(k.exemploIncendioNT027(), T);
    expect(texto(k.gerarMemoriaIncendio(c, k.calcularIncendio(c), META))).toContain("O que o responsável faz | Recupera 10,00 ha");
    const mi = k.aplicarReferenciasMineracao(k.exemploMineracaoNT028(), T);
    expect(texto(k.gerarMemoriaMineracao(mi, k.calcularMineracao(mi), META))).toContain("O que o responsável faz");
  });
});

describe("Cada módulo cita só a própria nota", () => {
  it("incêndio e mineração sem NT 026; desmatamento sem NT 027 nem NT 028", () => {
    const i = k.aplicarReferenciasIncendio(k.exemploIncendioNT027(), T);
    const ki = k.calcularIncendio(i);
    const m = k.aplicarReferenciasMineracao(k.exemploMineracaoComProveito(), T);
    const km = k.calcularMineracao(m);
    for (const d of [k.gerarMemoriaIncendio(i, ki, META), k.gerarPropostaIncendio(i, ki, META), k.gerarFichaModulo(i, ki, META), k.gerarMemoriaMineracao(m, km, META), k.gerarPropostaMineracao(m, km, META), k.gerarFichaModulo(m, km, META), k.gerarComunicacaoMineracao(m, km, META)]) expect(texto(d), d.titulo).not.toContain("NT 026");
    const c = caso91((x) => void (x.pacote.isolamento = { data: "2024-12-10", naoIsolada: false, prova: "imagem (hipotética)", inicioRecuperacao: { resposta: "sim", evidencia: "vistoria (hipotética)" } }));
    const { calc } = desmatamento(c);
    for (const d of [k.gerarMemoria(c, calc, META), k.gerarFicha(c, calc, META, { sensibilidade: true }), k.gerarResumoReuniao(c, calc, META), k.gerarClausulas(c, calc, META)]) expect(texto(d), d.titulo).not.toMatch(/NT 027|NT 028/);
  });
});

describe("Quem abre caso salvo antes entende por que o valor mudou", () => {
  const antigo = (c: k.Caso) => {
    const velho = JSON.parse(JSON.stringify(c)) as Record<string, any>;
    delete velho.rito.ucUsoSustentavel;
    const r = k.importarCaso(JSON.stringify({ aplicativo: "calculadora-caoma-dano-ambiental", schemaVersion: 15, caso: velho }));
    return k.avisosDeRecalculo(k.aplicarPadroesDasNotas(r.caso, TABELAS), r.versaoOrigem, r.caso.pacote.quadroA5);
  };
  it("isolamento antes do acordo: compensação de antes, de agora e o motivo", () => {
    const a = antigo(caso91((x) => void (x.pacote.isolamento = { data: "2024-12-10", naoIsolada: false, prova: "imagem (hipotética)", inicioRecuperacao: { resposta: "sim", evidencia: "vistoria (hipotética)" } })));
    expect(a[0]).toBe("Este caso foi recalculado. Compensação antes: 4,20 ha, R$ 7.980. Compensação agora: 4,46 ha, R$ 8.466. Motivo: o projeto de compensação começa no acordo, depois do isolamento, e o fator do Quadro A5 vai até essa data: 0,42 × 1,03^2 = 0,42 × 1,0609 = 0,446 (NT 026/2026, seção 4, e nota do Quadro A5).");
    expect(10 * 0.42 * 1900).toBe(7980);
    expect(r0(10 * 0.42 * 1.0609 * 1900)).toBe(8466);
  });
  it("faixa 3 com Fi 1,25: referência de antes, de agora e o motivo", () => {
    const a = antigo(
      caso91((x) => {
        x.danoMoral.referencia.fi = 1.25;
        x.rito.reincidencia = { resposta: "sim", evidencia: "procedimento anterior (hipotético)" };
      }),
    );
    expect(a).toContain("Este caso foi recalculado. Referência do dano moral coletivo antes: R$ 8.756. Agora: R$ 10.944. Motivo: na faixa 3, o Fi acima de 1 passa a valer, para que o caso mais grave não tenha referência menor (NT 026/2026, seção 5.9).");
    expect(10 * 5837 * 0.15 * 1.25).toBeCloseTo(10944.375, 6);
  });
  it("caso sem nenhuma das duas situações: só a confirmação da unidade de conservação", () => {
    expect(antigo(caso91())).toEqual([k.AVISO_UC_TRES_RESPOSTAS]);
  });
  it("caso já salvo na 1.5.18 abre sem aviso", () => {
    const c = caso91((x) => void (x.pacote.isolamento = { data: "2024-12-10", naoIsolada: false, prova: "imagem (hipotética)", inicioRecuperacao: { resposta: "sim", evidencia: "vistoria (hipotética)" } }));
    const r = k.importarCaso(k.exportarCaso(c));
    expect(k.avisosDeRecalculo(k.aplicarPadroesDasNotas(r.caso, TABELAS), r.versaoOrigem, r.caso.pacote.quadroA5)).toEqual([]);
  });
});
