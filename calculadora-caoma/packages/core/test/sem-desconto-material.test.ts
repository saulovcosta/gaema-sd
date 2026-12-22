/**
 * D4: nenhuma parcela material recebe percentual de redução em nenhum caminho. A varredura procura, no código
 * do núcleo, multiplicação por fator menor que 1; só ficam as permitidas: a referência do dano moral coletivo
 * (Fi × (1 − r), com a trava de 0,65), a soma geométrica da contabilidade com desconto (fator de compensação),
 * a variação do quadro de sensibilidade, a margem do desenho do gráfico e a fração do estoque recomposta na
 * conta de carbono prevista da faixa 1 (1 − déficit residual, premissa do Quadro A5), que mede crédito e não reduz parcela.
 */
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const DIR = fileURLToPath(new URL("../src/", import.meta.url));
const SUSPEITO = /\(1 ?- ?[a-zA-Z_.]+\)|\* ?0\.[0-9]|\* ?\(1 ?-/;
const PERMITIDOS: [string, string][] = [
  ["desmatamento.ts", "const ajuste = fi * (1 - rr);"],
  ["desmatamento.ts", "Math.round((1 - r) * 1e6) / 1e6"],
  ["regua.ts", "return parcial + Math.pow(q, teto + 0.5) / (1 - q);"],
  ["sensibilidade.ts", "const menos = rodar(1 - v);"],
  ["trajetoria.ts", "Math.ceil(fim * 0.12)"],
  ["trajetoria.ts", "Math.ceil(ultimo * 0.12)"],
];

describe("D4: sem percentual de redução sobre parcela material", () => {
  it("toda multiplicação por fator menor que 1 no núcleo está na lista de permitidas", () => {
    const achados: string[] = [];
    for (const f of readdirSync(DIR).filter((x) => x.endsWith(".ts"))) {
      readFileSync(DIR + f, "utf8")
        .split("\n")
        .forEach((linha, i) => {
          const t = linha.trim();
          if (t.startsWith("//") || t.startsWith("*") || !SUSPEITO.test(t)) return;
          if (!PERMITIDOS.some(([arq, trecho]) => arq === f && t.includes(trecho))) achados.push(`${f}:${i + 1}: ${t}`);
        });
    }
    expect(achados).toEqual([]);
  });
});
