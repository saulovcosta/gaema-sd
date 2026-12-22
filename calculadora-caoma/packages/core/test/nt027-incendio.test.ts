/**
 * Testes obrigatórios do módulo de incêndio: reproduzem os números da NT 027/2026
 * (seção 3.3, seção 6, Quadro 3 e Anexo II). Valores hipotéticos da própria nota.
 * Se uma fórmula não reproduzir um valor, o teste falha: não se ajusta constante.
 */
import { describe, expect, it } from "vitest";
import { TABELAS } from "../../params/src/index";
import {
  aplicarReferenciasIncendio,
  calcularIncendio,
  exemploIncendioNT027,
  exemploIncendioResidual,
  HA_ANO_POR_HA_PROJETO,
  perdaAte,
  perdaInterina,
  type CasoIncendio,
} from "../src/index";

function perto(valor: number, esperado: number, tolerancia: number): void {
  expect(Math.abs(valor - esperado), `${valor} ≠ ${esperado} (±${tolerancia})`).toBeLessThanOrEqual(tolerancia);
}

function calc(c: CasoIncendio) {
  return calcularIncendio(aplicarReferenciasIncendio(c, TABELAS));
}

describe("Convenção de compensação (seção 3.3)", () => {
  it("um hectare de projeto devolve 20,25 ha-ano: 6,75 na subida e 13,5 no patamar", () => {
    expect(HA_ANO_POR_HA_PROJETO).toBe(20.25);
  });
});

describe("Perda interina do exemplo (seção 3.3 e Quadro 3)", () => {
  const r = calc(exemploIncendioNT027());
  it("sem erro bloqueante", () => {
    expect(r.problemas.filter((p) => p.nivel === "erro")).toEqual([]);
  });
  it("10 ha × 0,6 × 3 anos ÷ 2 = 9 ha-ano", () => perto(r.perda?.interina.valor ?? NaN, 9, 1e-12));
  it("toda a perda é anterior ao acordo, firmado depois da regeneração", () => {
    perto(r.perda?.passada.valor ?? NaN, 9, 1e-12);
    perto(r.perda?.futura.valor ?? NaN, 0, 1e-12);
  });
  it("compensação: 9 hectares-ano ponderados valem 9,53; ÷ 24,59 = 0,388 ha (seção 6 e Quadro 3)", () => {
    perto(r.compensacao?.ponderada?.Pc ?? NaN, 5 * 1.03 ** 2.5 + 3 * 1.03 ** 1.5 + 1.03 ** 0.5, 1e-9);
    perto(r.compensacao?.areaPerda.valor ?? NaN, 0.388, 0.0005);
  });
  it("sem proteção permanente, a conta simples: 9 ÷ 20,25 = 0,444 ha e R$ 844", () => {
    const c = exemploIncendioNT027();
    c.compensacao.permanencia = "trinta_anos";
    const s = calc(c);
    perto(s.compensacao?.areaPerda.valor ?? NaN, 9 / 20.25, 1e-12);
    perto(s.compensacao?.custo?.valor ?? NaN, (9 / 20.25) * 1898.15, 1e-9);
  });
  it("dano residual nulo", () => perto(r.compensacao?.areaResiduo.valor ?? NaN, 0, 1e-12));
  it("cerca de R$ 736 por condução: 0,3877 ha × R$ 1.898,15/ha (Portaria Ibama nº 118/2022 corrigida pelo IPCA até setembro de 2026)", () => {
    perto(r.compensacao?.custo?.valor ?? NaN, 736, 0.5);
  });
});

describe("Dano climático do exemplo (seção 3.5 e Quadro 3)", () => {
  const r = calc(exemploIncendioNT027());
  it("10 × 20 × 0,73 × 1.613 × 10⁻³ = 235,5 tCO₂", () => perto(r.clima?.emissaoCO2.valor ?? NaN, 235.5, 0.05));
  it("com 6%, 249,6 tCO₂e", () => perto(r.clima?.emissaoTotal.valor ?? NaN, 249.6, 0.05));
  it("a US$ 5,00 e câmbio de R$ 5,50: cerca de R$ 6.865", () => perto(r.clima?.valorIntegral.valor ?? NaN, 6865, 1));
  it("a conta guarda precisão total: o arredondamento é só da apresentação", () => {
    expect(r.clima?.emissaoCO2.valor).toBe(10 * 20 * 0.73 * 1613 * 1e-3);
  });
  it("rebrota espontânea não gera crédito: sem parecer de ganho adicional, a coluna do meio é igual à primeira", () => {
    expect(r.cenarios[1]?.dinheiro.valor).toBe(r.cenarios[0]?.dinheiro.valor);
  });
});

