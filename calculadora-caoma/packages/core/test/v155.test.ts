/**
 * Versão 1.5.5, testes de aceitação. Caso novo de faixa 1 feito do zero (6 ha, isolamento um ano depois do evento):
 * um só número para cada coisa em todas as telas e documentos (NT 026/2026, seção 5.3: "a recuperação conta-se dessa
 * data"); carbono previsto pelas tabelas da nota (Quadros A5 e A7); as 12 células do Quadro A12; e o teste de
 * coerência sobre os exemplos e sobre 20 casos aleatórios de faixa 1, com semente fixa.
 */
import { describe, expect, it } from "vitest";
import { r0, txt, META, T, casoExpresso, CASO6, divergencias, ANOS_ISOLAMENTO_ACORDO_CASO6, FATOR_CASO6, HA_CASO6 } from "./apoio-coerencia";
import { TABELAS } from "../../params/src/index";
import {
  aplicarPadroesDasNotas,
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  aplicarRespostasEmBloco,
  calcularCaso,
  calcularExtrasDesmatamento,
  calcularIncendio,
  calcularMineracao,
  carbonoPrevisto,
  casoVazio,
  dadosReuniao,
  exemploIncendioNT027,
  exemploMineracaoComProveito,
  exemploSupressao91,
  FONTE_CARBONO_PACOTE,
  FRASE_CORRECAO_DMC,
  gerarFicha,
  gerarMemoria,
  gerarMemoriaIncendio,
  gerarMemoriaMineracao,
  gerarResumoReuniao,
  hectares,
  municipiosVtn,
  nomeOficialMunicipio,
  reais,
  TEXTO_CONFERENCIA_PACOTE,
  valorTerraDoMunicipio,
  type Caso,
  type Documento,
} from "../src/index";

describe("E.1: o exemplo 9.1 não muda", () => {
  function caso91(arbitrar: boolean): Caso {
    const c = exemploSupressao91();
    c.conferencia.valorTerra = { valor: 5837, fonte: "NT 026/2026, seção 7.2: Valor da Terra Nua de pastagem plantada", dataBase: null, tabela: null };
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
    if (arbitrar) {
      c.danoMoral.valorArbitrado = 8756;
      c.danoMoral.dataBase = "2026-12-10";
      c.danoMoral.gravidadeCulpa = "supressão para pastagem (exemplo)";
    }
    return aplicarPadroesDasNotas(c, T);
  }
  it("R$ 67.626 e R$ 17.756, saldo climático de R$ 40.370, compensação de 5,0 ha e o fazer de R$ 28.500", () => {
    const c = caso91(true);
    const calc = calcularCaso(c);
    const pk = calcularExtrasDesmatamento(c, calc).pacote;
    expect(r0(pk.doisDesembolsos?.dinheiro.valor)).toBe(67626);
    expect(r0(pk.doisDesembolsos?.especie.valor)).toBe(17756);
    expect(r0(pk.clima.pendente?.valor)).toBe(40370);
    expect(pk.compensacaoHa?.valor).toBeCloseTo(5, 6);
    expect(calc.compensacao?.areaExigida.valor).toBeCloseTo(5, 6);
    expect(r0(calc.cenarios?.fazer.valor)).toBe(28500);
    expect(calc.perda?.inicio).toBeUndefined();
    expect(divergencias(c)).toEqual([]);
  });
  it("sem arbitramento, os mesmos números antes do dano moral coletivo e nenhuma divergência", () => {
    const c = caso91(false);
    expect(divergencias(c)).toEqual([]);
  });
});

