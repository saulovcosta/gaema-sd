/**
 * Complementos do módulo de desmatamento (NT 026/2026) que não mudam nenhum valor do cálculo:
 * rito por faixas e atribuição (seções 5.1 e 8.7), recomposição no local da supressão posterior a
 * 22/7/2008 (seção 3.6), duas moedas (hectares de obrigação de fazer e reais de desembolso),
 * limite de viabilidade e conversão do excedente em hectares (seção 7.2), parcelas com estado e
 * forma de cumprimento, e a referência de arbitramento do dano moral coletivo (seção 5.9).
 *
 * A referência de arbitramento só aparece no bloco do dano moral coletivo: não é tarifa e nenhum
 * de seus fatores ou ajustes toca parcela material.
 */
import { conciliarDeducoes, ent, entP, numero, Registro, vazio, type Aviso, type Parcela, type ResultadoDeducoes } from "./apoio";
import { enquadrar, eTres, limiteTres, ouTres, respostaUsoSustentavel, sugerirAtribuicao, type CriterioFaixa, type Resposta, type ResultadoAtribuicao, type ResultadoRito } from "./comum";
import { avaliarAfastamento, avaliarReducao, LIMITE_CONDUTA, PISO_DA_REFERENCIA } from "./danoMoral";
import { anosEntre, dataBR, dataValida } from "./datas";
import { hectares, num, numCurto, porcento, reais } from "./formato";
import { TEXTO_EXCEDENTE, calcularPacote, fatorDoQuadroA5, inicioDaRecuperacao, anosDoIsolamentoAoAcordo, levarFatorAoAcordo, type FatorLevado, COMPONENTES_CONDUTA, linhaDoQuadroA5, type FatorA5, somaConduta, type ColunaA5, type LinhaA5, type ResultadoPacote } from "./pacote";
import type { Calculo, Caso, DataISO, Numero, Parametro } from "./tipos";

export const DATA_MARCO_2008 = "2008-07-22";

export const NOME_USO: Record<"pastagem" | "lavoura" | "abandono" | "outro", string> = { pastagem: "pastagem", lavoura: "lavoura", abandono: "abandono", outro: "outro uso" };

export const ROTULO_RESTAURACAO = "Restauração adicional (compensação do tempo de perda)";
export const AJUDA_RESTAURACAO =
  "Soma-se à recomposição no local. Difere da compensação de reserva legal do art. 66 da Lei 12.651/2012, que não alcança supressão posterior a 22/7/2008.";
export const ROTULO_RECOMPOSICAO = "Recomposição no local";

const S = {
  rito: "NT 026/2026, seção 5.1",
  atribuicao: "NT 026/2026, seção 8.7 e Quadro 4",
  recomposicao: "NT 026/2026, seção 3.6",
  fogo: "NT 026/2026, seção 3.8",
  viabilidade: "NT 026/2026, seção 7.2",
  dmc: "NT 026/2026, seção 5.9",
};

function soma(n: (number | null)[]): number | null {
  if (n.some((x) => x === null)) return null;
  return (n as number[]).reduce((a, b) => a + b, 0);
}

/**
 * Áreas para os pisos (NT 026/2026, seção 8.7): toda a supressão irregular do evento, em área de
 * preservação permanente, em reserva legal ou fora delas, cada hectare uma vez; para o Gaema, a soma das
 * supressões irregulares do mesmo imóvel. Sem a soma no imóvel, vale a do evento quando já alcança o piso.
 */
export function areasDoRito(caso: Caso): { evento: number | null; imovel: number | null; imovelDeclarado: boolean } {
  const r = caso.rito;
  const evento = soma([r.areaAppHa, r.areaReservaLegalHa, r.areaSemAutorizacaoHa]);
  const o = r.outrasNoImovel;
  if (o && evento !== null && (o.resposta === "nao" || (o.resposta === "sim" && o.areaHa !== null && Number.isFinite(o.areaHa)))) {
    return { evento, imovel: evento + (o.resposta === "sim" ? Math.max(0, o.areaHa as number) : 0), imovelDeclarado: true };
  }
  const declarado = r.areaIrregularImovelHa !== null && Number.isFinite(r.areaIrregularImovelHa);
  const imovel = declarado ? Math.max(r.areaIrregularImovelHa as number, evento ?? 0) : evento;
  return { evento, imovel, imovelDeclarado: declarado };
}

/** Limite no imóvel: sem a soma declarada, o "não" do evento não vale "não" para o imóvel. */
function limiteImovel(caso: Caso, limite: number): Resposta {
  const { evento, imovel, imovelDeclarado } = areasDoRito(caso);
  if (imovelDeclarado) return limiteTres(imovel, limite, ">=");
  return evento !== null && evento >= limite ? "sim" : "nao_apurado";
}

function textoAreas(caso: Caso): string {
  const r = caso.rito;
  const { evento } = areasDoRito(caso);
  return `Área de preservação permanente: ${r.areaAppHa ?? "não informada"} ha; reserva legal: ${r.areaReservaLegalHa ?? "não informada"} ha; fora delas, sem autorização: ${r.areaSemAutorizacaoHa ?? "não informada"} ha; supressão irregular do evento: ${evento ?? "não apurada"} ha; supressões irregulares no imóvel: ${areasDoRito(caso).imovelDeclarado ? `${areasDoRito(caso).imovel} ha` : "não informadas"}${r.outrasNoImovel?.resposta === "sim" ? ` (outras supressões: ${r.outrasNoImovel.areaHa ?? "área não informada"} ha)` : r.outrasNoImovel?.resposta === "nao" ? " (sem outras supressões)" : ""}. Fonte: ${r.fonteAreas || "não informada"}.`;
}

export const REGRA_SOMA_RITO =
  "Para os limites de 20 e 100 ha, conta-se toda a supressão irregular, em área de preservação permanente, em reserva legal ou fora delas, cada hectare uma única vez; o limite próprio da área de preservação permanente (5 ha na Regional, 20 ha no Gaema) é hipótese adicional. Na Regional, conta a área da supressão (Resolução CPJ nº 003/2026, art. 3º, I, \"b\"); no Gaema, somam-se as supressões irregulares do mesmo imóvel (Portaria GAEMA nº 001/2026, art. 4º, caput). Fonte: NT 026/2026, seção 8.7.";

