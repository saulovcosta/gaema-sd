/**
 * Testes obrigatórios do módulo de mineração: reproduzem os números da NT 028/2026
 * (seção 6, Quadro 3 e Anexo II). Valores hipotéticos da própria nota.
 */
import { describe, expect, it } from "vitest";
import { TABELAS } from "../../params/src/index";
import {
  aplicarReferenciasMineracao,
  calcularMineracao,
  exemploMineracaoComProveito,
  exemploMineracaoNT028,
  linhaVazia,
  pagamentoVazio,
  type CasoMineracao,
} from "../src/index";

function perto(valor: number, esperado: number, tol: number): void {
  expect(Math.abs(valor - esperado), `${valor} ≠ ${esperado} (±${tol})`).toBeLessThanOrEqual(tol);
}
const calc = (c: CasoMineracao) => calcularMineracao(aplicarReferenciasMineracao(c, TABELAS));

describe("Exemplo da cascalheira (seção 6 e Quadro 3)", () => {
  const r = calc(exemploMineracaoNT028());
  it("sem erro bloqueante", () => expect(r.problemas.filter((p) => p.nivel === "erro")).toEqual([]));
  it("perda passada: 2 ha × 1 × 2 anos = 4 ha-ano", () => perto(r.perda?.passada.valor ?? NaN, 4, 1e-12));
  it("perda futura: 2 ha × (1 + 0,3) ÷ 2 × 20 anos = 26 ha-ano", () => perto(r.perda?.futura.valor ?? NaN, 26, 1e-12));
  it("4 + 26 = 30 ha-ano", () => perto(r.perda?.interina.valor ?? NaN, 30, 1e-12));
  it("compensação da perda: 24,78 ÷ 24,59 = 1,008 ha", () => perto(r.compensacao?.areaPerda.valor ?? NaN, 1.008, 0.0005));
  it("residual: 11,24 ÷ 24,59 = 0,457 ha", () => perto(r.compensacao?.areaResiduo.valor ?? NaN, 0.457, 0.0005));
  it("compensação total: 1,465 ha", () => perto(r.compensacao?.areaTotal.valor ?? NaN, 1.465, 0.0005));
  it("sem proteção permanente, a conta simples: 1,4815 + 0,6667 = 2,1481 ha e R$ 4.078", () => {
    const c = exemploMineracaoNT028();
    c.compensacao.permanencia = "trinta_anos";
    const s = calc(c);
    perto(s.compensacao?.areaTotal.valor ?? NaN, 30 / 20.25 + 0.6 / 0.9, 1e-9);
    perto(s.compensacao?.custo?.valor ?? NaN, 4078, 1);
  });
  it("cerca de R$ 2.780 por condução (1,4645 ha × R$ 1.898,15/ha, Portaria Ibama nº 118/2022 corrigida pelo IPCA)", () => perto(r.compensacao?.custo?.valor ?? NaN, 2780, 1));
  it("plano: R$ 30.000/ha × 2 ha = R$ 60.000 (obrigação de fazer)", () => perto(r.recuperacao?.valor ?? NaN, 60000, 1e-9));
  it("clima: 2 × 40 × 3,67 = 293,6 tCO₂", () => perto(r.clima?.emissao.valor ?? NaN, 293.6, 1e-9));
  it("a US$ 5,00 e câmbio de R$ 5,50: cerca de R$ 8.074", () => perto(r.clima?.valorIntegral.valor ?? NaN, 8074, 1));
  it("proveito sem prova fica não quantificado, nunca R$ 0", () => {
    const p = r.parcelas.find((x) => x.id === "proveito");
    expect(p?.estado).toBe("pendente_prova");
    expect(p?.valor).toBeNull();
  });
  it("faixa 1, definitiva; atribuição local", () => {
    expect(r.rito.faixa).toBe(1);
    expect(r.rito.definitiva).toBe(true);
    expect(r.atribuicao.sugestoes[0]?.orgao).toBe("local");
  });
});

