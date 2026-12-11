/**
 * Testes obrigatórios: reproduzem os números da minuta anterior, conservados na NT 026/2026 (o incêndio da antiga seção 9.3 está hoje na NT 027/2026)
 * (seções 9.1, 9.2 e 9.3; Quadros A4, A10 e A11).
 *
 * Tolerância: 0,01 nos fatores e R$ 1 nos valores.
 * Se uma fórmula não reproduzir um valor, o teste deve falhar: não se ajusta
 * constante para o teste passar.
 */
import { describe, expect, it } from "vitest";
import {
  areaExigida,
  calcularCaso,
  comparacaoDeCenarios,
  creditosPrevistos,
  emissaoIncendio,
  emissaoSupressao,
  exemploIncendio93,
  exemploSupressao91,
  fatorComDesconto,
  fatorSimples,
  perdaFutura,
  perdaPassada,
  proveitoEconomico,
  revisaoNoMarco,
  simulacaoDefasagem,
  valorClima,
} from "../src/index";

const TOL_FATOR = 0.01;
const TOL_REAIS = 1;

function perto(valor: number, esperado: number, tolerancia: number): void {
  expect(Math.abs(valor - esperado), `${valor} ≠ ${esperado} (±${tolerancia})`).toBeLessThanOrEqual(tolerancia);
}

// Dados do exemplo da seção 9.1 (valores hipotéticos da nota).
const A = 10;
const td = 3;
const tR = 15;
const r = 0.1;
const d = 1;
const g = 0.9;
const tp = 15;
const C = 40;
const preco = 5;
const cambio = 5.5;
const custoConducao = 1900;
const custoPlantio = 19000;
const areaProjeto = 5.0;
const tco2PorHaProjeto = 132;

describe("Perda em hectares-ano (seção 5.3; Quadro 4)", () => {
  it("perda passada = A × d × (t1 − t0) = 30 ha-ano", () => {
    perto(perdaPassada(A, d, td), 30, 1e-9);
  });
  it("perda futura = A × (d + r)/2 × tR = 82,5 ha-ano", () => {
    perto(perdaFutura(A, d, r, tR), 82.5, 1e-9);
  });
  it("soma = 112,5 ha-ano", () => {
    perto(perdaPassada(A, d, td) + perdaFutura(A, d, r, tR), 112.5, 1e-9);
  });
});

describe("Fator simples (Quadro A10, última linha)", () => {
  const f = fatorSimples({ d, r, td, tR, g, tp });
  it("perda interina: 11,25 ÷ 20,25 = 0,556", () => {
    perto(f.perdaPorHa, 11.25, 1e-9);
    perto(f.ganhoPorHa, 20.25, 1e-9);
    perto(f.interina, 0.556, 0.001);
  });
  it("resíduo: 0,10 ÷ 0,90 = 0,111", () => {
    perto(f.residuo, 0.111, 0.001);
  });
  it("total 0,67, ou 6,67 ha para 10 ha", () => {
    perto(f.total, 0.67, TOL_FATOR);
    perto(f.total * A, 6.67, TOL_FATOR);
  });
});

describe("Fator com desconto de 3% ao ano (Quadro A10)", () => {
  const perm = fatorComDesconto({ d, r, td, tR, g, tp, permanente: true });
  const trinta = fatorComDesconto({ d, r, td, tR, g, tp, permanente: false });
  it("perda passada capitalizada: 3,14", () => perto(perm.passada, 3.14, TOL_FATOR));
  it("perda futura descontada: 7,06", () => perto(perm.futura, 7.06, TOL_FATOR));
  it("dano residual descontado: 2,17", () => perto(perm.residuoPerda, 2.17, TOL_FATOR));
  it("ganho do projeto permanente: 24,59", () => perto(perm.ganho, 24.59, TOL_FATOR));
  it("ganho do projeto garantido por 30 anos: 12,05", () => perto(trinta.ganho, 12.05, TOL_FATOR));
  it("fator com projeto permanente: 0,415 + 0,088 = 0,50", () => {
    perto(perm.interina, 0.415, 0.001);
    perto(perm.residuo, 0.088, 0.001);
    perto(perm.total, 0.5, TOL_FATOR);
  });
  it("só a perda interina, com projeto de 30 anos: 0,85", () => {
    perto(trinta.interina, 0.85, TOL_FATOR);
    expect(trinta.residuoSatisfeito).toBe(false);
  });
  it("área exigida: 5,0 ha com desconto e projeto permanente; 6,7 ha pela regra simples", () => {
    perto(areaExigida(A, perm.total), 5.03, TOL_FATOR);
    perto(areaExigida(A, fatorSimples({ d, r, td, tR, g, tp }).total), 6.67, TOL_FATOR);
  });
});