describe("A: caso de 6 ha feito do zero (isolamento um ano depois do evento)", () => {
  const c = casoExpresso(CASO6);
  const calc = calcularCaso(c);
  const ex = calcularExtrasDesmatamento(c, calc);
  const pk = ex.pacote;
  const memoria = txt(gerarMemoria(c, calc, META));
  it("faixa 1, sem erro, linha de 1 ano do Quadro A5 levada ao acordo (1.5.18): 2,68 ha e R$ 5.103 no pacote e na conta", () => {
    expect(ex.rito.faixa).toBe(1);
    expect(calc.problemas.filter((p) => p.nivel === "erro")).toEqual([]);
    expect(pk.linha).toBe(1);
    const custo = c.compensacao.custoPorHa.valor as number;
    expect(hectares(HA_CASO6)).toBe("2,68 ha");
    expect(r0(HA_CASO6 * custo)).toBe(5103);
    expect(pk.fatorA5?.valor).toBe(0.42);
    expect(pk.levado?.anos).toBeCloseTo(ANOS_ISOLAMENTO_ACORDO_CASO6, 9);
    expect(pk.compensacaoHa?.valor).toBeCloseTo(HA_CASO6, 6);
    expect(r0(pk.compensacaoReais?.valor)).toBe(5103);
    expect(calc.compensacao?.areaExigida.valor).toBeCloseTo(HA_CASO6, 6);
    expect(r0(calc.compensacao?.custoProjeto?.valor)).toBe(5103);
  });
  it("a recuperação conta-se do isolamento na memória inteira: perda passada, marcos com tI e conferência do fator", () => {
    expect(calc.perda?.inicio).toEqual(expect.objectContaining({ data: "2024-12-10", origem: "isolamento" }));
    expect(calc.perda?.passada.formula).toBe("A × d × (tI − tE) + A × (d + dObs)/2 × (tA − tI)");
    expect(memoria).toContain("tI, isolamento comprovado");
    expect(memoria).toContain("anos depois de tI");
    expect(memoria).toContain(TEXTO_CONFERENCIA_PACOTE);
    expect(memoria).toContain("Perda passada, capitalizada até a data do acordo");
    expect(memoria).toContain("O projeto começa no acordo, 2,02 anos depois do isolamento; a perda foi levada até essa data.");
    expect(memoria).not.toContain("capitalizada até o isolamento");
    expect(memoria).toContain("E se a área já foi isolada?");
    expect(memoria).not.toContain("3,02 ha");
    expect(memoria).not.toContain(reais(5769));
    expect(memoria).not.toContain(reais(17215));
    expect(memoria).not.toContain(reais(38820));
  });
  it("a conta mostra de onde vem o fator: 0,442 contra 0,446 do quadro levado ao acordo, diferença de arredondamento", () => {
    const fd = calc.compensacao?.desconto.fatorTotal.valor ?? NaN;
    // A conta sem arredondar dá 0,4167 na linha de 1 ano; levada ao acordo, 0,4167 × 1,03^2,02.
    expect(fd).toBeCloseTo(0.4167 * Math.pow(1.03, ANOS_ISOLAMENTO_ACORDO_CASO6), 3);
    expect(fd).toBeLessThan(FATOR_CASO6);
    expect(calc.compensacao?.areaExigida.observacao).toContain("Fator da conta: 0,442; fator do quadro, levado à data do acordo: 0,446");
    expect(calc.compensacao?.areaExigida.observacao).toContain("arredondamento do quadro");
  });
  it("um só valor em todas as telas e documentos", () => {
    expect(divergencias(c)).toEqual([]);
    // Recuperação dos 6 ha (R$ 11.446) mais a compensação levada ao acordo (R$ 5.103).
    const fazer = r0(6 * (c.recuperacao.custoPorHa.valor as number) + HA_CASO6 * (c.compensacao.custoPorHa.valor as number));
    expect(fazer).toBe(16549);
    expect(r0(calc.cenarios?.fazer.valor)).toBe(fazer);
    expect(r0(pk.antesDmc.esforco?.valor)).toBe(fazer);
  });
});

