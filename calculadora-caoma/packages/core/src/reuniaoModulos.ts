/**
 * Incêndio e mineração (versão 1.5.7): respostas em bloco pelo padrão da faixa 1, camada "Para a reunião", página de
 * rosto da memória, resumo para a reunião e ficha interna, como no desmatamento. Só lê o resultado dos módulos: nenhuma
 * conta nova. As NT 027 e 028/2026 não trazem tabela para a fração perdida, o tempo de regeneração, a massa de
 * combustível, o volume ou o tempo de recuperação: esses dados vêm do parecer.
 */
import { rotuloParcela, saldoDaParcela, semRotuloAbatido, textoAbatido, type Parcela } from "./apoio";
import type { ResultadoRito } from "./comum";
import { dataBR } from "./datas";
import { dmcNaAcao, maisDmcAArbitrar, PENDENCIA_ARBITRAR, type CenarioComDmc } from "./dmcContas";
import { climaQuatroModulo } from "./docmodulos";
import { fechar, valorFormatado, type Bloco, type Documento, type MetaDocumento } from "./documentos";
import { hectares, reais } from "./formato";
import type { CalculoIncendio, CasoIncendio } from "./incendio";
import type { CalculoMineracao, CasoMineracao } from "./mineracao";
import { reterValores } from "./retencao";
import { blocosCalculoIncompleto, blocosPecaBloqueada, bloqueioDasPecas, bloqueioParaResponsavel, parcelasAApurar, rotuloDaSoma, textoFaltaApurar } from "./pecas";
import { blocosReuniao, textoCampo, type DadosReuniao } from "./reuniao";
import type { FonteEmBloco, Numero } from "./tipos";

/** Ajuda dos dados do caso (NT 027/2026 e NT 028/2026, seção 5). */
export const AJUDA_DADOS_INCENDIO = "Vem do parecer, que na faixa 1 pode basear-se em imagens (NT 027/2026, seção 5).";
export const AJUDA_DADOS_MINERACAO = "Vem do parecer, que na faixa 1 pode basear-se em imagens e em vistoria simples (NT 028/2026, seção 5).";
/** Frases da seção 1 das notas, conferidas contra as NT de 18/12/2026. */
export const ENTRADAS_NT027 =
  "Seis entradas iniciam a estimativa nos casos simples: a data do fogo, a data do acordo ou do ajuizamento, a área queimada de cada estrato, a fração dos serviços perdida logo após o fogo, o tempo de regeneração e a massa de material combustível.";
export const ENTRADAS_NT028 =
  "As entradas iniciais são a área de cada componente da lavra, a vegetação que havia, o volume extraído, as datas do início da lavra, do acordo e da reconformação do terreno e o tempo de recuperação depois dela; elas não dispensam o diagnóstico.";

const NOME_FONTE: Record<FonteEmBloco, string> = {
  ficha_remota: "Ficha remota do Radar Ambiental",
  car: "CAR",
  auto_infracao: "Auto de infração",
  declaracao: "Declaração sujeita a conferência",
  laudo: "Laudo",
  vistoria: "Vistoria",
  outra: "Outra",
};

/** Padrão da faixa 1 do incêndio (NT 027/2026, seção 5, alínea "a"). */
export const PADRAO_FAIXA1_INCENDIO: { campo: keyof CasoIncendio["rito"]; resposta: "sim" | "nao" }[] = [
  { campo: "savanicaOuCampestre", resposta: "sim" },
  { campo: "vereda", resposta: "nao" },
  { campo: "mataGaleria", resposta: "nao" },
  { campo: "ucProtecaoIntegral", resposta: "nao" },
  { campo: "ucUsoSustentavel", resposta: "nao" },
  { campo: "appCursoPrincipal", resposta: "nao" },
  { campo: "outraApp", resposta: "nao" },
  { campo: "reservaLegal", resposta: "nao" },
  { campo: "fogoTresAnos", resposta: "nao" },
  { campo: "rebrotaIndicada", resposta: "sim" },
  { campo: "imagemDistingue", resposta: "sim" },
  { campo: "gramineasExoticas", resposta: "nao" },
];

