/**
 * Ajuda dos campos que mais geram dúvida (versão 1.5.16): uma frase por campo, com o mesmo sentido da nota do módulo
 * (NT 027/2026 e NT 028/2026, seção 6.3, Quadro 5; NT 026/2026, seção 6).
 */
const Q27 = "(NT 027/2026, seção 6.3)";
const Q28 = "(NT 028/2026, seção 6.3)";

export const AJUDA_INCENDIO = {
  d: `Percentual que o parecer indicar para cada estrato, de 0% a 100%, em que a fração 0,6 da fórmula entra como 60 ${Q27}.`,
  D: `Anos em que algo impediu a rebrota, como gado ou novo fogo, e zero se ela começou logo ${Q27}.`,
  T: `Anos entre o início da rebrota e o fim da recuperação do atributo, sem usar o retorno do verde como prova do retorno das espécies ${Q27}.`,
  r: `Percentual que não voltará, com zero só quando o diagnóstico confirmar ${Q27}.`,
  M: `Toneladas de matéria seca por hectare, com a fonte, e não toneladas de carbono, que são cerca de metade ${Q27}.`,
} as const;

export const AJUDA_MINERACAO = {
  d: `Percentual por componente, de 0% a 100%, em que a perda total, comum na cava, entra como 100 ${Q28}.`,
  reconformacao: `Data em que terreno, taludes e drenagem estarão prontos para a revegetação, que só coincide com a do acordo se a obra acabar logo ${Q28}.`,
  T: `Anos entre a reconformação e o fim da recuperação do atributo, sem somar de novo o prazo da obra ${Q28}.`,
  r: `Percentual perdido de forma definitiva, por solo, relevo ou vegetação, em que a fração 0,3 entra como 30 ${Q28}.`,
  C: `Toneladas de carbono por hectare na vegetação anterior à lavra, com a fonte, de preferência pela calculadora de carbono do IPAM (NT 028/2026, seções 3.6 e 6.3).`,
} as const;

/** Igual nas duas notas, incêndio e mineração. */
export const AJUDA_PROTECAO = "Marque sim se houver servidão ambiental averbada ou instrumento equivalente, com a averbação prevista no compromisso.";

export const AJUDA_DESMATAMENTO = {
  isolamento: "Data em que a área deixou de ser usada, com prova, como imagem ou auto de vistoria, e sem prova marque que a área não foi isolada (NT 026/2026, seção 6).",
  pactuada: "Coluna do Quadro A5, em que 15 anos é o padrão, e 10 ou 25 anos dependem do diagnóstico (NT 026/2026, seção 6).",
} as const;
