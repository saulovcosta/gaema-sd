/**
 * 1.5.0, parte B: dano moral coletivo coerente. No mesmo cenário, o esforço total e o desembolso são iguais na
 * síntese da memória (pacote), em linguagem simples, nas três formas de cumprir, nas duas moedas e na ficha;
 * 1.5.4: o dano moral coletivo entra nos totais. A memória traz só o valor arbitrado; a ficha, também a referência a arbitrar.
 */
import { describe, expect, it } from "vitest";
import { TABELAS } from "../../params/src/index";
import { aplicarPadroesDasNotas, calcularCaso, calcularExtrasDesmatamento, exemploSupressao91, gerarFicha, gerarMemoria, reais, type Caso, type Documento } from "../src/index";

const META = { dataEmissao: "2026-12-12", versaoAplicativo: "teste" };
const txt = (d: Documento): string => JSON.stringify(d.blocos);

function caso91(f?: (c: Caso) => void): Caso {
  const c = exemploSupressao91();
  c.conferencia.valorTerra = { valor: 5837, fonte: "NT 026/2026, seção 7.2 (valor hipotético do exemplo)", dataBase: null, tabela: null };
  c.rito.areaAppHa = 0;
  c.rito.areaReservaLegalHa = 0;
  c.rito.areaSemAutorizacaoHa = 10;
  for (const k of ["veredaAreaUmida", "ucProtecaoIntegral", "reincidencia", "fraudeDocumental", "quebraEmbargo", "imovelAcima1000ha", "lavouraSemRegenerantes"] as const) c.rito[k] = { resposta: "nao", evidencia: "exemplo 9.1" };
  c.rito.potencialRegeneracao = { resposta: "sim", evidencia: "exemplo 9.1" };
  c.pacote.usoAtual = "pastagem";
  c.pacote.isolamento = { data: "2026-12-10", naoIsolada: false, prova: "exemplo 9.1", inicioRecuperacao: { resposta: "sim", evidencia: "regenerantes na área isolada (hipótese do teste)" } };
  c.danoMoral.referencia.classes = [{ id: "k", areaHa: 10, regime: "fora", fg: 1, ff: 1 }];
  c.danoMoral.referencia.fv = 1;
  c.danoMoral.referencia.fi = 1;
  f?.(c);
  return aplicarPadroesDasNotas(c, TABELAS);
}

