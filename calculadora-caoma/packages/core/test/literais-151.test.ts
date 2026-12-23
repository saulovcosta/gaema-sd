/**
 * 1.5.1, parte J6: trava as transcrições literais conferidas por script contra as notas (que não ficam no repositório).
 * O resultado da comparação com o texto das notas está na matriz de conferência de citações, seção 8.
 */
import { describe, expect, it } from "vitest";
import { QUADRO_A13, TEXTO_CONVENCAO } from "../src/index";

describe("1.5.1: transcrições literais travadas", () => {
  it("convenção de compensação igual à seção 3.3 das NT 027 e 028 (versão de 22/12/2026)", () => {
    expect(TEXTO_CONVENCAO).toBe(
      "O padrão é o projeto com proteção permanente, por servidão ambiental averbada ou instrumento equivalente. Nele, o tempo é ponderado a 3% ao ano, com cada ano contado pelo meio: a perda passada é capitalizada até o acordo, a perda futura e o déficit permanente são descontados até a mesma data, e cada hectare de projeto devolve 24,59 hectares-ano. Sem proteção permanente, usa-se a conta simples, sem ponderação, num horizonte de 30 anos, em que cada hectare devolve 20,25 hectares-ano (6,75 na subida e 13,5 no patamar).",
    );
  });

  it("Quadro A13 da NT 026/2026 com as dez linhas na ordem da nota (versão de 13/12/2026, 17h40)", () => {
    expect(QUADRO_A13.map((l) => l[0])).toEqual(["Técnica e orçamento", "Forma de cumprir", "Fator de compensação", "Isolamento e velocidade", "Atualização e juros", "Prazo e pagamento", "Excedente", "Dano moral coletivo", "Garantia na faixa 1", "Fora da margem"]);
    expect(QUADRO_A13.every((l) => l.length === 4)).toBe(true);
  });

  it("J10: Quadro A13, 40 células idênticas ao texto da NT 026/2026 (comparadas por programa com a nota revista em 22/12/2026, na versão 1.5.18)", () => {
    expect(QUADRO_A13).toEqual([
  [
    "Técnica e orçamento",
    "Técnica por trecho; projeto aprovado ou orçamento local com responsável técnico no lugar das referências",
    "Orçamento com manutenção e monitoramento; referências só na falta de projeto; o pagamento em dinheiro não custa menos que a execução",
    "5.4"
  ],
  [
    "Forma de cumprir",
    "Compensação ecológica e parcela climática em espécie ou em dinheiro; a parcela climática em espécie depende de área com proteção permanente",
    "A recuperação da área continua obrigação de fazer, e a medida do dano não muda (Resolução CNMP nº 179/2017, art. 1º, § 1º)",
    "5.1 e 8.1"
  ],
  [
    "Fator de compensação",
    "Convenção com desconto de 3% ao ano, que reduz a área de projeto",
    "Só com proteção permanente da área compensatória; sem ela, a regra simples",
    "5.5"
  ],
  [
    "Isolamento e velocidade",
    "Linha do Quadro A12 conforme o isolamento comprovado e a recuperação pactuada",
    "Saldo garantido até a coluna pactuada, revisto nos marcos",
    "8.2"
  ],
  [
    "Atualização e juros",
    "Incidem só sobre o que for pago em dinheiro; a parcela cumprida em espécie não os recebe",
    "Saldo pago em dinheiro atualizado desde o evento, e proveito, desde a data em que a vantagem foi obtida ou, sem prova dela, desde o evento; no compromisso, dano moral coletivo corrigido só desde o arbitramento; na ação, também juros desde o evento",
    "3.5 e 5.9"
  ],
  [
    "Prazo e pagamento",
    "Entrada, parcelamento e sazonalidade",
    "Caixa documentado, quando alegada incapacidade de pagamento",
    "7.2"
  ],
  [
    "Excedente",
    "Conversão do desembolso acima do limite de viabilidade em restauração adicional, por decisão motivada para cada parcela",
    "Começa pela parcela do dano moral coletivo; o proveito provado não se converte",
    "7.2"
  ],
  [
    "Dano moral coletivo",
    "Fator Fi de 0,85 a 1,25, descontos de conduta de até 0,25 e redução motivada de até 0,15; afastamento motivado se o compromissário provar baixo impacto ou menor lesividade",
    "Piso de metade da referência e piso de um salário mínimo, convertido em valor fixo na data do termo; componente provisório não confirmado torna-se exigível; sem redução motivada nem afastamento na faixa 3; sem afastamento com fim econômico ou em bioma do art. 225, § 4º, da Constituição",
    "5.8 e 5.9"
  ],
  [
    "Garantia na faixa 1",
    "Natureza propter rem, servidão averbada e vencimento antecipado, sem garantia financeira",
    "Garantia financeira nas faixas 2 e 3",
    "8.4"
  ],
  [
    "Fora da margem",
    "Recuperação da área lesada, medida do dano apurada e proveito demonstrado",
    "Exigidos por inteiro",
    "5.8 e 8.1"
  ]
]);
  });
});