describe("Clima, supressão (seção 5.7)", () => {
  const e = emissaoSupressao(A, C);
  it("emissão: 10 × 40 × 3,67 = 1.468 tCO2", () => perto(e, 1468, 1e-9));
  it("valor: R$ 40.370", () => perto(valorClima(e, preco, cambio), 40370, TOL_REAIS));
  it("projeto adicional para remover a emissão: 11,1 ha", () => perto(e / tco2PorHaProjeto, 11.1, 0.05));
});

describe("Conta de carbono (seção 5.7; Quadro A11)", () => {
  const debito = emissaoSupressao(A, C);
  const previstos = creditosPrevistos({
    areaProjetoHa: areaProjeto,
    fixacaoProjetoTCO2PorHa: tco2PorHaProjeto,
    fracaoEstoqueRecomposta: 0.9,
    emissaoCO2: debito,
  });
  it("crédito previsto: 660 no projeto + 1.321 na área recuperada = 1.981", () => {
    perto(previstos.projeto, 660, 1e-9);
    perto(previstos.areaRecuperada, 1321, 0.5);
    perto(previstos.projeto + previstos.areaRecuperada, 1981, 0.5);
  });
  it("excedente de 513 tCO2 quando as duas áreas são creditadas", () => {
    perto(previstos.projeto + previstos.areaRecuperada - debito, 513, 0.5);
  });
  it("só o projeto: saldo de 808 tCO2 = R$ 22.220", () => {
    const saldo = debito - previstos.projeto;
    perto(saldo, 808, 1e-9);
    perto(valorClima(saldo, preco, cambio), 22220, TOL_REAIS);
  });
});

describe("Proveito econômico (seção 5.8)", () => {
  it("10 ha × R$ 300 × 3 anos = R$ 9.000", () => perto(proveitoEconomico(A, 300, 3), 9000, 1e-9));
});

describe("Incêndio (seção 9.3)", () => {
  const e = emissaoIncendio({ areaHa: 10, materialSecoTHa: 20, fatorCombustao: 0.73, fatorEmissao: 1613, acrescimoDemaisGases: true });
  it("emissão: 235,5 tCO2", () => perto(e.co2, 235.5, 0.05));
  it("com o acréscimo de 6%: 249,6 tCO2e", () => perto(e.co2e, 249.6, 0.05));
  it("valor: R$ 6.865", () => perto(valorClima(e.co2e, preco, cambio), 6865, TOL_REAIS));
  it("demais gases: 14,1 tCO2e, cerca de R$ 388", () => {
    perto(e.demaisGases, 14.1, 0.05);
    perto(valorClima(e.demaisGases, preco, cambio), 388, TOL_REAIS);
  });
});

