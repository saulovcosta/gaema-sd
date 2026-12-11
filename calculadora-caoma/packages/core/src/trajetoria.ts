/**
 * Trajetória do déficit ao longo do tempo (seção 5.3 da nota): o desenho da perda.
 *
 * A nota mede a perda em hectares-ano. Neste desenho, a perda é a área sob a curva:
 * o déficit fica em d do evento ao acordo (ou segue os intervalos informados), continua em d
 * durante a espera, se houver, e cai, de modo uniforme, de d a r durante a recuperação.
 * Depois, fica em r.
 * Nada aqui cria número novo: são as mesmas entradas da fórmula da perda.
 */
import { anosEntre, dataBR, dataValida } from "./datas";
import { numCurto } from "./formato";
import type { Caso } from "./tipos";

export interface PontoTrajetoria {
  /** Anos contados da data do evento. */
  ano: number;
  /** Déficit, de 0 a 1. */
  deficit: number;
}

export interface MarcaTrajetoria {
  id: "evento" | "acordo" | "fim";
  ano: number;
  nome: string;
  /** Data, quando conhecida; senão, o prazo em anos. */
  detalhe: string;
}

export interface Trajetoria {
  pontos: PontoTrajetoria[];
  marcas: MarcaTrajetoria[];
  /** Anos entre o evento e o acordo ou ajuizamento. */
  anoAcordo: number;
  /** Anos entre o evento e o fim da recuperação. */
  anoFimRecuperacao: number;
  deficitInicial: number;
  deficitResidual: number;
  /** Último ano desenhado (a recuperação mais uma folga, para mostrar o que não volta). */
  anoFinal: number;
}

/** Devolve null enquanto faltar alguma das entradas da perda. */
export function trajetoriaDoDeficit(caso: Caso): Trajetoria | null {
  const { t0, t1 } = caso.marcos;
  const d = caso.perda.deficitInicial;
  const r = caso.perda.deficitResidual;
  const tR = caso.perda.prazoRecuperacaoAnos;
  if (!dataValida(t0) || !dataValida(t1) || d === null || r === null || tR === null) return null;
  const td = anosEntre(t0, t1);
  const esperaLancada: unknown = caso.perda.esperaAnos;
  const espera = typeof esperaLancada === "number" && Number.isFinite(esperaLancada) && esperaLancada > 0 ? esperaLancada : 0;
  if (td === null || td < 0 || tR < 0 || d < 0 || d > 1 || r < 0 || r > d) return null;

  const pontos: PontoTrajetoria[] = [];
  const intervalos = caso.perda.intervalosPassados;
  if (intervalos.length > 0) {
    let cursor = 0;
    for (const i of intervalos) {
      if (i.anos === null || i.deficitMedio === null || i.anos < 0) return null;
      pontos.push({ ano: cursor, deficit: i.deficitMedio });
      cursor += i.anos;
      pontos.push({ ano: cursor, deficit: i.deficitMedio });
    }
    if (cursor > td + 1e-9) return null;
    if (cursor < td - 1e-9) {
      pontos.push({ ano: cursor, deficit: 0 });
      pontos.push({ ano: td, deficit: 0 });
    }
    pontos.push({ ano: td, deficit: d });
  } else {
    pontos.push({ ano: 0, deficit: d });
    pontos.push({ ano: td, deficit: d });
  }
  if (espera > 0) pontos.push({ ano: td + espera, deficit: d });
  const fim = td + espera + tR;
  pontos.push({ ano: fim, deficit: r });
  const folga = Math.max(1, Math.ceil(fim * 0.12));
  const anoFinal = fim + folga;
  pontos.push({ ano: anoFinal, deficit: r });
  const anoDoAcordo = Number(t1.slice(0, 4));
  const marcas: MarcaTrajetoria[] = [
    { id: "evento", ano: 0, nome: "Evento", detalhe: dataBR(t0) },
    { id: "acordo", ano: td, nome: caso.marcos.tipoT1 === "acordo" ? "Acordo" : "Ajuizamento", detalhe: dataBR(t1) },
    { id: "fim", ano: fim, nome: "Fim da recuperação", detalhe: Number.isInteger(espera + tR) ? `em ${anoDoAcordo + espera + tR}` : `${numCurto(espera + tR, 1)} anos depois` },
  ];
  return { pontos, marcas, anoAcordo: td, anoFimRecuperacao: fim, deficitInicial: d, deficitResidual: r, anoFinal };
}

/** Déficit em um ano qualquer da trajetória (no degrau, vale o ponto mais recente). */
export function deficitNoAno(trajetoria: Trajetoria, ano: number): number {
  const p = trajetoria.pontos;
  if (p.length === 0) return 0;
  if (ano <= (p[0] as PontoTrajetoria).ano) return (p[0] as PontoTrajetoria).deficit;
  for (let i = p.length - 2; i >= 0; i -= 1) {
    const a = p[i] as PontoTrajetoria;
    const b = p[i + 1] as PontoTrajetoria;
    if (ano >= a.ano && b.ano > a.ano) {
      if (ano >= b.ano) return b.deficit;
      return a.deficit + ((b.deficit - a.deficit) * (ano - a.ano)) / (b.ano - a.ano);
    }
  }
  return (p[p.length - 1] as PontoTrajetoria).deficit;
}

/** Trajetória dos módulos de incêndio e de mineração: d na espera, queda linear até r em T, depois r. */
export function trajetoriaSimples(e: {
  d: number;
  r: number;
  espera: number;
  T: number;
  anoAcordo: number;
  evento: { nome: string; detalhe: string };
  acordo: { nome: string; detalhe: string };
  fim: { nome: string; detalhe: string };
}): Trajetoria {
  const fim = e.espera + e.T;
  const pontos: PontoTrajetoria[] = [{ ano: 0, deficit: e.d }];
  if (e.espera > 0) pontos.push({ ano: e.espera, deficit: e.d });
  pontos.push({ ano: fim, deficit: e.r });
  const ultimo = Math.max(fim, e.anoAcordo);
  const anoFinal = ultimo + Math.max(1, Math.ceil(ultimo * 0.12));
  pontos.push({ ano: anoFinal, deficit: e.r });
  return {
    pontos,
    marcas: [
      { id: "evento", ano: 0, ...e.evento },
      { id: "acordo", ano: e.anoAcordo, ...e.acordo },
      { id: "fim", ano: fim, ...e.fim },
    ],
    anoAcordo: e.anoAcordo,
    anoFimRecuperacao: fim,
    deficitInicial: e.d,
    deficitResidual: e.r,
    anoFinal,
  };
}
