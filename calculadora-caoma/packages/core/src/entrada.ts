/**
 * Leitura e escrita dos números digitados na tela (padrão brasileiro: vírgula decimal).
 * Ficam no núcleo para que a interface não faça conta nenhuma, nem a de percentual.
 */

/** Lê "1.900,50", "1900,5", "0,10", "5.50" ou "1.900". Devolve null se não for número. */
export function lerNumero(texto: string): number | null {
  const limpo = texto.trim().replace(/\s/g, "");
  if (limpo === "") return null;
  let normal: string;
  if (limpo.includes(",")) {
    normal = limpo.replace(/\./g, "").replace(",", ".");
  } else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(limpo)) {
    normal = limpo.replace(/\./g, "");
  } else {
    normal = limpo;
  }
  if (!/^-?\d+(\.\d+)?$/.test(normal)) return null;
  const n = Number(normal);
  return Number.isFinite(n) ? n : null;
}

/** Texto para o campo de digitação: vírgula decimal, sem separador de milhar. */
export function textoDoNumero(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return "";
  const arredondado = Math.round(valor * 1e8) / 1e8;
  return String(arredondado).replace(".", ",");
}

/** 10 (por cento) vira 0,10. */
export function fracaoDoPercentual(percentual: number | null): number | null {
  if (percentual === null) return null;
  return Math.round(percentual * 1e8) / 1e10;
}

/** 0,10 vira 10 (por cento). */
export function percentualDaFracao(fracao: number | null | undefined): number | null {
  if (fracao === null || fracao === undefined) return null;
  return Math.round(fracao * 1e10) / 1e8;
}