export function ritoDesmatamento(caso: Caso): ResultadoRito {
  const r = caso.rito;
  const { evento } = areasDoRito(caso);
  const app = r.areaAppHa;
  const protegida = ouTres(limiteTres(app, 0, ">"), limiteTres(r.areaReservaLegalHa, 0, ">"));
  const crit = (id: string, pergunta: string, resposta: Resposta, evidencia: string, seSim: 1 | 2 | 3, seNao: 1 | 2 | 3, diligencia: string): CriterioFaixa => ({ id, pergunta, resposta, evidencia, seSim, seNao, diligencia, fonte: S.rito });
  const areas = textoAreas(caso);
  return enquadrar(
    [
      crit("app", "A área de preservação permanente suprimida passa de 2 ha ou está em nascente ou no seu entorno?", ouTres(limiteTres(app, 2, ">"), eTres(limiteTres(app, 0, ">"), r.appEmNascente.resposta)), `${areas}${r.appEmNascente.evidencia ? `; ${r.appEmNascente.evidencia}` : ""}`, 2, 1, "Medir a área suprimida em área de preservação permanente e verificar, em imagem ou em campo, se há nascente ou entorno de nascente."),
      crit("app20", "A área de preservação permanente suprimida soma 20 ha ou mais?", limiteTres(app, 20, ">="), areas, 3, 1, "Medir a área suprimida em área de preservação permanente."),
      crit("total20", "A supressão irregular do evento (área de preservação permanente, reserva legal e fora delas, cada hectare uma vez) soma 20 ha ou mais?", limiteTres(evento, 20, ">="), areas, 2, 1, "Medir a área suprimida em área de preservação permanente, em reserva legal e fora delas."),
      crit("total100", "A supressão irregular do evento soma 100 ha ou mais?", limiteTres(evento, 100, ">="), areas, 3, 1, "Medir a área suprimida em área de preservação permanente, em reserva legal e fora delas."),
      crit("imovel1000", "Há área protegida suprimida em imóvel acima de 1.000 ha?", eTres(r.imovelAcima1000ha.resposta, protegida), r.imovelAcima1000ha.evidencia, 3, 1, "Confirmar a área do imóvel no CAR ou na matrícula."),
      crit("vereda", "A supressão atingiu vereda ou área úmida?", r.veredaAreaUmida.resposta, r.veredaAreaUmida.evidencia, 3, 1, "Verificar em imagem que distinga vereda e área úmida, ou em campo."),
      crit("ucIntegral", "A supressão atingiu unidade de conservação de proteção integral?", r.ucProtecaoIntegral.resposta, r.ucProtecaoIntegral.evidencia, 3, 1, "Sobrepor o polígono às unidades de conservação federais, estaduais e municipais e verificar o grupo de cada uma."),
      crit("ucSustentavel", "A supressão atingiu unidade de conservação de uso sustentável?", respostaUsoSustentavel(r.ucProtecaoIntegral, r.ucUsoSustentavel), r.ucUsoSustentavel.evidencia, 2, 1, "Sobrepor o polígono às unidades de conservação federais, estaduais e municipais e verificar o grupo de cada uma."),
      crit("reincidencia", "Há reincidência, com evento anterior no imóvel?", r.reincidencia.resposta, r.reincidencia.evidencia, 3, 1, "Consultar a série de alertas e os procedimentos anteriores do imóvel."),
      crit("fraude", "Há fraude documental?", r.fraudeDocumental.resposta, r.fraudeDocumental.evidencia, 3, 1, "Conferir autorizações, CAR e documentos apresentados."),
      crit("embargo", "Houve quebra de embargo ou de compromisso?", r.quebraEmbargo.resposta, r.quebraEmbargo.evidencia, 3, 1, "Consultar embargos e compromissos anteriores."),
      crit(
        "lavoura",
        "A área foi convertida em lavoura ou está sem regenerantes?",
        caso.pacote?.usoAtual === "lavoura" ? "sim" : r.lavouraSemRegenerantes.resposta === "sim" ? "sim" : caso.pacote?.usoAtual ? (r.lavouraSemRegenerantes.resposta === "nao_apurado" ? "nao" : r.lavouraSemRegenerantes.resposta) : r.lavouraSemRegenerantes.resposta,
        [caso.pacote?.usoAtual ? `Uso atual: ${NOME_USO[caso.pacote.usoAtual]}` : "", r.lavouraSemRegenerantes.evidencia].filter((x) => x).join("; "),
        2,
        1,
        "Verificar o uso atual e a presença de regenerantes.",
      ),
      crit("inviavel", "A recuperação no local é inviável, demonstrada em laudo?", caso.recuperacao.inviavelLaudo?.marcado ? "sim" : "nao", caso.recuperacao.inviavelLaudo?.marcado ? caso.recuperacao.inviavelLaudo.laudo || "laudo não identificado" : "", 2, 1, "Juntar o laudo que demonstre a inviabilidade da recuperação no local."),
      crit("potencial", "O diagnóstico mínimo indica potencial de regeneração?", r.potencialRegeneracao.resposta, r.potencialRegeneracao.evidencia, 1, 2, "Registrar o potencial de regeneração no diagnóstico mínimo."),
      // 1.5.6: o Quadro A5 vai até 10 anos; acima disso o fator se calcula com as premissas do quadro (nota do Quadro A5).
      (() => {
        const ini = inicioDaRecuperacao(caso);
        const anos = dataValida(caso.marcos.t0) && dataValida(ini.data) ? anosEntre(caso.marcos.t0 as DataISO, ini.data as DataISO) : null;
        const resp: Resposta = anos === null ? "nao_apurado" : anos > 10 + 1e-9 ? "sim" : "nao";
        return { ...crit("a5", "O tempo entre o evento e o início da recuperação passa de 10 anos, além do Quadro A5?", resp, anos === null ? "" : `${numCurto(anos, 2)} anos`, 2, 1, "Informar a data do evento e a do acordo (ou a do isolamento, com o início da recuperação comprovado)."), fonte: "NT 026/2026, nota do Quadro A5" };
      })(),
    ],
    "Prevalece a faixa mais exigente cujo critério estiver presente; a falta de informação sobre circunstância capaz de mudar o enquadramento não equivale à sua ausência. A faixa define o rito. A atribuição se apura por critérios próprios, e um resultado não determina o outro.",
    S.rito,
    [...(r.ucPerguntaNova ? ["ucIntegral"] : []), ...(r.ucSustentavelNova ? ["ucSustentavel"] : [])],
  );
}

