/**
 * Constantes do método. Todas vêm do texto da NT 026/2026 (antes, a minuta de nota técnica do CAOMA);
 * nenhuma é parâmetro de caso (esses ficam em packages/params ou no próprio caso).
 */

/** Taxa real de desconto da contabilidade com ponderação temporal: 3% ao ano (seção 5.5; Quadro A10). */
export const TAXA_DESCONTO = 0.03;

/** Horizonte em que a contabilidade simples conta o ganho do projeto: 30 anos (seção 5.5). */
export const HORIZONTE_SIMPLES_ANOS = 30;

/** Razão entre as massas de CO2 e de carbono adotada pelo Protocolo do CNJ (seção 5.7). */
export const FATOR_C_PARA_CO2 = 3.67;

/** Acréscimo sugerido pelo Protocolo do CNJ para os demais gases do fogo: 6% (seção 5.7). */
export const ACRESCIMO_DEMAIS_GASES = 0.06;

/** Converte g/kg em t/t na equação do incêndio (seção 5.7). */
export const GRAMAS_POR_QUILO_PARA_TONELADA = 1e-3;

export const SECOES = {
  perda: "Seção 5.3",
  fatorSimples: "Seções 5.3 e 5.6; Quadro A10",
  fatorDesconto: "Seção 5.5; Quadro A10",
  conversao: "Seção 5.5",
  residual: "Seção 5.6",
  clima: "Seção 5.7",
  contaCarbono: "Seção 5.7; Quadro A11",
  proveito: "Seção 5.8",
  danoMoral: "Seção 5.9",
  naoDuplicidade: "Seção 7.1; Quadro 2",
  valorTerra: "Seção 7.2",
  multas: "Seção 7.4",
  acordo: "Seção 8.1; Quadro A4",
  revisao: "Seção 8.2; seção 9.2",
} as const;