/** Padrão da faixa 1 da mineração (NT 028/2026, seção 5, alínea "a"). A área de até 2 ha sai dos componentes. */
export const PADRAO_FAIXA1_MINERACAO: { campo: keyof CasoMineracao["rito"]; resposta: "sim" | "nao" }[] = [
  { campo: "agregadosCeuAberto", resposta: "sim" },
  { campo: "garimpo", resposta: "nao" },
  { campo: "app", resposta: "nao" },
  { campo: "reservaLegal", resposta: "nao" },
  { campo: "leito", resposta: "nao" },
  { campo: "explosivo", resposta: "nao" },
  { campo: "quimico", resposta: "nao" },
  { campo: "lencol", resposta: "nao" },
  { campo: "taludeErosao", resposta: "nao" },
  { campo: "efeitoExterno", resposta: "nao" },
  { campo: "uc", resposta: "nao" },
  { campo: "territorioTradicional", resposta: "nao" },
  { campo: "eia", resposta: "nao" },
];
/** Na mineração, o bloco também responde às perguntas da água: carreamento ou alteração do leito, mercúrio ou tóxico, rejeitos e contaminação. */
export const PADRAO_FAIXA1_AGUA: (keyof Pick<CasoMineracao["agua"], "atingida" | "toxico" | "rejeitos" | "contaminacao">)[] = ["atingida", "toxico", "rejeitos", "contaminacao"];

export function aplicarRespostasEmBlocoIncendio(caso: CasoIncendio, fonte: FonteEmBloco | "", evidencia: string): CasoIncendio {
  const ev = evidencia.trim();
  if (!fonte || !ev) return caso;
  const c = JSON.parse(JSON.stringify(caso)) as CasoIncendio;
  const texto = `${NOME_FONTE[fonte]}: ${ev}`;
  for (const p of PADRAO_FAIXA1_INCENDIO) (c.rito[p.campo] as { resposta: string; evidencia: string }) = { resposta: p.resposta, evidencia: texto };
  c.rito.area2000 = { resposta: "nao", evidencia: texto };
  return c;
}

export function aplicarRespostasEmBlocoMineracao(caso: CasoMineracao, fonte: FonteEmBloco | "", evidencia: string): CasoMineracao {
  const ev = evidencia.trim();
  if (!fonte || !ev) return caso;
  const c = JSON.parse(JSON.stringify(caso)) as CasoMineracao;
  const texto = `${NOME_FONTE[fonte]}: ${ev}`;
  for (const p of PADRAO_FAIXA1_MINERACAO) c.rito[p.campo] = { resposta: p.resposta, evidencia: texto };
  for (const k of PADRAO_FAIXA1_AGUA) c.agua[k] = { resposta: "nao", evidencia: texto };
  return c;
}

type CasoModulo = CasoIncendio | CasoMineracao;
type CalcModulo = CalculoIncendio | CalculoMineracao;
interface CenarioModulo {
  id: string;
  titulo: string;
  fazer: Numero;
  climaDinheiro: Numero | null;
  dinheiro: Numero;
  esforco: Numero;
  esforcoPorHa: Numero | null;
  comDmc: CenarioComDmc;
  parcial: boolean;
}

function nota(caso: CasoModulo): string {
  return caso.modulo === "incendio" ? "NT 027/2026" : "NT 028/2026";
}
function evento(caso: CasoModulo): string | null {
  return caso.modulo === "incendio" ? caso.datas.fogo : caso.datas.inicioLavra;
}
/** Forma de cumprir da proposta (versão 1.5.12): a registrada no caso, e não a primeira da lista. */
export function cenarioDaProposta(caso: CasoModulo, c: CalcModulo): CenarioModulo | null {
  const l = c.cenarios as CenarioModulo[];
  return (caso.compensacao.forma === "dinheiro" ? l.find((x) => x.id === "tudo_dinheiro") : undefined) ?? l[0] ?? null;
}

/** Formas que coincidem com a anterior no quadro da proposta, agrupadas pelo motivo de cada uma (versão 1.5.15). */
export function frasesFormasIguais(lista: { id: string; titulo: string; motivoIgual?: string }[], iguais: (i: number) => boolean): string[] {
  const grupos = new Map<string, string[]>();
  lista.forEach((x, i) => {
    if (i === 0 || !iguais(i)) return;
    // A forma básica não tem motivo próprio: vale o da forma com que coincide.
    const motivo = x.motivoIgual ?? lista[i - 1]!.motivoIgual ?? "porque os valores a cumprir coincidem";
    grupos.set(motivo, [...(grupos.get(motivo) ?? []), x.titulo]);
  });
  return [...grupos].map(([motivo, t]) => `${t.join(" e ")}: ${t.length > 1 ? "iguais" : "igual"} à forma anterior, ${motivo}.`);
}

