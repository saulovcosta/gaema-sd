/**
 * Regra das peças (versão 1.5.11; NT 026/2026, seção 8.1; NT 027/2026 e NT 028/2026, Anexo III): proposta, resumo de
 * reunião e termo só levam valores de memória sem entrada ausente ou incoerente. Com parcela pendente de prova ou de
 * perícia, a soma sai como parcial, com a lista do que falta apurar. Uma única função decide, nos três módulos.
 */
import type { Parcela } from "./apoio";
import type { Bloco } from "./documentos";
import { reais } from "./formato";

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
  /** Incêndio sem nexo fundamentado: a peça traz só a mensagem (versão 1.5.17). */
  semNexo?: true;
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

/** Desmatamento: os erros do cálculo e os do pacote, na mesma lista. Decide para as peças e para a tela (versão 1.5.17). */
export function bloqueioDoDesmatamento(c: { problemas: ProblemaLido[] }, ex: { problemas: ProblemaLido[] }): BloqueioDasPecas | null {
  return bloqueioDasPecas(c.problemas, ex.problemas);
}

/**
 * Folhas destinadas ao responsável no incêndio e na mineração, a proposta e o resumo para a reunião. No incêndio, sem
 * nexo fundamentado, as duas ficam bloqueadas (Lei nº 14.944/2024, art. 45, § 2º; NT 027/2026, seção 2.2). A memória,
 * a ficha e os quesitos continuam, porque estimam a extensão do dano sem imputá-lo.
 */
export function bloqueioParaResponsavel(c: { problemas: ProblemaLido[]; imputacao?: { permitida: boolean; motivo: string } }): BloqueioDasPecas | null {
  const entrada = bloqueioDasPecas(c.problemas);
  if (!c.imputacao || c.imputacao.permitida) return entrada;
  return { mensagem: `Documento bloqueado. ${c.imputacao.motivo}`, pendencias: [{ passo: "enquadrar", codigo: "nexo", mensagem: c.imputacao.motivo }, ...(entrada?.pendencias ?? [])], semNexo: true };
}

/** Conteúdo da peça bloqueada: só a pendência, sem cifra. */
export function blocosPecaBloqueada(b: BloqueioDasPecas): Bloco[] {
  return [{ tipo: "aviso", texto: b.mensagem }, ...(b.pendencias.length > 1 && !b.semNexo ? [{ tipo: "lista" as const, itens: b.pendencias.map((x) => x.mensagem) }] : [])];
}

/** Aviso do alto da peça que ainda pode ser gerada com o cálculo incompleto. */
export function blocosCalculoIncompleto(b: BloqueioDasPecas | null): Bloco[] {
  if (!b) return [];
  return [
    { tipo: "aviso", texto: "Cálculo incompleto. Há pendências de entrada, por dado ausente ou incoerente, e os valores calculados saem como “a apurar” até a correção." },
    { tipo: "lista", itens: b.pendencias.map((x) => x.mensagem) },
  ];
}

/** Parcelas pendentes de prova ou de perícia, sem valor. O dano moral coletivo tem linha própria. */
export function parcelasAApurar(parcelas: Parcela[]): string[] {
  return parcelas.filter((x) => x.id !== "dano_moral" && !x.valor && (x.estado === "pendente_prova" || x.estado === "exige_pericia")).map((x) => x.nome.charAt(0).toLocaleLowerCase("pt-BR") + x.nome.slice(1));
}

/**
 * Desmatamento (versão 1.5.14): às parcelas sem prova junta-se a parcela do clima em espécie sem parecer sobre a
 * fixação, com o valor da emissão integral ao lado.
 */
export function faltasDoDesmatamento(ex: { parcelas: Parcela[]; pacote: { clima: { aApurar: { valor: number } | null } } }): string[] {
  const a = ex.pacote.clima.aApurar;
  return [...parcelasAApurar(ex.parcelas), ...(a ? [`parcela climática, de ${reais(a.valor)} pela emissão integral`] : [])];
}

const CLIMA_FALTA = "parcela climática";

/** Falta apurar a parcela do clima. */
export const climaFaltaApurar = (faltam: string[] | undefined): boolean => !!faltam?.some((x) => x.startsWith(CLIMA_FALTA));

/** As faltas sem a parcela do clima, para a forma de cumprir que já paga o clima em dinheiro. */
export const faltasSemClima = (faltam: string[]): string[] => faltam.filter((x) => !x.startsWith(CLIMA_FALTA));

/** Total em dinheiro sem a parcela do clima, que falta apurar: "a apurar" ou soma parcial, nunca R$ 0 (versão 1.5.14). */
export function valorOuAApurar(valor: number, faltam: string[] | undefined): string {
  if (!climaFaltaApurar(faltam)) return reais(valor);
  return Math.abs(valor) < 0.005 ? "a apurar" : `soma parcial de ${reais(valor)}`;
}

/** "Esforço total" só com todas as parcelas apuradas. */
export function rotuloDaSoma(faltam: string[]): string {
  return faltam.length ? "Soma das parcelas já apuradas" : "Esforço total";
}

export function textoFaltaApurar(faltam: string[]): string {
  if (!faltam.length) return "";
  return `Falta apurar: ${faltam.length === 1 ? faltam[0] : `${faltam.slice(0, -1).join(", ")} e ${faltam[faltam.length - 1]}`}.`;
}
