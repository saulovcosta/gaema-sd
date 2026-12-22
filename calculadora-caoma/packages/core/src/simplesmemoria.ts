/**
 * Explicação em linguagem simples, para quem não trabalha com cálculos, com os números do próprio caso.
 * Segue as perguntas do roteiro do Anexo V da NT 026/2026 (onde e quanto, desde quando, quanto se perdeu,
 * quanto tempo para recuperar, como compensar, clima, lucro, dano moral coletivo, plausibilidade e
 * acompanhamento), em redação da calculadora. Só lê o que o núcleo já calculou.
 */
import type { Bloco } from "./documentos";
import { dataBR } from "./datas";
import type { ExtrasDesmatamento } from "./desmatamento";
import { fraseDaCompensacao, semRotuloAbatido, textoAbatido } from "./apoio";
import { hectares, num, porcento, reais } from "./formato";
import { climaFaltaApurar, faltasDoDesmatamento, valorOuAApurar } from "./pecas";
import type { Calculo, Caso } from "./tipos";

const h = (texto: string): Bloco => ({ tipo: "titulo", nivel: 3, texto });
const p = (texto: string): Bloco => ({ tipo: "paragrafo", texto });

/** A conta da compensação do desmatamento em uma frase, que abre a memória (versão 1.5.14). */
export function fraseCompensacaoDesmatamento(caso: Caso, c: Calculo, ex: ExtrasDesmatamento): string | null {
  const A = caso.area.hectares;
  const comp = c.compensacao;
  if (A === null || !c.perda || !comp) return null;
  const pond = comp.adotada === "desconto";
  const f = pond ? comp.desconto : comp.simples;
  const de = (id: string): number => A * (comp.desconto.memoria.find((x) => x.id === id)?.valor ?? 0);
  const naConta = c.perda.inicio?.origem === "isolamento" && ex.pacote.fator !== null;
  const frase = fraseDaCompensacao({
    PI: c.perda.total.valor,
    residuo: A * (caso.perda.deficitResidual ?? 0),
    ponderada: pond ? { Pc: de("desconto.passada"), F: de("desconto.futura"), R: de("desconto.residuo") } : null,
    area: f.areaTotal.valor,
    marco: naConta ? "data do isolamento" : "data do acordo",
  });
  const pk = ex.pacote;
  return pk.compensacaoHa && Math.abs(pk.compensacaoHa.valor - f.areaTotal.valor) > 0.005 ? `${frase} Vale a área de ${hectares(pk.compensacaoHa.valor)}, que sai do fator do Quadro A5, arredondado em duas casas (NT 026/2026, seção 5.1).` : frase;
}

/** Desmatamento: o caso em perguntas e respostas curtas. */
export function blocosLinguagemSimples(caso: Caso, c: Calculo, ex: ExtrasDesmatamento): Bloco[] {
  const A = caso.area.hectares;
  if (A === null || !c.perda) return [];
  const itens: string[] = [];
  const d = caso.perda.deficitInicial;
  const r = caso.perda.deficitResidual;
  const T = caso.perda.prazoRecuperacaoAnos;
  itens.push(`Onde e quanto? ${hectares(A)} de ${caso.fitofisionomia.descricao || "vegetação nativa"}${caso.pacote.municipio ? `, em ${caso.pacote.municipio}` : ""}.`);
  itens.push(`Desde quando? O dano ocorreu em ${dataBR(caso.marcos.t0)}, e a conta vai até ${dataBR(caso.marcos.t1)} (${caso.marcos.tipoT1 === "acordo" ? "data do acordo" : "data do ajuizamento"}): ${num(c.perda.td.valor, 1)} anos.`);
  if (d !== null) itens.push(`Quanto se perdeu? ${porcento(d)} dos serviços da vegetação. Enquanto a área fica sem esses serviços, a perda se conta em hectares-ano (um hectare sem vegetação durante um ano): até aqui, ${num(c.perda.passada.valor, 1)} hectares-ano.`);
  const ini = c.perda.inicio;
  if (ini) itens.push(`E se a área já foi isolada? ${ini.origem === "isolamento" ? "O isolamento" : "O início da recuperação"} foi comprovado em ${dataBR(ini.data)}, antes do acordo. A recuperação conta-se dessa data, e o tempo de negociação não vira perda integral (NT 026/2026, seção 5.3).`);
  if (T !== null && r !== null) itens.push(`Quanto tempo para recuperar, e o que não volta? ${num(T, 0)} anos de recuperação${ini ? `, contados de ${dataBR(ini.data)}` : ""}; ao fim, ainda faltarão ${porcento(r)}. Até lá, a perda soma mais ${num(c.perda.futura.valor, 1)} hectares-ano, e o total fica em ${num(c.perda.total.valor, 1)} hectares-ano.`);
  const pk = ex.pacote;
  const frase = fraseCompensacaoDesmatamento(caso, c, ex);
  if (pk.compensacaoHa) itens.push(`Como compensar esse tempo de perda? ${frase ? `${frase} ` : ""}Recupera-se área nova, em lugar equivalente: ${hectares(pk.compensacaoHa.valor)}${pk.compensacaoReais ? `, que custam cerca de ${reais(pk.compensacaoReais.valor)}` : ""}. A área a recuperar é menor quando a área é isolada cedo e se recupera depressa, porque a perda dura menos.`);
  if (c.clima) itens.push(`E o clima? A vegetação suprimida liberou ${num(c.clima.emissaoTotal.valor, 0)} toneladas de gás carbônico, que valem ${reais(c.clima.valorIntegral.valor)}. ${pk.clima.aApurar ? "A forma de cumprir está a apurar, porque falta o parecer sobre o carbono que o projeto vai fixar. O valor fica fora da soma até o parecer ou a escolha do pagamento em dinheiro." : pk.clima.emEspecie ? "Essa conta pode ser cumprida com o carbono que a vegetação recuperada voltar a guardar, medido nos marcos; só o que faltar é pago em dinheiro." : "Essa parcela é paga em dinheiro."}`);
  itens.push(c.proveito ? `O responsável lucrou com a área? Sim, ${reais(c.proveito.valor)} provados, que são devolvidos.` : "O responsável lucrou com a área? Sem prova, o lucro não se presume.");
  const dm = caso.danoMoral;
  const o = pk.dmc.contas.origem;
  itens.push(
    o === "arbitrado" && dm.valorArbitrado !== null
      ? `Há dano moral coletivo? Sim: ${reais(dm.valorArbitrado)}, arbitrados pelo órgão de execução, com motivação própria. O valor entra no desembolso.`
      : o === "afastado"
        ? "Há dano moral coletivo? O órgão de execução deixou de exigi-lo, com decisão motivada. Ele entra nos totais com R$ 0."
        : "Há dano moral coletivo? O valor é arbitrado pelo órgão de execução, com motivação própria. Enquanto não houver arbitramento, a parcela fica pendente.",
  );
  if (pk.desembolso) {
    const faltam = faltasDoDesmatamento(ex);
    const t = o === "arbitrado" || o === "afastado" ? { d: pk.desembolso, e: pk.esforco, com: pk.dmc.contas.com } : { d: pk.antesDmc.desembolso, e: pk.antesDmc.esforco, com: "antes do dano moral coletivo, que falta arbitrar" };
    itens.push(`${climaFaltaApurar(faltam) ? `Quanto sai em dinheiro? ${valorOuAApurar(t.d.valor, faltam) === "a apurar" ? "Falta apurar" : `Por ora, ${reais(t.d.valor)}`}, porque a parcela do clima ainda não está definida${t.e ? `. A soma das parcelas já apuradas é de ${reais(t.e.valor)}` : ""}, ${t.com}.` : `Quanto sai em dinheiro? ${reais(t.d.valor)}${t.e ? `. Somado ao que o responsável executa na área, o esforço total é de ${reais(t.e.valor)}` : ""}, ${t.com}.`} Nenhum valor do dano foi reduzido. O que muda é a forma de cumprir.`);
    const ja = textoAbatido(ex.deducoes, ex.parcelas);
    if (ja) itens.push(`Algo já foi pago? Sim. ${semRotuloAbatido(ja)}`);
  }
  itens.push("Como acompanhar? A recuperação é verificada em marcos, com prova; só a parte futura da perda pode ser revista, para mais ou para menos.");
  return [h("Em linguagem simples"), { tipo: "lista", itens }];
}


