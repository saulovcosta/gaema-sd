/**
 * Situações particulares da NT 026/2026 (versão 1.2.0), sobre o exemplo da seção 9.1:
 * A = 10 ha, d = 100%, r = 10%, tA − tE = 3 anos, Tr = 15 anos, sem espera. Base: 30 + 82,5 = 112,5 ha-ano.
 */
import { describe, expect, it } from "vitest";
import { calcularCaso, calcularExtrasDesmatamento, exemploRevisao92, exemploSupressao91, gerarMemoria, type Caso } from "../src/index";

const perto = (v: number | undefined, e: number, tol = 1e-9): void => expect(Math.abs((v ?? NaN) - e), `${v} ≠ ${e}`).toBeLessThanOrEqual(tol);
const com = (f: (c: Caso) => void): Caso => {
  const c = exemploSupressao91();
  f(c);
  return c;
};
const erros = (c: Caso): string[] => calcularCaso(c).problemas.filter((p) => p.nivel === "erro").map((p) => p.codigo);

describe("Início da recuperação comprovado antes do acordo (seções 4 e 8.1, i)", () => {
  const c = com((x) => (x.perda.inicioAntecipado = { data: "2025-12-10", deficitNoAcordo: 0.8, prova: "relatório técnico" }));
  const k = calcularCaso(c);
  it("perda passada segue a trajetória observada: 10 × 1 × 2 + 10 × (1 + 0,8)/2 × 1 = 29 ha-ano", () => perto(k.perda?.passada.valor, 29));
  it("perda futura parte do déficit no acordo pelo prazo restante (15 − 1): 10 × (0,8 + 0,1)/2 × 14 = 63 ha-ano", () => perto(k.perda?.futura.valor, 63));
  it("total 92 ha-ano, menos que os 112,5 sem o início antecipado", () => perto(k.perda?.total.valor, 92));
  it("sem prova, não conta", () => expect(erros(com((x) => (x.perda.inicioAntecipado = { data: "2025-12-10", deficitNoAcordo: 0.8, prova: "" })))).toContain("antecipado.prova"));
  it("déficit no acordo acima do inicial é recusado", () => expect(erros(com((x) => (x.perda.inicioAntecipado = { data: "2025-12-10", deficitNoAcordo: 1.2, prova: "p" })))).toContain("antecipado.deficit"));
});

describe("Autorização válida posterior (seção 5.2)", () => {
  const c = com((x) => (x.autorizacaoPosterior = { data: "2025-12-10", areaCobertaHa: 4, conferida: { resposta: "sim", evidencia: "vistoria" }, documento: "autorização n. 0 (exemplo)" }));
  const k = calcularCaso(c);
  it("perda passada: 6 × 1 × 3 + 4 × 1 × 2 = 26 ha-ano", () => perto(k.perda?.passada.valor, 26));
  it("perda futura só na parte não coberta: 6 × 0,55 × 15 = 49,5 ha-ano", () => perto(k.perda?.futura.valor, 49.5));
  it("dano residual só na parte não coberta: 6 × 0,1 = 0,6 ha", () => perto(k.perda?.residualHaEquivalente.valor, 0.6));
  it("recomposição em espécie só na parte não coberta: 6 × R$ 1.900 = R$ 11.400", () => perto(k.cenarios?.fazerParcelas[0]?.valor, 11400));
  it("sem conferência do polígono, das condições e das compensações, não produz efeito", () => {
    const x = com((y) => (y.autorizacaoPosterior = { data: "2025-12-10", areaCobertaHa: 4, conferida: { resposta: "nao_apurado", evidencia: "" }, documento: "doc" }));
    expect(erros(x)).toContain("autorizacao.conferida");
  });
  it("lembra o proveito do licenciamento evitado e da antecipação", () => expect(k.problemas.some((p) => p.codigo === "autorizacao.proveito")).toBe(true));
});

describe("Compensação do SNUC já cumprida (seção 3.7)", () => {
  const base = calcularCaso(exemploSupressao91()).compensacao?.areaExigida.valor ?? NaN;
  it("desconta da área exigida a área de projeto comprovada (1 ha)", () => {
    const k = calcularCaso(com((x) => (x.compensacao.snuc = { areaCumpridaHa: 1, perdaSatisfeita: "perda passada", prova: "termo" })));
    perto(k.compensacao?.areaExigida.valor, base - 1, 1e-9);
  });
  it("sem prova e sem a perda satisfeita, não desconta", () => {
    const x = com((y) => (y.compensacao.snuc = { areaCumpridaHa: 1, perdaSatisfeita: "", prova: "" }));
    expect(erros(x)).toContain("snuc.prova");
  });
});