describe("Variação com perda final de 20% (seção 6 e Anexo II)", () => {
  const r = calc(exemploIncendioResidual());
  it("perda interina de 12 ha-ano", () => perto(r.perda?.interina.valor ?? NaN, 12, 1e-12));
  it("12,63 ÷ 24,59 = 0,51 ha pela perda e 2,75 ha pelos 2 ha equivalentes de dano residual; total de 3,26 ha", () => {
    perto(r.perda?.residualEquivalente.valor ?? NaN, 2, 1e-12);
    perto(r.compensacao?.areaPerda.valor ?? NaN, 0.51, 0.005);
    perto(r.compensacao?.areaResiduo.valor ?? NaN, 2.75, 0.005);
    perto(r.compensacao?.areaTotal.valor ?? NaN, 3.26, 0.005);
  });
  it("sem proteção permanente, 2 ÷ 0,9 = 2,22 ha", () => {
    const c = exemploIncendioResidual();
    c.compensacao.permanencia = "trinta_anos";
    perto(calc(c).compensacao?.areaResiduo.valor ?? NaN, 2 / 0.9, 1e-9);
  });
});

describe("Trajetória: parte anterior e posterior ao acordo", () => {
  it("com acordo no meio da regeneração, as duas partes somam a perda interina", () => {
    const t = { area: 10, d: 0.6, r: 0.2, espera: 1, T: 4 };
    const total = perdaInterina(t);
    perto(total, 10 * 0.6 * 1 + (10 * 0.8 * 4) / 2, 1e-12);
    const ate2 = perdaAte(t, 2);
    // 1 ano de espera (6) + 1 ano de queda: 10 × (0,6 − 0,1 × 1 ÷ 2) = 5,5
    perto(ate2, 6 + 5.5, 1e-12);
    perto(perdaAte(t, 100), total, 1e-12);
  });
});

