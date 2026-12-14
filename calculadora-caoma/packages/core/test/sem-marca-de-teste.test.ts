/**
 * 1.5.3, parte A: nenhuma marca de versão de teste na interface e nos documentos gerados, e nenhuma construção
 * "não é" ou "por si" nos textos próprios da calculadora. Transcrições das NT (vocabulário do Anexo V, quadros
 * transcritos) e mensagens de formato de arquivo ficam de fora, por lista fechada.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = new URL("../../../", import.meta.url).pathname;
function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (n === "node_modules" || n === "dist" || n === "dist-artefato") return [];
    return statSync(p).isDirectory() ? arquivos(p) : /\.(ts|tsx)$/.test(n) && !/\.test\.tsx?$/.test(n) ? [p] : [];
  });
}
const FONTES = [...arquivos(join(RAIZ, "packages/core/src")), ...arquivos(join(RAIZ, "packages/params/src")), ...arquivos(join(RAIZ, "apps/web/src"))];
const codigo = (f: string) =>
  readFileSync(f, "utf8")
    .split("\n")
    .map((l, i) => ({ l, n: i + 1 }))
    .filter(({ l }) => !/^\s*(\/\/|\/\*|\*)/.test(l));

/** Formatos de arquivo e vocabulário literal das NT (frases entre aspas na lista fechada). */
const PERMITIDO = [/JSON válido/, /não é data/, /número de hectares/, /não é um objeto/, /não é possível/, /mede perda e não é/, /não prova, por si/, /\/\/ /];

describe("1.5.3, parte A", () => {
  it("nenhuma marca de versão de teste no código da interface e dos documentos", () => {
    const achados = FONTES.flatMap((f) => codigo(f).filter(({ l }) => /versão de teste|Versão de teste|ainda não conferida/.test(l)).map(({ n }) => `${f}:${n}`));
    expect(achados).toEqual([]);
  });
  it("nenhuma construção com não é ou por si nos textos próprios", () => {
    const achados = FONTES.flatMap((f) =>
      codigo(f)
        .filter(({ l }) => /\b[Nn]ão é\b|\bpor si\b/.test(l) && !PERMITIDO.some((r) => r.test(l)))
        .map(({ l, n }) => `${f.replace(RAIZ, "")}:${n}: ${l.trim().slice(0, 100)}`),
    );
    expect(achados).toEqual([]);
  });
});