describe("Revisão no marco de trajetória (seção 9.2)", () => {
  const rev = revisaoNoMarco({
    areaHa: A,
    deficitInicial: d,
    deficitResidual: r,
    prazoRecuperacaoAnos: tR,
    anosDesdeAcordo: 3,
    deficitMedioObservado: 0.94,
    deficitNoMarco: 0.88,
    deficitResidualProjetado: 0.1,
    prazoRestanteAnos: 15,
    compensacaoSatisfeitaHaAno: 0,
  });
  it("previsto para o marco: déficit de 82% e 27,3 ha-ano acumulados", () => {
    perto(rev.deficitPrevistoNoMarco, 0.82, 1e-9);
    perto(rev.perdaPrevistaAteMarco, 27.3, 1e-9);
  });
  it("perda observada 28,2 + projetada 73,5 = 101,7 ha-ano", () => {
    perto(rev.perdaObservada, 28.2, 1e-9);
    perto(rev.perdaProjetada, 73.5, 1e-9);
    perto(rev.perdaRevista, 101.7, 1e-9);
  });
  it("acréscimo de 19,2 ha-ano sobre os 82,5 estimados", () => {
    perto(rev.perdaFuturaEstimada, 82.5, 1e-9);
    perto(rev.variacao, 19.2, 1e-9);
  });
  it("a revisão nunca altera a perda anterior a t1", () => {
    expect(Object.keys(rev)).not.toContain("perdaPassada");
    perto(perdaPassada(A, d, td), 30, 1e-9);
  });
  it("no sentido inverso: 49,5 ha-ano, 33 abaixo da estimativa", () => {
    const menor = revisaoNoMarco({
      areaHa: A,
      deficitInicial: d,
      deficitResidual: r,
      prazoRecuperacaoAnos: tR,
      anosDesdeAcordo: 3,
      deficitMedioObservado: 0.75,
      deficitNoMarco: 0.5,
      deficitResidualProjetado: 0.1,
      prazoRestanteAnos: 9,
      compensacaoSatisfeitaHaAno: 0,
    });
    perto(menor.perdaRevista, 49.5, 1e-9);
    perto(menor.variacao, -33, 1e-9);
  });
});

describe("Simulação de defasagem em toneladas-ano (Quadro A11, texto final)", () => {
  const debito = emissaoSupressao(A, C);
  const sim = simulacaoDefasagem({
    debitoCO2: debito,
    anosAteAcordo: td,
    prazoRecuperacaoAnos: tR,
    prazoProjetoAnos: tp,
    creditoProjeto: 660,
    creditoAreaRecuperada: 0.9 * debito,
  });
  it("4.404 toneladas-ano antes do acordo", () => perto(sim.antesDoAcordo, 4404, 1e-9));
  it("cerca de 7.160 durante a recuperação", () => perto(sim.duranteRecuperacao, 7160, 5));
  it("o excedente iguala a soma cerca de 22 anos depois", () => {
    expect(sim.anosParaIgualar).not.toBeNull();
    perto(sim.anosParaIgualar ?? 0, 22, 1);
  });
});