describe("B: carbono previsto pelas tabelas da nota na faixa 1", () => {
  const c = casoExpresso(CASO6);
  const calc = calcularCaso(c);
  const pk = calcularExtrasDesmatamento(c, calc).pacote;
  it("131,9 tCO₂ por hectare de projeto (39,92 × 3,67 × 90%) e 90% do estoque recomposto, com a fonte", () => {
    const cp = carbonoPrevisto(c);
    expect(cp.fixacao.valor).toBe(131.9);
    expect(cp.fracao.valor).toBeCloseTo(0.9, 9);
    expect(cp.fixacao.fonte).toContain(FONTE_CARBONO_PACOTE);
    expect(c.contaCarbono.projeto.fixacaoPrevistaTCO2PorHa.valor).toBeNull();
  });
  it("os três cenários e o Quadro 5 trazem o mesmo desembolso para o mesmo cenário, e a conta de carbono cobre o débito", () => {
    const conta = calc.contaCarbono!;
    expect(conta.projeto.aceitoPrevisto.valor + conta.areaRecuperada.aceitoPrevisto.valor).toBeGreaterThanOrEqual(conta.debito.valor);
    const cen = calc.cenarios!.lista;
    expect(r0(cen.find((x) => x.id === "conta_duas_areas")!.pecunia.valor)).toBe(r0(pk.antesDmc.desembolso.valor));
    expect(r0(cen.find((x) => x.id === "clima_dinheiro")!.pecunia.valor)).toBe(r0(pk.antesDmc.desembolsoClimaDinheiro?.valor));
  });
  it("valor informado pelo técnico prevalece", () => {
    const d = casoExpresso(CASO6);
    d.contaCarbono.projeto.fixacaoPrevistaTCO2PorHa = { valor: 100, fonte: "parecer hipotético", dataBase: null, tabela: null };
    expect(carbonoPrevisto(d).fixacao.valor).toBe(100);
  });
  it("faixas 2 e 3: campo vazio vira pendência com diligência, e o cenário da conta fica pendente", () => {
    const d = casoExpresso({ ...CASO6, id: "f3" });
    d.rito.veredaAreaUmida = { resposta: "sim", evidencia: "imagem hipotética" };
    const k = calcularCaso(d);
    expect(calcularExtrasDesmatamento(d, k).rito.faixa).toBe(3);
    expect(k.problemas.some((p) => p.codigo === "fixacao.falta" && p.mensagem.includes("Informar a fixação prevista pelo projeto, com parecer."))).toBe(true);
    expect(k.cenarios?.lista.find((x) => x.id === "conta_duas_areas")?.pendente).toBe("Informar a fixação prevista pelo projeto, com parecer.");
    expect(k.cenarios?.lista.find((x) => x.id === "clima_dinheiro")?.pendente).toBeUndefined();
    expect(txt(gerarMemoria(d, k, META))).toContain(`a apurar, com ${reais(k.clima!.valorIntegral.valor)} pela emissão integral`);
  });
});

describe("A.4: as 12 células do Quadro A12 (10 ha, condução a R$ 1.898/ha, custo de setembro de 2026)", () => {
  const NT: Record<1 | 3 | 5 | 10, [string, number][]> = {
    1: [["3,40 ha", 6454], ["4,20 ha", 7972], ["5,40 ha", 10250]],
    3: [["4,30 ha", 8162], ["5,00 ha", 9491], ["6,30 ha", 11958]],
    5: [["5,20 ha", 9870], ["5,90 ha", 11199], ["7,20 ha", 13667]],
    10: [["7,80 ha", 14806], ["8,50 ha", 16134], ["9,70 ha", 18412]],
  };
  const colunas = [10, 15, 25] as const;
  for (const linha of [1, 3, 5, 10] as const) {
    for (const [i, col] of colunas.entries()) {
      it(`isolamento em ${linha} ${linha === 1 ? "ano" : "anos"}, recuperação em ${col} anos: ${NT[linha][i]![0]} e ${reais(NT[linha][i]![1])}`, () => {
        const ano = 2014 + (10 - linha);
        // 1.5.18: o Quadro A12 da nota traz o fator do Quadro A5 sem a passagem ao acordo. O acordo fica na data do isolamento.
        const c = casoExpresso({ id: `a12-${linha}-${col}`, ha: 10, t0: `${ano}-06-10`, t1: `${ano + linha}-06-10`, isolamento: `${ano + linha}-06-10`, col });
        c.correcaoCustos = { mesFinal: "2026-09", indiceFinal: 7695.82 };
        const d = aplicarPadroesDasNotas({ ...c, recuperacao: { ...c.recuperacao, custoPorHa: { valor: null, fonte: "", dataBase: null, tabela: null } }, compensacao: { ...c.compensacao, custoPorHa: { valor: null, fonte: "", dataBase: null, tabela: null } } }, T);
        expect(d.compensacao.custoPorHa.valor).toBe(1898.15);
        const calc = calcularCaso(d);
        const pk = calcularExtrasDesmatamento(d, calc).pacote;
        expect(pk.linha).toBe(linha);
        expect(hectares(pk.compensacaoHa!.valor)).toBe(NT[linha][i]![0]);
        expect(r0(pk.compensacaoReais?.valor)).toBe(NT[linha][i]![1]);
        expect(r0(calc.compensacao?.custoProjeto?.valor)).toBe(NT[linha][i]![1]);
        const celula = pk.quadroA12.find((x) => x.linha === linha && x.coluna === col);
        expect(r0(celula?.reais)).toBe(NT[linha][i]![1]);
      });
    }
  }
});

