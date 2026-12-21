/**
 * Regra das peças (versão 1.5.11; NT 026/2026, seção 8.1; NT 027/2026 e NT 028/2026, Anexo III): proposta, resumo de
 * reunião e termo só levam valores de memória sem entrada ausente ou incoerente. Com parcela pendente de prova ou de
 * perícia, a soma sai como parcial, com a lista do que falta apurar. Uma única função decide, nos três módulos.
 */
import type { Parcela } from "./apoio";
import type { Bloco } from "./documentos";

interface ProblemaLido {
  nivel: string;
  passo: string;
  codigo: string;
  mensagem: string;
}

export interface BloqueioDasPecas {
  /** Texto que ocupa o lugar da peça. */
  mensagem: string;
  pendencias: { passo: string; codigo: string; mensagem: string }[];
}

/** Erros de entrada do cálculo: nulo quando a memória pode instruir o resumo e a proposta. */
export function bloqueioDasPecas(...listas: ProblemaLido[][]): BloqueioDasPecas | null {
  const pendencias = listas
    .flat()
    .filter((x) => x.nivel === "erro")
    .filter((x, i, l) => l.findIndex((y) => y.codigo === x.codigo && y.mensagem === x.mensagem) === i)
    .map((x) => ({ passo: x.passo, codigo: x.codigo, mensagem: x.mensagem }));
  if (!pendencias.length) return null;
  const outras = pendencias.length - 1;
  return { mensagem: `Disponível depois de corrigir: ${pendencias[0]!.mensagem}${outras ? ` Há mais ${outras === 1 ? "1 pendência" : `${outras} pendências`} na lista.` : ""}`, pendencias };
}

/** Conteúdo da peça bloqueada: só a pendência, sem cifra. */
export function blocosPecaBloqueada(b: BloqueioDasPecas): Bloco[] {
  return [{ tipo: "aviso", texto: b.mensagem }, ...(b.pendencias.length > 1 ? [{ tipo: "lista" as const, itens: b.pendencias.map((x) => x.mensagem) }] : [])];
}

/** Aviso do alto da ficha interna. */
export function blocosCalculoIncompleto(b: BloqueioDasPecas | null): Bloco[] {
  if (!b) return [];
  return [
    { tipo: "aviso", texto: "Cálculo incompleto. Há pendências de entrada, por dado ausente ou incoerente, e os valores desta ficha só servem para conferência até a correção." },
    { tipo: "lista", itens: b.pendencias.map((x) => x.mensagem) },
  ];
}

/** Parcelas pendentes de prova ou de perícia, sem valor. O dano moral coletivo tem linha própria. */
export function parcelasAApurar(parcelas: Parcela[]): string[] {
  return parcelas.filter((x) => x.id !== "dano_moral" && !x.valor && (x.estado === "pendente_prova" || x.estado === "exige_pericia")).map((x) => x.nome.charAt(0).toLocaleLowerCase("pt-BR") + x.nome.slice(1));
}

/** "Esforço total" só com todas as parcelas apuradas. */
export function rotuloDaSoma(faltam: string[]): string {
  return faltam.length ? "Soma das parcelas já apuradas" : "Esforço total";
}

export function textoFaltaApurar(faltam: string[]): string {
  if (!faltam.length) return "";
  return `Falta apurar: ${faltam.length === 1 ? faltam[0] : `${faltam.slice(0, -1).join(", ")} e ${faltam[faltam.length - 1]}`}.`;
}
