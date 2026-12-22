/**
 * Resultado em três camadas (versão 1.5.4): "Para a reunião", página de rosto da memória e ficha interna.
 *
 * Fontes: NT 026/2026, seções 5.1, 5.9, 7.2, 8.1 e 8.2 e Anexo IV (cláusula do saldo garantido). O resumo da reunião
 * leva só o valor arbitrado do dano moral coletivo: a referência da seção 5.9, o R1, o R2, as margens e o Quadro A13
 * ficam na ficha interna, fora dos autos até a celebração do compromisso (NT 026/2026, seção 8.1). O calendário de
 * pagamento é convenção da calculadora: parcelas iguais, na periodicidade que o técnico informar, sem juros.
 */
import { nomeTecnica } from "./calculo";
import { saldoDaParcela, semRotuloAbatido, textoAbatido } from "./apoio";
import { dataBR, dataValida } from "./datas";
import { calcularExtrasDesmatamento, type ExtrasDesmatamento } from "./desmatamento";
import { dmcNaAcao, PENDENCIA_ARBITRAR, type DmcNaAcao, type DmcNasContas } from "./dmcContas";
import { desembolsoSemDmc, fechar, totaisDaMemoria, valorFormatado, type Bloco, type Documento, type MetaDocumento } from "./documentos";
import { hectares, reais, reaisCentavos } from "./formato";
import { blocosPecaBloqueada, bloqueioDasPecas, climaFaltaApurar, faltasDoDesmatamento, faltasSemClima, valorOuAApurar, rotuloDaSoma, textoFaltaApurar } from "./pecas";
import type { Parcelamento, Periodicidade } from "./pacote";
import type { Calculo, Caso, DataISO, Numero } from "./tipos";
import { NOTA_DESMATAMENTO } from "./tipos";

export const NOME_PERIODICIDADE: Record<Periodicidade, string> = {
  mensal: "mensal",
  trimestral: "trimestral",
  semestral: "semestral",
  anual: "anual",
  safra: "por safra, uma vez por ano no mês da primeira parcela",
};

const MESES: Record<Periodicidade, number> = { mensal: 1, trimestral: 3, semestral: 6, anual: 12, safra: 12 };

function somarMeses(d: DataISO, meses: number): DataISO {
  const [a, m, dia] = d.split("-").map(Number) as [number, number, number];
  const total = a * 12 + (m - 1) + meses;
  const ano = Math.floor(total / 12);
  const mes = (total % 12) + 1;
  const ultimo = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  return `${ano}-${String(mes).padStart(2, "0")}-${String(Math.min(dia, ultimo)).padStart(2, "0")}`;
}

export interface ParcelaCalendario {
  numero: number;
  vencimento: DataISO;
  valor: number;
}

/** Parcelas iguais, em centavos; a última absorve a sobra do arredondamento. Null sem número, data ou total. */
export function calendarioPagamentos(total: number, p: Parcelamento | undefined): ParcelaCalendario[] | null {
  if (!p || p.parcelas === null || p.parcelas < 1 || !dataValida(p.primeiroVencimento) || !(total > 0)) return null;
  const n = p.parcelas;
  const centavos = Math.round(total * 100);
  const base = Math.floor(centavos / n);
  return Array.from({ length: n }, (_, i) => ({
    numero: i + 1,
    vencimento: somarMeses(p.primeiroVencimento as DataISO, MESES[p.periodicidade] * i),
    valor: (i === n - 1 ? centavos - base * (n - 1) : base) / 100,
  }));
}

