/**
 * Datas como texto AAAA-MM-DD. O núcleo não consulta o relógio do aparelho:
 * toda data entra como parâmetro.
 */
import type { DataISO } from "./tipos";

interface Partes {
  ano: number;
  mes: number;
  dia: number;
}

const FORMATO = /^(\d{4})-(\d{2})-(\d{2})$/;

function bissexto(ano: number): boolean {
  return (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
}

function diasNoMes(ano: number, mes: number): number {
  const dias = [31, bissexto(ano) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return dias[mes - 1] ?? 0;
}

export function partesDaData(data: DataISO): Partes | null {
  const m = FORMATO.exec(data);
  if (!m) return null;
  const ano = Number(m[1]);
  const mes = Number(m[2]);
  const dia = Number(m[3]);
  if (mes < 1 || mes > 12 || dia < 1 || dia > diasNoMes(ano, mes)) return null;
  return { ano, mes, dia };
}

export function dataValida(data: DataISO | null | undefined): data is DataISO {
  return typeof data === "string" && partesDaData(data) !== null;
}

/** Número de dias desde 1970-01-01 (calendário gregoriano, sem fuso). */
function diasDesdeEpoca(p: Partes): number {
  // Algoritmo civil de Howard Hinnant.
  const a = p.mes <= 2 ? p.ano - 1 : p.ano;
  const era = Math.floor(a / 400);
  const yoe = a - era * 400;
  const m = p.mes + (p.mes > 2 ? -3 : 9);
  const doy = Math.floor((153 * m + 2) / 5) + p.dia - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

function aniversario(p: Partes, ano: number): Partes {
  const dia = Math.min(p.dia, diasNoMes(ano, p.mes));
  return { ano, mes: p.mes, dia };
}

/**
 * Anos entre duas datas: anos inteiros de calendário mais a fração do ano seguinte.
 * De 10/12/2023 a 10/12/2026 são exatamente 3 anos.
 * Devolve null se alguma data for inválida; negativo se `fim` for anterior a `inicio`.
 */
export function anosEntre(inicio: DataISO, fim: DataISO): number | null {
  const a = partesDaData(inicio);
  const b = partesDaData(fim);
  if (!a || !b) return null;
  const da = diasDesdeEpoca(a);
  const db = diasDesdeEpoca(b);
  if (db < da) {
    const inverso = anosEntre(fim, inicio);
    return inverso === null ? null : -inverso;
  }
  let inteiros = b.ano - a.ano;
  if (diasDesdeEpoca(aniversario(a, a.ano + inteiros)) > db) inteiros -= 1;
  const ultimo = diasDesdeEpoca(aniversario(a, a.ano + inteiros));
  const proximo = diasDesdeEpoca(aniversario(a, a.ano + inteiros + 1));
  return inteiros + (db - ultimo) / (proximo - ultimo);
}

/** AAAA-MM-DD para DD/MM/AAAA. Texto inválido é devolvido como veio. */
export function dataBR(data: DataISO | null | undefined): string {
  if (!data) return "não informada";
  const p = partesDaData(data);
  if (!p) return data;
  const dd = String(p.dia).padStart(2, "0");
  const mm = String(p.mes).padStart(2, "0");
  return `${dd}/${mm}/${p.ano}`;
}