/**
 * Pacote da faixa 1 (NT 026/2026, seções 5.1 e 8.2): linha do Quadro A5 pelo tempo até o isolamento comprovado e
 * coluna da recuperação pactuada. Na faixa 1, e na faixa 2 pré-precificada, o fator do quadro é a conta que vale
 * para a área de compensação; a contabilidade detalhada fica como conferência (versão 1.5.5).
 */
export interface PacoteA5 {
  tabelado: boolean;
  linha: LinhaA5 | null;
  coluna: ColunaA5;
  fator: number | null;
  /** Fator com a interpolação da nota do Quadro A5 (versão 1.5.6). */
  fatorA5: FatorA5 | null;
  /** Anos do evento ao isolamento comprovado (nulo se não informado ou se a área não foi isolada). */
  anosAteIsolamento: number | null;
  dataIsolamento: string | null;
  /** Passagem do fator do isolamento ao acordo (versão 1.5.18); `fator` já vem levado. */
  levado: FatorLevado | null;
}

export function pacoteA5(caso: Caso): PacoteA5 | null {
  const pc = caso.pacote;
  if (!pc || caso.evento !== "supressao") return null;
  const rito = ritoDesmatamento(caso);
  const tabelado = rito.faixa === 1 || (rito.faixa === 2 && pc.prePrecificar);
  const coluna = pc.recuperacaoPactuada ?? 15;
  const t0 = caso.marcos.t0;
  const ini = inicioDaRecuperacao(caso);
  const fim = ini.data;
  const anos = dataValida(t0) && dataValida(fim) ? anosEntre(t0 as DataISO, fim as DataISO) : null;
  const linha = anos !== null && anos >= 0 && anos <= 10 + 1e-9 ? linhaDoQuadroA5(anos) : null;
  const permanente = caso.compensacao.permanencia === "permanente";
  const fa = anos !== null && anos >= 0 ? fatorDoQuadroA5(pc.quadroA5, anos, coluna, permanente) : null;
  const isolado = ini.origem === "isolamento" && anos !== null && anos >= 0;
  const levado = fa && tabelado && permanente ? levarFatorAoAcordo(fa.valor, anosDoIsolamentoAoAcordo(caso), fa.interpolado ? 3 : 2) : null;
  return { tabelado, linha, coluna, fator: levado?.valor ?? fa?.valor ?? null, fatorA5: fa, anosAteIsolamento: isolado ? anos : null, dataIsolamento: isolado ? (pc.isolamento.data as string) : null, levado };
}

/** Fonte do carbono previsto no pacote da faixa 1 (versão 1.5.5). */
export const FONTE_CARBONO_PACOTE = "NT 026/2026, Quadros A5 e A7: estoque de referência e meta de 90% do pacote da faixa 1";
/** Meta do projeto no Quadro A5: 90% da função de referência. */
export const META_PROJETO_A5 = 0.9;
/** Diligência das faixas 2 e 3 sem a fixação prevista (versão 1.5.5). */
export const DILIGENCIA_FIXACAO = "Informar a fixação prevista pelo projeto, com parecer.";

/**
 * Carbono previsto da conta de carbono. Na faixa 1 (e na faixa 2 pré-precificada), o campo em branco usa as tabelas da
 * nota: fixação por hectare de projeto = estoque × 3,67 × 90% (meta do Quadro A5) e fração recomposta = 1 − déficit
 * residual. Valor informado pelo técnico prevalece.
 */
export function carbonoPrevisto(caso: Caso): { fixacao: Parametro; fracao: Parametro; doPacote: boolean; faltaFixacao: boolean } {
  const cc = caso.contaCarbono;
  const fix = cc.projeto.fixacaoPrevistaTCO2PorHa;
  const frac = cc.areaRecuperada.fracaoEstoqueRecomposta;
  const pa = caso.evento === "supressao" ? pacoteA5(caso) : null;
  const tab = !!pa?.tabelado;
  const C = caso.clima.supressao.estoqueCarbono.valor;
  const r = caso.perda.deficitResidual;
  const fixacao: Parametro =
    fix.valor === null && tab && C !== null && Number.isFinite(C) && C > 0
      ? { valor: Math.round(C * 3.67 * META_PROJETO_A5 * 10) / 10, fonte: `${FONTE_CARBONO_PACOTE} (${num(C, 2)} tC/ha × 3,67 × 90%)`, dataBase: null, tabela: null }
      : fix;
  const fracao: Parametro =
    frac.valor === null && tab && r !== null && Number.isFinite(r) && r >= 0 && r <= 1
      ? { valor: Math.round((1 - r) * 1e6) / 1e6, fonte: `${FONTE_CARBONO_PACOTE} (1 − déficit residual de ${porcento(r)})`, dataBase: null, tabela: null }
      : frac;
  return { fixacao, fracao, doPacote: fixacao !== fix || fracao !== frac, faltaFixacao: !tab && fix.valor === null };
}