export interface DadosReuniao {
  fazer: { recuperarHa: number | null; tecnica: string; restauracaoHa: number | null; restauracaoEmDinheiro: boolean; marcos: { rotulo: string; data: string }[]; custo: { total: number; partes: { id: string; valor: number; nome?: string }[] } | null };
  pagar: { itens: { nome: string; valor: number }[]; total: Numero | null; com: string; pendenteDmc: boolean; calendario: ParcelaCalendario[] | null; periodicidade: string; emDinheiro: number | null; /** Desembolso dos documentos, sem a referência a arbitrar do dano moral coletivo (versão 1.5.16). */ antesDmc?: Numero | null };
  garantido: { saldoHa: number | null; saldoReais: number | null; lentaHa: number | null; naoVerificado: boolean; climaPendente: number | null; /** Emissão integral, quando falta o parecer sobre a fixação (versão 1.5.14). */ climaAApurar?: number | null; provisorios: { rotulo: string; diferenca: number }[]; leitura: string | null };
  semAcordo: DmcNaAcao | null;
  dmc: DmcNasContas;
  /** Incêndio e mineração (versão 1.5.7): parcelas pendentes de prova ou de perícia e o nexo bloqueado. */
  pendencias?: string[];
  /**
   * Formas de cumprir lado a lado (versão 1.5.8, item E.3): pecúnia, custo estimado de campo e esforço total, para que a
   * alternativa de menor pecúnia não pareça a de menor custo.
   */
  alternativas?: { titulo: string; pecunia: number; campo: number; esforco: number; /** Esta forma não paga o clima em dinheiro. */ semClima?: true }[];
  /** Parcelas pendentes de prova ou de perícia, sem valor (versão 1.5.11): com elas, a soma é parcial. */
  faltaApurar?: string[];
  /** Já pago ou executado em outra esfera (versão 1.5.12): a frase única, ou null. */
  abatido?: string | null;
  /** Recuperação sem orçamento: o custo de campo sai "a apurar", nunca R$ 0 (versão 1.5.11). */
  recuperacaoAApurar?: boolean;
}

/** Custo de campo por escrito (versão 1.5.11). */
export function textoCampo(r: Pick<DadosReuniao, "recuperacaoAApurar">, valor: number): string {
  if (!r.recuperacaoAApurar) return reais(valor);
  return valor > 0 ? `${reais(valor)}, sem a recuperação, a apurar` : "a apurar";
}

/** Desmatamento: as duas formas da seção 8.1 (executar em espécie ou pagar em dinheiro o que admite espécie). */
function alternativasDesmatamento(dois: { dinheiro: Numero; especie: Numero } | null, custo: DadosReuniao["fazer"]["custo"], escolha: { desembolso: Numero | null; climaEmEspecie: boolean; compensacao: number } | null): DadosReuniao["alternativas"] {
  if (!dois || !custo) return undefined;
  // 1.5.12: com a compensação em dinheiro, a primeira linha é a forma escolhida no caso.
  if (escolha) {
    const linha = (titulo: string, pecunia: number, campo: number) => ({ titulo, pecunia, campo, esforco: pecunia + campo });
    if (!escolha.desembolso) return undefined;
    return escolha.climaEmEspecie
      ? [{ ...linha("Compensação em dinheiro, clima em espécie", escolha.desembolso.valor, custo.total), semClima: true as const }, linha("Pagar em dinheiro o que admite espécie", dois.dinheiro.valor, custo.total)]
      : [linha("Compensação e clima em dinheiro", escolha.desembolso.valor, custo.total), { ...linha("Executar em espécie o que admite espécie", dois.especie.valor, custo.total + escolha.compensacao), semClima: true as const }];
  }
  const compensacao = custo.partes.filter((x) => x.id === "compensacao.custo").reduce((s, x) => s + x.valor, 0);
  const campoDinheiro = custo.total - compensacao;
  return [
    { titulo: "Executar em espécie o que admite espécie", pecunia: dois.especie.valor, campo: custo.total, esforco: dois.especie.valor + custo.total, semClima: true as const },
    { titulo: "Pagar em dinheiro o que admite espécie", pecunia: dois.dinheiro.valor, campo: campoDinheiro, esforco: dois.dinheiro.valor + campoDinheiro },
  ];
}

/**
 * Dados da reunião. Com `paraProprietario`, o dano moral coletivo entra só se arbitrado ou afastado: a referência a
 * arbitrar fica na ficha interna. Sem esse indicador (tela interna), a referência entra com o rótulo próprio.
 */
