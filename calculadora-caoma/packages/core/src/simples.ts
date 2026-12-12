/**
 * Linguagem simples (Anexo V da nota): resumo do resultado para quem não trabalha
 * com cálculos e vocabulário.
 *
 * VOCABULARIO_DA_NOTA traz frases LITERAIS do Anexo V. A nota não fica no repositório: a comparação
 * com ela está na matriz de citações (docs/), e um teste acusa qualquer alteração nas frases.
 * PALAVRAS_DA_CALCULADORA são explicações da própria calculadora, em palavras dela:
 * não são texto da nota e aparecem na tela com essa indicação.
 * O resumo não cria número: só repete, em frases curtas, os que o cálculo já deu.
 */
import { nomeTecnica } from "./calculo";
import { haAno, hectares, reais, toneladas } from "./formato";
import type { Calculo, Caso } from "./tipos";

export interface Verbete {
  termo: string;
  frase: string;
}

/** Frases literais do vocabulário do Anexo V da NT 026/2026. */
export const VOCABULARIO_DA_NOTA: readonly Verbete[] = [
  { termo: "Hectare-ano", frase: "Hectare-ano é um hectare sem os serviços da vegetação durante um ano; mede perda e não é hectare de terra a entregar." },
  { termo: "Déficit", frase: "Déficit é a fração dos serviços que falta, de 0% a 100%." },
  { termo: "Dano interino", frase: "Dano interino é a perda durante o tempo em que a área fica degradada." },
  { termo: "Dano residual", frase: "Dano residual é o que não volta mesmo depois da recuperação." },
  { termo: "Compensação ecológica", frase: "Compensação ecológica é a restauração adicional que paga o tempo de perda e o déficit que não volta; soma-se à recomposição no local e não se confunde com a compensação de reserva legal do art. 66, que não alcança o desmatamento posterior a 22 de julho de 2008." },
  { termo: "Fator de compensação", frase: "Fator de compensação é a quantidade de hectares de projeto necessária para cada hectare degradado." },
  { termo: "Marcos tE, tA e tR", frase: "Os marcos tE, tA e tR são as datas do evento, do acordo ou do ajuizamento e do fim da recuperação." },
  { termo: "Prazo de recuperação", frase: "Dez anos não são regra: o prazo vem do diagnóstico." },
];

/** Frases literais das NT 027/2026 e 028/2026 (seção 3.3 de cada uma): a mesma definição de hectare-ano e a convenção de compensação. */
export const VOCABULARIO_NT027_NT028: readonly Verbete[] = [
  { termo: "Hectare-ano", frase: "O hectare-ano corresponde à perda integral da função de referência em um hectare durante um ano, ou à combinação equivalente de área, intensidade e tempo; mede perda e não é área a entregar." },
  { termo: "Compensação da perda interina", frase: "A convenção dimensiona a compensação da perda interina e não prova, por si, a reposição de perda permanente." },
];

/** Explicações da calculadora (não são texto da nota). */
export const PALAVRAS_DA_CALCULADORA: readonly Verbete[] = [
  { termo: "Obrigação de fazer", frase: "O que o responsável executa na terra: recuperar a área atingida e, se for o caso, implantar o projeto de compensação. O custo aparece para medir o esforço e a garantia; não é pago em dinheiro." },
  { termo: "Pecúnia", frase: "O que é pago em dinheiro." },
  { termo: "Esforço total", frase: "A soma do custo das obrigações de fazer com a pecúnia. Mostra o peso do acordo para o responsável; não é um valor a depositar." },
  { termo: "Parcela climática", frase: "A parte do dano que corresponde ao gás carbônico lançado no ar pela supressão ou pelo fogo." },
  { termo: "tCO₂", frase: "Tonelada de gás carbônico. Com os demais gases do fogo, a unidade é tCO₂e." },
  { termo: "Conta de carbono", frase: "Registro, medido nos marcos, das toneladas que a vegetação volta a fixar no projeto de compensação e na área recuperada. Só o que faltar é pago em dinheiro." },
  { termo: "Proveito econômico", frase: "O ganho provado que o responsável teve com o uso da área." },
  { termo: "Triagem", frase: "Estimativa inicial com valores de tabela, para orientar a negociação. Não substitui o parecer técnico do caso." },
];