describe("1.5.0, parte B: totais coerentes em todos os blocos", () => {
  const c = caso91();
  const calc = calcularCaso(c);
  const pk = calcularExtrasDesmatamento(c, calc).pacote;
  const cen = calc.cenarios!;
  const memoria = txt(gerarMemoria(c, calc, META));
  const ficha = txt(gerarFicha(c, calc, META));
  const r = (v: number | null | undefined) => Math.round(v ?? NaN);

  it("clima em espécie: o subtotal antes do dano moral coletivo é o da forma 'conta de carbono com as duas áreas'", () => {
    const duas = cen.lista.find((x) => x.id === "conta_duas_areas")!;
    expect(r(pk.antesDmc.esforco?.valor)).toBe(r(duas.esforcoTotal.valor));
    expect(r(pk.antesDmc.esforco?.valor)).toBe(37500);
    expect(r(pk.antesDmc.desembolso.valor)).toBe(r(duas.pecunia.valor));
  });

  it("clima em dinheiro: o subtotal antes do dano moral coletivo é o da forma 'clima em dinheiro' e o das duas moedas", () => {
    const din = cen.lista.find((x) => x.id === "clima_dinheiro")!;
    expect(r(pk.antesDmc.esforcoClimaDinheiro?.valor)).toBe(r(din.esforcoTotal.valor));
    expect(r(pk.antesDmc.esforcoClimaDinheiro?.valor)).toBe(77870);
    const recomposicao = cen.fazerParcelas[0]!.valor;
    expect(r(recomposicao + (pk.antesDmc.doisDesembolsos?.dinheiro.valor ?? NaN))).toBe(77870);
  });

  it("1.5.4, A.2.b: sem arbitramento, os totais usam a referência a arbitrar (R$ 8.756), com rótulo e pendência, na ficha", () => {
    expect(pk.dmc.contas.origem).toBe("referencia");
    expect(r(pk.dmc.valor?.valor)).toBe(8756);
    expect(r(pk.desembolsoClimaDinheiro?.valor)).toBe(58126);
    expect(r(pk.desembolso?.valor)).toBe(17756);
    expect(r(pk.doisDesembolsos?.dinheiro.valor)).toBe(67626);
    expect(r(pk.doisDesembolsos?.especie.valor)).toBe(17756);
    expect(pk.desembolso?.rotulo).toContain("com o dano moral coletivo, referência a arbitrar");
    expect(calcularExtrasDesmatamento(c, calc).problemas.some((x) => x.codigo === "dmc.arbitrar")).toBe(true);
    for (const v of [17756, 58126, 46256, 8756, 67626]) expect(ficha, reais(v)).toContain(reais(v));
    expect(ficha).toContain("Arbitrar o dano moral coletivo com motivação (NT 026/2026, seção 5.9).");
  });

  it("1.5.4, A.2: a memória para os autos traz só o valor arbitrado. Sem ele, o subtotal e a parcela pendente, sem o número da referência", () => {
    for (const v of [9000, 37500, 49370]) expect(memoria, reais(v)).toContain(reais(v));
    for (const v of [17756, 58126, 46256, 8756]) expect(memoria, reais(v)).not.toContain(reais(v));
    expect(memoria).toContain("antes do dano moral coletivo, pendente de arbitramento");
    expect(memoria).toContain("pendente de arbitramento pelo órgão de execução");
  });

  it("1.5.4, A.3: com R$ 8.756 arbitrados, os dois desembolsos são R$ 67.626 e R$ 17.756, na memória e na ficha", () => {
    const a = caso91((x) => {
      x.danoMoral.valorArbitrado = 8756;
      x.danoMoral.dataBase = "2026-12-10";
      x.danoMoral.gravidadeCulpa = "supressão deliberada para pastagem (exemplo)";
    });
    const ca = calcularCaso(a);
    const pa = calcularExtrasDesmatamento(a, ca).pacote;
    expect(pa.dmc.contas.origem).toBe("arbitrado");
    expect(r(pa.doisDesembolsos?.dinheiro.valor)).toBe(67626);
    expect(r(pa.doisDesembolsos?.especie.valor)).toBe(17756);
    expect(pa.desembolso?.rotulo).toContain("com o dano moral coletivo arbitrado");
    const m = txt(gerarMemoria(a, ca, META));
    for (const v of [67626, 17756, 46256]) expect(m, reais(v)).toContain(reais(v));
    expect(m).toContain("valor arbitrado: R$ 8.756");
    expect(m).not.toMatch(/fora dos subtotais|à parte, fora|sem o dano moral coletivo/);
  });

  it("1.5.4, H.5: afastado com decisão motivada, o dano moral coletivo entra com R$ 0 e a memória menciona o afastamento", () => {
    const a = caso91((x) => {
      x.danoMoral.afastamento = { afastar: true, hipotese: "menor_lesividade", documento: "laudo técnico (exemplo)", semFimEconomico: true, foraBiomaDoArt225: true, naoSoRecomposicao: true, motivacao: "infração de menor lesividade (exemplo)" };
    });
    const ca = calcularCaso(a);
    const pa = calcularExtrasDesmatamento(a, ca).pacote;
    expect(pa.dmc.contas.origem).toBe("afastado");
    expect(pa.dmc.contas.valor?.valor).toBe(0);
    expect(r(pa.desembolso?.valor)).toBe(9000);
    const m = txt(gerarMemoria(a, ca, META));
    expect(m).toContain("afastado com decisão motivada");
    expect(m).toContain("Entra nos totais com R$ 0");
  });

  it("adesão e recuperação rápidas: R$ 6.567 e R$ 5.582 de referência e R$ 14.582 de desembolso só na ficha", () => {
    const rap = caso91((x) => {
      x.pacote.isolamento = { data: "2024-12-10", naoIsolada: false, prova: "hipótese da seção 9.1", inicioRecuperacao: { resposta: "sim", evidencia: "regenerantes na área isolada (hipótese do teste)" } };
      // 1.5.18: a nota diz "aderir e isolar a área no primeiro ano". O acordo é do mesmo ano, e o fator fica o do quadro.
      x.marcos.t1 = "2024-12-10";
      x.pacote.recuperacaoPactuada = 10;
      x.danoMoral.referencia.fi = 0.85;
      x.danoMoral.referencia.conduta = { adesaoVoluntaria: true, isolamento60dias: true, carRetificado: true, compensacaoPrimeiroAno: true };
    });
    const cr = calcularCaso(rap);
    const p = calcularExtrasDesmatamento(rap, cr).pacote;
    expect(Math.round((p.compensacaoHa?.valor ?? NaN) * 10) / 10).toBe(3.4);
    expect(r(p.desembolso?.valor)).toBe(14582);
    const m = txt(gerarMemoria(rap, cr, META));
    const f = txt(gerarFicha(rap, cr, META));
    for (const v of [5582, 14582]) {
      expect(f).toContain(reais(v));
      expect(m).not.toContain(reais(v));
    }
  });

  it("referência com os quatro componentes de conduta e imóvel neutro: R$ 6.567, só na ficha", () => {
    const k = caso91((x) => {
      x.danoMoral.referencia.conduta = { adesaoVoluntaria: true, isolamento60dias: true, carRetificado: true, compensacaoPrimeiroAno: true };
    });
    const ck = calcularCaso(k);
    expect(r(calcularExtrasDesmatamento(k, ck).pacote.dmc.valor?.valor)).toBe(6567);
    expect(txt(gerarFicha(k, ck, META))).toContain(reais(6567));
    expect(txt(gerarMemoria(k, ck, META))).not.toContain(reais(6567));
  });
});