export function atribuicaoDesmatamento(caso: Caso): ResultadoAtribuicao {
  const r = caso.rito;
  const { evento } = areasDoRito(caso);
  const protegida = ouTres(limiteTres(r.areaAppHa, 0, ">"), limiteTres(r.areaReservaLegalHa, 0, ">"));
  const medirEvento = "Medir a área suprimida em área de preservação permanente, em reserva legal e fora delas.";
  return sugerirAtribuicao(
    [
      {
        orgao: "regional",
        condicoes: [
          { descricao: "supressão irregular do evento a partir de 20 ha (área de preservação permanente, reserva legal e fora delas, cada hectare uma vez)", resposta: limiteTres(evento, 20, ">="), diligencia: medirEvento },
          { descricao: "hipótese adicional: supressão ilegal de área de preservação permanente a partir de 5 ha", resposta: limiteTres(r.areaAppHa, 5, ">="), diligencia: "Medir a área suprimida em área de preservação permanente." },
          { descricao: "supressão que transcenda mais de uma comarca", resposta: r.maisDeUmaComarca.resposta, diligencia: "Verificar se o polígono alcança mais de uma comarca." },
        ],
        fonte: "Resolução CPJ nº 003/2026, arts. 3º, I, \"b\", e II, e 7º; NT 026/2026, seção 8.7",
      },
      {
        orgao: "gaema",
        frente: "frente de desmatamentos",
        condicoes: [
          { descricao: "supressões irregulares do mesmo imóvel somando 100 ha ou mais", resposta: limiteImovel(caso, 100), diligencia: "Somar as supressões irregulares do imóvel (CAR, série de alertas, procedimentos anteriores)." },
          { descricao: "hipótese adicional: área de preservação permanente a partir de 20 ha", resposta: limiteTres(r.areaAppHa, 20, ">="), diligencia: "Medir a área suprimida em área de preservação permanente." },
          { descricao: "área protegida de qualquer extensão em imóvel acima de 1.000 ha", resposta: eTres(r.imovelAcima1000ha.resposta, protegida), diligencia: "Confirmar a área do imóvel." },
          { descricao: "fogo associado ao desmatamento nas mesmas poligonais", resposta: r.fogoAssociado.resposta, diligencia: "Cruzar as cicatrizes de queimada com o polígono." },
        ],
        fonte: "Portaria GAEMA nº 001/2026, art. 4º, caput e I a IV, e arts. 5º e 6º; Resolução CPJ nº 003/2026, art. 5º; NT 026/2026, seção 8.7",
      },
    ],
    {
      regra: "Supressão irregular do evento abaixo de 20 ha, com área de preservação permanente abaixo de 5 ha, em uma só comarca",
      fonte: "Resolução CPJ nº 003/2026, arts. 2º, parágrafo único, e 7º, §§ 1º e 2º",
      diligencia: "Medir a área suprimida e verificar se alcança mais de uma comarca.",
    },
    [
      REGRA_SOMA_RITO,
    ],
  );
}

export interface ViabilidadeCenario {
  cenarioId: string;
  titulo: string;
  desembolso: number;
  r1: number | null;
  excedente: number;
  hectaresAdicionais: number | null;
}

export interface ResultadoViabilidade {
  valorTerraArea: Numero | null;
  caixa: Numero | null;
  limitePadrao: Numero | null;
  limite: Numero | null;
  alterado: boolean;
  justificativa: string;
  custoUnitario: number | null;
  porCenario: ViabilidadeCenario[];
}

export interface ClasseResultado {
  id: string;
  valor: number;
  conta: string;
}

export interface ResultadoReferenciaDmc {
  valor: Numero;
  semTravaNemPiso: number;
  classes: ClasseResultado[];
  /** O piso de metade da referência foi alcançado (Fi × (1 − r) ficaria abaixo de 0,50). */
  trava: boolean;
  piso: number | null;
  semAjustesDeConduta: boolean;
  /** Metade da referência sem fatores de ajuste, em reais (o piso de metade). */
  pisoMetade: number;
  /** Referência sem Fi nem r (valor neutro). */
  semAjusteConduta: number;
  /** Referência com Fi e r, antes do piso de metade e do piso em reais. */
  comConduta: number;
  reducaoMotivada: number;
  fiAplicado: number;
  /** Fi informado no caso. Na faixa 3, o aplicado é o maior entre ele e 1 (versão 1.5.18). */
  fiInformado: number;
  rAplicado: number;
}

export interface ExtrasDesmatamento {
  problemas: Aviso[];
  rito: ResultadoRito;
  atribuicao: ResultadoAtribuicao;
  posterior2008: Resposta;
  parcelas: Parcela[];
  hectaresFazer: { recomposicao: number | null; restauracao: number | null; total: number | null };
  viabilidade: ResultadoViabilidade;
  referenciaDmc: ResultadoReferenciaDmc | null;
  /** Pagamentos ou execuções pelo mesmo objeto em outra esfera (NT 026/2026, seção 7.1). */
  deducoes: ResultadoDeducoes;
  /** Pacote da faixa 1 e quadros de negociação (NT 026/2026, seções 5.1, 7.2, 8.1 e 8.2). */
  pacote: ResultadoPacote;
}

const P_REGIME = { fora: 0.15, reserva_legal: 0.225, app: 0.2625 } as const;

/** Faixa 3 (NT 026/2026, seção 5.9; versão 1.5.18): a referência fica sem r e sem Fi abaixo de 1, e o Fi acima de 1 se aplica. */
export const REGRA_FAIXA3_REFERENCIA = "Faixa 3: a referência fica sem os descontos de conduta, sem a redução motivada e sem Fi abaixo de 1. O Fi acima de 1 se aplica, para que o caso mais grave não tenha referência menor (NT 026/2026, seção 5.9).";
export const TEXTO_FI_FAIXA3 = "Na faixa 3, o Fi abaixo de 1 fica fora da referência, e a conta usa 1 (NT 026/2026, seção 5.9).";

