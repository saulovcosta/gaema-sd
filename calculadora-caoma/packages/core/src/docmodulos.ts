/**
 * Documentos dos módulos de incêndio (NT 027/2026) e de mineração (NT 028/2026), e blocos comuns
 * aos três módulos: rito, atribuição, parcelas, números com fórmula e conflitos registrados.
 *
 * A memória de cálculo sai junto com o resultado: cada número com fórmula, conta, entradas, fonte
 * e seção da nota; cada critério com a resposta e a evidência. A data entra como parâmetro.
 */
import { NOME_ESFERA, NOME_TECNICA_ATIVA, rotuloParcela, temRestauracaoAtiva, type DeducaoOutraEsfera, type Parcela, type RestauracaoAtiva, type ResultadoDeducoes, type ResultadoRestauracao } from "./apoio";
import { NOME_ESTADO, NOME_FAIXA, NOME_RESPOSTA, TEXTO_CONVENCAO, type Circunstancia, type ModuloId, type ResultadoAtribuicao, type ResultadoRito } from "./comum";
import { dataBR } from "./datas";
import { valorFormatado, type Bloco, type Documento, type MetaDocumento } from "./documentos";
import { hectares, numCurto, porcento, reais } from "./formato";
import { CIRCUNSTANCIAS_DM_INCENDIO, type CalculoIncendio, type CasoIncendio, type CircunstanciaDanoMoral, type DanoMoral } from "./incendio";
import { CIRCUNSTANCIAS_DM_MINERACAO, NOME_COMPONENTE, type CalculoMineracao, type CasoMineracao } from "./mineracao";
import { QUESITOS_INCENDIO, QUESITOS_MINERACAO } from "./quesitos";
import type { Numero } from "./tipos";

/** Rótulo do grau de confiança; o valor interno continua sem acento. */
const NOME_CONFIANCA: Record<"alta" | "media" | "baixa", string> = { alta: "alta", media: "média", baixa: "baixa" };

const NOME_APLICATIVO = "Calculadora CAOMA de Dano Ambiental";

const h = (nivel: 1 | 2 | 3, texto: string): Bloco => ({ tipo: "titulo", nivel, texto });
const p = (texto: string, destaque = false): Bloco => (destaque ? { tipo: "paragrafo", texto, destaque } : { tipo: "paragrafo", texto });
const tabela = (legenda: string, cabecalho: string[], linhas: string[][]): Bloco => ({ tipo: "tabela", legenda, cabecalho, linhas });
const aviso = (texto: string): Bloco => ({ tipo: "aviso", texto });

function cabecalho(c: { identificacao: { procedimento: string; poligono: string; versaoCalculo: string } }, meta: MetaDocumento): string {
  return `Procedimento ${c.identificacao.procedimento || "(não informado)"} · Polígono ${c.identificacao.poligono || "(não informado)"} · Versão do cálculo ${c.identificacao.versaoCalculo || "1"} · Emitido em ${dataBR(meta.dataEmissao)}`;
}

function rodape(nota: string, meta: MetaDocumento): string {
  return `${NOME_APLICATIVO}, versão ${meta.versaoAplicativo}, conforme a ${nota}. A nota não tem caráter normativo ou vinculante; os números dependem do diagnóstico de cada caso.`;
}

function circ(c: Circunstancia): string {
  return `${NOME_RESPOSTA[c.resposta]}${c.evidencia.trim() ? ` (${c.evidencia.trim()})` : ""}`;
}

// ---------------------------------------------------------------------------
// Blocos comuns
// ---------------------------------------------------------------------------

export function blocosRito(rito: ResultadoRito): Bloco[] {
  const b: Bloco[] = [];
  b.push(
    p(
      `${NOME_FAIXA[rito.faixa]}${rito.definitiva ? "." : `, provisória: pode ser a ${NOME_FAIXA[rito.faixaMinima].toLowerCase()} se as pendências se resolverem a favor da menor.`} A faixa indica a profundidade do diagnóstico e não altera a medida do dano.`,
      true,
    ),
  );
  b.push(p(`Regra aplicada: ${rito.regra} (${rito.fonte}).`));
  b.push(
    tabela(
      "Critérios do rito",
      ["Critério", "Resposta", "Evidência", "Se sim", "Se não"],
      rito.criterios.map((c) => [c.pergunta, NOME_RESPOSTA[c.resposta], c.evidencia || "não registrada", `faixa ${c.seSim}`, `faixa ${c.seNao}`]),
    ),
  );
  if (rito.pendencias.length) {
    b.push(tabela("Dados pendentes que podem mudar a faixa", ["Critério não apurado", "Pode levar à", "Diligência necessária"], rito.pendencias.map((x) => [x.pergunta, `faixa ${x.podeLevarA}`, x.diligencia])));
  }
  return b;
}

export function blocosAtribuicao(a: ResultadoAtribuicao): Bloco[] {
  const b: Bloco[] = [];
  b.push(
    tabela(
      "Atribuição sugerida (não decorre da faixa)",
      ["Órgão de execução", "Situação", "Regra aplicada", "Fonte", "Diligência"],
      a.sugestoes.map((s) => [s.nome, s.situacao === "sugerida" ? "sugerida" : "pendente de dado", s.regra, s.fonte, s.diligencias.join(" ") || "nenhuma"]),
    ),
  );
  b.push({ tipo: "lista", itens: a.observacoes });
  return b;
}

