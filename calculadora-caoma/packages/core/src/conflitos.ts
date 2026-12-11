/**
 * Regras de aplicação: como a calculadora aplica as NT 026, 027 e 028/2026 onde o texto pede uma escolha
 * de leitura. Cada regra diz o que se aplica e a fonte na nota. Aparecem na página "Sobre a calculadora";
 * não entram na memória de cálculo, que traz só a regra aplicada a cada número.
 */
import type { ModuloId } from "./comum";

export interface RegraAplicacao {
  id: string;
  modulos: ModuloId[];
  tema: string;
  regra: string;
  fonte: string;
}

export const REGRAS_DE_APLICACAO: RegraAplicacao[] = [
  {
    id: "estados-parcela",
    modulos: ["desmatamento", "incendio", "mineracao"],
    tema: "Estados das parcelas",
    regra: "Cada parcela fica em um de cinco estados: quantificada, não aplicável, zero comprovado, pendente de prova ou exige perícia. Parcela sem prova não vale R$ 0: fica com o estado dela.",
    fonte: "NT 027/2026 e NT 028/2026, Anexo III, item d",
  },
  {
    id: "custos-referencia",
    modulos: ["desmatamento", "incendio", "mineracao"],
    tema: "Custos de referência",
    regra: "Portaria Ibama nº 118/2022 (Tabela 3, Cerrado), corrigida pelo IPCA de outubro de 2022, mês da publicação, a setembro de 2026: fator 1,20098 (7.695,82 ÷ 6.407,93; IBGE, SIDRA, tabela 1737). Para outra data-base, informa-se o número-índice do IPCA do mês. O orçamento do caso prevalece.",
    fonte: "NT 026/2026, Quadro A7; NT 027/2026 e NT 028/2026, seção 3.2",
  },
  {
    id: "incendio-faixa1-rebrota",
    modulos: ["incendio"],
    tema: "Faixa 1 do incêndio",
    regra: "A faixa 1 exige, além dos demais critérios, rebrota indicada no diagnóstico; sem ela, o caso vai à faixa 2.",
    fonte: "NT 027/2026, seção 5, a",
  },
  {
    id: "incendio-faixa3",
    modulos: ["incendio"],
    tema: "Faixa 3 do incêndio",
    regra: "Unidade de conservação de proteção integral, área de preservação permanente de curso d'água principal da bacia, vereda, mata de galeria ou vegetação nativa a partir de 2.000 ha levam à faixa 3. A faixa não muda, por si, a atribuição.",
    fonte: "NT 027/2026, seção 5, c",
  },
  {
    id: "incendio-rebrota",
    modulos: ["incendio"],
    tema: "Rebrota no incêndio",
    regra: "A rebrota espontânea não gera crédito. Só o ganho de carbono adicional, produzido por medida do próprio termo e demonstrado em parecer, cumpre parte da parcela climática, e só no CO₂.",
    fonte: "NT 027/2026, seção 3.5",
  },
  {
    id: "dmc-referencia",
    modulos: ["desmatamento"],
    tema: "Referência de arbitramento do dano moral coletivo",
    regra: "A referência derivada do valor da terra, com os fatores de alteração, fitofisionomia, vulnerabilidade, integridade e conduta, existe só no bloco do dano moral coletivo, como referência de arbitramento, não tarifa. Nenhuma parcela material recebe fator ou desconto.",
    fonte: "NT 026/2026, seção 5.9 e Anexo V, j",
  },
  {
    id: "vtn-r1",
    modulos: ["desmatamento"],
    tema: "Comparação com o Valor da Terra Nua",
    regra: "A comparação usa o desembolso (R1) e serve de controle das premissas, sem teto nem piso.",
    fonte: "NT 026/2026, seção 7.2",
  },
  {
    id: "pisos-supressao",
    modulos: ["desmatamento"],
    tema: "Pisos de 20 e 100 ha no desmatamento",
    regra: "Para os pisos de 20 e 100 ha conta-se toda a supressão irregular do evento (área de preservação permanente, reserva legal e fora delas), cada hectare uma vez; o piso próprio da área de preservação permanente (5 ha na Regional, 20 ha no Gaema) é hipótese adicional. Na Regional, conta a área da supressão; no Gaema, a soma das supressões irregulares do mesmo imóvel.",
    fonte: "NT 026/2026, seção 8.7; Resolução CPJ nº 003/2026, art. 3º, I, \"b\"; Portaria GAEMA nº 001/2026, art. 4º, caput",
  },
  {
    id: "datas-exemplos",
    modulos: ["incendio", "mineracao"],
    tema: "Datas dos exemplos",
    regra: "As notas dão os intervalos dos exemplos, não as datas de calendário. As datas dos exemplos da calculadora são hipotéticas e não mudam nenhum valor.",
    fonte: "NT 027/2026 e NT 028/2026, seção 6",
  },
  {
    id: "mineracao-d1",
    modulos: ["mineracao"],
    tema: "Déficit de 100% fora da cava",
    regra: "O valor de d pode ser 1 na cava; fora dela, d = 1 gera aviso para justificar no parecer, sem bloquear o cálculo.",
    fonte: "NT 028/2026, seção 3.3",
  },
  {
    id: "mineracao-agregacao",
    modulos: ["mineracao"],
    tema: "Atributos com prazos diferentes no mesmo componente",
    regra: "Na falta de regra própria no parecer, entra em cada componente a linha do atributo de maior perda. A agregação, quando justificada, usa pesos declarados que somam 1; o cálculo para se os pesos não somarem 1 ou se faltar justificativa.",
    fonte: "NT 028/2026, seção 3.3",
  },
  {
    id: "restauracao-ativa",
    modulos: ["desmatamento", "incendio", "mineracao"],
    tema: "Restauração ativa",
    regra: "O investimento em plantio, semeadura ou enriquecimento não muda nenhuma parcela. Cumpre em espécie, nesta ordem, a recuperação da área atingida, a compensação feita em área receptora adicional e o clima por medição nos marcos (no incêndio, só o ganho de CO₂ adicional à rebrota). Com parecer que demonstre ganho maior, a área de projeto exigida é dividida pelo ganho relativo (1,25 = 25% maior); sem parecer, o ganho é desconsiderado. Não alcança a perda passada, as sanções nem o dano moral coletivo.",
    fonte: "NT 026/2026, seção 5.4; NT 027/2026, seções 3.2 e 3.5; NT 028/2026, seção 3.2",
  },
];

/** Regras de aplicação de um módulo. */
export function regrasDoModulo(m: ModuloId): RegraAplicacao[] {
  return REGRAS_DE_APLICACAO.filter((r) => r.modulos.includes(m));
}