export function dadosReuniao(caso: Caso, c: Calculo, ex: ExtrasDesmatamento, paraProprietario: boolean): DadosReuniao {
  const pk = ex.pacote;
  const d = pk.dmc.contas;
  const usaRef = !paraProprietario && d.origem === "referencia";
  const t = usaRef ? { desembolso: pk.desembolso, com: d.com, pendente: false, dois: pk.doisDesembolsos } : (() => {
    const m = totaisDaMemoria(pk);
    return { desembolso: m.desembolso, com: m.com, pendente: m.pendente, dois: m.doisDesembolsos };
  })();
  const itens: { nome: string; valor: number }[] = [];
  const ab = ex.deducoes.porParcela;
  const compEmDinheiro = caso.compensacao.forma === "dinheiro";
  const compSaldo = pk.compensacaoReais ? saldoDaParcela(pk.compensacaoReais.valor, ab["restauracao"]) : 0;
  // Cada item leva o saldo; o item já pago por inteiro sai da lista, e a frase do já pago o nomeia.
  const por = (nome: string, valor: number, abatido: number | undefined): void => {
    if (saldoDaParcela(valor, abatido) > 0.005 || !abatido) itens.push({ nome: abatido ? `${nome}, descontado o já pago` : nome, valor: saldoDaParcela(valor, abatido) });
  };
  if (c.proveito) por("Proveito econômico provado", c.proveito.valor, ab["proveito"]);
  if (!pk.clima.emEspecie && c.clima) por("Parcela climática em dinheiro", c.clima.valorIntegral.valor, ab["clima"]);
  if (pk.clima.saldoNoDesembolso > 0.005) itens.push({ nome: "Saldo climático previsto em dinheiro", valor: pk.clima.saldoNoDesembolso });
  if (compEmDinheiro && pk.compensacaoReais) por("Compensação convertida em dinheiro", pk.compensacaoReais.valor, ab["restauracao"]);
  if (d.valor && (d.origem === "arbitrado" || d.origem === "afastado" || usaRef)) itens.push({ nome: d.nome, valor: d.valor.valor });
  const marcos: { rotulo: string; data: string }[] = [];
  for (const m of caso.pacote.marcosCobertura ?? []) if (m.data || m.indicador) marcos.push({ rotulo: `Marco de cobertura${m.indicador ? `: ${m.indicador}${m.limiar ? `, limiar ${m.limiar}` : ""}` : ""}`, data: m.data ? dataBR(m.data) : "data a fixar" });
  for (const m of caso.contaCarbono.marcos) marcos.push({ rotulo: `Marco da conta de carbono ${m.rotulo || ""}`.trim(), data: m.data ? dataBR(m.data) : "data a fixar" });
  const sg = pk.saldoGarantido;
  const juros = caso.atualizacao?.jurosDmcAcao;
  const dAcao = paraProprietario && d.origem === "referencia" ? null : dmcNaAcao(d, juros, caso.marcos.t0, "NT 026/2026, seção 5.9");
  const abParte: Record<string, number | undefined> = { "fazer.recuperacao": ab["recomposicao"], "compensacao.custo": ab["restauracao"] };
  const custo = c.cenarios ? { total: c.cenarios.fazer.valor, partes: c.cenarios.fazerParcelas.map((n) => ({ id: n.id, valor: saldoDaParcela(n.valor, abParte[n.id]) })).filter((x, i) => x.valor > 0.005 || !abParte[c.cenarios!.fazerParcelas[i]!.id]) } : null;
  return {
    fazer: {
      recuperarHa: ex.hectaresFazer.recomposicao,
      tecnica: nomeTecnica(caso.recuperacao.tecnica),
      restauracaoHa: pk.compensacaoHa?.valor ?? null,
      restauracaoEmDinheiro: compEmDinheiro,
      custo,
      marcos,
    },
    pagar: {
      itens,
      total: t.desembolso,
      com: t.com,
      ...(usaRef ? { antesDmc: totaisDaMemoria(pk).desembolso } : {}),
      pendenteDmc: t.pendente || d.origem === "pendente",
      calendario: t.desembolso ? calendarioPagamentos(t.desembolso.valor, caso.pacote.parcelamento) : null,
      emDinheiro: t.dois && t.desembolso && t.dois.dinheiro.valor > t.desembolso.valor + 0.5 ? t.dois.dinheiro.valor : null,
      periodicidade: NOME_PERIODICIDADE[caso.pacote.parcelamento?.periodicidade ?? "anual"],
    },
    garantido: {
      saldoHa: sg?.saldoHa.valor ?? null,
      saldoReais: sg?.saldoReais?.valor ?? null,
      lentaHa: sg?.lentaHa.valor ?? null,
      naoVerificado: (caso.pacote.marcoCobertura ?? "nao_verificado") === "nao_verificado",
      climaPendente: pk.clima.pendente?.valor ?? null,
      climaAApurar: pk.clima.aApurar?.valor ?? null,
      provisorios: paraProprietario ? [] : pk.dmc.provisorios,
      leitura: sg?.leitura ?? null,
    },
    semAcordo: dAcao,
    dmc: d,
    faltaApurar: faltasDoDesmatamento(ex),
    alternativas: alternativasDesmatamento(t.dois, custo, compEmDinheiro ? { desembolso: t.desembolso, climaEmEspecie: pk.clima.emEspecie, compensacao: compSaldo } : null),
    abatido: textoAbatido(ex.deducoes, ex.parcelas),
  };
}