/** Formas de cumprir com a escolhida em primeiro lugar. */
export function cenariosNaOrdem(caso: CasoModulo, c: CalcModulo): CenarioModulo[] {
  const escolhido = cenarioDaProposta(caso, c);
  const l = c.cenarios as CenarioModulo[];
  return escolhido ? [escolhido, ...l.filter((x) => x !== escolhido)] : l;
}

/** Parcelas pendentes de prova ou de perícia, com a diligência, e o bloqueio do nexo no incêndio. */
export function pendenciasDoModulo(caso: CasoModulo, c: CalcModulo): string[] {
  const l: string[] = [];
  if (caso.modulo === "incendio" && !(c as CalculoIncendio).imputacao.permitida) l.push(`Nexo causal: ${(c as CalculoIncendio).imputacao.motivo}`);
  for (const p of c.parcelas as Parcela[]) {
    if (p.id === "dano_moral") continue;
    // 1.5.7: o motivo completo fica na memória; aqui vão o estado e a diligência, para o resumo caber em uma página.
    if (p.estado === "pendente_prova" || p.estado === "exige_pericia") l.push(`${p.nome}: ${rotuloParcela(p)}.${p.diligencia ? ` Diligência: ${p.diligencia}` : ` ${p.motivo}`}`);
  }
  return l;
}

/**
 * Dados da reunião do incêndio e da mineração, na forma do desmatamento. A proposta é a forma de cumprir registrada
 * no caso; as demais aparecem como alternativas.
 */
export function dadosReuniaoModulo(caso: CasoModulo, c: CalcModulo): DadosReuniao {
  const cen = cenarioDaProposta(caso, c);
  const ab = c.deducoes.porParcela;
  const saldo = (p: Parcela): number => saldoDaParcela(p.valor?.valor ?? 0, ab[p.id]);
  const d = cen?.comDmc.dmc ?? { origem: "pendente", valor: null, com: "antes do dano moral coletivo, que falta arbitrar", nome: "Dano moral coletivo" } as unknown as CenarioComDmc["dmc"];
  const pendenteDmc = d.origem === "pendente";
  const parcelas = c.parcelas as Parcela[];
  const fazerParcelas = parcelas.filter((p) => p.natureza === "fazer" && p.valor);
  const itens: { nome: string; valor: number }[] = [];
  if (cen?.climaDinheiro && cen.climaDinheiro.valor > 0) itens.push({ nome: ab["clima"] ? "Parcela climática em dinheiro, descontado o já pago" : "Parcela climática em dinheiro", valor: cen.climaDinheiro.valor });
  for (const p of parcelas) if (p.natureza === "dinheiro" && p.valor && p.id !== "dano_moral" && p.id !== "clima" && saldo(p) > 0.005) itens.push({ nome: ab[p.id] ? `${p.nome}, descontado o já pago` : p.nome, valor: saldo(p) });
  if (d.valor && !pendenteDmc) itens.push({ nome: d.nome, valor: d.valor.valor });
  const total = cen ? (pendenteDmc ? cen.dinheiro : cen.comDmc.dinheiroComDmc ?? cen.dinheiro) : null;
  const tudo = (c.cenarios as CenarioModulo[]).find((x) => x.id === "tudo_dinheiro");
  const emDinheiroV = tudo ? (pendenteDmc ? tudo.dinheiro.valor : tudo.comDmc.dinheiroComDmc?.valor ?? tudo.dinheiro.valor) : null;
  const area = caso.modulo === "incendio" ? (c as CalculoIncendio).areaEfetiva : (c as CalculoMineracao).areaDegradada;
  const tecnica = caso.modulo === "incendio" ? caso.recuperacao.tecnica || "condução da rebrota, com proteção contra novo fogo" : caso.recuperacao.plano || "plano de recuperação de área degradada";
  const juros = caso.atualizacao?.jurosDmcAcao ?? null;
  const sec = caso.modulo === "incendio" ? "NT 027/2026, seção 2" : "NT 028/2026, seção 2";
  return {
    fazer: {
      recuperarHa: area ?? null,
      tecnica,
      restauracaoHa: c.compensacao?.areaTotal.valor ?? null,
      restauracaoEmDinheiro: caso.compensacao.forma === "dinheiro",
      marcos: [],
      custo: cen ? { total: cen.fazer.valor, partes: fazerParcelas.filter((p) => !ab[p.id] || saldo(p) > 0.005).map((p) => ({ id: p.id, valor: saldo(p), nome: p.nome.toLocaleLowerCase("pt-BR") })) } : null,
    },
    pagar: {
      itens,
      total,
      com: pendenteDmc ? "antes do dano moral coletivo" : d.com,
      pendenteDmc,
      calendario: null,
      periodicidade: "anual",
      emDinheiro: emDinheiroV !== null && total && emDinheiroV > total.valor + 0.5 ? emDinheiroV : null,
    },
    garantido: { saldoHa: null, saldoReais: null, lentaHa: null, naoVerificado: true, climaPendente: null, provisorios: [], leitura: null },
    semAcordo: pendenteDmc ? null : dmcNaAcao(d, juros, evento(caso), sec),
    dmc: d,
    pendencias: pendenciasDoModulo(caso, c),
    faltaApurar: parcelasAApurar(parcelas),
    recuperacaoAApurar: parcelas.some((x) => x.id === "recuperacao" && !x.valor),
    abatido: textoAbatido(c.deducoes, parcelas),
    alternativas: cenariosNaOrdem(caso, c)
      .filter((x, i, l) => i === 0 || x.id === "tudo_dinheiro" || l.findIndex((y) => y.dinheiro.valor === x.dinheiro.valor && y.fazer.valor === x.fazer.valor) === i)
      .map((x) => {
        const pec = pendenteDmc ? x.dinheiro.valor : x.comDmc.dinheiroComDmc?.valor ?? x.dinheiro.valor;
        return { titulo: x.titulo, pecunia: pec, campo: x.fazer.valor, esforco: pec + x.fazer.valor };
      }),
  };
}

