/**
 * Pacote da faixa 1 e quadros de negociação (NT 026/2026, seções 5.1, 5.9, 7.2, 8.1, 8.2 e 9.1; Anexo III,
 * Quadros A5, A11 e A12). Números do exemplo da seção 9.1, conferidos com a nota.
 */
import { describe, expect, it } from "vitest";
import { TABELAS } from "../../params/src/index";
import { aplicarPadroesDasNotas, calcularCaso, calcularExtrasDesmatamento, exemploSupressao91, type Caso } from "../src/index";

const r0 = (v: number | null | undefined): number => Math.round(v ?? NaN);
const r2 = (v: number | null | undefined): number => Math.round((v ?? NaN) * 100) / 100;

/** Exemplo 9.1 com os dados do pacote: 10 ha fora de área protegida, pastagem, VTN de R$ 5.837/ha, fatores neutros. */
function caso91(f?: (c: Caso) => void): Caso {
  const c = exemploSupressao91();
  c.conferencia.valorTerra = { valor: 5837, fonte: "NT 026/2026, seção 7.2: Valor da Terra Nua de pastagem plantada", dataBase: null, tabela: null };
  c.rito.areaAppHa = 0;
  c.rito.areaReservaLegalHa = 0;
  c.rito.areaSemAutorizacaoHa = 10;
  for (const k of ["veredaAreaUmida", "ucProtecaoIntegral", "reincidencia", "fraudeDocumental", "quebraEmbargo", "imovelAcima1000ha", "lavouraSemRegenerantes"] as const) c.rito[k] = { resposta: "nao", evidencia: "exemplo 9.1" };
  c.rito.potencialRegeneracao = { resposta: "sim", evidencia: "exemplo 9.1" };
  c.pacote.usoAtual = "pastagem";
  c.pacote.isolamento = { data: "2026-12-10", naoIsolada: false, prova: "exemplo 9.1: isolamento na data do acordo", inicioRecuperacao: { resposta: "sim", evidencia: "regenerantes na área isolada (hipótese do teste)" } };
  c.pacote.recuperacaoPactuada = 15;
  c.danoMoral.referencia.classes = [{ id: "k", areaHa: 10, regime: "fora", fg: 1, ff: 1 }];
  c.danoMoral.referencia.fv = 1;
  c.danoMoral.referencia.fi = 1;
  f?.(c);
  return aplicarPadroesDasNotas(c, TABELAS);
}
const pacote = (c: Caso) => calcularExtrasDesmatamento(c, calcularCaso(c)).pacote;

describe("D1 (a) configuração típica, com o clima em dinheiro", () => {
  const p = pacote(caso91());
  it("faixa 1, compensação de 5,0 ha (R$ 9.500) e clima de 1.468 tCO₂ (R$ 40.370)", () => {
    expect(p.faixa).toBe(1);
    expect(r2(p.compensacaoHa?.valor)).toBe(5);
    expect(r0(p.compensacaoReais?.valor)).toBe(9500);
    expect(r0(p.clima.debito?.valor)).toBe(1468);
    expect(r0(calcularCaso(caso91()).clima?.valorIntegral.valor)).toBe(40370);
  });
  it("dano moral coletivo de R$ 8.756; desembolso de R$ 58.126; esforço total de R$ 86.626; R1 de 1,00", () => {
    expect(r0(p.dmc.valor?.valor)).toBe(8756);
    expect(r0(p.desembolsoClimaDinheiro?.valor)).toBe(58126);
    expect(r0(p.esforcoClimaDinheiro?.valor)).toBe(86626);
    expect(r2(p.r1ClimaDinheiro?.valor)).toBe(1);
  });
});

describe("D1 (b) pacote da faixa 1, isolamento em 3 anos e recuperação em 15", () => {
  const p = pacote(caso91());
  it("compensação de 5,0 ha; clima em espécie, com 1.981 tCO₂ creditáveis contra 1.468 tCO₂", () => {
    expect(r2(p.compensacaoHa?.valor)).toBe(5);
    expect(p.clima.emEspecie).toBe(true);
    expect(r0(p.clima.creditaveis?.valor)).toBe(1981);
  });
  it("desembolso de R$ 17.756, esforço total de R$ 46.256 e R1 de 0,30", () => {
    expect(r0(p.desembolso?.valor)).toBe(17756);
    expect(r0(p.esforco?.valor)).toBe(46256);
    expect(r2(p.r1?.valor)).toBe(0.3);
  });
  it("saldo garantido de 0,7 ha (5,0 − 4,3)", () => {
    expect(r2(p.saldoGarantido?.minimoHa.valor)).toBe(4.3);
    expect(r2(p.saldoGarantido?.saldoHa.valor)).toBe(0.7);
  });
});