export function blocosParcelas(parcelas: Parcela[]): Bloco[] {
  const forma = (x: Parcela): string => (x.natureza === "fazer" ? "em espécie (obrigação de fazer)" : x.natureza === "dinheiro" ? "em dinheiro" : "à parte (fora dos subtotais)");
  const b: Bloco[] = [
    tabela(
      "Parcelas: nenhuma sai da memória; só muda a forma de cumprimento",
      ["Parcela", "Estado", "Valor", "Forma de cumprimento", "Motivo", "Diligência"],
      parcelas.map((x) => [x.nome, NOME_ESTADO[x.estado], rotuloParcela(x), forma(x), x.motivo, x.diligencia || "nenhuma"]),
    ),
  ];
  const abertas = parcelas.filter((x) => x.estado === "pendente_prova" || x.estado === "exige_pericia");
  if (abertas.length) b.push(aviso(`Memória parcial: ${abertas.map((x) => `${x.nome} (${NOME_ESTADO[x.estado]})`).join("; ")}. Parcela sem prova não vale R$ 0: fica com o rótulo do estado.`));
  return b;
}

export function blocosNumeros(numeros: (Numero | null | undefined)[]): Bloco[] {
  const lista = numeros.filter((n): n is Numero => !!n && Number.isFinite(n.valor));
  const b: Bloco[] = [];
  if (lista.length === 0) b.push(p("Ainda não há números calculados: faltam as entradas indicadas nas pendências do início deste documento."));
  for (const n of lista) {
    b.push(h(3, n.rotulo));
    b.push(
      tabela(n.rotulo, ["Campo", "Conteúdo"], [
        ["Resultado", valorFormatado(n)],
        ["Fórmula", n.formula],
        ["Conta", n.conta],
        ["Na nota", n.secao],
        ...(n.observacao ? [["Observação", n.observacao]] : []),
      ]),
    );
    if (n.entradas.length) b.push(tabela(`Entradas de ${n.rotulo}`, ["Entrada", "Valor", "Fonte", "Data-base", "Tabela"], n.entradas.map((e) => [e.nome, e.valor, e.fonte || "não informada", e.dataBase ? dataBR(e.dataBase) : "não informado", e.tabela ?? "valor do caso"])));
  }
  return b;
}

function blocosAvisos(lista: { nivel: string; mensagem: string }[]): Bloco[] {
  const erros = lista.filter((x) => x.nivel === "erro");
  return erros.length ? [aviso(`Cálculo incompleto. Pendências: ${erros.map((x) => x.mensagem).join(" ")}`)] : [];
}

function blocosCenarios(cen: { titulo: string; fazer: Numero; climaDinheiro: Numero | null; dinheiro: Numero; esforco: Numero; parcial: boolean; notas: string[] }[]): Bloco[] {
  return [
    tabela(
      "Formas de cumprir, lado a lado (subtotal antes de monitoramento e garantia)",
      ["Forma", "Obrigações de fazer", "Clima em dinheiro", "A pagar em dinheiro", "Esforço total", "Observações"],
      cen.map((c) => [c.titulo, reais(c.fazer.valor), c.climaDinheiro ? reais(c.climaDinheiro.valor) : "não calculado", reais(c.dinheiro.valor) + (c.parcial ? " (parcial)" : ""), reais(c.esforco.valor), c.notas.join(" ") || "nenhuma"]),
    ),
    p("O arranjo em três colunas é da calculadora, para comparar as formas de cumprir: as notas não fixam três cenários."),
  ];
}

/**
 * Quadro de abertura (visual law): o que o documento contém, em uma tabela curta, antes do detalhe.
 * Não soma parcelas de naturezas diferentes.
 */
export function blocosResumo(parcelas: Parcela[], pendencias: number): Bloco[] {
  return [
    h(2, "Em resumo"),
    tabela(
      "O que esta memória contém",
      ["Parcela", "Situação", "Valor ou próximo passo"],
      parcelas.map((x) => [x.nome, NOME_ESTADO[x.estado], x.valor ? rotuloParcela(x) : x.diligencia || x.motivo]),
    ),
    p(
      pendencias > 0
        ? `Há ${pendencias} ${pendencias === 1 ? "pendência" : "pendências"} de entrada, listada${pendencias === 1 ? "" : "s"} logo abaixo. Enquanto houver pendência, a memória é parcial e não deve instruir peça ou termo.`
        : "Não há pendência de entrada. Cada número traz, adiante, a fórmula, a conta, as entradas e a fonte.",
    ),
  ];
}