function p(texto: string): Bloco {
  return { tipo: "paragrafo", texto };
}
function cab(caso: CasoModulo, meta: MetaDocumento): string {
  return `Procedimento ${caso.identificacao.procedimento || "(não informado)"} · Polígono ${caso.identificacao.poligono || "(não informado)"} · Emitido em ${dataBR(meta.dataEmissao)}`;
}

/** Pendências do resumo: o nexo por inteiro e as parcelas pelo nome, agrupadas por estado, com remissão à memória. */
function pendenciasCurtas(caso: CasoModulo, c: CalcModulo): string[] {
  const l: string[] = [];
  if (caso.modulo === "incendio" && !(c as CalculoIncendio).imputacao.permitida) l.push(`Nexo causal: ${(c as CalculoIncendio).imputacao.motivo}`);
  const parcelas = (c.parcelas as Parcela[]).filter((p) => p.id !== "dano_moral");
  // 1.5.11: as parcelas sem valor já saem em "Falta apurar", no item 2, sem repetição aqui.
  const nomes = (estado: string) => parcelas.filter((p) => p.estado === estado && p.valor).map((p) => p.nome.toLocaleLowerCase("pt-BR"));
  const prova = nomes("pendente_prova");
  const pericia = nomes("exige_pericia");
  if (prova.length) l.push(`Pendentes de prova, com a diligência na memória de cálculo: ${prova.join("; ")}.`);
  if (pericia.length) l.push(`Pendentes de perícia, sem valor estimado: ${pericia.join("; ")}.`);
  return l;
}

/** Resumo para a reunião do incêndio e da mineração, em uma página, só com o dano moral coletivo arbitrado. */
export function gerarResumoReuniaoModulo(caso: CasoModulo, c: CalcModulo, meta: MetaDocumento): Documento {
  // 1.5.7: no resumo, as parcelas pendentes vão pelo nome, agrupadas por estado, para caber em uma página; a diligência de
  // cada uma fica na tela e na memória. Sem nexo fundamentado, o resumo fica bloqueado (versão 1.5.17).
  const bloqueio = bloqueioParaResponsavel(c);
  const r = { ...dadosReuniaoModulo(caso, c), pendencias: pendenciasCurtas(caso, c) };
  return fechar(
    {
      id: "resumo",
      titulo: "Resumo para a reunião",
      subtitulo: cab(caso, meta),
      rodape: `Calculadora CAOMA de Dano Ambiental, versão ${meta.versaoAplicativo}, conforme a ${nota(caso)}.`,
      blocos: bloqueio ? blocosPecaBloqueada(bloqueio) : blocosReuniao(r),
    },
    meta,
    { curto: true },
  );
}