function p(texto: string): Bloco {
  return { tipo: "paragrafo", texto };
}
function h(nivel: 1 | 2 | 3, texto: string): Bloco {
  return { tipo: "titulo", nivel, texto };
}

/**
 * Custo estimado de executar o que cabe ao responsável (versão 1.5.6): trocar pagamento por restauração não elimina o
 * custo de executar. Pela referência da nota, com o detalhe da recuperação e da restauração adicional.
 */
export function textoCustoExecucao(r: DadosReuniao): string | null {
  const k = r.fazer.custo;
  if (r.recuperacaoAApurar && (!k || k.total <= 0)) return "Custo estimado da recuperação: a apurar.";
  if (!k || k.total <= 0) return null;
  const nome: Record<string, string> = {
    "fazer.recuperacao": `recuperação ${r.fazer.recuperarHa !== null ? `dos ${hectares(r.fazer.recuperarHa)}` : "da área atingida"}`,
    "fazer.monitoramento": "monitoramento",
    "compensacao.custo": "restauração adicional",
  };
  // 1.5.7: com uma parte só, o parêntese leva só o nome, sem repetir o valor.
  const partes = k.partes.length === 1 ? (k.partes[0]!.nome ?? nome[k.partes[0]!.id] ?? k.partes[0]!.id) : k.partes.map((x) => `${x.nome ?? nome[x.id] ?? x.id}, ${reais(x.valor)}`).join("; ");
  return `Custo estimado da execução${r.recuperacaoAApurar ? ", com a recuperação ainda a apurar" : ""}, pela referência da nota: ${reais(k.total)} (${partes}). O custo real depende do projeto e do orçamento do caso.`;
}

/** Clima em espécie sem parecer sobre a fixação (versão 1.5.14): a mesma frase na tela e nas peças. */
export function textoClimaAApurar(valor: number): string {
  return `Parcela climática: a apurar. Falta o parecer sobre a fixação de carbono do projeto. A emissão integral vale ${reais(valor)}, fora do desembolso e da soma.`;
}

