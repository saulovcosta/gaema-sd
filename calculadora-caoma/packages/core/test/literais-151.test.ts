/**
 * 1.5.1, parte J6: trava as transcrições literais conferidas por script contra as notas (que não ficam no repositório).
 * O resultado da comparação com o texto das notas está na matriz de conferência de citações, seção 8.
 */
import { describe, expect, it } from "vitest";
import { QUADRO_A13, TEXTO_CONVENCAO } from "../src/index";

describe("1.5.1: transcrições literais travadas", () => {
  it("convenção de compensação igual à seção 3.3 das NT 027 e 028 (termina em 'sem desconto.')", () => {
    expect(TEXTO_CONVENCAO).toBe(
      "Por convenção do CAOMA, um hectare de projeto, num horizonte total de 30 anos, dos quais 15 de ganho gradual até 90% da condição de referência, medido em relação à linha de base do próprio projeto, e 15 nesse patamar, devolve 20,25 hectares-ano (6,75 na subida e 13,5 no patamar), sem desconto.",
    );
  });

  it("Quadro A13 da NT 026/2026 com as nove linhas na ordem da nota, incluída a de atualização e juros", () => {
    expect(QUADRO_A13.map((l) => l[0])).toEqual(["Forma de cumprir", "Fator de compensação", "Isolamento e velocidade", "Atualização e juros", "Prazo e pagamento", "Excedente", "Dano moral coletivo", "Garantia na faixa 1", "Fora da margem"]);
    expect(QUADRO_A13.every((l) => l.length === 4)).toBe(true);
    expect(QUADRO_A13[3]).toEqual(["Atualização e juros", "Incidem só sobre o que for pago em dinheiro; a parcela cumprida em espécie não os recebe", "Proveito e saldo pago em dinheiro atualizados desde o evento", "3.5"]);
  });
});
