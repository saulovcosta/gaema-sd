/**
 * Formatação de números em português do Brasil, sem depender de Intl
 * (o mesmo texto sai em qualquer aparelho).
 */

function agrupar(inteiro: string): string {
  return inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Número com `casas` decimais, vírgula decimal e ponto de milhar. */
export function num(valor: number, casas = 2): string {
  if (!Number.isFinite(valor)) return "não calculado";
  const negativo = valor < 0;
  const fixo = Math.abs(valor).toFixed(casas);
  const [inteiro = "0", decimal] = fixo.split(".");
  const zero = Number(fixo) === 0;
  const corpo = decimal ? `${agrupar(inteiro)},${decimal}` : agrupar(inteiro);
  return negativo && !zero ? `−${corpo}` : corpo;
}

/** Número sem zeros decimais sobrando (até `maxCasas`). */
export function numCurto(valor: number, maxCasas = 4): string {
  if (!Number.isFinite(valor)) return "não calculado";
  const texto = num(valor, maxCasas);
  if (!texto.includes(",")) return texto;
  return texto.replace(/0+$/, "").replace(/,$/, "");
}

/** Reais, sem centavos (a nota apresenta valores inteiros). */
export function reais(valor: number): string {
  return `R$ ${num(valor, 0)}`;
}

/** Reais com centavos, para preços unitários. */
export function reaisCentavos(valor: number): string {
  return `R$ ${num(valor, 2)}`;
}

/** Valor unitário (por hectare, por tonelada): com centavos quando houver (R$ 1.580,50), sem quando não (R$ 1.900). */
export function reaisUnitario(valor: number): string {
  return Math.abs(valor - Math.round(valor)) < 0.005 ? reais(valor) : reaisCentavos(valor);
}

export function porcento(fracao: number, casas = 0): string {
  return `${num(fracao * 100, casas)}%`;
}

export function hectares(valor: number, casas = 2): string {
  return `${num(valor, casas)} ha`;
}

export function haAno(valor: number, casas = 1): string {
  return `${num(valor, casas)} ha-ano`;
}

export function toneladas(valor: number, casas = 0, unidade = "tCO₂"): string {
  return `${num(valor, casas)} ${unidade}`;
}