describe("Orçamento completo do projeto (Anexo III e seção 8.2)", () => {
  const p = (v: number) => ({ valor: v, fonte: "orçamento (exemplo)", dataBase: "2026-12-10", tabela: null });
  const k = calcularCaso(
    com((x) => {
      x.compensacao.custosAdicionais = { terraOuServidao: p(4000), garantia: p(1000), monitoramento: p(2000) };
      x.recuperacao.monitoramento = p(3000);
    }),
  );
  it("projeto: 5 ha × R$ 1.900 + R$ 4.000 + R$ 1.000 + R$ 2.000 = R$ 16.500", () => perto(k.compensacao?.custoProjeto?.valor, 16500));
  it("obrigações de fazer: R$ 19.000 + R$ 3.000 (monitoramento) + R$ 16.500 = R$ 38.500", () => perto(k.cenarios?.fazer.valor, 38500));
});

describe("Troca de técnica no marco (seção 5.4)", () => {
  const c = exemploRevisao92();
  for (const rv of c.revisoes) rv.trocaTecnica = { nova: "plantio", custoPorHa: 16000, motivo: "cobertura abaixo do indicador (exemplo)" };
  const k = calcularCaso(c);
  it("custo para concluir: 10 ha × R$ 16.000 = R$ 160.000, separado do acréscimo de perda", () => perto(k.revisoes[0]?.custoConcluir?.valor, 160000));
  it("o acréscimo de perda do marco não muda (19,2 ha-ano)", () => perto(k.revisoes[0]?.variacao, calcularCaso(exemploRevisao92()).revisoes[0]?.variacao ?? NaN));
});

describe("Deduções de outra esfera (seção 7.1 e Quadro 2)", () => {
  const ded = (x: Partial<Caso["deducoes"][number]>) => ({ id: "d", tipo: "projeto_orgao_ambiental" as const, esfera: "administrativa" as const, parcela: "proveito", descricao: "pago", valor: 1000, prova: "guia", multa: false, ...x }) as Caso["deducoes"][number];
  const ex = (c: Caso) => calcularExtrasDesmatamento(c, calcularCaso(c)).deducoes;
  it("abate R$ 1.000 pagos pelo mesmo objeto (proveito)", () => perto(ex(com((x) => (x.deducoes = [ded({})]))).total?.valor, 1000));
  it("a multa nunca se abate", () => {
    const r = ex(com((x) => (x.deducoes = [ded({ multa: true })])));
    expect(r.total).toBeNull();
    expect(r.recusadas[0]?.motivo).toContain("sanção");
  });
  it("1.3.1: tipos de sanção nunca se abatem, cada um com a sua mensagem", () => {
    for (const [tipo, trecho] of [["multa_administrativa", "CF, art. 225, § 3º"], ["multa_convertida", "Decreto nº 6.514/2008, arts. 141 e 143"], ["multa_penal", "sanção penal"], ["servicos_comunidade", "sanção penal"]] as const) {
      const r = ex(com((x) => (x.deducoes = [ded({ tipo })])));
      expect(r.total, tipo).toBeNull();
      expect(r.recusadas[0]?.motivo, tipo).toContain(trecho);
    }
  });
  it("1.3.1: tipos reparatórios abatem pelo mesmo objeto, com a base legal no quadro", () => {
    for (const [tipo, base] of [["prestacao_pecuniaria", "art. 12"], ["composicao_transacao", "art. 27"], ["reparacao_suspensao", "art. 28, I"], ["valor_minimo_sentenca", "art. 20"], ["projeto_orgao_ambiental", "órgão ambiental"]] as const) {
      const c = com((x) => (x.deducoes = [ded({ tipo })]));
      perto(ex(c).total?.valor, 1000);
      expect(JSON.stringify(gerarMemoria(c, calcularCaso(c), { dataEmissao: "2026-12-11", versaoAplicativo: "t" }).blocos), tipo).toContain(base);
    }
  });
  it("1.3.1: sem tipo escolhido, não abate", () => expect(ex(com((x) => (x.deducoes = [ded({ tipo: null })]))).total).toBeNull());
  it("sem prova, não abate", () => expect(ex(com((x) => (x.deducoes = [ded({ prova: "" })]))).total).toBeNull());
  it("só até o valor da parcela: R$ 50.000 contra R$ 9.000 de proveito abate R$ 9.000", () => perto(ex(com((x) => (x.deducoes = [ded({ valor: 50000 })]))).total?.valor, 9000));
  it("não muda o valor do dano: as parcelas continuam iguais", () => {
    const c = com((x) => (x.deducoes = [ded({})]));
    expect(calcularCaso(c).proveito?.valor).toBe(calcularCaso(exemploSupressao91()).proveito?.valor);
  });
});