/** Linha do desembolso do módulo: com o número antes do arbitramento (versão 1.5.5). */
function linhaDesembolso(cen: CenarioModulo): string {
  return cen.comDmc.dinheiroComDmc ? `${valorFormatado(cen.comDmc.dinheiroComDmc)}, ${cen.comDmc.dmc.com}` : maisDmcAArbitrar(cen.dinheiro.valor);
}
function linhaEsforco(cen: CenarioModulo): string {
  return cen.comDmc.esforcoComDmc ? `${valorFormatado(cen.comDmc.esforcoComDmc)}, ${cen.comDmc.dmc.com}` : maisDmcAArbitrar(cen.esforco.valor);
}

/** Rótulo da linha das medidas na página de rosto do incêndio sem nexo causal fundamentado (versão 1.5.18). */
export const ROTULO_MEDIDAS_SEM_NEXO = "Medidas estimadas para a área";

/** Página de rosto da memória do incêndio e da mineração: sem margens, como no desmatamento. */
export function blocosPaginaDeRostoModulo(caso: CasoModulo, c: CalcModulo): Bloco[] {
  const r = dadosReuniaoModulo(caso, c);
  const rito: ResultadoRito = c.rito;
  const cen = cenarioDaProposta(caso, c);
  // 1.5.18: sem nexo fundamentado, a memória estima a extensão do dano e não atribui a medida a ninguém.
  const semNexo = caso.modulo === "incendio" && !(c as CalculoIncendio).imputacao.permitida;
  const linhas: string[][] = [
    ["Município", caso.municipio ?? "não informado"],
    ["Faixa", `${rito.faixa}${rito.definitiva ? "" : " (provisória)"}. ${rito.motivos.length ? rito.motivos.join(" ") : "Nenhuma circunstância leva a faixa acima de 1."} (${rito.fonte})`],
    semNexo
      ? [
          ROTULO_MEDIDAS_SEM_NEXO,
          `${r.fazer.recuperarHa === null ? "Recuperação da área atingida" : `Recuperação de ${hectares(r.fazer.recuperarHa)}`} (${r.fazer.tecnica})${r.fazer.restauracaoHa !== null ? ` e ${r.fazer.restauracaoEmDinheiro ? "custo de" : "implantação de"} ${hectares(r.fazer.restauracaoHa)} de compensação` : ""}. Estimativa da extensão do dano, sem imputação (${nota(caso)}, seções 2.2 e 3.2).`,
        ]
      : [
          "O que o responsável faz",
          `Recupera ${r.fazer.recuperarHa === null ? "a área atingida" : hectares(r.fazer.recuperarHa)} (${r.fazer.tecnica})${r.fazer.restauracaoHa !== null ? `${r.fazer.restauracaoEmDinheiro ? " e paga o custo de" : " e implanta"} ${hectares(r.fazer.restauracaoHa)} de compensação` : ""}. ${r.fazer.restauracaoEmDinheiro ? "A recuperação é obrigação de fazer" : "Obrigação de fazer"} (${nota(caso)}, seção 3.2).`,
        ],
    ...(cen ? [[`Desembolso em dinheiro, ${cen.titulo.toLocaleLowerCase("pt-BR")}`, linhaDesembolso(cen)], [`${rotuloDaSoma(r.faltaApurar ?? [])} (executar + pagar)`, `${linhaEsforco(cen)}${r.faltaApurar?.length ? `. ${textoFaltaApurar(r.faltaApurar)}` : ""}`]] : [["Desembolso em dinheiro", "não calculado"]]),
    ...(r.abatido ? [["Já pago ou executado em outra esfera", `${semRotuloAbatido(r.abatido)} (${caso.modulo === "incendio" ? "NT 027/2026, seção 2.2" : "NT 028/2026, seção 3.9"})`]] : []),
  ];
  const decisoes = [
    r.dmc.origem === "arbitrado" ? `Dano moral coletivo: arbitrado em ${reais(r.dmc.valor?.valor ?? 0)}, com motivação.` : r.dmc.origem === "afastado" ? "Dano moral coletivo: afastado com decisão motivada." : `Dano moral coletivo: ${PENDENCIA_ARBITRAR.replace("NT 026/2026, seção 5.9", `${nota(caso)}, seção 3.${caso.modulo === "incendio" ? "7" : "8"}`)}`,
    "Forma de cumprir: a escolher entre as formas lado a lado do item 3.",
  ];
  return [
    { tipo: "titulo", nivel: 2, texto: "Página de rosto" },
    { tipo: "tabela", legenda: "O caso em uma página", cabecalho: ["Item", "Conteúdo e fonte"], linhas },
    { tipo: "titulo", nivel: 3, texto: "Pendências e diligências" },
    r.pendencias && r.pendencias.length ? { tipo: "lista", itens: r.pendencias } : p("Nenhuma parcela pendente de prova ou de perícia."),
    { tipo: "titulo", nivel: 3, texto: "Decisões que cabem ao órgão de execução" },
    { tipo: "lista", itens: decisoes },
  ];
}