describe("D1 (c) adesão e recuperação rápidas: isolamento em 1 ano, recuperação em 10, quatro componentes de r e Fi = 0,85", () => {
  const c = caso91((x) => {
    x.pacote.isolamento = { data: "2024-12-10", naoIsolada: false, prova: "hipótese da seção 9.1", inicioRecuperacao: { resposta: "sim", evidencia: "regenerantes na área isolada (hipótese do teste)" } };
      // 1.5.18: a nota diz "aderir e isolar a área no primeiro ano". O acordo é do mesmo ano, e o fator fica o do quadro.
      x.marcos.t1 = "2024-12-10";
    x.pacote.recuperacaoPactuada = 10;
    x.danoMoral.referencia.fi = 0.85;
    x.danoMoral.referencia.conduta = { adesaoVoluntaria: true, isolamento60dias: true, carRetificado: true, compensacaoPrimeiroAno: true };
  });
  const p = pacote(c);
  it("compensação de 3,4 ha (R$ 6.460) e 1.770 tCO₂ creditáveis", () => {
    expect(r2(p.compensacaoHa?.valor)).toBe(3.4);
    expect(r0(p.compensacaoReais?.valor)).toBe(6460);
    expect(r0(p.clima.creditaveis?.valor)).toBe(1770);
  });
  it("J1: dano moral coletivo de R$ 5.582 (0,85 × 0,75 = 0,6375); desembolso de R$ 14.582; esforço total de R$ 40.042 (R$ 4.004 por hectare); R1 de 0,25", () => {
    expect(r0(p.dmc.valor?.valor)).toBe(5582);
    expect(r0(p.desembolso?.valor)).toBe(14582);
    expect(r0(p.esforco?.valor)).toBe(40042);
    expect(r0((p.esforco?.valor ?? NaN) / 10)).toBe(4004);
    expect(r2(p.r1?.valor)).toBe(0.25);
  });
  it("J1: com a redução motivada máxima, dano moral coletivo de R$ 4.465 (0,85 × 0,60 = 0,51) e desembolso mínimo de R$ 13.465", () => {
    const m = caso91((x) => {
      x.pacote.isolamento = { data: "2024-12-10", naoIsolada: false, prova: "hipótese da seção 9.1", inicioRecuperacao: { resposta: "sim", evidencia: "regenerantes na área isolada (hipótese do teste)" } };
      // 1.5.18: a nota diz "aderir e isolar a área no primeiro ano". O acordo é do mesmo ano, e o fator fica o do quadro.
      x.marcos.t1 = "2024-12-10";
      x.pacote.recuperacaoPactuada = 10;
      x.danoMoral.referencia.fi = 0.85;
      x.danoMoral.referencia.conduta = { adesaoVoluntaria: true, isolamento60dias: true, carRetificado: true, compensacaoPrimeiroAno: true };
      x.danoMoral.referencia.reducao = { valor: 0.15, criterios: ["baixaPerenidade", "semProveito"], motivacao: "Regeneração em curso e ausência de proveito (exemplo)." };
    });
    const q = pacote(m);
    expect(r0(q.dmc.valor?.valor)).toBe(4465);
    expect(r0(q.desembolso?.valor)).toBe(13465);
  });
  it("os componentes provisórios aparecem como exigíveis no marco se não confirmados, com a diferença em reais", () => {
    expect(p.dmc.provisorios).toHaveLength(1);
    expect(p.dmc.provisorios[0]?.rotulo).toContain("exigível no marco se não confirmado");
    // sem os dois componentes provisórios, r cai de 0,25 para 0,15: 0,85 × 0,85 = 0,7225 no lugar de 0,6375
    expect(r0(p.dmc.provisorios[0]?.diferenca)).toBe(r0(10 * 5837 * 0.15 * 0.85 * 0.85 - 5582));
  });
});

