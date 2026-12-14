import { TABELAS, type Tabelas } from "@caoma/params";
import { hojeISO } from "./armazenamento";

/** Tabelas com a data de hoje nas séries: o núcleo recebe a data como parâmetro e não lê o relógio. */
export function tabelasDeHoje(): Tabelas {
  return { ...TABELAS, series: { ...TABELAS.series, hoje: hojeISO() } };
}
