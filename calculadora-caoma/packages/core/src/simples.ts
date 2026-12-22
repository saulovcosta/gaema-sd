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

/** Frases literais das NT 027/2026 e 028/2026 (seção 3.3 de cada uma): a definição de hectare-ano e a compensação da perda interina. */
export const VOCABULARIO_NT027_NT028: readonly Verbete[] = [
  { termo: "Hectare-ano", frase: "O hectare-ano corresponde à perda integral da função de referência em um hectare durante um ano, ou à combinação equivalente de área, intensidade e tempo; mede perda e não é área a entregar." },
  { termo: "Compensação da perda interina", frase: "A convenção dimensiona a compensação da perda interina e não prova, por si, a reposição de perda permanente." },
];

/** Termos da calculadora, em palavras dela. */
export const PALAVRAS_DA_CALCULADORA: readonly Verbete[] = [
  { termo: "Obrigação de fazer", frase: "O que o responsável executa na área: recuperar a área atingida e implantar a compensação. O custo mede o esforço e dimensiona a garantia. Se a compensação for paga em dinheiro, vale o custo de terceiro." },
  { termo: "Pecúnia", frase: "Valor pago em dinheiro." },
  { termo: "Esforço total", frase: "Soma do custo das obrigações de fazer com a pecúnia. Mede o peso do acordo para o responsável." },
  { termo: "Parcela climática", frase: "Parte do dano que corresponde ao gás carbônico emitido pela supressão ou pelo fogo." },
  { termo: "tCO₂", frase: "Tonelada de gás carbônico. Com os demais gases do fogo, tCO₂e." },
  { termo: "Conta de carbono", frase: "Toneladas que a vegetação volta a fixar no projeto e na área recuperada, medidas nos marcos. Até a medição, o saldo aparece como pendente. O que faltar é pago em dinheiro." },
  { termo: "Ficha de negociação", frase: "Documento de trabalho do órgão de execução, com as margens do Quadro A13. Fica fora dos autos até a celebração do termo." },
  { termo: "Faixa", frase: "Rito definido pela gravidade do caso. Muda o procedimento, e a medida do dano continua a mesma." },
  { termo: "R1", frase: "Desembolso em dinheiro dividido pelo valor da terra da área atingida." },
  { termo: "Modo simples", frase: "Estimativa com os valores de referência das notas. O parecer técnico do caso prevalece." },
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
    texto: `O responsável recupera os ${hectares(A)} atingidos, por ${nomeTecnica(caso.recuperacao.tecnica)}.${recuperacao ? ` Custo estimado: ${reais(recuperacao.valor)}.` : ""} É obrigação de fazer, e esse valor fica fora do pagamento em dinheiro.`,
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

  const saldos = cen.lista.filter((c) => !c.pendente).map((c) => c.saldoClimaReais.valor);
  const abClima = cen.abatidos.find((x) => x.parcela === "clima")?.numero.valor ?? 0;
  const menor = Math.min(...saldos);
  const maior = Math.max(...saldos);
  const emissao = calculo.clima.emissaoTotal;
  itens.push({
    id: "clima",
    titulo: "Responder pelo clima",
    texto:
      `A emissão foi de ${toneladas(emissao.valor, emissao.unidade === "tCO2e" ? 1 : 0, emissao.unidade === "tCO2e" ? "tCO₂e" : "tCO₂")}, que valem ${reais(calculo.clima.valorIntegral.valor)} ao preço adotado. ${abClima > 0 ? `Desse valor, ${reais(abClima)} já foram pagos em outra esfera. ` : ""}` +
      (cen.lista.some((c) => c.pendente) && caso.pacote?.climaEmDinheiro !== true
        ? "A forma de cumprir está a apurar, por falta do parecer sobre a fixação de carbono do projeto. O valor fica fora da soma até o parecer ou a escolha do pagamento em dinheiro."
        : maior - menor < 0.5
        ? maior < 0.005 ? "Nada resta a pagar em dinheiro por esta parcela." : `Neste caso, a parcela é paga em dinheiro: ${reais(maior)}.`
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
        ? `${reais(caso.danoMoral.valorArbitrado)}, arbitrados com motivação. O valor entra no desembolso, como na seção 8.1 da nota.`
        : "Falta arbitrar, com motivação. Até o arbitramento, a tela e a ficha simulam os totais com a referência da seção 5.9, e a memória registra a parcela como pendente.",
  });
  return itens;
}
