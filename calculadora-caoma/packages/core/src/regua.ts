/**
 * Régua única da perda e da compensação dos três módulos (NT 026/2026, seção 5.5; NT 027/2026, seções 3.3 e 3.4;
 * NT 028/2026, seções 3.3 e 3.4).
 *
 * A perda entra como função acumulada, em hectares-ano, contada do início do dano. A perda passada divide-se em anos
 * cheios desde o início, com a última fração até o acordo; a futura, em anos cheios desde o acordo, com a última
 * fração até o fim da recuperação. Cada intervalo conta pelo próprio ponto médio, com a perda integrada na trajetória.
 * O déficit residual corre do fim da recuperação em diante, sem termo final.
 */
import { TAXA_DESCONTO } from "./constantes";

const EPS = 1e-9;

/** Trava contra erro de digitação, sem valor técnico: a conta vai ano a ano, e um prazo de milhões de anos esgota a memória do navegador. */
export const LIMITE_DIGITACAO_ANOS = 1000;
export const textoPrazoDigitado = (nome: string): string => `${nome}: confira os prazos de espera e de recuperação. Um deles passa de 1.000 anos e parece erro de digitação.`;

/** Intervalos de um ano dentro de [a, b], contados de `a`, com a fração que sobra no fim. */
export function anosCheios(a: number, b: number): { ini: number; fim: number }[] {
  const lista: { ini: number; fim: number }[] = [];
  for (let ini = a; b - ini > EPS; ini += 1) {
    const fim = b - ini > 1 + EPS ? ini + 1 : b;
    lista.push({ ini, fim });
    if (fim === b) break;
  }
  return lista;
}

/** Soma de (1 + taxa)^−t de `inicio` em diante, em anos contados da data-base, sem termo final. */
export function descontoAteInfinito(inicio: number, taxa: number = TAXA_DESCONTO): number {
  const q = 1 / (1 + taxa);
  const teto = Math.ceil(inicio - EPS);
  const parcial = teto - inicio > EPS ? (teto - inicio) * Math.pow(q, (inicio + teto) / 2) : 0;
  return parcial + Math.pow(q, teto + 0.5) / (1 - q);
}

export interface TrajetoriaDaPerda {
  /** Perda acumulada, em hectares-ano, do início do dano até x anos depois. */
  acumulada: (x: number) => number;
  /** Anos do início do dano ao acordo. */
  ta: number;
  /** Anos do início do dano ao fim da recuperação. */
  fim: number;
  /** Déficit que fica depois do fim da recuperação, em hectares equivalentes. */
  residual: number;
}

/** Um intervalo do quadro ano a ano; `ini` e `fim` em anos contados do acordo (negativos antes dele). */
export interface AnoDaPerda {
  parte: "passada" | "futura";
  ini: number;
  fim: number;
  haAno: number;
  /** 1,03 elevado à distância entre o meio do intervalo e o acordo. */
  fator: number;
  ponderado: number;
}

export interface PerdaPonderada {
  /** Perda passada sem ponderação. */
  P0: number;
  /** Perda passada capitalizada até o acordo. */
  Pc: number;
  /** Perda futura descontada até o acordo. */
  F: number;
  /** Déficit permanente, desde o fim da recuperação, trazido ao acordo. */
  R: number;
  anos: AnoDaPerda[];
}

export function ponderarPerda(t: TrajetoriaDaPerda, taxa: number = TAXA_DESCONTO): PerdaPonderada {
  const q = 1 + taxa;
  const anos: AnoDaPerda[] = [];
  const juntar = (parte: AnoDaPerda["parte"], a: number, b: number): number => {
    let s = 0;
    for (const i of anosCheios(a, b)) {
      const haAno = t.acumulada(i.fim) - t.acumulada(i.ini);
      const fator = Math.pow(q, t.ta - (i.ini + i.fim) / 2);
      s += haAno * fator;
      anos.push({ parte, ini: i.ini - t.ta, fim: i.fim - t.ta, haAno, fator, ponderado: haAno * fator });
    }
    return s;
  };
  const ate = Math.min(t.ta, t.fim);
  const Pc = juntar("passada", 0, ate);
  const F = juntar("futura", t.ta, t.fim);
  // Recuperação encerrada antes do acordo: o déficit permanente corre desde o fim dela, e o trecho até o acordo capitaliza.
  const jaCorrido = anosCheios(t.fim, t.ta).reduce((s, i) => s + (i.fim - i.ini) * Math.pow(q, t.ta - (i.ini + i.fim) / 2), 0);
  const R = t.residual > 0 ? t.residual * (jaCorrido + descontoAteInfinito(Math.max(0, t.fim - t.ta), taxa)) : 0;
  return { P0: t.acumulada(ate), Pc, F, R, anos };
}

/** Soma a perda de vários estratos ou componentes, cada um com a sua trajetória e o seu peso. */
export function somarPerdas(lista: { perda: PerdaPonderada; peso?: number }[]): PerdaPonderada {
  const s: PerdaPonderada = { P0: 0, Pc: 0, F: 0, R: 0, anos: [] };
  const porAno = new Map<string, AnoDaPerda>();
  for (const { perda, peso = 1 } of lista) {
    s.P0 += peso * perda.P0;
    s.Pc += peso * perda.Pc;
    s.F += peso * perda.F;
    s.R += peso * perda.R;
    for (const a of perda.anos) {
      const chave = `${a.parte}|${a.ini.toFixed(6)}|${a.fim.toFixed(6)}`;
      const x = porAno.get(chave) ?? { ...a, haAno: 0, ponderado: 0 };
      x.haAno += peso * a.haAno;
      x.ponderado += peso * a.ponderado;
      porAno.set(chave, x);
    }
  }
  s.anos = [...porAno.values()].sort((a, b) => a.ini - b.ini || a.fim - b.fim);
  return s;
}

/** Ganho por hectare de projeto com proteção permanente: linear de 0 a g em tp anos e g depois, trazido ao acordo. */
export function ganhoPonderado(g: number, tp: number, ate: number | null = null, taxa: number = TAXA_DESCONTO): number {
  const em = (x: number): number => (tp > EPS ? g * Math.min(1, x / tp) : g);
  const desc = (x: number): number => Math.pow(1 + taxa, -x);
  const fim = ate ?? Math.ceil(tp - EPS);
  // O ano em que o projeto chega ao patamar divide-se ali, para o ganho médio de cada pedaço sair exato.
  const pedacos = anosCheios(0, fim).flatMap((i) => (tp > i.ini + EPS && tp < i.fim - EPS ? [{ ini: i.ini, fim: tp }, { ini: tp, fim: i.fim }] : [i]));
  const soma = pedacos.reduce((s, i) => s + (i.fim - i.ini) * em((i.ini + i.fim) / 2) * desc((i.ini + i.fim) / 2), 0);
  return ate === null ? soma + g * descontoAteInfinito(fim, taxa) : soma;
}