/** Referência de arbitramento do dano moral coletivo: Σ A × VTN × p × mín(Fg × Ff; 2) × Fv × máx(Fi × (1 − r); 0,50). */
export function referenciaArbitramento(caso: Caso, faixa3: boolean, L?: Registro, semProvisorios = false): ResultadoReferenciaDmc | null {
  const ref = caso.danoMoral.referencia;
  const vtn = caso.conferencia.valorTerra.valor;
  if (ref.classes.length === 0) return null;
  if (vtn === null) {
    L?.aviso("proveito", "dmc.vtn", "A referência de arbitramento usa o Valor da Terra Nua por hectare: informe-o no passo da conferência.", S.dmc);
    return null;
  }
  const fv = ref.fv;
  // 1.5.18 (NT 026/2026, seção 5.9): na faixa 3 saem o r e o Fi abaixo de 1; o Fi acima de 1 se aplica.
  const fiInformado = ref.fi ?? 1;
  const fi = faixa3 ? Math.max(1, fiInformado) : fiInformado;
  const fiElevado = faixa3 && fiInformado < 1;
  const condutaSoma = faixa3 ? 0 : somaConduta(ref.conduta, semProvisorios);
  const reducao = avaliarReducao(ref.reducao, faixa3);
  for (const f of reducao.estado === "recusada" ? reducao.faltas : []) L?.erro("proveito", "dmc.reducao", `Redução motivada recusada: ${f}`, S.dmc);
  const rr = condutaSoma + reducao.valor;
  if (fv === null) {
    L?.aviso("proveito", "dmc.fv", "Informe a vulnerabilidade socioeconômica (Fv: 0,3, 0,5 ou 1,0).", S.dmc);
    return null;
  }
  if (condutaSoma < 0 || condutaSoma > LIMITE_CONDUTA) L?.erro("proveito", "dmc.r", "Os componentes de conduta somados vão de 0 a 0,25.", S.dmc);
  if (fiInformado < 0.85 || fiInformado > 1.25) L?.erro("proveito", "dmc.fi", "A integridade do imóvel (Fi) vai de 0,85 a 1,25.", S.dmc);
  if (fiElevado) L?.info("proveito", "dmc.fiFaixa3", `${TEXTO_FI_FAIXA3} Fi informado: ${numCurto(fiInformado, 2)}.`, S.dmc);
  const classes: ClasseResultado[] = [];
  let total = 0;
  let semAjuste = 0;
  let comAjuste = 0;
  let travou = false;
  for (const k of ref.classes) {
    if (k.areaHa === null || k.fg === null || k.ff === null) {
      L?.aviso("proveito", `dmc.classe.${k.id}`, "Classe da referência sem área, grau de alteração (Fg) ou fitofisionomia (Ff).", S.dmc);
      return null;
    }
    const p = P_REGIME[k.regime];
    const ajuste = fi * (1 - rr);
    if (ajuste < PISO_DA_REFERENCIA) travou = true;
    const v = k.areaHa * vtn * p * Math.min(k.fg * k.ff, 2) * fv * Math.max(ajuste, PISO_DA_REFERENCIA);
    const base = k.areaHa * vtn * p * Math.min(k.fg * k.ff, 2) * fv;
    semAjuste += base;
    comAjuste += base * ajuste;
    classes.push({ id: k.id, valor: v, conta: `${num(k.areaHa, 2)} × ${reais(vtn)} × ${porcento(p, 2)} × mín(${numCurto(k.fg, 2)} × ${numCurto(k.ff, 2)}; 2) × ${numCurto(fv, 2)} × máx(${numCurto(fi, 2)} × (1 − ${numCurto(rr, 2)}); 0,50) = ${reais(v)}` });
    total += v;
  }
  const piso = ref.pisoReais.valor;
  const final = piso !== null ? Math.max(total, piso) : total;
  if (piso !== null && !dataValida(ref.pisoReais.dataBase)) L?.aviso("proveito", "dmc.pisoData", "O piso entra como valor fixo em reais na data-base: informe a data-base, para a correção por índice de preços.", S.dmc);
  const valor = numero(
    "dmc.referencia",
    "Referência de arbitramento do dano moral coletivo",
    final,
    "R$",
    "Σ A × VTN × p × mín(Fg × Ff; 2) × Fv × máx(Fi × (1 − r); 0,50)" + (piso !== null ? ", com o piso em reais" : ""),
    classes.map((c) => c.conta).join("; ") + (piso !== null ? `; piso de ${reais(piso)} (valor fixo em reais em ${dataBR(ref.pisoReais.dataBase)})` : ""),
    [entP("Valor da Terra Nua por hectare", caso.conferencia.valorTerra, reais(vtn)), ent("Fv", numCurto(fv, 2)), ent("Fi", numCurto(fi, 2), fiElevado ? `Fi informado de ${numCurto(fiInformado, 2)}. ${TEXTO_FI_FAIXA3}` : undefined), ent("Descontos de conduta e redução motivada (r)", `${numCurto(rr, 2)}${faixa3 ? " (faixa 3: sem r)" : `${COMPONENTES_CONDUTA.filter((k) => ref.conduta?.[k.id]).map((k) => `; ${k.rotulo}, ${numCurto(k.peso, 2)}`).join("")}${reducao.valor > 0 ? `; redução motivada, ${numCurto(reducao.valor, 2)}` : ""}`}`), ...(piso !== null ? [entP("Piso em reais", ref.pisoReais, reais(piso))] : [])],
    S.dmc,
    "Referência que orienta o arbitramento e não o substitui: o órgão de execução motiva o valor e pode afastar-se dela. Nenhum fator ou ajuste se aplica a parcela material." + (faixa3 ? ` ${REGRA_FAIXA3_REFERENCIA}` : ""),
  );
  return { valor, semTravaNemPiso: total, classes, trava: travou, piso, semAjustesDeConduta: faixa3, pisoMetade: semAjuste * PISO_DA_REFERENCIA, semAjusteConduta: semAjuste, comConduta: comAjuste, reducaoMotivada: reducao.valor, fiAplicado: fi, fiInformado, rAplicado: rr };
}

/**
 * Classes do dano moral coletivo contra as áreas por regime do caso (versão 1.5.14): frase com a diferença ou nulo,
 * quando fecham ou quando falta dado.
 */
export function classesNaoFecham(c: Caso): string | null {
  const classes = c.danoMoral.referencia.classes;
  if (!classes.length || c.area.hectares === null) return null;
  const app = c.rito.areaAppHa ?? 0;
  const rl = c.rito.areaReservaLegalHa ?? 0;
  const soma = (regime: string): number => classes.filter((k) => k.regime === regime).reduce((t, k) => t + (k.areaHa ?? 0), 0);
  const pares: [string, number, number][] = [
    ["fora de área protegida", soma("fora"), Math.max(0, c.area.hectares - app - rl)],
    ["em reserva legal", soma("reserva_legal"), rl],
    ["em área de preservação permanente", soma("app"), app],
  ];
  const dif = pares.filter(([, a, b]) => Math.abs(a - b) > 0.005);
  return dif.length ? dif.map(([n, a, b]) => `${n}: ${hectares(a)} nas classes e ${hectares(b)} no caso`).join(". ") : null;
}