/** Blocos do resumo para a reunião: sem margens, R1, R2, Quadro A13 nem quadro de sensibilidade. */
export function blocosReuniao(r: DadosReuniao): Bloco[] {
  const b: Bloco[] = [];
  b.push(h(2, "1. O que fazer na área"));
  b.push({
    tipo: "lista",
    itens: [
      `Recuperar ${r.fazer.recuperarHa === null ? "a área atingida (área não informada)" : hectares(r.fazer.recuperarHa)} pela técnica indicada no diagnóstico: ${r.fazer.tecnica}.`,
      r.fazer.restauracaoHa === null ? "Restauração adicional: não calculada." : r.fazer.restauracaoEmDinheiro ? `Restauração adicional de ${hectares(r.fazer.restauracaoHa)}, convertida em dinheiro pelo custo do projeto.` : `Implantar ${hectares(r.fazer.restauracaoHa)} de restauração adicional em área equivalente.`,
      r.fazer.marcos.length ? `Marcos: ${r.fazer.marcos.map((m) => `${m.rotulo} (${m.data})`).join("; ")}.` : "Marcos: a fixar no termo, com indicador, limiar, método e responsável técnico.",
      ...(textoCustoExecucao(r) ? [textoCustoExecucao(r) as string] : []),
    ],
  });
  b.push(h(2, "2. Quanto pagar e quando"));
  // 1.5.8: as parcelas pagas em dinheiro vão numa frase logo depois do desembolso, para o resumo caber em uma página.
  const nomes = r.pagar.itens.map((x) => `${x.nome.toLocaleLowerCase("pt-BR")}, ${reais(x.valor)}`);
  const unicoIgual = nomes.length === 1 && r.pagar.total !== null && Math.abs(r.pagar.itens[0]!.valor - r.pagar.total.valor) < 0.5;
  const composicao = nomes.length === 0 || unicoIgual ? (unicoIgual ? ` Parcela paga em dinheiro: ${r.pagar.itens[0]!.nome.toLocaleLowerCase("pt-BR")}.` : "") : nomes.length === 1 ? ` Compõe o desembolso: ${nomes[0]}.` : ` Compõem o desembolso: ${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}.`;
  // Um parágrafo só (versão 1.5.6): pagamento, calendário sem parcelas e a opção de pagar em dinheiro o que admite espécie.
  const linhaPagar = r.pagar.total ? (r.pagar.pendenteDmc ? `Pagamento em dinheiro, antes do dano moral coletivo: ${valorOuAApurar(r.pagar.total.valor, r.faltaApurar)}.` : `Desembolso em dinheiro, ${r.pagar.com}: ${valorOuAApurar(r.pagar.total.valor, r.faltaApurar)}.`) : "Desembolso em dinheiro: não calculado.";
  const linhaCalendario = r.pagar.calendario ? "" : " Calendário: a combinar (parcelas, primeiro vencimento e periodicidade).";
  const alts = r.alternativas && r.alternativas.length > 1 ? r.alternativas : null;
  const linhaDinheiro = !alts && r.pagar.emDinheiro !== null ? ` Se o responsável preferir pagar em dinheiro, em vez de executar, as parcelas que admitem espécie: ${reais(r.pagar.emDinheiro)}.` : "";
  const linhaDmc = r.pagar.pendenteDmc ? " Dano moral coletivo: a arbitrar, com motivação, e o valor arbitrado soma-se a este desembolso." : "";
  b.push(p(`${linhaPagar}${composicao}${linhaCalendario}${linhaDinheiro}${linhaDmc}`));
  const faltam = r.faltaApurar ?? [];
  if (alts)
    b.push({ tipo: "lista", itens: alts.map((x) => { const f = x.semClima ? faltam : faltasSemClima(faltam); return `${x.titulo}: ${valorOuAApurar(x.pecunia, f)} em dinheiro, ${r.recuperacaoAApurar && x.campo <= 0 ? "custo de campo a apurar" : r.recuperacaoAApurar ? `${reais(x.campo)} em campo, sem a recuperação` : `${reais(x.campo)} em campo`}, ${rotuloDaSoma(f).toLocaleLowerCase("pt-BR")} de ${reais(x.esforco)}.`; }).concat(faltam.length ? [`${textoFaltaApurar(faltam)} Ficam sem quitação.`] : []) });
  else if (faltam.length) b.push(p(`Os valores são a soma das parcelas já apuradas. ${textoFaltaApurar(faltam)}`));
  if (r.pagar.calendario) {
    b.push({ tipo: "tabela", legenda: `Calendário de pagamento, ${r.pagar.periodicidade}, em parcelas iguais`, cabecalho: ["Parcela", "Vencimento", "Valor"], linhas: r.pagar.calendario.map((x) => [String(x.numero), dataBR(x.vencimento), reaisCentavos(x.valor)]) });
    b.push(p("A mora só corre sobre parcela vencida e não paga."));
  }
  if (r.abatido) b.push(p(r.abatido));
  b.push(h(2, "3. O que fica garantido e o que pode ficar devido"));
  const g: string[] = [];
  if (r.garantido.saldoHa !== null)
    g.push(
      r.garantido.naoVerificado && r.garantido.lentaHa !== null
        ? `Saldo garantido de ${hectares(r.garantido.saldoHa)}${r.garantido.saldoReais !== null ? ` (${reais(r.garantido.saldoReais)})` : ""}: extingue-se se o marco de cobertura for atingido no prazo. Se não for, implanta-se a diferença, ou ${hectares(r.garantido.lentaHa)} se a trajetória for lenta.`
        : `Saldo garantido de ${hectares(r.garantido.saldoHa)}${r.garantido.saldoReais !== null ? `, ou ${reais(r.garantido.saldoReais)}` : ""}. ${r.garantido.leitura ?? ""}`.trim(),
    );
  if (r.garantido.climaPendente !== null) g.push(`Saldo climático pendente: ${reais(r.garantido.climaPendente)}, exigível em dinheiro se o marco falhar.`);
  if (r.garantido.climaAApurar) g.push(textoClimaAApurar(r.garantido.climaAApurar));
  for (const x of r.garantido.provisorios) g.push(`${x.rotulo}: ${reais(x.diferenca)}.`);
  for (const x of r.pendencias ?? []) g.push(x);
  b.push(g.length ? { tipo: "lista", itens: g } : p(faltam.length ? "As parcelas que faltam apurar ficam sem quitação, com a diligência na memória de cálculo." : "Nada fica pendente além das obrigações acima."));
  b.push(h(2, "4. Se não houver acordo"));
  if (r.semAcordo) {
    b.push(p(`No compromisso, o dano moral coletivo de ${reais(r.semAcordo.valor.valor)} é corrigido desde o arbitramento (Súmula 362 do STJ). Na ação civil pública, pede-se também juros de mora desde o evento (Súmula 54 do STJ; Tema Repetitivo 440; AgInt no REsp 1.990.643/PR). ${r.semAcordo.acao.rotulo}: ${reais(r.semAcordo.acao.valor)}, diferença de ${reais(r.semAcordo.diferenca.valor)}.`));
  } else b.push(p("Na ação civil pública, pede-se a reparação integral, e o dano moral coletivo recebe também juros de mora desde o evento (Súmula 54 do STJ; Tema Repetitivo 440; AgInt no REsp 1.990.643/PR). O valor depende do arbitramento."));
  return b;
}