describe("C: página de rosto, resumo, incêndio e mineração", () => {
  it("rosto sem dano moral coletivo arbitrado: sem conta repetida e com os dois desembolsos", () => {
    const c = casoExpresso(CASO6);
    const m = txt(gerarMemoria(c, calcularCaso(c), META));
    expect(m).not.toMatch(/R\$ 0 = R\$ 0/);
    expect(m).toContain('Desembolso em dinheiro, antes do dano moral coletivo","R$ 0 (nenhuma parcela em dinheiro apurada; NT 026/2026, seção 8.1). O dano moral coletivo falta arbitrar.');
    expect(m).toContain("Dois desembolsos (seção 8.1)");
  });
  it("rosto com arbitramento: dois desembolsos com o dano moral coletivo arbitrado", () => {
    const c = casoExpresso({ ...CASO6, dmc: 5000 });
    const calc = calcularCaso(c);
    const pk = calcularExtrasDesmatamento(c, calc).pacote;
    const m = txt(gerarMemoria(c, calc, META));
    expect(m).toContain(`${reais(pk.doisDesembolsos!.dinheiro.valor)} com as parcelas que admitem espécie convertidas em dinheiro, contra ${reais(pk.doisDesembolsos!.especie.valor)} com elas em espécie`);
    expect(pk.doisDesembolsos!.especie.valor).toBeCloseTo(5000, 2);
  });
  it("resumo: linha do pagamento em dinheiro das parcelas que admitem espécie e frase da ação civil pública", () => {
    const c = casoExpresso({ ...CASO6, dmc: 5000 });
    const calc = calcularCaso(c);
    const pk = calcularExtrasDesmatamento(c, calc).pacote;
    const r = txt(gerarResumoReuniao(c, calc, META));
    // 1.5.8, item E.3: as formas lado a lado substituem a linha "Se o responsável preferir pagar em dinheiro".
    expect(r).toContain(`Pagar em dinheiro o que admite espécie: ${reais(pk.doisDesembolsos!.dinheiro.valor)} em dinheiro`);
    expect(r).toContain("Na ação civil pública, pede-se também juros de mora desde o evento (Súmula 54 do STJ; Tema Repetitivo 440; AgInt no REsp 1.990.643/PR).");
    expect(FRASE_CORRECAO_DMC).toContain("(Súmula 54 do STJ; Tema Repetitivo 440; AgInt no REsp 1.990.643/PR).");
  });
  it("incêndio e mineração sem arbitramento: o subtotal aparece com o número", () => {
    const i = aplicarReferenciasIncendio(exemploIncendioNT027(), T);
    i.danoMoral.valorArbitrado = null;
    const ri = calcularIncendio(i);
    const ci = ri.cenarios[0]!;
    if (!ci.comDmc.dinheiroComDmc) expect(txt(gerarMemoriaIncendio(i, ri, META))).toContain(`${reais(ci.dinheiro.valor)}, mais o dano moral coletivo, que falta arbitrar`);
    const m = aplicarReferenciasMineracao(exemploMineracaoComProveito(), T);
    m.danoMoral.valorArbitrado = null;
    const rm = calcularMineracao(m);
    const cm = rm.cenarios[0]!;
    if (!cm.comDmc.dinheiroComDmc) expect(txt(gerarMemoriaMineracao(m, rm, META))).toContain(`${reais(cm.esforco.valor)}, mais o dano moral coletivo, que falta arbitrar`);
    expect(ci.comDmc.dinheiroComDmc === null || cm.comDmc.dinheiroComDmc === null).toBe(true);
  });
});