describe("Caso completo da seção 9.1 pelo orquestrador", () => {
  const calc = calcularCaso(exemploSupressao91());
  it("não há erro bloqueante", () => {
    expect(calc.problemas.filter((p) => p.nivel === "erro")).toEqual([]);
  });
  it("perda: 30 + 82,5 = 112,5 ha-ano", () => {
    perto(calc.perda!.passada.valor, 30, 1e-6);
    perto(calc.perda!.futura.valor, 82.5, 1e-6);
    perto(calc.perda!.total.valor, 112.5, 1e-6);
  });
  it("compensação: 6,67 ha (simples) e 5,03 ha (desconto, permanente)", () => {
    perto(calc.compensacao!.simples.areaTotal.valor, 6.67, TOL_FATOR);
    perto(calc.compensacao!.desconto.areaTotal.valor, 5.03, TOL_FATOR);
  });
  it("clima: 1.468 tCO2 = R$ 40.370", () => {
    perto(calc.clima!.emissaoCO2.valor, 1468, 1e-6);
    perto(calc.clima!.valorIntegral.valor, 40370, TOL_REAIS);
  });
  it("obrigações de fazer: R$ 28.500", () => {
    perto(calc.cenarios!.fazer.valor, 28500, TOL_REAIS);
  });
  it("cenário 1 (conta de carbono com as duas áreas): pecúnia R$ 9.000, total R$ 37.500", () => {
    const c = calc.cenarios!.lista[0]!;
    perto(c.pecunia.valor, 9000, TOL_REAIS);
    perto(c.esforcoTotal.valor, 37500, TOL_REAIS);
  });
  it("cenário 2 (só o projeto): saldo 808 tCO2 = R$ 22.220; total R$ 59.720", () => {
    const c = calc.cenarios!.lista[1]!;
    perto(c.saldoClimaTCO2.valor, 808, 1e-6);
    perto(c.saldoClimaReais.valor, 22220, TOL_REAIS);
    perto(c.pecunia.valor, 31220, TOL_REAIS);
    perto(c.esforcoTotal.valor, 59720, TOL_REAIS);
  });
  it("cenário 3 (clima em dinheiro): pecúnia R$ 49.370; total R$ 77.870", () => {
    const c = calc.cenarios!.lista[2]!;
    perto(c.pecunia.valor, 49370, TOL_REAIS);
    perto(c.esforcoTotal.valor, 77870, TOL_REAIS);
  });
  it("configuração mais onerosa (plantio e valor dos serviços): R$ 464.370", () => {
    perto(calc.cenarios!.maisOneroso!.valor, 464370, TOL_REAIS);
  });
  it("por hectare: R$ 3.750, R$ 5.972 e R$ 7.787", () => {
    const [c1, c2, c3] = calc.cenarios!.lista;
    perto(c1!.esforcoPorHa.valor, 3750, TOL_REAIS);
    perto(c2!.esforcoPorHa.valor, 5972, TOL_REAIS);
    perto(c3!.esforcoPorHa.valor, 7787, TOL_REAIS);
  });
  it("conferência pelo valor dos serviços: R$ 225.000 (não entra no total)", () => {
    perto(calc.conferencia!.valorServicos!.valor, 225000, TOL_REAIS);
  });
  it("área recuperada sem proteção permanente: crédito zero e cenário 1 igual ao 2", () => {
    const caso = exemploSupressao91();
    caso.contaCarbono.areaRecuperada.regimeProtecao = "nenhum";
    const semProtecao = calcularCaso(caso);
    perto(semProtecao.contaCarbono!.areaRecuperada.aceitoPrevisto.valor, 0, 1e-9);
    perto(semProtecao.cenarios!.lista[0]!.esforcoTotal.valor, 59720, TOL_REAIS);
  });
});

describe("Caso de incêndio da seção 9.3 pelo orquestrador", () => {
  const calc = calcularCaso(exemploIncendio93());
  it("não há erro bloqueante", () => {
    expect(calc.problemas.filter((p) => p.nivel === "erro")).toEqual([]);
  });
  it("perda interina: 10 × 0,6 × 3/2 = 9 ha-ano, toda anterior ao acordo", () => {
    perto(calc.perda!.passada.valor, 9, 1e-6);
    perto(calc.perda!.futura.valor, 0, 1e-9);
  });
  it("emissão: 235,5 tCO2; 249,6 tCO2e; R$ 6.865", () => {
    perto(calc.clima!.emissaoCO2.valor, 235.5, 0.05);
    perto(calc.clima!.emissaoTotal.valor, 249.6, 0.05);
    perto(calc.clima!.valorIntegral.valor, 6865, TOL_REAIS);
  });
  it("fator de compensação cai para cerca de 0,04 (Anexo III)", () => {
    perto(calc.compensacao!.desconto.fatorTotal.valor, 0.04, TOL_FATOR);
  });
});