function blocosDeducoes(lista: DeducaoOutraEsfera[], r: ResultadoDeducoes, parcelas: Parcela[], fonte: string): Bloco[] {
  if (lista.length === 0) return [p("Nenhum pagamento ou execução em outra esfera foi informado.")];
  const nome = (id: string): string => parcelas.find((x) => x.id === id)?.nome ?? (id || "não escolhida");
  return [
    tabela(`Pagamentos ou execuções em outra esfera (${fonte})`, ["Esfera", "Descrição", "Parcela", "Valor", "Abatido", "Motivo"], [
      ...r.aceitas.map((a) => [NOME_ESFERA[a.deducao.esfera], a.deducao.descricao || "sem descrição", nome(a.parcela), a.deducao.valor !== null ? reais(a.deducao.valor) : "não informado", reais(a.abatido), `prova: ${a.deducao.prova}`]),
      ...r.recusadas.map((x) => [NOME_ESFERA[x.deducao.esfera], x.deducao.descricao || "sem descrição", nome(x.deducao.parcela), x.deducao.valor !== null ? reais(x.deducao.valor) : "não informado", "R$ 0", x.motivo]),
    ]),
    p("O que foi pago ou executado pelo mesmo objeto abate-se na extensão demonstrada, até o valor da parcela; a multa é sanção e não se abate. As deduções não mudam o valor do dano."),
  ];
}

function blocosDanoMoral(dm: DanoMoral, extra: string[][], lista: CircunstanciaDanoMoral[], fonteLista: string): Bloco[] {
  return [
    h(3, "Dano moral coletivo"),
    tabela("Critérios do REsp 2.200.069/MT e motivação", ["Critério", "Motivação"], [
      ...extra,
      ["Contribuição causal", dm.contribuicaoCausal || "a preencher"],
      ["Situação socioeconômica", dm.situacaoSocioeconomica || "a preencher"],
      ["Extensão e perenidade do dano", dm.extensaoPerenidade || "a preencher"],
      ["Gravidade da culpa", dm.gravidadeCulpa || "a preencher"],
      ["Proveito obtido", dm.proveitoObtido || "a preencher"],
      ["Valor arbitrado", dm.valorArbitrado !== null ? `${reais(dm.valorArbitrado)} (data-base: ${dataBR(dm.dataBase)})` : "a arbitrar"],
    ]),
    tabela(`Circunstâncias que podem ser consideradas, se pertinentes e motivadas (${fonteLista})`, ["Circunstância", "Resposta", "Evidência"], lista.map((x) => {
      const c = dm.circunstancias[x.id];
      return [x.texto.charAt(0).toUpperCase() + x.texto.slice(1), c ? NOME_RESPOSTA[c.resposta] : "não apurado", c?.evidencia || "não informada"];
    })),
    p(`As circunstâncias acima não têm peso numérico na nota: entram na fundamentação do arbitramento, sem redução automática (${fonteLista}).`),
    p("Arbitrado com motivação própria, sem fração automática das demais parcelas. Não entra nos subtotais."),
  ];
}

// ---------------------------------------------------------------------------
// Incêndio
// ---------------------------------------------------------------------------

/**
 * Restauração ativa (NT 026/2026, seção 5.4; NT 027/2026 e NT 028/2026, seção 3.2): o que o investimento
 * cumpre em espécie. Nunca é abatimento do dano.
 */
export function blocosRestauracao(r: RestauracaoAtiva | null | undefined, res: ResultadoRestauracao | null | undefined, fonte: string): Bloco[] {
  if (!r || !res || !temRestauracaoAtiva(r)) return [];
  const b: Bloco[] = [h(3, "Restauração ativa (plantio, semeadura, enriquecimento)")];
  b.push(
    tabela("Restauração ativa informada", ["Campo", "Conteúdo"], [
      ["Técnica", r.tecnica ? NOME_TECNICA_ATIVA[r.tecnica] : "não informada"],
      ["Área restaurada na própria área atingida", r.areaLesadaHa === null ? "não informada" : hectares(r.areaLesadaHa)],
      ["Área restaurada em área receptora adicional", r.areaReceptoraHa === null ? "não informada" : hectares(r.areaReceptoraHa)],
      ["Custo comprovado", r.custoComprovado.valor === null ? "não informado" : `${reais(r.custoComprovado.valor)}${r.custoComprovado.fonte ? ` (${r.custoComprovado.fonte})` : ""}`],
      ["Diagnóstico da área receptora", r.diagnosticoReceptora || "não informado"],
      ["A área receptora pede intervenção ativa", circ(r.receptoraPedeIntervencao)],
      ["Marcos de verificação", r.marcos || "não informados"],
      ["Ganho maior demonstrado em parecer", r.ganhoRelativo === null ? "não informado" : `${numCurto(r.ganhoRelativo, 2)} vez(es) o da conta; parecer: ${r.parecerGanho || "não informado"}`],
    ]),
  );
  b.push(tabela("O que a restauração ativa cumpre em espécie", ["Parcela", "Situação", "Detalhe"], res.quitacao.map((q) => [q.parcela, q.situacao, q.detalhe])));
  if (res.custo) b.push(...blocosNumeros([res.custo]));
  b.push(p(`O investimento em restauração ativa não reduz a medida do dano e cumpre em espécie as parcelas a que corresponde (${fonte}). O que ele cumpre aparece como quitado em espécie, nunca como abatido do dano, e não alcança a perda passada, as sanções nem o dano moral coletivo (regra de aplicação da calculadora, a partir da NT 026/2026, seção 5.4).`));
  return b;
}

