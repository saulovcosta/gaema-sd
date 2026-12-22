/**
 * Teste de coerência do incêndio (NT 027/2026, seção 1): por hectare, o incêndio que não converte a área leva a
 * valor menor que a supressão da mesma vegetação. A calculadora calcula, em segundo plano, a supressão da mesma
 * área e formação pelo roteiro da NT 026/2026, com os padrões das tabelas, e compara o esforço total por
 * hectare (recuperação e compensação em espécie, clima em dinheiro, antes do dano moral coletivo). Só alerta: não
 * altera número algum.
 */
import { calcularCaso } from "./calculo";
import { casoVazio } from "./exemplos";
import type { CalculoIncendio, CasoIncendio } from "./incendio";
import { aplicarTriagem, type TabelasTriagem } from "./triagem";

export interface ResultadoCoerencia {
  /** Esforço total por hectare queimado (fora da área já medida como supressão). */
  incendioPorHa: number;
  /** Esforço total por hectare da supressão da mesma área e formação. */
  supressaoPorHa: number;
  /** O incêndio passou a supressão: rever severidade, perda que não volta e estoque. */
  alerta: boolean;
  mensagem: string;
}

export const ALERTA_COERENCIA = "Rever severidade, perda que não volta e estoque (NT 027/2026, seção 1).";

const FITO_POR_FORMACAO = { savanica: "cerrado_denso_tipico_ralo", florestal: "cerradao" } as const;

export function coerenciaIncendioSupressao(caso: CasoIncendio, calc: CalculoIncendio, tabelas: TabelasTriagem): ResultadoCoerencia | null {
  const cen = calc.cenarios.find((c) => c.id === "especie_clima_dinheiro");
  const area = calc.areaEfetiva;
  // A comparação é do dano: o já pago ou executado em outra esfera volta à conta.
  const abatido = Object.entries(calc.deducoes.porParcela).reduce((s, [id, v]) => s + (id === "dano_moral" ? 0 : v), 0);
  const porHaInc = cen?.esforcoPorHa ? cen.esforcoPorHa.valor + (area ? abatido / area : 0) : null;
  if (porHaInc === null || area === null || area <= 0 || !caso.datas.fogo || !caso.datas.acordo) return null;
  // Formação predominante pela área dos estratos.
  let sav = 0;
  let flo = 0;
  for (const e of caso.estratos) {
    const a = Math.max(0, (e.areaHa ?? 0) - (e.sobrepostaHa ?? 0));
    if (e.formacao === "florestal") flo += a;
    else if (e.formacao === "savanica") sav += a;
  }
  if (sav + flo <= 0) return null;
  const formacao = flo > sav ? "florestal" : "savanica";
  const T = Math.max(...caso.estratos.map((e) => e.T ?? 0));
  const s = casoVazio("coerencia");
  s.modo = "triagem";
  s.evento = "supressao";
  s.area.hectares = area;
  s.area.fonte = "área efetiva do incêndio";
  s.fitofisionomia = { id: FITO_POR_FORMACAO[formacao], descricao: "", formacao };
  s.marcos.t0 = caso.datas.fogo;
  s.marcos.t1 = caso.datas.acordo;
  s.perda.prazoRecuperacaoAnos = T > 0 ? T : 15;
  s.perda.esperaAnos = 0;
  s.recuperacao.tecnica = "conducao";
  s.compensacao.tecnica = "conducao";
  s.compensacao.forma = "especie";
  s.clima.cambio = caso.clima.cambio;
  s.rito.areaSemAutorizacaoHa = area;
  const x = aplicarTriagem(s, { ...tabelas, series: undefined });
  x.clima.cambio = caso.clima.cambio;
  const c = calcularCaso(x);
  const sup = c.cenarios?.lista.find((k) => k.id === "clima_dinheiro")?.esforcoPorHa.valor ?? null;
  if (sup === null) return null;
  const alerta = porHaInc > sup + 0.5;
  const real = (v: number) => `R$ ${Math.round(v).toLocaleString("pt-BR")}`;
  return {
    incendioPorHa: porHaInc,
    supressaoPorHa: sup,
    alerta,
    mensagem: alerta
      ? `O incêndio chega a ${real(porHaInc)} por hectare, acima da supressão da mesma área e vegetação (${real(sup)} por hectare). ${ALERTA_COERENCIA}`
      : `O incêndio fica em ${real(porHaInc)} por hectare, abaixo da supressão da mesma área e vegetação (${real(sup)} por hectare), como prevê a NT 027/2026, seção 1.`,
  };
}
