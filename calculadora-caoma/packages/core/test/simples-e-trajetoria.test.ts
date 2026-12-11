import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  calcularCaso,
  casoVazio,
  deficitNoAno,
  exemploIncendio93,
  exemploSupressao91,
  PALAVRAS_DA_CALCULADORA,
  resumoSimples,
  trajetoriaDoDeficit,
  VOCABULARIO_DA_NOTA,
} from "../src/index";

describe("Trajetória do déficit (desenho da perda, seção 5.3)", () => {
  it("exemplo 9.1: 100% do evento ao acordo (3 anos), caindo a 10% em 15 anos", () => {
    const t = trajetoriaDoDeficit(exemploSupressao91());
    expect(t).not.toBeNull();
    if (!t) return;
    expect(t.anoAcordo).toBeCloseTo(3, 6);
    expect(t.anoFimRecuperacao).toBeCloseTo(18, 6);
    expect(deficitNoAno(t, 0)).toBe(1);
    expect(deficitNoAno(t, 3)).toBe(1);
    expect(deficitNoAno(t, 10.5)).toBeCloseTo(0.55, 6);
    expect(deficitNoAno(t, 18)).toBeCloseTo(0.1, 6);
    expect(deficitNoAno(t, 19)).toBeCloseTo(0.1, 6);
  });

  it("a área sob a curva, vezes a área atingida, é a perda em hectares-ano da nota (30 + 82,5 = 112,5)", () => {
    const caso = exemploSupressao91();
    const t = trajetoriaDoDeficit(caso);
    const calc = calcularCaso(caso);
    if (!t || !calc.perda) throw new Error("sem trajetória");
    let soma = 0;
    for (let i = 0; i + 1 < t.pontos.length; i += 1) {
      const a = t.pontos[i]!;
      const b = t.pontos[i + 1]!;
      if (b.ano > t.anoFimRecuperacao + 1e-9) break;
      soma += ((a.deficit + b.deficit) / 2) * (b.ano - a.ano);
    }
    expect(soma * 10).toBeCloseTo(112.5, 6);
    expect(soma * 10).toBeCloseTo(calc.perda.total.valor, 6);
  });

  it("segue os intervalos informados e conta sem perda os anos que eles não cobrem", () => {
    const caso = exemploSupressao91();
    caso.perda.intervalosPassados = [
      { anos: 1, deficitMedio: 0.6, fonte: "hipotético" },
      { anos: 1, deficitMedio: 0.8, fonte: "hipotético" },
    ];
    const t = trajetoriaDoDeficit(caso);
    if (!t) throw new Error("sem trajetória");
    expect(deficitNoAno(t, 0.5)).toBeCloseTo(0.6, 6);
    expect(deficitNoAno(t, 1.5)).toBeCloseTo(0.8, 6);
    expect(deficitNoAno(t, 2.5)).toBe(0);
    expect(deficitNoAno(t, 3)).toBe(1);
  });

  it("não desenha enquanto faltar entrada", () => {
    expect(trajetoriaDoDeficit(casoVazio("x"))).toBeNull();
  });
});

describe("Resumo em linguagem simples (Anexo V)", () => {
  it("exemplo 9.1 repete os números do caso: 10 ha, 5,03 ha de projeto permanente, R$ 40.370, R$ 9.000", () => {
    const caso = exemploSupressao91();
    const texto = resumoSimples(caso, calcularCaso(caso))
      .map((i) => i.texto)
      .join(" ");
    for (const trecho of ["10,00 ha", "5,00 ha em área equivalente (a conta pede 5,03 ha)", "112,5 ha-ano", "1.468 tCO₂", "R$ 40.370", "R$ 9.000", "R$ 0 a R$ 40.370"]) expect(texto, trecho).toContain(trecho);
  });

  it("incêndio: usa tCO₂e e não promete conta de carbono quando os três cenários dão o mesmo valor", () => {
    const caso = exemploIncendio93();
    const itens = resumoSimples(caso, calcularCaso(caso));
    const clima = itens.find((i) => i.id === "clima");
    expect(clima?.texto).toContain("249,6 tCO₂e");
    expect(clima?.texto).toContain("R$ 6.865");
  });

  it("fica vazio enquanto o cálculo não fecha", () => {
    const caso = casoVazio("x");
    expect(resumoSimples(caso, calcularCaso(caso))).toEqual([]);
  });

  it("vocabulário: as oito frases conferidas contra a NT 026/2026 não mudaram", () => {
    // A nota não fica no repositório. As frases foram comparadas com ela por programa em 11/12/2026
    // (docs/Matriz_conferencia_citacoes_calculadora-caoma.md). Se este teste falhar, uma frase mudou:
    // compare de novo com a nota, regere a matriz e só então atualize o resumo abaixo.
    const resumo = createHash("sha256").update(VOCABULARIO_DA_NOTA.map((v) => v.frase).join("\n"), "utf8").digest("hex");
    expect(resumo).toBe("69943ff203351f120bd3e1aabb3e11958c7ee3aefa889ff57ddc254a3331235b");
  });

  it("vocabulário: oito frases da nota e explicações próprias separadas", () => {
    expect(VOCABULARIO_DA_NOTA).toHaveLength(8);
    expect(PALAVRAS_DA_CALCULADORA.length).toBeGreaterThan(5);
    for (const v of [...VOCABULARIO_DA_NOTA, ...PALAVRAS_DA_CALCULADORA]) expect(v.frase.trim().length).toBeGreaterThan(10);
  });
});