export function gerarMemoriaIncendio(caso: CasoIncendio, c: CalculoIncendio, meta: MetaDocumento): Documento {
  const b: Bloco[] = [...blocosResumo(c.parcelas, c.problemas.filter((x) => x.nivel === "erro").length), ...blocosAvisos(c.problemas)];
  if (!c.imputacao.permitida) b.push(aviso("Memória preliminar: estima a extensão do dano sem imputá-lo a ninguém. " + c.imputacao.motivo));
  b.push(h(2, "1. Identificação"));
  b.push(
    tabela("Identificação", ["Campo", "Conteúdo"], [
      ["Procedimento", caso.identificacao.procedimento || "não informado"],
      ["Polígono", caso.identificacao.poligono || "não informado"],
      ["Método", "NT 027/2026, quantificação do dano ambiental por incêndio florestal e queimada ilegal"],
      ["Ferramenta", `${NOME_APLICATIVO}, versão ${meta.versaoAplicativo}; emitido em ${dataBR(meta.dataEmissao)}`],
      ["Observações", caso.identificacao.observacoes || "não informado"],
    ]),
  );
  b.push(h(2, "2. Evento"));
  b.push(
    tabela("Evento", ["Campo", "Conteúdo", "Fonte"], [
      ["Data do fogo", dataBR(caso.datas.fogo), caso.datas.fonteFogo || "não informada"],
      [caso.datas.tipoT1 === "acordo" ? "Data do acordo" : "Data do ajuizamento", dataBR(caso.datas.acordo), caso.datas.fonteAcordo || "não informada"],
      ["Queima restrita a pastagem plantada ou palhada", circ(caso.queimaRestrita), ""],
      ["Mortandade expressiva de fauna silvestre", circ(caso.mortandadeFauna), "Avaliação própria; o cálculo da vegetação não lhe dá quitação"],
      ["Área queimada (soma dos estratos)", hectares(c.areaQueimada), ""],
      ["Área adicional, fora do desmatamento (entra neste roteiro)", hectares(c.areaEfetiva), "A área sobreposta segue a conta da supressão e não gera segunda emissão"],
      ["Fogo sobreposto ou contíguo a desmatamento do ano ou do anterior", circ(caso.rito.sobrepostoDesmatamento), "Dado da atribuição"],
      ["Houve gasto com o combate", circ(caso.combate.houve), "não se aplica"],
    ]),
  );
  b.push(h(2, "3. Nexo causal"));
  b.push(
    tabela("Nexo", ["Elemento", "Registro"], [
      ["Origem da ignição", caso.nexo.origem === null ? "não registrada" : caso.nexo.origem === "confirmada" ? "confirmada" : caso.nexo.origem === "provavel" ? "provável" : "indeterminada"],
      ["Fundamentação técnica", caso.nexo.fundamentacao || "não registrada"],
      ["Propagação", caso.nexo.propagacao || "não registrada"],
      ["Dever de agir", caso.nexo.deverDeAgir || "não registrado"],
      ["Provas de prevenção apresentadas", caso.nexo.provasPrevencao || "não registradas"],
      ["Documento de imputação", c.imputacao.permitida ? "permitido" : "bloqueado"],
    ]),
  );
  b.push(p("O dever de conservação da área de preservação permanente e da reserva legal atingidas recai sobre o titular do imóvel, ainda que o fogo tenha partido de terceiro (Lei nº 12.651/2012, arts. 7º e 17), e pode ser exigido independentemente da imputação do incêndio."));
  b.push(h(2, "4. Estratos e trajetória"));
  b.push(
    tabela(
      "Estratos",
      ["Estrato", "Atributo", "Formação", "Área (ha)", "Sobreposta (ha)", "d", "tₑ (anos)", "T (anos)", "r", "Confiança", "Fonte"],
      caso.estratos.map((e, i) => [
        e.nome || `Estrato ${i + 1}`,
        e.atributo || "não informado",
        e.formacao === "savanica" ? "savânica ou campestre" : e.formacao === "florestal" ? "florestal" : "não informada",
        e.areaHa === null ? "não informado" : numCurto(e.areaHa, 2),
        numCurto(e.sobrepostaHa ?? 0, 2),
        e.d === null ? "não informado" : porcento(e.d, 1),
        numCurto(e.esperaAnos ?? 0, 2),
        e.T === null ? "não informado" : numCurto(e.T, 2),
        e.r === null ? "não informado" : porcento(e.r, 1),
        (e.confianca ? NOME_CONFIANCA[e.confianca] : "não informada"),
        e.fonte || "não informada",
      ]),
    ),
  );
  b.push(p(`Fórmula da perda interina (seção 3.3): PI = A × d × tₑ + A × (d + r) ÷ 2 × T. A parte anterior ao acordo é definitiva; a posterior é projetada e revisável nos marcos. ${TEXTO_CONVENCAO} Resíduo: cada hectare equivalente pede cerca de 1,11 hectare de projeto permanente (÷ 0,9).`));
  b.push(h(2, "5. Números: fórmula, conta, entradas e fonte"));
  b.push(
    ...blocosNumeros([
      ...c.estratos.flatMap((e) => [e.interina, e.passada, e.futura, e.residualEquivalente, e.emissao]),
      c.perda?.interina,
      c.perda?.passada,
      c.perda?.futura,
      c.perda?.residualEquivalente,
      c.compensacao?.areaPerda,
      c.compensacao?.areaResiduo,
      c.compensacao?.areaTotal,
      c.compensacao?.custo,
      c.clima?.emissaoCO2,
      c.clima?.demaisGases,
      c.clima?.emissaoTotal,
      c.clima?.precoReaisPorT,
      c.clima?.valorIntegral,
      c.clima?.creditoAdicional,
      c.clima?.remocoes,
      c.combate.total,
      ...c.parcelas.map((x) => x.valor),
    ]),
  );
  if (c.combate.recusados.length) b.push(tabela("Itens de combate fora da soma", ["Item", "Valor", "Motivo"], c.combate.recusados.map((r) => [r.item.item || "item", reais(r.item.valor ?? 0), r.motivo])));
  if (c.combate.aceitos.length)
    b.push(tabela("Custos de combate", ["Item", "Data", "Valor", "Já ressarcido", "Quem suportou", "Tipo", "Fonte"], c.combate.aceitos.map((i) => [i.item, dataBR(i.data), reais(i.valor ?? 0), reais(i.jaRessarcido ?? 0), i.quemSuportou || "não informado", i.tipo === "direto" ? "direto" : `rateio (${i.metodoRateio})`, i.fonte])));
  b.push(h(2, "6. Parcelas"));
  b.push(...blocosParcelas(c.parcelas));
  b.push(...blocosDanoMoral(caso.danoMoral, [["Poluição atmosférica relevante demonstrada", circ(caso.danoMoral.poluicaoAtmosferica)]], CIRCUNSTANCIAS_DM_INCENDIO, "NT 027/2026, seção 3.7"));
  b.push(h(2, "7. Formas de cumprir"));
  b.push(...blocosCenarios(c.cenarios));
  b.push(...blocosRestauracao(caso.restauracaoAtiva, c.restauracao, "NT 027/2026, seções 3.2 e 3.5"));
  b.push(h(2, "8. Rito por faixas"));
  b.push(...blocosRito(c.rito));
  b.push(h(2, "9. Atribuição sugerida"));
  b.push(...blocosAtribuicao(c.atribuicao));
  b.push(h(2, "10. Não duplicidade (Quadro 1)"));
  b.push(
    tabela("Quadro 1 aplicado", ["Situação", "Tratamento no caso"], [
      ["Rebrota e dano climático", "Emissão integral; nenhum crédito pela rebrota espontânea" + (c.clima?.creditoAdicional ? "; ganho adicional produzido pelo termo previsto só para o CO₂" : "")],
      ["Perda interina e dano residual", "A interina termina no horizonte de regeneração; o residual começa ali"],
      ["Fogo sobre desmatamento", `${hectares(c.areaQueimada - c.areaEfetiva)} sobrepostos seguem a conta da supressão`],
      ["Fogos sucessivos", "Cada evento responde pela perda que acrescentou; registrar fogos anteriores no rito"],
      ["Custos de combate e dano de vizinhos", `${c.combate.recusados.length} item(ns) fora da soma; o prejuízo de vizinhos permanece com o prejudicado`],
      ["Reparação em outra esfera e sanção", (caso.multaInformada !== null ? `Multa de ${reais(caso.multaInformada)} só registrada; ` : "") + (caso.reparacaoOutraEsfera || "Sem reparação em outra esfera registrada")],
      ["Queima prescrita ou controlada autorizada (seção 1)", caso.queimaAutorizada.resposta.resposta === "sim" ? `Sim (${caso.queimaAutorizada.resposta.evidencia || "sem evidência"}); autorização ou plano: ${caso.queimaAutorizada.documento || "não informado"}; só o dano excedente entra no cálculo: ${caso.queimaAutorizada.excedente || "não descrito"}` : `${NOME_RESPOSTA[caso.queimaAutorizada.resposta.resposta]}${caso.queimaAutorizada.resposta.evidencia ? ` (${caso.queimaAutorizada.resposta.evidencia})` : ""}`],
    ]),
  );
  b.push(...blocosDeducoes(caso.deducoes, c.deducoes, c.parcelas, "NT 027/2026, seção 2.2"));
  b.push(h(2, "11. Execução"));
  b.push(p("Os marcos, o responsável pela verificação, o saldo, a garantia, a destinação e a quitação por parcela são fixados no termo. Um marco de verificação não produz quitação por si."));
  return { id: "memoria", titulo: c.imputacao.permitida ? "Memória de cálculo" : "Memória de cálculo preliminar (sem imputação)", subtitulo: cabecalho(caso, meta), rodape: rodape("NT 027/2026", meta), blocos: b };
}