export function calcularExtrasDesmatamento(caso: Caso, calculo: Calculo): ExtrasDesmatamento {
  const L = new Registro();
  const rito = ritoDesmatamento(caso);
  const atribuicao = atribuicaoDesmatamento(caso);
  for (const p of rito.pendencias) L.aviso("rito", `rito.${p.id}`, `Rito: “${p.pergunta}” está não apurado e pode levar à faixa ${p.podeLevarA}. Diligência: ${p.diligencia}`, S.rito);
  if (caso.modo === "triagem" && rito.faixaMinima > 1) {
    L.aviso("rito", "rito.triagem", `O caso está na ${rito.faixaMinima === 3 ? "faixa 3" : "faixa 2"}: os fatores do Quadro A5 e os valores do Quadro A7 servem à faixa 1. Use o modo completo, com o parecer técnico.`, S.rito);
  }

  const t0 = caso.marcos.t0;
  const posterior2008: Resposta = dataValida(t0) ? (t0 > DATA_MARCO_2008 ? "sim" : "nao") : "nao_apurado";
  if (posterior2008 === "sim") {
    L.info("recuperar", "recomposicao.obrigatoria", "Supressão posterior a 22/7/2008: a recomposição no próprio local é obrigatória, e a compensação de reserva legal do art. 66 da Lei nº 12.651/2012 não a substitui.", S.recomposicao);
  } else if (posterior2008 === "nao") {
    L.info("recuperar", "recomposicao.anterior", "Supressão anterior a 22/7/2008: o art. 66 da Lei nº 12.651/2012 pode regularizar o déficit de reserva legal; a restauração adicional mede o tempo de perda e continua devida.", S.recomposicao);
  }
  if (caso.rito.fogoLimpeza.resposta === "sim") L.info("onde", "fogo.limpeza", "Fogo de limpeza: integra o mesmo evento. O carbono da vegetação suprimida entra uma só vez, pela equação do desmatamento.", S.fogo);
  if (caso.rito.fogoEscapou.resposta === "sim") L.aviso("onde", "fogo.escapou", "O fogo escapou do polígono: a vegetação atingida fora dele é dano próprio, a apurar pelo módulo de incêndio (NT 027/2026), sem os coeficientes da supressão.", S.fogo);

  // 1.5.14: vereda declarada no rito com vegetação de cerrado no cadastro da área.
  if (caso.rito.veredaAreaUmida.resposta === "sim" && caso.fitofisionomia.formacao === "savanica") L.aviso("onde", "fito.vereda", "O caso registra vereda ou área úmida, e a fitofisionomia informada é de cerrado. Confira a vegetação da área e, se houver as duas, a área de cada uma: o estoque de carbono e o fator do dano moral coletivo mudam.", S.rito);
  const classesAbertas = classesNaoFecham(caso);
  if (classesAbertas) L.aviso("proveito", "dmc.classesRegime", `As classes do dano moral coletivo não fecham com as áreas por regime do caso. ${classesAbertas.charAt(0).toUpperCase()}${classesAbertas.slice(1)}. Ajuste as classes ou as áreas.`, S.dmc);

  // Área já degradada antes do evento (NT 026/2026, seção 5.1)
  const jd = caso.area.jaDegradadaHa;
  if (jd !== null) {
    if (!Number.isFinite(jd) || jd <= 0) L.erro("onde", "jaDegradada.valor", "Área já degradada antes do evento: informe um valor maior que zero, ou deixe em branco.", "NT 026/2026, seção 5.1");
    else if (caso.area.hectares !== null && jd > caso.area.hectares) L.erro("onde", "jaDegradada.maior", "A área já degradada antes do evento não pode passar da área atingida.", "NT 026/2026, seção 5.1");
    else {
      L.aviso("perda", "jaDegradada.deficit", `Há ${hectares(jd)} já degradados antes do evento: essa parte não se valora como intacta. O déficit inicial se mede contra a trajetória provável da área sem o evento, e não contra a vegetação intacta (NT 026/2026, seção 5.1).${caso.perda.deficitInicial === 1 ? " O déficit inicial lançado é de 100%: confira se ele não atribui ao novo fato o déficit que já existia." : ""}`, "NT 026/2026, seção 5.1");
      if (vazio(caso.area.obrigacoesPreexistentes)) L.aviso("onde", "jaDegradada.obrigacoes", "Registre as obrigações preexistentes sobre a área já degradada: elas não se extinguem e se registram em separado (NT 026/2026, seção 5.1).", "NT 026/2026, seção 5.1");
    }
  }

  // Duas moedas
  const A = caso.area.hectares;
  const forma = caso.compensacao.forma;
  const areaProjeto = calculo.compensacao ? (caso.compensacao.areaProjetoHa ?? calculo.compensacao.areaExigida.valor) : null;
  const restauracao = forma === "especie" ? areaProjeto : 0;
  const coberta = caso.autorizacaoPosterior?.areaCobertaHa ?? null;
  const recompoe = A !== null && coberta !== null && calculo.perda && coberta > 0 && coberta <= A && !calculo.problemas.some((p) => p.codigo.startsWith("autorizacao.") && p.nivel === "erro") ? A - coberta : A;
  const hectaresFazer = { recomposicao: recompoe, restauracao, total: recompoe !== null && restauracao !== null ? recompoe + restauracao : null };

  // Parcelas: nenhuma sai da memória; só muda a forma de cumprimento.
  const parcelas: Parcela[] = [];
  const cen = calculo.cenarios;
  const rec = cen?.fazerParcelas[0] ?? null;
  parcelas.push({
    id: "recomposicao",
    nome: ROTULO_RECOMPOSICAO,
    estado: rec ? "quantificada" : "pendente_prova",
    valor: rec,
    fisico: [],
    natureza: "fazer",
    motivo: (posterior2008 === "sim" ? "Obrigatória no local (supressão posterior a 22/7/2008). " : "") + (rec ? "Obrigação de fazer, em espécie." : "Falta a técnica ou o custo por hectare."),
    diligencia: rec ? "" : "Indicar a técnica de recuperação e o custo por hectare.",
    secao: "NT 026/2026, seções 3.6 e 5.4",
  });
  const custoProj = calculo.compensacao?.custoProjeto ?? null;
  parcelas.push({
    id: "restauracao",
    nome: ROTULO_RESTAURACAO,
    estado: custoProj ? "quantificada" : "pendente_prova",
    valor: custoProj,
    fisico: calculo.perda && calculo.compensacao ? [calculo.perda.total, calculo.compensacao.areaExigida] : [],
    natureza: forma === "especie" ? "fazer" : "dinheiro",
    motivo: `${AJUDA_RESTAURACAO} Forma de cumprimento: ${forma === "especie" ? "em espécie" : "em dinheiro, pelo custo do projeto"}.`,
    diligencia: custoProj ? "" : "Completar a perda, o projeto e o custo por hectare.",
    secao: "NT 026/2026, seções 5.5 e 5.6",
  });
  parcelas.push({
    id: "clima",
    nome: "Dano climático",
    estado: calculo.clima ? "quantificada" : "pendente_prova",
    valor: calculo.clima?.valorIntegral ?? null,
    fisico: calculo.clima ? [calculo.clima.emissaoTotal] : [],
    natureza: "dinheiro",
    motivo: "Emissão integral; forma de cumprimento: em dinheiro ou por medição nos marcos (conta de carbono). A recuperação não reduz a parcela.",
    diligencia: calculo.clima ? "" : "Completar estoque de carbono, preço e câmbio.",
    secao: "NT 026/2026, seção 5.7",
  });
  const pv = caso.proveito;
  parcelas.push({
    id: "proveito",
    nome: "Proveito econômico ilícito",
    estado: calculo.proveito ? "quantificada" : pv.estado === "inexistente" ? (vazio(pv.prova) ? "pendente_prova" : "sem_indicio") : "pendente_prova",
    valor: calculo.proveito,
    fisico: [],
    natureza: "dinheiro",
    motivo: calculo.proveito ? "Vantagem provada, em dinheiro." : pv.estado === "inexistente" ? (vazio(pv.prova) ? "Informado que não há indício de vantagem, sem a fonte." : `Sem indício de vantagem econômica (${pv.prova}). Fica fora da conta, sem quitação.`) : "Não apurado: sem prova, não se presume.",
    diligencia: calculo.proveito || (pv.estado === "inexistente" && !vazio(pv.prova)) ? "" : "Provar a vantagem e sua relação com a supressão (quesitos do Anexo II).",
    secao: "NT 026/2026, seção 5.8",
  });
  const dm = caso.danoMoral;
  const afast = avaliarAfastamento(dm.afastamento, rito.faixa === 3);
  for (const f of afast.estado === "recusado" ? afast.faltas : []) L.erro("proveito", "dmc.afastamento", `Afastamento do dano moral coletivo recusado: ${f}`, S.dmc);
  parcelas.push({
    id: "dano_moral",
    nome: "Dano moral coletivo",
    estado: afast.estado === "afastado" ? "nao_aplicavel" : dm.valorArbitrado !== null ? "quantificada" : "a_arbitrar",
    valor: afast.estado === "afastado" ? null : dm.valorArbitrado !== null ? numero("dmc", "Dano moral coletivo arbitrado", dm.valorArbitrado, "R$", "Arbitramento motivado (REsp 2.200.069/MT)", reais(dm.valorArbitrado), [], S.dmc) : null,
    fisico: [],
    natureza: "dinheiro",
    motivo: afast.estado === "afastado" ? `Afastada com decisão motivada: ${afast.fundamento}. Entra nos totais com R$ 0.` : dm.valorArbitrado !== null ? "Arbitrado com motivação própria. Entra no desembolso." : "A arbitrar, com motivação. Até o arbitramento, a ficha simula os totais com a referência da seção 5.9.",
    diligencia: afast.estado === "afastado" || dm.valorArbitrado !== null ? "" : "Arbitrar pelos critérios do REsp 2.200.069/MT.",
    secao: S.dmc,
  });

  // Limite de viabilidade
  const vtn = caso.conferencia.valorTerra;
  const valorTerraArea = vtn.valor !== null && A !== null ? numero("viab.vtn", "Valor da Terra Nua da área afetada", vtn.valor * A, "R$", "VTN por hectare × área", `${reais(vtn.valor)} × ${num(A, 2)} ha = ${reais(vtn.valor * A)}`, [entP("VTN por hectare", vtn, reais(vtn.valor))], S.viabilidade) : null;
  const cx = caso.viabilidade.caixaDocumentado;
  const caixa = cx.valor !== null ? numero("viab.caixa", "Caixa documentado no período do parcelamento", cx.valor, "R$", "Informado com a prova", reais(cx.valor), [entP("Caixa documentado", cx, reais(cx.valor))], S.viabilidade) : null;
  const candidatos = [valorTerraArea?.valor, caixa?.valor].filter((x): x is number => typeof x === "number");
  const limitePadrao = candidatos.length
    ? numero("viab.padrao", "Limite de viabilidade (referência padrão)", Math.min(...candidatos), "R$", "O menor entre o VTN da área afetada e o caixa documentado", candidatos.map((x) => reais(x)).join(" e ") + ` → ${reais(Math.min(...candidatos))}`, [], S.viabilidade)
    : null;
  const alt = caso.viabilidade.limiteAlterado;
  const alterado = alt !== null && (limitePadrao === null || Math.abs(alt - limitePadrao.valor) > 0.005);
  if (alterado && vazio(caso.viabilidade.justificativa)) L.erro("conferencia", "viab.justificativa", "O limite de viabilidade foi alterado: registre a justificativa. Ela vai para a memória, ao lado do valor original.", S.viabilidade);
  const limite = alterado && alt !== null
    ? numero("viab.limite", "Limite de viabilidade adotado (alterado)", alt, "R$", "Informado, com justificativa", reais(alt), [ent("Justificativa", caso.viabilidade.justificativa || "não registrada")], S.viabilidade, `Referência padrão: ${limitePadrao ? reais(limitePadrao.valor) : "não calculada"}.`)
    : limitePadrao;
  const custoUnit = caso.compensacao.custoPorHa.valor;
  const porCenario: ViabilidadeCenario[] = (cen?.lista ?? []).filter((c) => !c.pendente).map((c) => {
    const desembolso = c.pecunia.valor;
    const excedente = limite ? Math.max(0, desembolso - limite.valor) : 0;
    return {
      cenarioId: c.id,
      titulo: c.titulo,
      desembolso,
      r1: valorTerraArea ? desembolso / valorTerraArea.valor : null,
      excedente,
      hectaresAdicionais: excedente > 0 && custoUnit ? excedente / custoUnit : excedente > 0 ? null : 0,
    };
  });
  if (porCenario.some((p) => p.excedente > 0)) {
    L.info("resultado", "viab.excedente", TEXTO_EXCEDENTE, S.viabilidade);
  }

  const referenciaDmc = referenciaArbitramento(caso, rito.faixaMinima === 3, L);
  const semProv = referenciaDmc ? referenciaArbitramento(caso, rito.faixaMinima === 3, undefined, true) : null;
  const deducoes = conciliarDeducoes(
    L,
    "conferencia",
    "NT 026/2026, seção 7.1 e Quadro 2",
    caso.deducoes ?? [],
    parcelas.map((p) => ({ id: p.id, nome: p.nome, valor: p.valor?.valor ?? null })),
    "NT 026/2026, seção 7.1",
  );
  const pacote = calcularPacote(caso, calculo, { rito, dmcReferencia: referenciaDmc?.valor ?? null, dmcSemProvisorios: semProv?.valor.valor ?? null, L, carbono: carbonoPrevisto(caso), abatidos: deducoes.porParcela });
  const pdm = parcelas.find((x) => x.id === "dano_moral");
  if (pdm && dm.valorArbitrado === null && pacote.dmc.valor) pdm.motivo = "A arbitrar pelo órgão de execução, com motivação pelos critérios do REsp 2.200.069/MT.";

  return {
    problemas: L.lista,
    rito,
    atribuicao,
    posterior2008,
    parcelas,
    hectaresFazer,
    viabilidade: { valorTerraArea, caixa, limitePadrao, limite, alterado, justificativa: caso.viabilidade.justificativa, custoUnitario: custoUnit, porCenario },
    referenciaDmc,
    deducoes,
    pacote,
  };
}

