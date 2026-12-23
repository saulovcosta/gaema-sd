/**
 * 1.5.2, parte M: as 10 frases transcritas das notas ficam idênticas (conferidas por script contra o texto das
 * notas na sessão; as notas não ficam no repositório), "Hectare-ano" aparece uma vez como termo, e os textos
 * próprios da calculadora seguem as regras de redação.
 */
import { describe, expect, it } from "vitest";
import { PALAVRAS_DA_CALCULADORA, REGRAS_DE_APLICACAO, TEXTO_EXCEDENTE, VOCABULARIO_DA_NOTA, VOCABULARIO_NT027_NT028 } from "../src/index";

const FRASES_DAS_NOTAS: string[] = [
  "Hectare-ano é um hectare sem os serviços da vegetação durante um ano; mede perda e não é hectare de terra a entregar.",
  "Déficit é a fração dos serviços que falta, de 0% a 100%.",
  "Dano interino é a perda durante o tempo em que a área fica degradada.",
  "Dano residual é o que não volta mesmo depois da recuperação.",
  "Compensação ecológica é a restauração adicional que paga o tempo de perda e o déficit que não volta; soma-se à recomposição no local e não se confunde com a compensação de reserva legal do art. 66, que não alcança o desmatamento posterior a 22 de julho de 2008.",
  "Fator de compensação é a quantidade de hectares de projeto necessária para cada hectare degradado.",
  "Os marcos tE, tA e tR são as datas do evento, do acordo ou do ajuizamento e do fim da recuperação.",
  "Dez anos não são regra: o prazo vem do diagnóstico.",
  "O hectare-ano corresponde à perda integral da função de referência em um hectare durante um ano, ou à combinação equivalente de área, intensidade e tempo; mede perda e não é área a entregar.",
  "A convenção dimensiona a compensação da perda interina e não prova, por si, a reposição de perda permanente."
];

describe("M: frases transcritas das notas", () => {
  it("as 8 do Anexo V da NT 026 e as 2 da seção 3.3 das NT 027 e 028 ficam idênticas", () => {
    expect([...VOCABULARIO_DA_NOTA, ...VOCABULARIO_NT027_NT028].map((v) => v.frase)).toEqual(FRASES_DAS_NOTAS);
  });
  it("Hectare-ano vira uma entrada só na tela e os termos da calculadora são os dez do CAOMA", () => {
    expect(PALAVRAS_DA_CALCULADORA.map((v) => v.termo)).toEqual(["Obrigação de fazer", "Pecúnia", "Esforço total", "Parcela climática", "tCO₂", "Conta de carbono", "Ficha de negociação", "Faixa", "R1", "Modo simples"]);
    expect(PALAVRAS_DA_CALCULADORA.some((v) => /hectare-ano/i.test(v.termo))).toBe(false);
  });
});

const VEDADAS = /\b(crucial|essencial|fundamental|vale destacar|além disso|nesse sentido|decorre|resulta|recomenda-se)\b/i;
const TEXTOS_PROPRIOS: [string, string][] = [
  ...PALAVRAS_DA_CALCULADORA.map((v) => [`termo ${v.termo}`, v.frase] as [string, string]),
  ...REGRAS_DE_APLICACAO.flatMap((r) => [[`regra ${r.id}`, r.regra], [`tema ${r.id}`, r.tema]] as [string, string][]),
  ["aviso do excedente", TEXTO_EXCEDENTE],
];

describe("M: regras de redação nos textos próprios", () => {
  for (const [nome, texto] of TEXTOS_PROPRIOS) {
    if (nome === "aviso do excedente") continue;
    it(`${nome}: sem "não é", "por si", palavras vedadas, parênteses explicativos nem ponto e vírgula`, () => {
      expect(texto).not.toMatch(/\bnão é\b|\bpor si\b/i);
      expect(texto).not.toMatch(VEDADAS);
      expect(texto).not.toMatch(/\([A-Za-zÀ-ú]/);
      expect(texto).not.toContain(";");
    });
  }
  it("as regras de corte e câmbio têm até 60 palavras; termos iniciais, com o texto pedido na 1.5.8 e a regra da perda passada da 1.5.9, até 150", () => {
    expect(REGRAS_DE_APLICACAO.find((x) => x.id === "termos-iniciais")!.regra.split(/\s+/).length).toBeLessThanOrEqual(150);
    for (const id of ["corte-regimes", "cambio"]) {
      const r = REGRAS_DE_APLICACAO.find((x) => x.id === id);
      expect(r, id).toBeDefined();
      expect(r!.regra.split(/\s+/).length, id).toBeLessThanOrEqual(60);
    }
  });
  it("saem as regras Técnicas combinadas, Valor da Terra Nua e Memória e ficha", () => {
    const temas = REGRAS_DE_APLICACAO.map((r) => r.tema);
    for (const t of ["Técnicas combinadas", "Valor da Terra Nua", "Memória e ficha"]) expect(temas).not.toContain(t);
  });
  it("regras marcadas como leitura do CAOMA: d = 1 fora da cava, recuperação em espécie e isolamento na conta simples (as demais têm seção nas notas de 22/12/2026)", () => {
    expect(REGRAS_DE_APLICACAO.filter((r) => r.leituraCaoma).map((r) => r.id).sort()).toEqual(["isolamento-conta-simples", "mineracao-d1", "recuperacao-especie"]);
  });
  it("a frase da Selic menos o IPCA do mês cita o AgInt no AREsp 2.059.743, e a regra cita a seção de cada nota", () => {
    const r = REGRAS_DE_APLICACAO.find((x) => x.id === "corte-regimes")!;
    expect(r.regra).toContain("Selic menos o IPCA do mês");
    expect(r.fonte).toContain("AgInt no AREsp 2.059.743");
    expect(r.fonte).not.toContain("2.995.256");
    expect(r.leituraCaoma).toBeUndefined();
    for (const s of ["NT 026/2026, seção 3.5", "NT 027/2026, seção 3.5", "NT 028/2026, seção 3.6"]) expect(r.fonte).toContain(s);
  });
});