export function gerarQuesitos(modulo: "incendio" | "mineracao", caso: { identificacao: { procedimento: string; poligono: string; versaoCalculo: string } }, meta: MetaDocumento): Documento {
  const lista = modulo === "incendio" ? QUESITOS_INCENDIO : QUESITOS_MINERACAO;
  const nota = modulo === "incendio" ? "NT 027/2026" : "NT 028/2026";
  return {
    id: "quesitos",
    titulo: "Quesitos para o parecer técnico ou a perícia",
    subtitulo: cabecalho(caso, meta),
    rodape: rodape(nota, meta),
    blocos: [p(`Quesitos do Anexo I da ${nota}, que podem ser adaptados ao caso.`), { tipo: "lista", itens: [...lista] }, p("As respostas integram a memória de cálculo e indicam, para cada número, a fonte e a incerteza.")],
  };
}

/** Proposta de compromisso: atribui responsabilidade, por isso exige o nexo fundamentado. */
export function gerarPropostaIncendio(caso: CasoIncendio, c: CalculoIncendio, meta: MetaDocumento): Documento {
  const base = { id: "proposta" as const, titulo: "Proposta de compromisso (atribui responsabilidade)", subtitulo: cabecalho(caso, meta), rodape: rodape("NT 027/2026", meta) };
  if (!c.imputacao.permitida) return { ...base, blocos: [aviso(`Documento bloqueado. ${c.imputacao.motivo}`)] };
  const b: Bloco[] = [p("Ponto de partida para a negociação, a adaptar ao caso. Os valores vêm da memória de cálculo anexa.")];
  b.push({
    tipo: "lista",
    itens: c.parcelas.map((x) => `${x.nome}: ${rotuloParcela(x)}; ${x.natureza === "fazer" ? "em espécie" : x.natureza === "dinheiro" ? "em dinheiro" : "à parte"}.`),
  });
  b.push(...blocosCenarios(c.cenarios));
  b.push(p("A multa administrativa não abate a reparação. A reparação efetivamente paga pelo mesmo objeto em outra esfera é conciliada na memória."));
  return { ...base, blocos: b };
}

