import { aplicarPadroesDasNotas, aplicarReferenciasIncendio, aplicarReferenciasMineracao, avisosDeRecalculo, carregarQuadroA5, type CasoQualquer } from "@caoma/core";
import { tabelasDeHoje } from "./tabelas";

/** Valor antigo, valor novo e motivo, uma vez, ao abrir caso ou arquivo salvo em versão anterior. */
export function recalculoDoCaso(caso: CasoQualquer, versaoOrigem: number): string[] {
  try {
    const c = JSON.parse(JSON.stringify(caso)) as CasoQualquer;
    const T = tabelasDeHoje();
    if (c.modulo === "incendio") return avisosDeRecalculo(aplicarReferenciasIncendio(c, T), versaoOrigem);
    if (c.modulo === "mineracao") return avisosDeRecalculo(aplicarReferenciasMineracao(c, T), versaoOrigem);
    const anterior = c.pacote.quadroA5;
    return avisosDeRecalculo(c.modo === "triagem" ? aplicarPadroesDasNotas(c, T) : carregarQuadroA5(c, T), versaoOrigem, anterior);
  } catch {
    // Caso incompleto não calcula: abre sem o aviso.
    return [];
  }
}

/**
 * Avisos do arquivo carregado, por caso (versão 1.5.16): o caso abre direto e mostra os avisos no topo até a pessoa
 * fechar. Fica só na memória da página, nunca no caso nem em documento.
 */
export const avisosDoArquivo = new Map<string, string[]>();