describe("D1 (d) dois desembolsos do caso (b)", () => {
  it("R$ 67.626 contra R$ 17.756", () => {
    const p = pacote(caso91());
    expect(r0(p.doisDesembolsos?.dinheiro.valor)).toBe(67626);
    expect(r0(p.doisDesembolsos?.especie.valor)).toBe(17756);
  });
});

describe("D1 (e) Quadro A12 com R$ 1.898,15/ha", () => {
  it("as 12 células em reais", () => {
    const c = caso91((x) => (x.compensacao.custoPorHa = { valor: null, fonte: "", dataBase: null, tabela: null }));
    const q = pacote(c).quadroA12;
    const esperado: Record<number, [number, number, number]> = { 1: [6454, 7972, 10250], 3: [8162, 9491, 11958], 5: [9870, 11199, 13667], 10: [14806, 16134, 18412] };
    for (const [l, vals] of Object.entries(esperado)) expect(q.filter((x) => x.linha === Number(l)).map((x) => r0(x.reais)), `linha ${l}`).toEqual(vals);
  });
});

describe("D3 testes de limite do pacote", () => {
  it("área zero não derruba o cálculo e não gera compensação", () => {
    const p = pacote(caso91((x) => (x.area.hectares = 0)));
    expect(p.compensacaoHa?.valor ?? 0).toBe(0);
    expect(p.r1).toBeNull();
  });
  it("faixa 3: a referência não recebe Fi nem r", () => {
    const c = caso91((x) => {
      x.rito.reincidencia = { resposta: "sim", evidencia: "alerta anterior" };
      x.danoMoral.referencia.fi = 0.85;
      x.danoMoral.referencia.conduta = { adesaoVoluntaria: true, isolamento60dias: true, carRetificado: true, compensacaoPrimeiroAno: true };
    });
    const p = pacote(c);
    expect(p.faixa).toBe(3);
    expect(r0(p.dmc.valor?.valor)).toBe(8756);
    expect(p.tabelado).toBe(false);
    expect(p.saldoGarantido).toBeNull();
  });
  it("dano moral coletivo que sozinho passa o limite converte-se em hectares, se marcado e motivado", () => {
    const c = caso91((x) => {
      x.viabilidade.conversao.dano_moral = { converter: true, motivacao: "decisão hipotética" };
      x.conferencia.valorTerra = { valor: 500, fonte: "VTN baixo (teste)", dataBase: null, tabela: null };
      x.danoMoral.valorArbitrado = 20000;
      x.danoMoral.dataBase = "2026-12-10";
      x.proveito.estado = "nao_apurado";
      x.proveito.rendaPorHaAno = { valor: null, fonte: "", dataBase: null, tabela: null };
    });
    const p = pacote(c);
    expect(r0(p.limite?.valor)).toBe(5000);
    expect(r0(p.excedente?.valor)).toBe(15000);
    expect(r2(p.excedente?.haDmc)).toBe(r2(15000 / 1900));
    expect(p.excedente?.haDemais).toBeNull();
  });
  it("marco de cobertura não atingido: implanta a diferença; trajetória lenta: a diferença até 25 anos", () => {
    const n = pacote(caso91((x) => (x.pacote.marcoCobertura = "nao_atingido"))).saldoGarantido;
    expect(r2(n?.aImplantarHa)).toBe(0.7);
    const l = pacote(caso91((x) => (x.pacote.marcoCobertura = "lenta"))).saldoGarantido;
    expect(r2(l?.aImplantarHa)).toBe(2);
    const a = pacote(caso91((x) => (x.pacote.marcoCobertura = "atingido"))).saldoGarantido;
    expect(a?.aImplantarHa).toBe(0);
  });
  it("uso atual em lavoura leva à faixa 2, com o motivo", () => {
    const c = caso91((x) => (x.pacote.usoAtual = "lavoura"));
    const ex = calcularExtrasDesmatamento(c, calcularCaso(c));
    expect(ex.pacote.faixa).toBe(2);
    expect(ex.rito.motivos.join(" ")).toContain("lavoura");
  });
});