// ---------------------------------------------------------------------------
// Mineração
// ---------------------------------------------------------------------------

export function gerarMemoriaMineracao(caso: CasoMineracao, c: CalculoMineracao, meta: MetaDocumento): Documento {
  const b: Bloco[] = [...blocosResumo(c.parcelas, c.problemas.filter((x) => x.nivel === "erro").length), ...blocosAvisos(c.problemas)];
  for (const a of c.alertaUniao) b.push(aviso(a));
  if (c.piso) b.push(aviso(c.piso));
  b.push(h(2, "1. Identificação e lavra"));
  b.push(
    tabela("Lavra", ["Campo", "Conteúdo"], [
      ["Procedimento", caso.identificacao.procedimento || "não informado"],
      ["Polígono", caso.identificacao.poligono || "não informado"],
      ["Método", "NT 028/2026, quantificação do dano ambiental por mineração ilegal"],
      ["Ferramenta", `${NOME_APLICATIVO}, versão ${meta.versaoAplicativo}; emitido em ${dataBR(meta.dataEmissao)}`],
      ["Observações", caso.identificacao.observacoes || "nenhuma"],
      ["Atividade", caso.atividade.descricao || "não descrita"],
      ["Licença ambiental", circ(caso.atividade.licenca)],
      ["Título minerário", circ(caso.atividade.tituloMinerario)],
      ["Condição infringida", caso.atividade.condicaoInfringida || "não informada"],
      ["Início da lavra", `${dataBR(caso.datas.inicioLavra)} (${caso.datas.fonteInicio || "fonte não informada"})`],
      [caso.datas.tipoT1 === "acordo" ? "Acordo" : "Ajuizamento", `${dataBR(caso.datas.acordo)} (${caso.datas.fonteAcordo || "fonte não informada"})`],
      ["D (acordo ao fim da reconformação)", caso.reconformacao.DAnos === null ? "não informado" : `${numCurto(caso.reconformacao.DAnos, 2)} anos (${caso.reconformacao.fonte || "fonte não informada"})`],
    ]),
  );
  b.push(tabela("Componentes", ["Componente", "Tipo", "Área (ha)", "Vegetação suprimida (ha)", "Fonte"], caso.componentes.map((k) => [k.nome || NOME_COMPONENTE[k.tipo], NOME_COMPONENTE[k.tipo], k.areaHa === null ? "não informado" : numCurto(k.areaHa, 4), k.vegetacaoSuprimidaHa === null ? "não informado" : numCurto(k.vegetacaoSuprimidaHa, 4), k.fonte || "não informada"])));
  b.push(h(2, "2. Volumes"));
  const v = caso.volumes;
  b.push(tabela("Volumes", ["Grandeza", "Valor"], [["Movimentado", v.movimentadoM3 === null ? "não informado" : `${numCurto(v.movimentadoM3, 2)} m³`], ["Aproveitável", v.aproveitavelM3 === null ? "não informado" : `${numCurto(v.aproveitavelM3, 2)} m³`], ["Vendido", v.vendidoM3 === null ? "não informado" : `${numCurto(v.vendidoM3, 2)} m³`], ["Método", v.metodo || "não informado"], ["Conversões", v.conversoes || "não informadas"], ["Incerteza", v.incerteza || "não informada"]]));
  b.push(h(2, "3. Trajetória por componente e atributo"));
  b.push(
    tabela(
      "Linhas de perda",
      ["Componente e atributo", "d", "t (anos)", "T (anos)", "r", "Entra na soma", "Confiança", "Fonte"],
      caso.linhas.map((l) => {
        const r = c.linhas.find((x) => x.id === l.id);
        return [r?.nome ?? l.id, l.d === null ? "não informado" : porcento(l.d, 1), r?.t === null || r?.t === undefined ? "não informado" : numCurto(r.t, 3), l.T === null ? "não informado" : numCurto(l.T, 2), l.r === null ? "não informado" : porcento(l.r, 1), r?.usada ? (r.peso === 1 ? "sim" : `sim, peso ${numCurto(r.peso, 4)}`) : "não (regra de agregação)", (l.confianca ? NOME_CONFIANCA[l.confianca] : "não informada"), l.fonte || "não informada"];
      }),
    ),
  );
  b.push(p(`Fórmula da perda interina (seção 3.3): PI = A × d × t + A × d × D + A × (d + r) ÷ 2 × T. Regra de agregação (seção 3.3): ${caso.agregacao.regra === "pesos" ? `pesos declarados que somam 1 em cada componente, PI do componente = Σ peso × PI da linha (${caso.agregacao.justificativa || "sem justificativa"})` : "em cada componente, a linha do atributo de maior perda, sem somar atributos"}. ${TEXTO_CONVENCAO}`));
  b.push(h(2, "4. Números: fórmula, conta, entradas e fonte"));
  b.push(
    ...blocosNumeros([
      ...c.linhas.flatMap((l) => [l.interina, l.passada, l.futura, l.residualEquivalente]),
      c.perda?.passada,
      c.perda?.futura,
      c.perda?.interina,
      c.perda?.residualEquivalente,
      c.compensacao?.areaPerda,
      c.compensacao?.areaResiduo,
      c.compensacao?.areaTotal,
      c.compensacao?.custo,
      c.recuperacao,
      c.clima?.emissao,
      c.clima?.precoReaisPorT,
      c.clima?.valorIntegral,
      c.clima?.creditoPrevisto,
      c.proveito.bruto,
      c.proveito.deducao,
      c.proveito.exigivel,
    ]),
  );
  if (caso.proveito.pagamentosFederais.length)
    b.push(tabela("Pagamentos na esfera federal (guardados à parte)", ["Tipo", "Objeto", "Período", "Quantidade", "Valor", "Documento", "Abatido?"], caso.proveito.pagamentosFederais.map((pg) => {
      const fora = c.proveito.naoAbatidos.find((x) => x.pagamento.id === pg.id);
      return [pg.tipo === "cfem" ? "CFEM" : "Restituição à União", pg.objeto || "não informado", pg.periodo || "não informado", pg.quantidade || "não informado", pg.valor === null ? "não informado" : reais(pg.valor), pg.documento || "não informado", fora ? `não: ${fora.motivo}` : "sim, até o limite do proveito"];
    })));
  b.push(h(2, "5. Dano hídrico e contaminação"));
  b.push(tabela("Água", ["Pergunta", "Resposta"], [["Carreamento, assoreamento ou alteração do leito", circ(caso.agua.atingida)], ["Indício de mercúrio, cianeto ou outro tóxico", circ(caso.agua.toxico)], ["Barragem ou bacia de rejeitos", circ(caso.agua.rejeitos)], ["Contaminação de água ou de solo", circ(caso.agua.contaminacao)]]));
  if (caso.agua.fichas.length)
    b.push(tabela("Fichas por trecho (sem conversão em hectare-ano)", ["Trecho", "Atributo", "Conexão a jusante", "Extensão", "Volume sedimentado", "Duração", "Receptor", "Evidência", "Referência", "Fonte cessada"], caso.agua.fichas.map((f) => [f.trecho, f.atributo, f.conexaoJusante, f.extensao, f.volumeSedimentado, f.duracao, f.receptor, f.evidencia, f.referencia, NOME_RESPOSTA[f.fonteCessada]])));
  b.push(
    tabela("Plano, conta de carbono e prova do proveito", ["Campo", "Registro"], [
      ["Plano de recuperação", caso.recuperacao.plano || "não descrito"],
      ["Plano aprovado pelo órgão ambiental", circ(caso.recuperacao.planoAprovado)],
      ...(caso.componentes.some((k) => k.tipo === "cava_alagada")
        ? [
            ["Cava alagada: estabilidade das margens (seção 3.4)", circ(caso.cavaAlagada.estabilidadeMargens)],
            ["Cava alagada: segurança contra acidentes (seção 3.4)", circ(caso.cavaAlagada.seguranca)],
            ["Cava alagada: ausência de contaminação do lençol freático (seção 3.4)", circ(caso.cavaAlagada.semContaminacaoLencol)],
          ]
        : []),
      ["Conta de carbono: proteção permanente", circ(caso.clima.contaCarbono.protecaoPermanente)],
      ["Conta de carbono: método de medição", caso.clima.contaCarbono.metodo || "não informado"],
      ["Proveito: situação", caso.proveito.estado === "comprovado" ? "comprovado" : caso.proveito.estado === "inexistente" ? "inexistente" : "não apurado"],
      ["Proveito: volume vendido demonstrado", circ(caso.proveito.volumeVendidoProvado)],
      ["Proveito: prova", caso.proveito.prova || "não informada"],
    ]),
  );
  b.push(h(2, "6. Parcelas"));
  b.push(...blocosParcelas(c.parcelas));
  b.push(...blocosDanoMoral(caso.danoMoral, [], CIRCUNSTANCIAS_DM_MINERACAO, "NT 028/2026, seção 3.8"));
  b.push(h(2, "7. Formas de cumprir"));
  b.push(...blocosCenarios(c.cenarios));
  b.push(...blocosRestauracao(caso.restauracaoAtiva, c.restauracao, "NT 028/2026, seções 3.2 e 3.6"));
  b.push(h(2, "8. Rito por faixas"));
  b.push(...blocosRito(c.rito));
  b.push(h(2, "9. Atribuição sugerida"));
  b.push(...blocosAtribuicao(c.atribuicao));
  const at = caso.atribuicao;
  b.push(
    tabela("Dados da atribuição", ["Dado", "Registro"], [
      ["Grande porte sujeito a EIA ou a licenciamento estadual não simplificado", circ(at.grandePorte)],
      ["Supressão ilegal para a lavra em área de preservação permanente", at.supressaoAppHa === null ? "não informada" : hectares(at.supressaoAppHa)],
      ["Supressão sem autorização para a lavra", at.supressaoSemAutorizacaoHa === null ? "não informada" : hectares(at.supressaoSemAutorizacaoHa)],
      ["Degradação de solos por atividade de grande escala", circ(at.grandeEscala)],
      ["Anuência do promotor natural", circ(at.anuenciaPromotorNatural)],
      ["Garimpo; beneficiamento documentado", `${circ(caso.rito.garimpo)}; ${circ(caso.rito.beneficiamentoDocumentado)}`],
    ]),
  );
  b.push(tabela("Bens da União diversos do minério", ["Pergunta", "Resposta"], [["Rio que banhe mais de um Estado (CF, art. 20, III)", circ(caso.uniao.rioFederal)], ["Terra indígena (CF, art. 20, XI)", circ(caso.uniao.terraIndigena)], ["Unidade de conservação federal", circ(caso.uniao.ucFederal)]]));
  b.push(h(2, "10. Não duplicidade (Quadro 1)"));
  b.push(
    tabela("Quadro 1 aplicado", ["Situação", "Tratamento no caso"], [
      ["Plano de recuperação e custos evitados", "O plano é obrigação de fazer; o custo dele não volta como proveito"],
      ["Proveito e restituição à União", "Abate-se só a restituição pelo mesmo objeto, com identidade demonstrada; a CFEM não se abate"],
      ["Perda interina e dano residual", "A interina termina no horizonte de recuperação; o residual começa ali"],
      ["Vegetação suprimida e mineração", "A supressão para abrir a lavra entra uma só vez, nesta conta"],
      ["Dano hídrico e perda interina", "Ficha própria por trecho e atributo, sem conversão em hectare-ano"],
      ["Obrigação de fazer e dinheiro", "O orçamento dimensiona a obrigação e a garantia e só vira dinheiro na execução substitutiva"],
      ["Ganho do projeto e várias parcelas", "A memória indica que função de cada projeto foi creditada a cada parcela"],
    ]),
  );
  b.push(h(2, "11. Execução"));
  b.push(p("As medidas urgentes, a recuperação aprovada e o monitoramento de resultado têm marcos próprios; um único marco não dá quitação de todos os atributos."));
  return { id: "memoria", titulo: "Memória de cálculo", subtitulo: cabecalho(caso, meta), rodape: rodape("NT 028/2026", meta), blocos: b };
}