describe("Travas do incêndio", () => {
  it("demais gases estimados em separado bloqueiam o acréscimo de 6%", () => {
    const c = exemploIncendioNT027();
    c.clima.demaisGasesEmSeparado = true;
    c.clima.demaisGasesTCO2e = { valor: 10, fonte: "parecer", dataBase: null, tabela: null };
    const r = calc(c);
    expect(r.problemas.some((p) => p.codigo === "gases.duplo" && p.nivel === "erro")).toBe(true);
    expect(r.clima).toBeNull();
  });
  it("crédito em espécie só com parecer e medida do termo, e limitado ao CO₂", () => {
    const c = exemploIncendioNT027();
    c.clima.ganhoAdicional = { tCO2: 1000, medidaDoTermo: "", parecer: "" };
    expect(calc(c).clima?.creditoAdicional).toBeNull();
    c.clima.ganhoAdicional = { tCO2: 1000, medidaDoTermo: "Controle de gramíneas exóticas", parecer: "Parecer técnico hipotético" };
    const r = calc(c);
    perto(r.clima?.creditoAdicional?.valor ?? NaN, 235.5, 0.05);
    // Os demais gases (14,1 tCO₂e) continuam em dinheiro: cerca de R$ 388.
    perto(r.cenarios[1]?.climaDinheiro?.valor ?? NaN, 0.06 * 235.498 * 27.5, 1);
  });
  it("queima restrita a pastagem desliga a perda interina e a emissão", () => {
    const c = exemploIncendioNT027();
    c.queimaRestrita = { resposta: "sim", evidencia: "vistoria" };
    const r = calc(c);
    expect(r.perda).toBeNull();
    expect(r.clima).toBeNull();
    expect(r.parcelas.find((p) => p.id === "clima")?.estado).toBe("nao_aplicavel");
    expect(r.parcelas.find((p) => p.id === "combate")).toBeDefined();
  });
  it("área sobreposta a desmatamento não gera segunda emissão", () => {
    const c = exemploIncendioNT027();
    const e = c.estratos[0];
    if (e) e.sobrepostaHa = 4;
    const r = calc(c);
    perto(r.clima?.emissaoCO2.valor ?? NaN, 6 * 20 * 0.73 * 1613e-3, 1e-9);
    perto(r.perda?.interina.valor ?? NaN, 6 * 0.6 * 3 / 2, 1e-12);
  });
  it("prejuízo de vizinho é recusado como custo de combate", () => {
    const c = exemploIncendioNT027();
    c.combate.houve = { resposta: "sim", evidencia: "notas" };
    c.combate.itens = [
      { id: "a", item: "Horas de brigada", data: "2022-09-02", valor: 3000, quemSuportou: "Município", jaRessarcido: 500, tipo: "direto", metodoRateio: "", natureza: "combate", fonte: "Relatório da brigada" },
      { id: "b", item: "Cerca queimada do vizinho", data: "2022-09-02", valor: 8000, quemSuportou: "Vizinho", jaRessarcido: 0, tipo: "direto", metodoRateio: "", natureza: "prejuizo_terceiro", fonte: "Orçamento" },
    ];
    const r = calc(c);
    expect(r.combate.total?.valor).toBe(2500);
    expect(r.combate.recusados).toHaveLength(1);
  });
  it("parcela sem prova nunca vira R$ 0: fica pendente e a memória sai parcial", () => {
    const r = calc(exemploIncendioNT027());
    const combate = r.parcelas.find((p) => p.id === "combate");
    expect(combate?.estado).toBe("pendente_prova");
    expect(combate?.valor).toBeNull();
    expect(r.cenarios[0]?.parcial).toBe(true);
  });
  it("sem nexo fundamentado, o documento de imputação fica bloqueado", () => {
    const c = exemploIncendioNT027();
    c.nexo = { ...c.nexo, origem: null, fundamentacao: "" };
    expect(calc(c).imputacao.permitida).toBe(false);
    c.nexo = { origem: "indeterminada", fundamentacao: "x", propagacao: "", deverDeAgir: "", provasPrevencao: "" };
    expect(calc(c).imputacao.permitida).toBe(false);
    c.nexo.origem = "confirmada";
    expect(calc(c).imputacao.permitida).toBe(true);
  });
});

describe("Rito e atribuição (seção 5 e Quadro 2)", () => {
  it("o exemplo fica na faixa 1, definitiva, e a atribuição sugerida é a Promotoria local", () => {
    const r = calc(exemploIncendioNT027());
    expect(r.rito.faixa).toBe(1);
    expect(r.rito.definitiva).toBe(true);
    expect(r.atribuicao.sugestoes.map((s) => [s.orgao, s.situacao])).toEqual([["local", "sugerida"]]);
  });
  it("não apurado nunca equivale a não: a faixa sobe até a mais exigente possível e a pendência fica registrada", () => {
    const c = exemploIncendioNT027();
    c.rito.vereda = { resposta: "nao_apurado", evidencia: "" };
    const r = calc(c);
    expect(r.rito.faixa).toBe(3);
    expect(r.rito.faixaMinima).toBe(1);
    expect(r.rito.definitiva).toBe(false);
    expect(r.rito.pendencias.map((p) => p.id)).toEqual(["vereda"]);
  });
  it("vereda leva à faixa 3, mas não muda a atribuição local", () => {
    const c = exemploIncendioNT027();
    c.rito.vereda = { resposta: "sim", evidencia: "imagem" };
    const r = calc(c);
    expect(r.rito.faixa).toBe(3);
    expect(r.atribuicao.sugestoes[0]?.orgao).toBe("local");
  });
  it("2.000 ha ou mais: faixa 3 e Promotoria Regional", () => {
    const c = exemploIncendioNT027();
    c.rito.areaCumulativaHa = 2500;
    const r = calc(c);
    expect(r.rito.faixa).toBe(3);
    expect(r.atribuicao.sugestoes.map((s) => s.orgao)).toEqual(["regional"]);
  });
  it("fogo sobreposto a desmatamento do ano: Gaema, frente de desmatamentos", () => {
    const c = exemploIncendioNT027();
    c.rito.sobrepostoDesmatamento = { resposta: "sim", evidencia: "cruzamento" };
    const r = calc(c);
    expect(r.atribuicao.sugestoes.some((s) => s.orgao === "gaema" && s.situacao === "sugerida")).toBe(true);
  });
});