/** Incêndio e mineração: o caso em perguntas e respostas curtas, com os números já calculados. */
export function blocosLinguagemSimplesModulo(o: {
  modulo: "incendio" | "mineracao";
  areaHa: number | null;
  perdaHaAno: number | null;
  compensacaoHa: number | null;
  compensacaoReais: number | null;
  recuperacao: number | null;
  emissaoT: number | null;
  climaReais: number | null;
  esforco: number | null;
  esforcoPorHa: number | null;
  piso: boolean;
  abatido?: string | null;
  /** A conta da compensação em uma frase (versão 1.5.14). */
  frase?: string | null;
}): Bloco[] {
  if (o.areaHa === null) return [];
  const oque = o.modulo === "incendio" ? "queimados" : "lavrados";
  const itens: string[] = [`Onde e quanto? ${hectares(o.areaHa)} ${oque}.`];
  if (o.perdaHaAno !== null) itens.push(`Quanto se perdeu? Enquanto a vegetação não volta, a perda se conta em hectares-ano (um hectare sem vegetação durante um ano): ${num(o.perdaHaAno, 1)} hectares-ano.`);
  if (o.recuperacao !== null) itens.push(`Como recuperar? ${o.modulo === "incendio" ? "Protegendo a área de novo fogo e cuidando da regeneração" : "Pelo plano de recuperação aprovado"}, com custo estimado de ${reais(o.recuperacao)}. É obrigação de fazer, não pagamento.`);
  if (o.compensacaoHa !== null) itens.push(`Como compensar o tempo de perda? ${o.frase ? `${o.frase} ` : ""}Recuperam-se ${hectares(o.compensacaoHa)} de área nova${o.compensacaoReais !== null ? `, que custam cerca de ${reais(o.compensacaoReais)}` : ""}.`);
  if (o.emissaoT !== null && o.climaReais !== null) itens.push(`E o clima? ${o.modulo === "incendio" ? "O fogo" : "A supressão para a lavra"} liberou ${num(o.emissaoT, 1)} toneladas de gás carbônico, que valem ${reais(o.climaReais)}.${o.modulo === "incendio" ? " A rebrota natural não apaga essa conta." : ""}`);
  if (o.esforco !== null) itens.push(`Quanto é, ao todo? Cerca de ${reais(o.esforco)}${o.esforcoPorHa !== null ? `, ou ${reais(o.esforcoPorHa)} por hectare` : ""}, somando o que se executa e o que se paga. O dano moral coletivo é decidido à parte.`);
  if (o.abatido) itens.push(`Algo já foi pago? Sim. ${semRotuloAbatido(o.abatido)}`);
  if (o.piso) itens.push("Há algo que ainda não foi medido? Sim: a contaminação depende de perícia; por isso o valor ainda pode aumentar.");
  itens.push("Como acompanhar? A recuperação é verificada em marcos, com prova.");
  return [h("Em linguagem simples"), { tipo: "lista", itens }];
}