describe("Plantio total savânico na compensação (Quadro 3)", () => {
  it("1,4645 ha × R$ 19.374,87 = cerca de R$ 28.375", () => {
    const c = exemploMineracaoNT028();
    c.compensacao.tecnica = "plantio";
    c.compensacao.formacao = "savanica";
    perto(calc(c).compensacao?.custo?.valor ?? NaN, 28375, 1);
  });
});

describe("Proveito (seção 3.7)", () => {
  it("com volume, preço e custos provados: 30.000 m³ × R$ 4,00 = R$ 120.000", () => {
    perto(calc(exemploMineracaoComProveito()).proveito.exigivel?.valor ?? NaN, 120000, 1e-9);
  });
  it("preço oficial só supre a nota de venda com volume vendido provado", () => {
    const c = exemploMineracaoComProveito();
    c.proveito.origemPreco = "preco_oficial";
    c.proveito.volumeVendidoProvado = { resposta: "nao_apurado", evidencia: "" };
    const r = calc(c);
    expect(r.problemas.some((p) => p.codigo === "proveito.oficial")).toBe(true);
    expect(r.proveito.exigivel).toBeNull();
  });
  it("dedução federal só com documento e identidade reconhecida, até o limite do proveito, guardada à parte; CFEM nunca", () => {
    const c = exemploMineracaoComProveito();
    c.proveito.pagamentosFederais = [
      { ...pagamentoVazio("a"), tipo: "cfem", valor: 50000, documento: "guia" },
      { ...pagamentoVazio("b"), tipo: "restituicao", valor: 30000, documento: "acordo" },
      { ...pagamentoVazio("c"), tipo: "restituicao", valor: 200000, documento: "título", identidadeReconhecida: true, decisao: "decisão de identidade" },
    ];
    const r = calc(c);
    expect(r.proveito.bruto?.valor).toBe(120000);
    expect(r.proveito.deducao?.valor).toBe(120000);
    expect(r.proveito.exigivel?.valor).toBe(0);
    expect(r.proveito.naoAbatidos).toHaveLength(2);
  });
});