/** Minuta de comunicação à ANM e ao MPF (texto da calculadora, a adaptar). */
export function gerarComunicacaoMineracao(caso: CasoMineracao, c: CalculoMineracao, meta: MetaDocumento): Documento {
  const v = caso.volumes;
  const b: Bloco[] = [
    aviso("Minuta gerada pela calculadora, a revisar e adaptar. Não é texto da nota técnica."),
    p("Senhor(a) [destinatário, na Agência Nacional de Mineração / no Ministério Público Federal],"),
    p(
      `Comunico, para as providências na esfera federal, que tramita no Ministério Público do Estado do Tocantins o procedimento ${caso.identificacao.procedimento || "[número]"}, sobre lavra mineral ${caso.atividade.licenca.resposta === "nao" ? "sem licença ambiental" : "em desacordo com a licença"} no polígono ${caso.identificacao.poligono || "[código]"}, iniciada em ${dataBR(caso.datas.inicioLavra)}.`,
    ),
    p(`Atividade: ${caso.atividade.descricao || "[descrição]"}. Volumes estimados: movimentado ${v.movimentadoM3 === null ? "[•]" : `${numCurto(v.movimentadoM3, 2)} m³`}; aproveitável ${v.aproveitavelM3 === null ? "[•]" : `${numCurto(v.aproveitavelM3, 2)} m³`}; vendido ${v.vendidoM3 === null ? "[•]" : `${numCurto(v.vendidoM3, 2)} m³`} (método: ${v.metodo || "[•]"}).`),
    p(`Proveito apurado na reparação ambiental: ${c.proveito.bruto ? reais(c.proveito.bruto.valor) : "não quantificado"}. Valores já recuperados pela União reconhecidos como do mesmo objeto: ${c.proveito.deducao ? reais(c.proveito.deducao.valor) : "nenhum"}.`),
    ...c.alertaUniao.map((a) => p(a)),
    p("Segue anexa a memória de cálculo. A comunicação não suspende nem exclui a atuação do Ministério Público do Estado na reparação ambiental, e serve para evitar a dupla cobrança na esfera federal."),
    p("[Local e data]. [Assinatura]."),
  ];
  return { id: "comunicacao", titulo: "Minuta de comunicação à ANM e ao MPF", subtitulo: cabecalho(caso, meta), rodape: rodape("NT 028/2026", meta), blocos: b };
}