/** Resumo para a reunião, em PDF: para o proprietário, só com o valor arbitrado do dano moral coletivo. */
export function gerarResumoReuniao(caso: Caso, c: Calculo, meta: MetaDocumento): Documento {
  const ex = calcularExtrasDesmatamento(caso, c);
  const bloqueio = bloqueioDasPecas(c.problemas, ex.problemas);
  const b: Bloco[] = bloqueio ? blocosPecaBloqueada(bloqueio) : blocosReuniao(dadosReuniao(caso, c, ex, true));
  return fechar(
    {
      id: "resumo",
      titulo: "Resumo para a reunião",
      subtitulo: `Procedimento ${caso.identificacao.procedimento || "(não informado)"} · Polígono ${caso.identificacao.poligono || "(não informado)"} · Emitido em ${dataBR(meta.dataEmissao)}`,
      rodape: `Calculadora CAOMA de Dano Ambiental, versão ${meta.versaoAplicativo}, conforme a ${NOTA_DESMATAMENTO}.`,
      blocos: b,
    },
    meta,
    { curto: true },
  );
}

/**
 * Página de rosto da memória para os autos: faixa e motivo, o que o responsável faz, desembolso com o dano moral
 * coletivo arbitrado, pendências com diligência, decisões do órgão de execução e a fonte de cada número. Sem R1:
 * as razões R1 e R2 ficam na ficha interna, fora dos autos até a celebração (NT 026/2026, seção 8.1).
 */
