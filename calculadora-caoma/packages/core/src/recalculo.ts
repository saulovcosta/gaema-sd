/**
 * Aviso único ao abrir caso salvo em versão anterior (versão 1.5.14): valor antigo, valor novo e motivo. Aparece uma
 * vez, porque o caso é guardado de novo no esquema atual. Não entra em nenhum documento.
 */
import type { CasoQualquer } from "./esquema";
import type { Numero } from "./tipos";
import type { ResultadoPacote } from "./pacote";
import { calcularCaso } from "./calculo";
import { calcularExtrasDesmatamento } from "./desmatamento";
import { calcularIncendio } from "./incendio";
import { calcularMineracao } from "./mineracao";
import { hectares, reais } from "./formato";

interface Medida {
  area: Numero | null | undefined;
  custo: Numero | null | undefined;
}

const texto = (m: Medida): string => `${hectares(m.area!.valor)}${m.custo ? `, ${reais(m.custo.valor)}` : ""}`;

function frase(antes: Medida, agora: Medida, motivo: string): string[] {
  if (!antes.area || !agora.area || Math.abs(antes.area.valor - agora.area.valor) < 0.005) return [];
  return [`Este caso foi recalculado. Compensação antes: ${texto(antes)}. Compensação agora: ${texto(agora)}. Motivo: ${motivo}`];
}

/**
 * `caso` já convertido e com as referências carregadas; `versaoOrigem`, o esquema em que foi salvo; `quadroAnterior`, o
 * Quadro A5 que veio gravado no caso do desmatamento.
 */
export function avisosDeRecalculo(caso: CasoQualquer, versaoOrigem: number, quadroAnterior?: unknown): string[] {
  if (caso.modulo === "incendio" || caso.modulo === "mineracao") {
    if (versaoOrigem >= (caso.modulo === "incendio" ? 12 : 13)) return [];
    const com = (permanencia: "permanente" | "trinta_anos"): Medida => {
      const c = JSON.parse(JSON.stringify(caso)) as typeof caso;
      c.compensacao.permanencia = permanencia;
      const r = c.modulo === "incendio" ? calcularIncendio(c) : calcularMineracao(c);
      return { area: r.compensacao?.areaTotal, custo: r.compensacao?.custo };
    };
    const secao = caso.modulo === "incendio" ? "NT 027/2026, seção 3.3" : "NT 028/2026, seção 3.3";
    return frase(com("trinta_anos"), com("permanente"), `a perda agora é trazida à data do acordo a 3% ao ano, e o projeto tem proteção permanente (${secao}). Se não houver proteção permanente, marque a opção em “Compensação da perda”, e volta a conta simples.`);
  }
  if (versaoOrigem >= 15) return [];
  const avisos: string[] = [];
  if (quadroAnterior) {
    const com = (quadro: unknown): ResultadoPacote => {
      const c = JSON.parse(JSON.stringify(caso)) as typeof caso;
      c.pacote.quadroA5 = quadro as typeof c.pacote.quadroA5;
      return calcularExtrasDesmatamento(c, calcularCaso(c)).pacote;
    };
    const a = com(quadroAnterior);
    const n = com(caso.pacote.quadroA5);
    avisos.push(...frase({ area: a.compensacaoHa, custo: a.compensacaoReais }, { area: n.compensacaoHa, custo: n.compensacaoReais }, "no Quadro A5, a célula de 1 ano até o isolamento e recuperação em 10 anos passou de 0,35 para 0,34 (NT 026/2026, Anexo III)."));
    const m = (p: ResultadoPacote): Medida => ({ area: p.saldoGarantido?.minimoHa, custo: null });
    if (!avisos.length) avisos.push(...frase(m(a), m(n), "no Quadro A5, a célula de 1 ano até o isolamento e recuperação em 10 anos passou de 0,35 para 0,34, e com ela a compensação mínima (NT 026/2026, Anexo III).").map((x) => x.replace("Compensação antes", "Compensação mínima antes").replace("Compensação agora", "Compensação mínima agora")));
  }
  avisos.push("Unidade de conservação de proteção integral: a pergunta é nova e ficou como não apurada. Responda em “Enquadrar”. A faixa do caso não mudou.");
  return avisos;
}
