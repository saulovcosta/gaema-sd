/**
 * 1.5.1, parte G: selo discreto ao lado de cada campo, com o efeito medido no inventário (docs/CAMPOS.md):
 * entra na conta, condiciona parcela (e o quê) ou só registra. Gerado por packages/params/test/inventario.test.ts.
 */
import type { ModuloId } from "@caoma/core";
import { createContext, useContext, type ReactNode } from "react";
import dados from "./selos.json";

export const ModuloDoCaso = createContext<ModuloId | null>(null);

const TABELA = dados as unknown as Record<string, Record<string, [string, string]>>;

/** Efeito do campo no módulo, ou nulo quando o inventário não o mediu nos exemplos. */
export function efeitoDoCampo(modulo: ModuloId, campo: string): { classe: "conta" | "condiciona" | "registra"; texto: string } | null {
  const chave = campo.replace(/\[\d+\]|\.\d+(?=\.|$)/g, "");
  const s = TABELA[modulo]?.[chave];
  if (!s) return null;
  if (s[0] === "entra na conta") return { classe: "conta", texto: "entra na conta" };
  if (s[0] === "condiciona parcela") return { classe: "condiciona", texto: s[1] ? `condiciona: ${s[1]}` : "condiciona parcela" };
  if (s[0] === "só registra") return { classe: "registra", texto: "só registra" };
  return null;
}

/**
 * 1.5.8, item B.6: as etiquetas internas ("entra na conta", "condiciona", "só registra") saíram da tela; a classificação
 * continua no inventário (docs/CAMPOS.md) e em `efeitoDoCampo`.
 */
export function Selo(_p: { campo?: string }): ReactNode {
  return null;
}

export function SeloInterno({ campo }: { campo?: string }): ReactNode {
  const modulo = useContext(ModuloDoCaso);
  if (!modulo || !campo) return null;
  const e = efeitoDoCampo(modulo, campo);
  if (!e) return null;
  // Fora do nome acessível do campo (não muda o rótulo lido); o mesmo efeito está em docs/CAMPOS.md.
  return (
    <span className={`selo selo-${e.classe}`} aria-hidden="true">
      {e.texto}
    </span>
  );
}