describe("Tempo de espera e cenário de referência (seções 5.2, 5.3 e 9.1; Quadro 4)", () => {
  it("fórmula da nota com espera zero dá os mesmos 82,5 ha-ano: 10 × [1,0 × 0 + 0,9 × 15/2 + 0,1 × 15]", () => {
    perto(perdaFutura(A, d, r, tR, 0), 82.5, 1e-9);
    perto(perdaFutura(A, d, r, tR), 82.5, 1e-9);
  });

  it("cenário de referência do Quadro 4: 10 × [1,0 × 1 + 0,9 × 20/2 + 0,1 × 20] = 120 ha-ano", () => {
    perto(perdaFutura(A, d, r, 20, 1), 120, 1e-9);
  });

  it("horizonte comum da seção 9.1: a curva pactuada chega a 88,5 ha-ano e a diferença é de 31,5 (e não 37,5)", () => {
    const c = comparacaoDeCenarios({ areaHa: A, deficitResidual: r, futuraPactuada: 82.5, fimPactuada: 15, futuraReferencia: 120, fimReferencia: 21 });
    perto(c.pactuadaEstendida, 88.5, 1e-9);
    perto(c.referenciaEstendida, 120, 1e-9);
    perto(c.diferenca, 31.5, 1e-9);
  });

  it("o exemplo 9.1 traz a linha informativa de 120 ha-ano e a diferença de 31,5, sem mudar nenhum total", () => {
    const calc = calcularCaso(exemploSupressao91());
    perto(calc.perda?.referencia?.valor ?? NaN, 120, 1e-9);
    perto(calc.perda?.diferencaReferencia?.valor ?? NaN, 31.5, 1e-9);
    perto(calc.perda?.total.valor ?? NaN, 112.5, 1e-9);
    perto(calc.cenarios?.lista[2]?.esforcoTotal.valor ?? NaN, 77870, TOL_REAIS);
  });

  it("com espera, o fator com desconto confere com a soma direta, ano a ano, no ponto médio", () => {
    const D = 2;
    const direto =
      Array.from({ length: D }, (_, k) => d * Math.pow(1.03, -(k + 0.5))).reduce((s, v) => s + v, 0) +
      Array.from({ length: tR }, (_, k) => (d - ((d - r) * (k + 0.5)) / tR) * Math.pow(1.03, -(D + k + 0.5))).reduce((s, v) => s + v, 0);
    const f = fatorComDesconto({ d, r, td, tR, g, tp, espera: D, permanente: true });
    perto(f.futura, direto, 1e-9);
    const semEspera = fatorComDesconto({ d, r, td, tR, g, tp, permanente: true });
    expect(f.futura).toBeGreaterThan(semEspera.futura);
    expect(f.residuoPerda).toBeLessThan(semEspera.residuoPerda);
    perto(fatorComDesconto({ d, r, td, tR, g, tp, espera: 0, permanente: true }).total, semEspera.total, 1e-12);
  });

  it("com espera, a perda do caso segue a fórmula da nota e a revisão parte da mesma trajetória", () => {
    const caso = exemploSupressao91();
    caso.perda.esperaAnos = 1;
    caso.perda.prazoRecuperacaoAnos = 20;
    const calc = calcularCaso(caso);
    perto(calc.perda?.futura.valor ?? NaN, 120, 1e-9);
    expect(calc.perda?.futura.formula).toContain("d × D");
    const rev = revisaoNoMarco({ areaHa: A, deficitInicial: d, deficitResidual: r, prazoRecuperacaoAnos: 20, esperaAnos: 1, anosDesdeAcordo: 1, deficitMedioObservado: 1, deficitNoMarco: 1, deficitResidualProjetado: r, prazoRestanteAnos: 20, compensacaoSatisfeitaHaAno: 0 });
    perto(rev.deficitPrevistoNoMarco, 1, 1e-9);
    perto(rev.perdaPrevistaAteMarco, 10, 1e-9);
    perto(rev.perdaFuturaEstimada, 120, 1e-9);
    perto(rev.variacao, 0, 1e-9);
  });

  it("espera negativa é recusada", () => {
    const caso = exemploSupressao91();
    caso.perda.esperaAnos = -1;
    expect(calcularCaso(caso).problemas.some((p) => p.codigo === "espera.valor" && p.nivel === "erro")).toBe(true);
  });
});