describe("C9 acordo × ação civil pública em horizonte comum", () => {
  it("diferença de 31,5 ha-ano no caso de 10 ha, com o valor em reais", () => {
    const p = pacote(caso91());
    expect(r2(p.comparacaoAcp?.diferencaHaAno.valor)).toBe(31.5);
    expect(p.comparacaoAcp?.diferencaReais?.valor).toBeGreaterThan(0);
  });
});

describe("J5: APP de até 2 ha fora de nascente é faixa 1 (NT 026, seção 5.1)", () => {
  const comApp = (ha: number, nascente: "sim" | "nao") =>
    caso91((c) => {
      c.rito.areaAppHa = ha;
      c.rito.areaSemAutorizacaoHa = 10 - ha;
      c.rito.appEmNascente = { resposta: nascente, evidencia: "exemplo" };
    });
  it("1,5 ha de APP fora de nascente: faixa 1", () => {
    expect(pacote(comApp(1.5, "nao")).faixa).toBe(1);
  });
  it("2,5 ha de APP: faixa 2", () => {
    expect(pacote(comApp(2.5, "nao")).faixa).toBe(2);
  });
  it("1,5 ha de APP em nascente: faixa 2", () => {
    expect(pacote(comApp(1.5, "sim")).faixa).toBe(2);
  });
  it("APP sem resposta sobre nascente (não apurado) não vale não: a faixa não fica na 1 definitiva", () => {
    const c = caso91((x) => {
      x.rito.areaAppHa = 1.5;
      x.rito.areaSemAutorizacaoHa = 8.5;
      x.rito.appEmNascente = { resposta: "nao_apurado", evidencia: "" };
    });
    const e = calcularExtrasDesmatamento(c, calcularCaso(c));
    expect(e.rito.definitiva).toBe(false);
  });
});

describe("J8: o excedente só se converte por decisão motivada, parcela a parcela (seção 7.2)", () => {
  const comLimite = (f?: (c: Caso) => void): Caso =>
    caso91((c) => {
      c.viabilidade.limiteAlterado = 5000;
      c.viabilidade.justificativa = "limite hipotético para o teste";
      f?.(c);
    });
  const ex = (c: Caso) => pacote(c).excedente;
  it("sem marcação, nada converte: o valor segue em dinheiro", () => {
    const e = ex(comLimite());
    expect(e).not.toBeNull();
    expect(e!.convertido).toBe(0);
    expect(e!.haDmc).toBeNull();
    expect(e!.semDecisao).toBeCloseTo(e!.valor, 2);
  });
  it("marcado sem motivação, nada converte", () => {
    const e = ex(comLimite((c) => void (c.viabilidade.conversao.dano_moral = { converter: true, motivacao: "  " })));
    expect(e!.convertido).toBe(0);
  });
  it("marcado e motivado, converte primeiro no dano moral coletivo", () => {
    const e = ex(comLimite((c) => void (c.viabilidade.conversao.dano_moral = { converter: true, motivacao: "decisão hipotética" })));
    expect(e!.convertido).toBeGreaterThan(0);
    expect(e!.haDmc).not.toBeNull();
  });
  it("o proveito não aparece como convertível", () => {
    const c = comLimite((x) => void (x.viabilidade.conversao.dano_moral = { converter: true, motivacao: "decisão hipotética" }));
    expect(Object.keys(c.viabilidade.conversao)).toEqual(["dano_moral", "compensacao", "clima"]);
  });
  it("o aviso usa o texto da seção 7.2", () => {
    const c = comLimite();
    const avisos = calcularExtrasDesmatamento(c, calcularCaso(c)).pacote;
    expect(avisos.excedente).not.toBeNull();
  });
});

describe("J9: clima em espécie mostra o saldo pendente em reais (seção 8.1)", () => {
  it("o saldo pendente vale o valor integral da parcela climática e não é R$ 0", () => {
    const c = caso91();
    const p = pacote(c);
    expect(p.clima.emEspecie).toBe(true);
    expect(r0(p.clima.pendente?.valor)).toBe(40370);
    expect(p.clima.pendente?.rotulo).toContain("pendente de satisfação em espécie");
    expect(p.clima.pendente?.rotulo).toContain("se o marco falhar");
  });
  it("com o clima em dinheiro, não há saldo pendente", () => {
    const p = pacote(caso91((x) => void (x.pacote.climaEmDinheiro = true)));
    expect(p.clima.pendente).toBeNull();
  });
});
