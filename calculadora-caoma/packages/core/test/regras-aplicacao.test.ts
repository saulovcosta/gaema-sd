/**
 * Regras de aplicação (versão 1.3.0): ficam na página "Sobre a calculadora" e em
 * docs/Regras_de_aplicacao_calculadora-caoma.md, sem histórico de versões, pedidos ou minutas.
 * Para regerar o arquivo: GERAR_REGRAS=1 npx vitest run packages/core/test/regras-aplicacao.test.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { REGRAS_DE_APLICACAO } from "../src/index";

const ARQUIVO = fileURLToPath(new URL("../../../docs/Regras_de_aplicacao_calculadora-caoma.md", import.meta.url));
const NOME: Record<string, string> = { desmatamento: "desmatamento (NT 026/2026)", incendio: "incêndio (NT 027/2026)", mineracao: "mineração (NT 028/2026)" };

function markdown(): string {
  const linhas = [
    "# Regras de aplicação da Calculadora CAOMA de Dano Ambiental",
    "",
    "Como a calculadora aplica as NT 026, 027 e 028/2026 onde o texto pede uma escolha de leitura. Cada regra diz o que se aplica e a fonte na nota. Arquivo gerado a partir de `packages/core/src/conflitos.ts` pelo teste `regras-aplicacao.test.ts`; não editar à mão.",
    "",
  ];
  for (const r of REGRAS_DE_APLICACAO) {
    linhas.push(`## ${r.tema}`, "", `Módulos: ${r.modulos.map((m) => NOME[m] ?? m).join("; ")}.`, "", r.regra, "", `${r.leituraCaoma ? "Leitura do CAOMA, não texto expresso da nota. " : ""}Fonte: ${r.fonte}.`, "");
  }
  return linhas.join("\n");
}

describe("Regras de aplicação", () => {
  it("não trazem histórico (minuta anterior, pedido, especificação, confirmação do usuário)", () => {
    const t = JSON.stringify(REGRAS_DE_APLICACAO).toLowerCase();
    for (const termo of ["minuta anterior", "pedido", "especificação", "primeiro pedido", "confirmado pelo usuário", "não aberta pela calculadora"]) expect(t, termo).not.toContain(termo);
  });
  it("o arquivo do repositório é o gerado a partir das regras", () => {
    if (process.env.GERAR_REGRAS === "1") writeFileSync(ARQUIVO, markdown());
    expect(readFileSync(ARQUIVO, "utf8")).toBe(markdown());
  });
});
