import { describe, expect, it } from "vitest";
import { TABELAS } from "../../params/src/index";
import {
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  calcularCaso,
  calcularIncendio,
  calcularMineracao,
  clonarCaso,
  exemploIncendioNT027,
  exemploMineracaoNT028,
  exemploSupressao91,
  INDICADORES_DESMATAMENTO,
  INDICADORES_INCENDIO,
  INDICADORES_MINERACAO,
  quadroSensibilidade,
  VARIAVEIS_DESMATAMENTO,
  VARIAVEIS_INCENDIO,
  VARIAVEIS_MINERACAO,
  type CasoIncendio,
  type CasoMineracao,
} from "../src/index";

const copia = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const efeito = (q: ReturnType<typeof quadroSensibilidade>, v: string, i: string) => q.linhas.find((l) => l.variavel === v)?.efeitos.find((e) => e.indicador === i);

describe("Quadro 'o que move o resultado'", () => {
  it("incêndio: custo por hectare ±10% move a compensação em ±R$ 70,24 (0,4444 ha × R$ 158,05)", () => {
    const caso = aplicarReferenciasIncendio(exemploIncendioNT027(), TABELAS);
    const q = quadroSensibilidade(caso, (c: CasoIncendio) => calcularIncendio(aplicarReferenciasIncendio(c, TABELAS)), copia, VARIAVEIS_INCENDIO, INDICADORES_INCENDIO, 0.1);
    const e = efeito(q, "custoComp", "custoComp");
    expect(e?.base).toBeCloseTo(702.44, 2);
    expect(e?.mais).toBeCloseTo(70.24, 2);
    expect(e?.menos).toBeCloseTo(-70.24, 2);
  });
  it("mineração: custo por hectare ±10% move a compensação em cerca de ±R$ 339,5", () => {
    const q = quadroSensibilidade(aplicarReferenciasMineracao(exemploMineracaoNT028(), TABELAS), (c: CasoMineracao) => calcularMineracao(aplicarReferenciasMineracao(c, TABELAS)), copia, VARIAVEIS_MINERACAO, INDICADORES_MINERACAO, 0.1);
    expect(efeito(q, "custoComp", "custoComp")?.mais).toBeCloseTo(339.52, 1);
  });
  it("desmatamento: preço do carbono +10% soma 10% ao dano climático (R$ 40.370 → +R$ 4.037)", () => {
    const q = quadroSensibilidade(exemploSupressao91(), (c) => calcularCaso(c), clonarCaso, VARIAVEIS_DESMATAMENTO, INDICADORES_DESMATAMENTO, 0.1);
    const e = efeito(q, "preco", "clima");
    expect(Math.abs((e?.mais ?? 0) - 4037)).toBeLessThan(1);
  });
  it("o caso original não muda", () => {
    const caso = exemploSupressao91();
    const antes = JSON.stringify(caso);
    quadroSensibilidade(caso, (c) => calcularCaso(c), clonarCaso, VARIAVEIS_DESMATAMENTO, INDICADORES_DESMATAMENTO);
    expect(JSON.stringify(caso)).toBe(antes);
  });
  it("nenhuma variável de conduta, colaboração ou dano moral entra no quadro", () => {
    for (const v of [...VARIAVEIS_DESMATAMENTO, ...VARIAVEIS_INCENDIO, ...VARIAVEIS_MINERACAO]) {
      expect(v.rotulo.toLowerCase()).not.toMatch(/conduta|colabora|moral|adesão|reincid/);
    }
  });
});