describe("D: municípios, fontes e data", () => {
  it("nome oficial do IBGE em telas e documentos; a busca do VTN segue a chave da Receita", () => {
    expect(nomeOficialMunicipio(T, "ARAGUAINA")).toBe("Araguaína");
    expect(nomeOficialMunicipio(T, "FORTALEZA DO TABOCAO")).toBe("Tabocão");
    expect(valorTerraDoMunicipio(T, "Araguaína", "pastagem_plantada")?.foraDaTabela).toBe(false);
    expect(valorTerraDoMunicipio(T, "ARAGUAINA", "pastagem_plantada")?.param.valor).toBe(valorTerraDoMunicipio(T, "Araguaína", "pastagem_plantada")?.param.valor);
    expect(valorTerraDoMunicipio(T, "Tabocão", "pastagem_plantada")?.foraDaTabela).toBe(false);
    expect(municipiosVtn(T)).toContain("Araguaína");
    expect(municipiosVtn(T).some((m) => /^[A-ZÇÃÕÁÉÍÓÚ ]+$/.test(m) && m.length > 3)).toBe(false);
    const c = casoExpresso(CASO6);
    expect(c.pacote.municipio).toBe("Araguaína");
    const calc = calcularCaso(c);
    for (const d of [gerarMemoria(c, calc, META), gerarResumoReuniao(c, calc, META), gerarFicha(c, calc, META)]) {
      expect(txt(d)).not.toContain("ARAGUAINA");
      expect(txt(d)).not.toMatch(/\.;/);
    }
  });
});

/** Gerador com semente fixa (Park-Miller), para que os 20 casos se repitam a cada execução. */
function gerador(semente: number): () => number {
  let s = semente;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

describe("E.4: coerência entre telas e documentos em 20 casos aleatórios de faixa 1", () => {
  const aleat = gerador(155);
  const escolha = <X,>(xs: readonly X[]): X => xs[Math.floor(aleat() * xs.length)]!;
  const iso = (d: Date): string => d.toISOString().slice(0, 10);
  const municipios = TABELAS.vtn.linhas.map((l) => l.municipio);
  for (let k = 1; k <= 20; k++) {
    const ha = Math.round((0.5 + aleat() * 18.5) * 100) / 100;
    const rl = aleat() < 0.3 ? Math.round(ha * aleat() * 50) / 100 : 0;
    const t0 = new Date(Date.UTC(2017 + Math.floor(aleat() * 9), Math.floor(aleat() * 12), 1 + Math.floor(aleat() * 27)));
    const t1 = new Date(Math.min(Date.UTC(2026, 11, 18), t0.getTime() + (0.3 + aleat() * 8) * 365.25 * 864e5));
    const naoIsolada = aleat() < 0.2;
    const isol = new Date(t0.getTime() + aleat() * (t1.getTime() - t0.getTime()));
    const o = {
      id: `aleatorio-${k}`,
      ha,
      rl,
      t0: iso(t0),
      t1: iso(t1),
      isolamento: naoIsolada ? null : iso(isol),
      fito: escolha(["cerrado_denso_tipico_ralo", "campo_sujo_parque_cerrado", "cerradao"] as const),
      uso: escolha(["pastagem", "abandono"] as const),
      municipio: escolha(municipios),
      col: escolha([10, 15, 25] as const),
      dmc: aleat() < 0.5 ? Math.round(1000 + aleat() * 20000) : null,
      // 1.5.6: varia também a prova do início da recuperação depois do isolamento.
      inicio: escolha(["sim", "nao", "nao_apurado"] as const),
    };
    it(`caso ${k}: ${o.ha} ha, evento ${o.t0}, acordo ${o.t1}, isolamento ${o.isolamento ?? "não isolada"} (início: ${o.inicio}), ${o.col} anos, ${o.dmc ? "com" : "sem"} arbitramento`, () => {
      const c = casoExpresso(o);
      const calc = calcularCaso(c);
      const ex = calcularExtrasDesmatamento(c, calc);
      expect(ex.rito.faixa).toBe(1);
      expect(divergencias(c)).toEqual([]);
    });
  }
});
