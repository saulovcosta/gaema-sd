/**
 * Todas as variáveis funcionam? Cada campo do caso é alterado, um por vez, em nove
 * situações (os três exemplos da nota e variações), e o teste exige que a alteração
 * chegue a algum lugar: ao cálculo, aos avisos ou aos documentos de saída.
 * Campo que não muda nada em nenhuma situação é campo morto, e o teste falha.
 */
import { describe, expect, it } from "vitest";
import { clonarCaso } from "@caoma/core";
import { SEM_EFEITO_ESPERADO, saida, folhas, pegar, por, alternativas, situacoes, campo } from "./variaveis-apoio";

describe("Todas as variáveis do caso produzem efeito", () => {
  const efeito = new Map<string, string[]>();
  for (const { nome, caso } of situacoes()) {
    const referencia = saida(caso);
    for (const c of folhas(caso)) {
      const chave = campo(c);
      if (!efeito.has(chave)) efeito.set(chave, []);
      for (const alt of alternativas(pegar(caso, c))) {
        const copia = clonarCaso(caso);
        por(copia, c, alt);
        let nova: string;
        try {
          nova = saida(copia);
        } catch (erro) {
          nova = `falha: ${String(erro)}`;
        }
        if (nova !== referencia) {
          efeito.get(chave)?.push(nome);
          break;
        }
      }
    }
  }

  it("percorre todos os campos do caso", () => {
    expect(efeito.size).toBeGreaterThan(110);
  });

  it("nenhum campo fica sem efeito, salvo os três que só identificam o arquivo", () => {
    const mortos = [...efeito].filter(([chave, onde]) => onde.length === 0 && !SEM_EFEITO_ESPERADO.has(chave)).map(([chave]) => chave);
    expect(mortos).toEqual([]);
  });

  it("os campos que só identificam o arquivo continuam sem efeito no cálculo", () => {
    for (const chave of SEM_EFEITO_ESPERADO) expect(efeito.get(chave), chave).toEqual([]);
  });
});