describe("1.5.0, parte E: efeito dissuasório só na ficha", () => {
  const base = (v: number, anos: number) =>
    caso91((x) => {
      x.proveito = { estado: "nao_apurado", rendaPorHaAno: { valor: null, fonte: "", dataBase: null, tabela: null }, anos: null, medida: "", prova: "" };
      x.dissuasao = { arrendamentoPorHaAno: { valor: v, fonte: "arrendamento regional (exemplo)", dataBase: "2026-11-30", tabela: null }, anos };
    });
  it("estimativa abaixo do esforço total: 'o acordo supera a vantagem estimada'", () => {
    const c = base(300, 3);
    const calc = calcularCaso(c);
    const f = txt(gerarFicha(c, calc, META));
    expect(f).toContain("R$ 9.000 = R$ 300 por hectare por ano × 3 anos × 10,00 ha");
    expect(f).toContain("O acordo supera a vantagem estimada.");
    const m = txt(gerarMemoria(c, calc, META));
    expect(m).not.toContain("arrendamento regional (exemplo)");
    expect(m).not.toContain("vantagem estimada");
  });
  it("estimativa acima do esforço total: 'rever premissas e motivar o valor'", () => {
    const c = base(5000, 3);
    const f = txt(gerarFicha(c, calcularCaso(c), META));
    expect(f).toContain("O acordo fica abaixo da vantagem estimada: rever premissas e motivar o valor (NT 026/2026, seção 5.8).");
  });
  it("nada é somado nem retirado: os totais não mudam com a estimativa", () => {
    const a = base(300, 3);
    const b = base(5000, 3);
    const pa = calcularExtrasDesmatamento(a, calcularCaso(a)).pacote;
    const pb = calcularExtrasDesmatamento(b, calcularCaso(b)).pacote;
    expect(pa.esforco?.valor).toBe(pb.esforco?.valor);
    expect(pa.antesDmc.desembolso.valor).toBe(pb.antesDmc.desembolso.valor);
  });
});