/**
 * Frase da ficha nos módulos (versão 1.5.7). A primeira parte vem das NT 027 e 028 (seção 2.3 e 2.4, "Limites da
 * negociação"), inclusive a juntada depois do acordo e o controle do Conselho Superior (frase incluída nas duas notas em 19/12/2026).
 */
export function fraseFichaModulo(caso: CasoModulo): string {
  const sec = caso.modulo === "incendio" ? "NT 027/2026, seção 2.3" : "NT 028/2026, seção 2.4";
  return `Documento de trabalho do órgão de execução, preparatório da decisão, com as margens de negociação. Fica fora dos autos até a celebração do compromisso (${sec}). Celebrado o compromisso, a ficha da versão do cálculo usada na decisão, com a motivação da alternativa escolhida, junta-se ao procedimento e acompanha os autos no controle do Conselho Superior do Ministério Público (${sec}).`;
}

/** Ficha interna do incêndio e da mineração: formas lado a lado, ação civil pública, calendário e alternativa escolhida. */
export function gerarFichaModulo(caso: CasoModulo, c: CalcModulo, meta: MetaDocumento): Documento {
  const b: Bloco[] = [...blocosCalculoIncompleto(bloqueioDasPecas(c.problemas)), p("Documento de uso interno do órgão de execução.")];
  const r = dadosReuniaoModulo(caso, c);
  const faltam = r.faltaApurar ?? [];
  b.push({ tipo: "titulo", nivel: 2, texto: "1. Formas de cumprir" });
  b.push({
    tipo: "tabela",
    legenda: "Formas de cumprir lado a lado",
    cabecalho: ["Forma", "Obrigações de fazer", "A pagar em dinheiro", rotuloDaSoma(faltam)],
    linhas: cenariosNaOrdem(caso, c).map((x) => [x.titulo, textoCampo(r, x.fazer.valor), linhaDesembolso(x), linhaEsforco(x)]),
  });
  if (faltam.length) b.push(p(textoFaltaApurar(faltam)));
  if (r.abatido) b.push(p(r.abatido));
  b.push(...climaQuatroModulo(caso, c));
  b.push({ tipo: "titulo", nivel: 2, texto: "2. Se não houver acordo" });
  b.push(r.semAcordo ? p(`${r.semAcordo.acao.rotulo}: ${reais(r.semAcordo.acao.valor)}. No compromisso: ${reais(r.semAcordo.valor.valor)}. Diferença: ${reais(r.semAcordo.diferenca.valor)}.`) : p("O dano moral coletivo ainda falta arbitrar: a linha da ação civil pública aparece depois do arbitramento."));
  b.push({ tipo: "titulo", nivel: 2, texto: "3. Calendário de desembolsos" });
  b.push({ tipo: "tabela", legenda: "Calendário (a preencher na negociação)", cabecalho: ["Período", "Recuperação", "Prestação pecuniária", "Custos de garantia", "Caixa documentado"], linhas: [["", "", "", "", ""], ["", "", "", "", ""]] });
  const alt = (caso.alternativaEscolhida ?? "").trim();
  b.push({
    tipo: "tabela",
    legenda: "Alternativa escolhida e motivação",
    cabecalho: ["Campo", "Conteúdo"],
    linhas: [
      ["Versão do cálculo", `${caso.identificacao.versaoCalculo || "1"}, emitida em ${dataBR(meta.dataEmissao)}`],
      ["Alternativa escolhida e motivação", alt || "A preencher antes da juntada"],
    ],
  });
  b.push(p(fraseFichaModulo(caso)));
  return reterValores(fechar({ id: "ficha", titulo: "Ficha de negociação: CONFIDENCIAL", subtitulo: cab(caso, meta), rodape: `Calculadora CAOMA de Dano Ambiental, versão ${meta.versaoAplicativo}, conforme a ${nota(caso)}.`, blocos: b, marca: "CONFIDENCIAL" }, meta), bloqueioDasPecas(c.problemas), caso);
}