export { hectares };

/** Respostas do botão "Responder pelo padrão da faixa 1" (versão 1.5.4): oito "não" e "sim" no potencial de regeneração. */
export const PADRAO_FAIXA1_EM_BLOCO: { campo: "veredaAreaUmida" | "ucProtecaoIntegral" | "ucUsoSustentavel" | "reincidencia" | "fraudeDocumental" | "quebraEmbargo" | "lavouraSemRegenerantes" | "imovelAcima1000ha" | "maisDeUmaComarca" | "fogoAssociado" | "potencialRegeneracao"; resposta: "sim" | "nao" }[] = [
  { campo: "veredaAreaUmida", resposta: "nao" },
  { campo: "reincidencia", resposta: "nao" },
  { campo: "ucProtecaoIntegral", resposta: "nao" },
  { campo: "ucUsoSustentavel", resposta: "nao" },
  { campo: "fraudeDocumental", resposta: "nao" },
  { campo: "quebraEmbargo", resposta: "nao" },
  { campo: "lavouraSemRegenerantes", resposta: "nao" },
  { campo: "imovelAcima1000ha", resposta: "nao" },
  { campo: "maisDeUmaComarca", resposta: "nao" },
  { campo: "fogoAssociado", resposta: "nao" },
  { campo: "potencialRegeneracao", resposta: "sim" },
];