describe("Componentes, atributos e travas", () => {
  it("d = 1 fora da cava gera aviso", () => {
    const c = exemploMineracaoNT028();
    c.componentes.push({ id: "c2", tipo: "acesso", nome: "", areaHa: 0.5, vegetacaoSuprimidaHa: 0.5, fonte: "x" });
    c.linhas.push({ ...linhaVazia("l2", "c2", "acesso"), d: 1, T: 10, r: 0, atributo: "vegetação", fonte: "x" });
    expect(calc(c).problemas.some((p) => p.codigo === "linha.l2.d1")).toBe(true);
  });
  it("dois atributos no mesmo componente: entra o de maior perda, sem somar", () => {
    const c = exemploMineracaoNT028();
    c.linhas.push({ ...linhaVazia("l2", "c1"), atributo: "relevo", d: 1, T: 5, r: 0, fonte: "x" });
    perto(calc(c).perda?.interina.valor ?? NaN, 30, 1e-12);
  });
  it("pesos exigem justificativa e peso em cada linha", () => {
    const c = exemploMineracaoNT028();
    c.linhas.push({ ...linhaVazia("l2", "c1"), atributo: "relevo", d: 1, T: 5, r: 0, fonte: "x" });
    c.agregacao.regra = "pesos";
    const r = calc(c);
    expect(r.perda).toBeNull();
    expect(r.problemas.some((p) => p.codigo === "agregacao.justificativa")).toBe(true);
    expect(r.problemas.some((p) => p.codigo === "agregacao.peso.c1")).toBe(true);
  });
  it("pesos que passam de 1 bloqueiam o cálculo", () => {
    const c = exemploMineracaoNT028();
    c.linhas[0]!.peso = 0.7;
    c.linhas.push({ ...linhaVazia("l2", "c1"), atributo: "relevo", d: 1, T: 5, r: 0, peso: 0.4, fonte: "x" });
    c.agregacao = { regra: "pesos", justificativa: "parecer (exemplo)" };
    const r = calc(c);
    expect(r.perda).toBeNull();
    expect(r.problemas.some((p) => p.codigo === "agregacao.soma.c1" && p.nivel === "erro")).toBe(true);
  });
  it("pesos que somam menos de 1 também bloqueiam", () => {
    const c = exemploMineracaoNT028();
    c.linhas[0]!.peso = 0.5;
    c.linhas.push({ ...linhaVazia("l2", "c1"), atributo: "relevo", d: 1, T: 5, r: 0, peso: 0.3, fonte: "x" });
    c.agregacao = { regra: "pesos", justificativa: "parecer (exemplo)" };
    expect(calc(c).perda).toBeNull();
  });
  it("pesos 0,6 e 0,4: PI = 0,6 × 30 + 0,4 × 14 = 23,6 ha-ano; residual = 0,6 × 0,6 = 0,36 ha", () => {
    const c = exemploMineracaoNT028();
    c.linhas[0]!.peso = 0.6;
    c.linhas.push({ ...linhaVazia("l2", "c1"), atributo: "relevo", d: 1, T: 10, r: 0, peso: 0.4, fonte: "x" });
    c.agregacao = { regra: "pesos", justificativa: "parecer (exemplo)" };
    const r = calc(c);
    perto(r.perda?.interina.valor ?? NaN, 23.6, 1e-12);
    perto(r.perda?.residualEquivalente.valor ?? NaN, 0.36, 1e-12);
  });
  it("indício de mercúrio: faixa 3 e parcela pendente de perícia", () => {
    const c = exemploMineracaoNT028();
    c.agua.toxico = { resposta: "sim", evidencia: "relato" };
    const r = calc(c);
    expect(r.rito.faixa).toBe(3);
    expect(r.parcelas.find((p) => p.id === "contaminacao")?.estado).toBe("exige_pericia");
  });
  it("dano hídrico vira parcela não quantificada, sem hectare-ano", () => {
    const c = exemploMineracaoNT028();
    c.agua.atingida = { resposta: "sim", evidencia: "vistoria" };
    const p = calc(c).parcelas.find((x) => x.id === "agua");
    expect(p?.estado).toBe("pendente_prova");
    expect(p?.motivo).toContain("não quantificada");
  });
  it("garimpo com beneficiamento desconhecido nunca fica na faixa 1", () => {
    const c = exemploMineracaoNT028();
    c.rito.agregadosCeuAberto = { resposta: "nao", evidencia: "garimpo" };
    c.rito.garimpo = { resposta: "sim", evidencia: "" };
    c.agua.toxico = { resposta: "nao", evidencia: "triagem" };
    expect(calc(c).rito.faixaMinima).toBeGreaterThanOrEqual(2);
  });
  it("área acima de 2 ha sai da faixa 1 (convenção de triagem)", () => {
    const c = exemploMineracaoNT028();
    const comp = c.componentes[0];
    if (comp) comp.areaHa = 3;
    expect(calc(c).rito.faixa).toBe(2);
  });
  it("bem da União diverso do minério: alerta de atuação conjunta com o MPF", () => {
    const c = exemploMineracaoNT028();
    c.uniao.rioFederal = { resposta: "sim", evidencia: "rio Tocantins" };
    expect(calc(c).alertaUniao).toHaveLength(1);
  });
  it("supressão a partir de 20 ha sem autorização: Regional (o critério da supressão prevalece)", () => {
    const c = exemploMineracaoNT028();
    c.atribuicao.supressaoSemAutorizacaoHa = 25;
    expect(calc(c).atribuicao.sugestoes.map((s) => s.orgao)).toEqual(["regional"]);
  });
  it("Gaema de solos só com anuência do promotor natural", () => {
    const c = exemploMineracaoNT028();
    c.atribuicao.grandeEscala = { resposta: "sim", evidencia: "" };
    expect(calc(c).atribuicao.sugestoes.find((s) => s.orgao === "gaema")?.situacao).toBe("pendente");
    c.atribuicao.anuenciaPromotorNatural = { resposta: "sim", evidencia: "despacho" };
    expect(calc(c).atribuicao.sugestoes.find((s) => s.orgao === "gaema")?.situacao).toBe("sugerida");
  });
});