export interface ItemResumo {
  id: "recuperar" | "compensar" | "clima" | "proveito" | "moral";
  titulo: string;
  texto: string;
}

/**
 * Resumo do resultado em linguagem simples, no molde do "Resultado do exemplo" do Anexo V.
 * Devolve lista vazia enquanto o cálculo não tiver os cenários.
 */
export function resumoSimples(caso: Caso, calculo: Calculo): ItemResumo[] {
  const cen = calculo.cenarios;
  const A = caso.area.hectares;
  if (!cen || A === null || !calculo.compensacao || !calculo.clima) return [];
  const itens: ItemResumo[] = [];
  const recuperacao = cen.fazerParcelas[0];

  itens.push({
    id: "recuperar",
    titulo: "Recuperar a área atingida",
    texto: `O responsável recupera os ${hectares(A)} atingidos, por ${nomeTecnica(caso.recuperacao.tecnica)}.${recuperacao ? ` Custo estimado: ${reais(recuperacao.valor)}.` : ""} É obrigação de fazer: esse valor não é pago em dinheiro.`,
  });

  const area = calculo.compensacao.areaExigida.valor;
  const custo = calculo.compensacao.custoProjeto?.valor ?? null;
  const informada = caso.compensacao.areaProjetoHa;
  const perda = calculo.perda ? ` (${haAno(calculo.perda.total.valor)})` : "";
  itens.push({
    id: "compensar",
    titulo: "Compensar o tempo de perda",
    texto:
      caso.compensacao.forma === "especie"
        ? `Além de recuperar a área atingida, o responsável recupera ${informada !== null && Math.abs(informada - area) > 1e-9 ? `${hectares(informada)} em área equivalente (a conta pede ${hectares(area)})` : `cerca de ${hectares(area)} em área equivalente`}, para compensar o tempo em que a vegetação deixou de prestar os seus serviços${perda}.${custo !== null ? ` Custo estimado do projeto: ${reais(custo)}.` : ""}`
        : `A compensação do tempo de perda${perda} é paga em dinheiro: o custo do projeto de cerca de ${hectares(area)}${custo !== null ? `, ${reais(custo)}` : ""}.`,
  });

  const saldos = cen.lista.map((c) => c.saldoClimaReais.valor);
  const menor = Math.min(...saldos);
  const maior = Math.max(...saldos);
  const emissao = calculo.clima.emissaoTotal;
  itens.push({
    id: "clima",
    titulo: "Responder pelo clima",
    texto:
      `A emissão foi de ${toneladas(emissao.valor, emissao.unidade === "tCO2e" ? 1 : 0, emissao.unidade === "tCO2e" ? "tCO₂e" : "tCO₂")}, que valem ${reais(calculo.clima.valorIntegral.valor)} ao preço adotado. ` +
      (maior - menor < 0.5
        ? `Neste caso, a parcela é paga em dinheiro: ${reais(maior)}.`
        : `A parcela pode ser paga em dinheiro ou cumprida em espécie, pela conta de carbono medida nos marcos. Conforme o cenário, o que fica a pagar em dinheiro vai de ${reais(menor)} a ${reais(maior)}.`),
  });

  if (calculo.proveito && calculo.proveito.valor > 0) {
    itens.push({ id: "proveito", titulo: "Devolver o proveito", texto: `O responsável devolve ${reais(calculo.proveito.valor)} de proveito econômico, pago em dinheiro.` });
  }

  itens.push({
    id: "moral",
    titulo: "Dano moral coletivo",
    texto:
      caso.danoMoral.valorArbitrado !== null
        ? `${reais(caso.danoMoral.valorArbitrado)}, arbitrados à parte, com motivação. Fica fora dos subtotais das três formas de cumprir. A referência de arbitramento está na ficha, e os totais abaixo mostram as duas linhas.`
        : "Fica fora dos subtotais das três formas de cumprir. A referência de arbitramento está na ficha, e os totais abaixo mostram as duas linhas.",
  });
  return itens;
}