export const NOME_FONTE_EM_BLOCO: Record<import("./tipos").FonteEmBloco, string> = {
  ficha_remota: "Ficha remota do Radar Ambiental",
  car: "CAR",
  auto_infracao: "Auto de infração",
  declaracao: "Declaração sujeita a conferência",
  laudo: "Laudo",
  vistoria: "Vistoria",
  outra: "Outra",
};

/**
 * Responde em bloco as nove circunstâncias do padrão da faixa 1, com uma fonte e uma evidência copiadas para cada
 * pergunta. Sem fonte ou sem evidência, nada muda. Cada resposta continua editável depois.
 */
export function aplicarRespostasEmBloco(caso: Caso, fonte: import("./tipos").FonteEmBloco | "", evidencia: string): Caso {
  const ev = evidencia.trim();
  if (!fonte || !ev) return caso;
  const c = JSON.parse(JSON.stringify(caso)) as Caso;
  const texto = `${NOME_FONTE_EM_BLOCO[fonte]}: ${ev}`;
  for (const p of PADRAO_FAIXA1_EM_BLOCO) c.rito[p.campo] = { resposta: p.resposta, evidencia: texto };
  c.rito.emBloco = { aplicado: true, fonte, evidencia: ev };
  return c;
}

/** Frase da memória para as respostas em bloco. */
export function textoEmBloco(caso: Caso): string | null {
  const e = caso.rito.emBloco;
  if (!e?.aplicado || !e.fonte) return null;
  return `Circunstâncias respondidas em bloco pelo técnico, com a evidência: ${NOME_FONTE_EM_BLOCO[e.fonte]}: ${e.evidencia}.`;
}

/**
 * Área do evento pela soma das áreas por regime (rito expresso, versão 1.5.4): só quando a área do evento está vazia
 * ou era a soma anterior. Área medida à parte não é trocada. Cada hectare conta uma vez (NT 026/2026, seção 8.7).
 */
export function areaDoEventoPelosRegimes(c: Caso, anterior: Caso): Caso {
  const soma = (x: Caso): number | null => {
    const p = [x.rito.areaAppHa, x.rito.areaReservaLegalHa, x.rito.areaSemAutorizacaoHa];
    return p.some((v) => v !== null) ? Math.round(p.reduce<number>((s, v) => s + (v ?? 0), 0) * 1e6) / 1e6 : null;
  };
  const antes = soma(anterior);
  const agora = soma(c);
  if (agora === null) return c;
  if (c.area.hectares === null || (antes !== null && Math.abs(c.area.hectares - antes) < 1e-9)) {
    c.area.hectares = agora;
    if (!c.area.fonte.trim()) c.area.fonte = c.rito.fonteAreas.trim() || "Soma das áreas por regime de proteção";
  }
  return c;
}
