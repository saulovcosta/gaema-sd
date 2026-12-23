/**
 * Aviso único ao abrir caso salvo em versão anterior (versão 1.5.14): valor antigo, valor novo e motivo. Aparece uma
 * vez, porque o caso é guardado de novo no esquema atual. Não entra em nenhum documento.
 */
import type { CasoQualquer } from "./esquema";
import type { Caso, Numero } from "./tipos";
import { FONTE_LEVADO_AO_ACORDO, type ResultadoPacote } from "./pacote";
import { calcularCaso } from "./calculo";
import { calcularExtrasDesmatamento } from "./desmatamento";
import { calcularIncendio } from "./incendio";
import { calcularMineracao } from "./mineracao";
import { hectares, reais } from "./formato";

/**
 * Desmatamento salvo antes das notas revistas em 22/12/2026 (versão 1.5.18): valor antigo, valor novo e motivo, quando o
 * fator do Quadro A5 passa a ir do isolamento ao acordo e quando o Fi acima de 1 passa a valer na faixa 3.
 */
function avisosDasNotasRevistas(caso: Caso): string[] {
  const ex = calcularExtrasDesmatamento(caso, calcularCaso(caso));
  const pk = ex.pacote;
  const avisos: string[] = [];
  const A = caso.area.hectares;
  if (pk.levado && pk.compensacaoHa && A !== null) {
    const antes = A * pk.levado.noIsolamento;
    avisos.push(
      ...frase(
        { area: { valor: antes } as Numero, custo: pk.custoUnitario !== null ? ({ valor: antes * pk.custoUnitario } as Numero) : null },
        { area: pk.compensacaoHa, custo: pk.compensacaoReais },
        `o projeto de compensação começa no acordo, depois do isolamento, e o fator do Quadro A5 vai até essa data: ${pk.levado.conta} (${FONTE_LEVADO_AO_ACORDO}).`,
      ),
    );
  }
  const ref = ex.referenciaDmc;
  if (ref && ref.semAjustesDeConduta && ref.fiAplicado > 1) {
    const antes = Math.max(ref.semAjusteConduta, ref.piso ?? 0);
    if (Math.abs(antes - ref.valor.valor) >= 0.5) avisos.push(`Este caso foi recalculado. Referência do dano moral coletivo antes: ${reais(antes)}. Agora: ${reais(ref.valor.valor)}. Motivo: na faixa 3, o Fi acima de 1 passa a valer, para que o caso mais grave não tenha referência menor (NT 026/2026, seção 5.9).`);
  }
  return avisos;
}

/** Caso salvo antes da pergunta única da unidade de conservação (versão 1.5.18). */
export const AVISO_UC_TRES_RESPOSTAS = "Unidade de conservação: a pergunta agora tem três respostas. Confirme em “Enquadrar” se a área está em unidade de conservação de uso sustentável. A faixa do caso não mudou.";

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
    // 1.5.18: a pergunta da unidade de conservação do incêndio passa a ter três respostas.
    const uc = caso.modulo === "incendio" && versaoOrigem < 13 && caso.rito.ucSustentavelNova && caso.rito.ucUsoSustentavel.resposta === "nao_apurado" ? [AVISO_UC_TRES_RESPOSTAS] : [];
    if (versaoOrigem >= (caso.modulo === "incendio" ? 12 : 13)) return uc;
    const com = (permanencia: "permanente" | "trinta_anos"): Medida => {
      const c = JSON.parse(JSON.stringify(caso)) as typeof caso;
      c.compensacao.permanencia = permanencia;
      const r = c.modulo === "incendio" ? calcularIncendio(c) : calcularMineracao(c);
      return { area: r.compensacao?.areaTotal, custo: r.compensacao?.custo };
    };
    const secao = caso.modulo === "incendio" ? "NT 027/2026, seção 3.3" : "NT 028/2026, seção 3.3";
    return [...frase(com("trinta_anos"), com("permanente"), `a perda agora é trazida à data do acordo a 3% ao ano, e o projeto tem proteção permanente (${secao}). Se não houver proteção permanente, marque a opção em “Compensação da perda”, e volta a conta simples.`), ...uc];
  }
  if (versaoOrigem >= 16) return [];
  const novos = avisosDasNotasRevistas(caso);
  if (versaoOrigem === 15) return [...novos, ...(caso.rito.ucSustentavelNova && caso.rito.ucUsoSustentavel.resposta === "nao_apurado" ? [AVISO_UC_TRES_RESPOSTAS] : [])];
  const avisos: string[] = [...novos];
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
  avisos.push("Unidade de conservação: a pergunta é nova e ficou como não apurada. Responda em “Enquadrar” se a área está em unidade de conservação de uso sustentável ou de proteção integral. A faixa do caso não mudou.");
  return avisos;
}
