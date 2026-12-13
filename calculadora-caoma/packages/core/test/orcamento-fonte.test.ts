/** NT 026/2026, seção 5.4: fonte do orçamento e "quem não executa não paga menos" (J6 e J7). */
import { describe, expect, it } from "vitest";
import { calcularCaso, exemploSupressao91, type Caso, type Parametro } from "../src/index";

const p = (valor: number, fonte = "hipotético"): Parametro => ({ valor, fonte, dataBase: "2026-11-30", tabela: null });
const erros = (c: Caso) => calcularCaso(c).problemas.filter((e) => e.nivel === "erro").map((e) => e.codigo);

describe("J6: orçamento local substitui a referência; sem manutenção e monitoramento, bloqueio", () => {
  it("R$ 8.000/ha com responsável técnico e ART substitui o custo de referência da compensação", () => {
    const c = exemploSupressao91();
    c.compensacao.custoPorHa = p(8000, "orçamento local");
    c.orcamentos.compensacao = { ...c.orcamentos.compensacao, fonte: "orcamento_local", prazoAnos: 3, incluiManutencaoMonitoramento: true, responsavelTecnico: "Eng. hipotético", art: "ART hipotética" };
    expect(erros(c).filter((i) => i.startsWith("orcamento."))).toEqual([]);
    const r = calcularCaso(c);
    const ha = r.compensacao?.custoProjeto?.entradas.find((e) => e.nome.startsWith("Custo por hectare"));
    expect(ha?.valor).toContain("8.000");
  });
  it("sem a confirmação de manutenção e monitoramento: erro bloqueante", () => {
    const c = exemploSupressao91();
    c.compensacao.custoPorHa = p(8000, "orçamento local");
    c.orcamentos.compensacao = { ...c.orcamentos.compensacao, fonte: "orcamento_local", prazoAnos: 3, incluiManutencaoMonitoramento: false, responsavelTecnico: "Eng.", art: "ART" };
    expect(erros(c)).toContain("orcamento.compensacao");
  });
  it("sem ART, sem prazo ou sem valor: erro bloqueante", () => {
    const c = exemploSupressao91();
    c.orcamentos.recuperacao = { ...c.orcamentos.recuperacao, fonte: "orcamento_local", incluiManutencaoMonitoramento: true };
    expect(erros(c)).toContain("orcamento.recuperacao");
  });
});

describe("J7: quem não executa não paga menos", () => {
  const emDinheiro = (f: (c: Caso) => void): Caso => {
    const c = exemploSupressao91();
    c.compensacao.forma = "dinheiro";
    f(c);
    return c;
  };
  it("sem insumos próprios, o esforço em dinheiro fica igual ou acima do esforço em espécie", () => {
    const dinheiro = calcularCaso(emDinheiro(() => undefined)).compensacao?.custoProjeto?.valor ?? NaN;
    const especie = calcularCaso(exemploSupressao91()).compensacao?.custoProjeto?.valor ?? NaN;
    expect(dinheiro).toBeGreaterThanOrEqual(especie - 0.005);
  });
  it("com insumos próprios e orçamento de terceiro maior, vale o de terceiro", () => {
    const base = calcularCaso(emDinheiro(() => undefined)).compensacao?.custoProjeto?.valor ?? NaN;
    const c = emDinheiro((x) => {
      x.orcamentos.compensacao.insumosProprios = true;
      x.orcamentos.compensacao.orcamentoTerceiro = p((x.compensacao.custoPorHa.valor ?? 0) * 1.5, "orçamento de terceiro");
    });
    const v = calcularCaso(c).compensacao?.custoProjeto?.valor ?? NaN;
    expect(v).toBeGreaterThan(base);
    expect(erros(c)).not.toContain("esforco.dinheiro");
  });
  it("com insumos próprios e orçamento de terceiro menor: erro com as duas contas", () => {
    const c = emDinheiro((x) => {
      x.orcamentos.compensacao.insumosProprios = true;
      x.orcamentos.compensacao.orcamentoTerceiro = p((x.compensacao.custoPorHa.valor ?? 0) * 0.5, "orçamento de terceiro");
    });
    const r = calcularCaso(c);
    const e = r.problemas.find((i) => i.codigo === "esforco.dinheiro");
    expect(e?.mensagem).toMatch(/esforço em dinheiro .* abaixo do esforço em espécie/);
  });
  it("com insumos próprios e sem orçamento de terceiro, vale o maior entre referência regional e Quadro A7", () => {
    const base = exemploSupressao91().compensacao.custoPorHa.valor ?? 0;
    const c = emDinheiro((x) => {
      x.orcamentos.compensacao.insumosProprios = true;
      x.orcamentos.compensacao.referenciaRegional = p(base * 2, "referência regional");
      x.orcamentos.compensacao.quadroA7PorHa = p(base, "Quadro A7");
    });
    const ref = calcularCaso(emDinheiro(() => undefined)).compensacao?.custoProjeto?.valor ?? NaN;
    expect(calcularCaso(c).compensacao?.custoProjeto?.valor).toBeCloseTo(ref * 2, 2);
  });
});