export function blocosPaginaDeRosto(caso: Caso, c: Calculo, ex: ExtrasDesmatamento): Bloco[] {
  const pk = ex.pacote;
  const t = totaisDaMemoria(pk);
  const r = dadosReuniao(caso, c, ex, true);
  const rito = ex.rito;
  const linhas: string[][] = [
    ["Faixa", `${rito.faixa}${rito.definitiva ? "" : " (provisória)"}. ${rito.motivos.length ? rito.motivos.join(" ") : "Nenhuma circunstância leva a faixa acima de 1."} (${rito.fonte})`],
    ["O que o responsável faz", `Recupera ${r.fazer.recuperarHa === null ? "a área atingida" : hectares(r.fazer.recuperarHa)} (${r.fazer.tecnica})${r.fazer.restauracaoHa !== null ? `${r.fazer.restauracaoEmDinheiro ? " e paga o custo de" : " e implanta"} ${hectares(r.fazer.restauracaoHa)} de restauração adicional` : ""}. ${r.fazer.restauracaoEmDinheiro ? "A recuperação é obrigação de fazer" : "Obrigação de fazer"} (NT 026/2026, seções 5.4 e 5.5).`],
    t.pendente
      ? ["Desembolso em dinheiro, antes do dano moral coletivo", t.desembolso ? (climaFaltaApurar(r.faltaApurar) ? `${valorOuAApurar(t.desembolso.valor, r.faltaApurar)}. ${textoFaltaApurar(r.faltaApurar ?? [])}` : desembolsoSemDmc(t.desembolso, t.desembolso.secao)) : "não calculado"]
      : [`Desembolso em dinheiro, ${t.com}`, t.desembolso ? (climaFaltaApurar(r.faltaApurar) ? `${valorOuAApurar(t.desembolso.valor, r.faltaApurar)}. ${textoFaltaApurar(r.faltaApurar ?? [])}` : `${valorFormatado(t.desembolso)} = ${t.desembolso.conta} (${t.desembolso.secao})`) : "não calculado"],
    ...(t.doisDesembolsos
      ? [["Dois desembolsos (seção 8.1)", `${reais(t.doisDesembolsos.dinheiro.valor)} com as parcelas que admitem espécie convertidas em dinheiro, contra ${valorOuAApurar(t.doisDesembolsos.especie.valor, r.faltaApurar)} com elas em espécie${t.pendente ? ", antes do dano moral coletivo, que falta arbitrar" : ""} (${t.doisDesembolsos.dinheiro.secao})`]]
      : []),
    ...(t.esforco ? [[`${rotuloDaSoma(r.faltaApurar ?? [])}, ${t.pendente ? "antes do dano moral coletivo" : t.com}`, `${valorFormatado(t.esforco)} (${t.esforco.secao})${r.faltaApurar?.length ? `. ${textoFaltaApurar(r.faltaApurar)}` : ""}`]] : []),
    ...(r.abatido ? [["Já pago ou executado em outra esfera", `${semRotuloAbatido(r.abatido)} (NT 026/2026, seção 7.1)`]] : []),
    ...(pk.clima.aApurar ? [["Parcela climática", `A apurar: falta o parecer sobre a fixação de carbono do projeto. A emissão integral vale ${reais(pk.clima.aApurar.valor)}, fora do desembolso e da soma (${pk.clima.aApurar.secao})`]] : []),
    ...(pk.clima.pendente ? [["Saldo climático pendente", `${reais(pk.clima.pendente.valor)}, exigível em dinheiro se o marco falhar (${pk.clima.pendente.secao})`]] : []),
  ];
  const pend: string[] = [];
  for (const e of c.problemas.filter((x) => x.nivel === "erro")) pend.push(e.mensagem);
  for (const x of ex.parcelas.filter((y) => (y.estado === "pendente_prova" || y.estado === "exige_pericia") && y.id !== "dano_moral")) pend.push(`${x.nome}: ${x.motivo}${x.diligencia ? ` Diligência: ${x.diligencia}` : ""}`);
  for (const x of rito.pendencias) pend.push(`Rito: ${x.pergunta} Diligência: ${x.diligencia}`);
  for (const x of ex.problemas.filter((y) => y.codigo === "pacote.semInicio")) pend.push(x.mensagem);
  const decisoes: string[] = [
    pk.dmc.contas.origem === "arbitrado"
      ? `Dano moral coletivo: arbitrado em ${reais(pk.dmc.contas.valor?.valor ?? 0)}, com motivação (NT 026/2026, seção 5.9).`
      : pk.dmc.contas.origem === "afastado"
        ? `Dano moral coletivo: afastado com decisão motivada, ${pk.dmc.contas.fundamentoAfastamento}.`
        : `Dano moral coletivo: ${PENDENCIA_ARBITRAR}`,
    `Forma de cumprir a parcela do clima: ${pk.clima.aApurar ? "a definir com o parecer sobre a fixação de carbono do projeto" : pk.clima.emEspecie ? "em espécie, pela conta de carbono medida nos marcos" : "em dinheiro"} (NT 026/2026, seção 5.7).`,
    pk.excedente ? `Conversão do excedente em hectares: ${pk.excedente.convertido > 0 ? "com decisão motivada por parcela" : "sem decisão de conversão"} (NT 026/2026, seção 7.2).` : "Conversão do excedente: não há excedente a converter.",
  ];
  return [
    { tipo: "titulo", nivel: 2, texto: "Página de rosto" },
    { tipo: "tabela", legenda: "O caso em uma página", cabecalho: ["Item", "Conteúdo e fonte"], linhas },
    { tipo: "titulo", nivel: 3, texto: "Pendências e diligências" },
    pend.length ? { tipo: "lista", itens: pend } : p("Nenhuma pendência de entrada."),
    { tipo: "titulo", nivel: 3, texto: "Decisões que cabem ao órgão de execução" },
    { tipo: "lista", itens: decisoes },
    p("Cada número traz a fórmula, a conta e a fonte nos itens seguintes e no anexo."),
  ];
}
