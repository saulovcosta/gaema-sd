/** Situações particulares da NT 027/2026 (versão 1.2.0). */
import { describe, expect, it } from "vitest";
import { TABELAS } from "../../params/src/index";
import { aplicarReferenciasIncendio, calcularIncendio, exemploIncendioNT027, type CasoIncendio } from "../src/index";

const calc = (c: CasoIncendio) => calcularIncendio(aplicarReferenciasIncendio(c, TABELAS));
const perto = (v: number | undefined, e: number): void => expect(Math.abs((v ?? NaN) - e), `${v} ≠ ${e}`).toBeLessThanOrEqual(1e-9);

describe("Fogos sucessivos: cálculo por intervalos (seção 3.3)", () => {
  const caso = (): CasoIncendio => {
    const c = exemploIncendioNT027();
    const e = c.estratos[0]!;
    e.esperaAnos = 2;
    e.d = 0.9;
    e.intervalos = [
      { anos: 1, deficitMedio: 0.6, fonte: "imagem datada (exemplo)" },
      { anos: 1, deficitMedio: 0.9, fonte: "segundo fogo (exemplo)" },
    ];
    return c;
  };
  it("PI = 10 × (0,6 × 1 + 0,9 × 1) + 10 × (0,9 + 0) ÷ 2 × 3 = 15 + 13,5 = 28,5 ha-ano", () => perto(calc(caso()).perda?.interina.valor, 28.5));
  it("os intervalos precisam somar D", () => {
    const c = caso();
    c.estratos[0]!.esperaAnos = 3;
    expect(calc(c).problemas.some((p) => p.codigo.endsWith("intervalos.soma") && p.nivel === "erro")).toBe(true);
  });
  it("sem intervalos, o exemplo da nota continua 9 ha-ano", () => perto(calc(exemploIncendioNT027()).perda?.interina.valor, 9));
});

describe("Queima autorizada ou prescrita (seção 1)", () => {
  it("exige a descrição do dano excedente", () => {
    const c = exemploIncendioNT027();
    c.queimaAutorizada = { resposta: { resposta: "sim", evidencia: "plano" }, documento: "autorização (exemplo)", excedente: "" };
    expect(calc(c).problemas.some((p) => p.codigo === "queimaAutorizada.excedente" && p.nivel === "erro")).toBe(true);
  });
  it("com o excedente descrito, avisa que só ele entra no cálculo", () => {
    const c = exemploIncendioNT027();
    c.queimaAutorizada = { resposta: { resposta: "sim", evidencia: "plano" }, documento: "autorização (exemplo)", excedente: "fogo que escapou do aceiro" };
    expect(calc(c).problemas.some((p) => p.codigo === "queimaAutorizada.estratos")).toBe(true);
  });
});

describe("Deduções de outra esfera no incêndio (seção 2.2)", () => {
  it("abate o pago pelo mesmo objeto, até o valor da parcela; a multa não", () => {
    const c = exemploIncendioNT027();
    c.deducoes = [
      { id: "a", tipo: "projeto_orgao_ambiental", esfera: "administrativa", parcela: "clima", descricao: "pago (exemplo)", valor: 1000, prova: "guia", multa: false, dataPagamento: null },
      { id: "b", tipo: "multa_administrativa", esfera: "administrativa", parcela: "clima", descricao: "multa (exemplo)", valor: 5000, prova: "auto", multa: true, dataPagamento: null },
    ];
    const r = calc(c).deducoes;
    perto(r.total?.valor, 1000);
    expect(r.recusadas).toHaveLength(1);
  });
});
