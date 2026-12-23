/**
 * Orquestrador: lê o caso, aplica as travas e devolve cada número com
 * fórmula, conta, entradas, fonte, data-base e versão da tabela.
 *
 * Não lê relógio, rede nem armazenamento. Mesmo caso, mesmo resultado.
 */
import { LIMITE_DIGITACAO_ANOS } from "./regua";
import { erroDataFutura, entS, pendenciaPtax, pendenciaSeries, numerosAtualizacao, type BasePerdaPassada } from "./atualizacao";
import { valoresPagos, conciliarDeducoes, notaAbatido, Registro as RegistroDeducoes, saldoDaParcela, usaProjetoAprovado, avaliarRestauracaoAtiva, conferirCorrecao, somaTecnicas } from "./apoio";
import { custoEmDinheiro, faltasDoOrcamento, orcamentoFonteVazio } from "./orcamento";
import { ACRESCIMO_DEMAIS_GASES, FATOR_C_PARA_CO2, HORIZONTE_SIMPLES_ANOS, SECOES, TAXA_DESCONTO } from "./constantes";
import { ERRO_RECUPERACAO_DINHEIRO } from "./comum";
import { anosEntre, dataBR, dataValida } from "./datas";
import { carbonoPrevisto, DILIGENCIA_FIXACAO, FONTE_CARBONO_PACOTE, pacoteA5 } from "./desmatamento";
import { casasDoFator, FONTE_LEVADO_AO_ACORDO } from "./pacote";
import { hectares, num, numCurto, porcento, reais, reaisCentavos, reaisUnitario } from "./formato";
import {
  areaExigida,
  creditosPrevistos,
  custoDoProjeto,
  emissaoIncendio,
  emissaoSupressao,
  fatorComDesconto,
  fatorSimples,
  fixadoAlemDaLinhaDeBase,
  comparacaoDeCenarios,
  perdaFutura,
  perdaPassada,
  perdaPassadaPorIntervalos,
  perdaAcumuladaIntervalos,
  intervalosDaQueda,
  precoDoSaldoNoMarco,
  proveitoEconomico,
  revisaoNoMarco,
  saldoDaConta,
  simulacaoDefasagem,
  valorClima,
  valorDosServicos,
  type Intervalo,
} from "./formulas";
import type {
  AreaCarbono,
  DataISO,
  Calculo,
  Caso,
  Cenario,
  CreditoArea,
  Entrada,
  Numero,
  Parametro,
  PassoId,
  Problema,
  RazaoTerra,
  ResultadoCenarios,
  ResultadoClima,
  ResultadoCompensacao,
  ResultadoConferencia,
  ResultadoContaCarbono,
  ResultadoFator,
  ResultadoMarcoCarbono,
  ResultadoPerda,
  ResultadoRevisao,
  Unidade,
} from "./tipos";

export interface Referencias {
  /** Preço mínimo de referência do Protocolo do CNJ (US$/tCO2e), vindo da tabela vigente. */
  precoMinimoUSD?: number | null;
}

export const AVISO_SUBTOTAL = "Subtotal antes de monitoramento e garantia.";

const NOMES_TECNICA: Record<string, string> = {
  conducao: "condução da regeneração natural",
  semeadura: "semeadura direta",
  plantio: "plantio total",
};

export function nomeTecnica(tecnica: string | null): string {
  return tecnica ? (NOMES_TECNICA[tecnica] ?? tecnica) : "técnica não informada";
}

const NOMES_REGIME: Record<string, string> = {
  reserva_legal: "reserva legal",
  app: "área de preservação permanente",
  app_e_reserva_legal: "área de preservação permanente e reserva legal",
  servidao_averbada: "servidão ambiental averbada na matrícula ou instrumento equivalente",
  nenhum: "nenhum (a área pode ser convertida de novo com autorização)",
};

export function nomeRegime(regime: string | null): string {
  return regime ? (NOMES_REGIME[regime] ?? regime) : "regime não informado";
}

function vazio(texto: string | null | undefined): boolean {
  return !texto || texto.trim() === "";
}

function ent(nome: string, valor: string, fonte = "", dataBase: string | null = null, tabela: string | null = null): Entrada {
  return { nome, valor, fonte, dataBase, tabela };
}

function entP(nome: string, p: Parametro, valor: string): Entrada {
  return ent(nome, valor, p.fonte, p.dataBase, p.tabela ? `${p.tabela.id} ${p.tabela.versao}` : null);
}

function numero(
  id: string,
  rotulo: string,
  valor: number,
  unidade: Unidade,
  formula: string,
  conta: string,
  entradas: Entrada[],
  secao: string,
  observacao?: string,
): Numero {
  return observacao === undefined
    ? { id, rotulo, valor, unidade, formula, conta, entradas, secao }
    : { id, rotulo, valor, unidade, formula, conta, entradas, secao, observacao };
}

const SALARIO_MINIMO = /sal[aá]rios?[\s-]+m[ií]nimos?/i;

class Leitor {
  readonly problemas: Problema[] = [];
  constructor(private readonly caso: Caso) {}

  erro(passo: PassoId, codigo: string, mensagem: string, secao?: string): void {
    this.problemas.push(secao ? { nivel: "erro", passo, codigo, mensagem, secao } : { nivel: "erro", passo, codigo, mensagem });
  }
  aviso(passo: PassoId, codigo: string, mensagem: string, secao?: string): void {
    this.problemas.push(secao ? { nivel: "aviso", passo, codigo, mensagem, secao } : { nivel: "aviso", passo, codigo, mensagem });
  }
  info(passo: PassoId, codigo: string, mensagem: string, secao?: string): void {
    this.problemas.push(secao ? { nivel: "info", passo, codigo, mensagem, secao } : { nivel: "info", passo, codigo, mensagem });
  }

  /** Fonte obrigatória no modo completo; no modo de triagem, basta o aviso. */
  fonte(passo: PassoId, codigo: string, nome: string, fonte: string): void {
    if (!vazio(fonte)) return;
    if (this.caso.modo === "completo") {
      this.aviso(passo, `${codigo}.fonte`, `Informe a fonte de: ${nome}. O número sai na memória como "fonte não informada" até que a fonte seja declarada.`);
    } else {
      this.aviso(passo, `${codigo}.fonte`, `Sem fonte declarada para: ${nome}. Indique de onde veio o número antes de usar o resultado.`);
    }
  }

  /**
   * Lê um parâmetro com proveniência.
   * - obrigatório: sem valor, é erro (pendência);
   * - monetário: exige data-base (valores em reais com data-base, nunca em salários mínimos).
   */
  parametro(
    passo: PassoId,
    codigo: string,
    nome: string,
    p: Parametro,
    opcoes: { obrigatorio: boolean; monetario?: boolean; minimo?: number; maximo?: number; permiteZero?: boolean },
  ): number | null {
    if (p.valor === null || !Number.isFinite(p.valor)) {
      if (opcoes.obrigatorio) this.erro(passo, `${codigo}.falta`, `Informe: ${nome}.`);
      return null;
    }
    const minimo = opcoes.minimo ?? 0;
    if (p.valor < minimo || (!opcoes.permiteZero && p.valor === 0)) {
      this.erro(passo, `${codigo}.valor`, `${nome}: o valor precisa ser maior que ${numCurto(minimo)}.`);
      return null;
    }
    if (opcoes.maximo !== undefined && p.valor > opcoes.maximo) {
      this.erro(passo, `${codigo}.valor`, `${nome}: o valor não pode passar de ${numCurto(opcoes.maximo)}.`);
      return null;
    }
    if (!p.tabela) this.fonte(passo, codigo, nome, p.fonte);
    if (opcoes.monetario) {
      if (!dataValida(p.dataBase)) {
        if (p.tabela) {
          this.aviso(
            passo,
            `${codigo}.dataBase`,
            `${nome}: a tabela de triagem não informa a data-base deste valor. Confirme a data-base antes de levar o número a uma minuta.`,
            SECOES.multas,
          );
        } else {
          this.aviso(
            passo,
            `${codigo}.dataBase`,
            `${nome}: informe a data-base. Todo valor em dinheiro é expresso em reais, com data-base; até lá, a memória mostra "data-base não informada".`,
            SECOES.multas,
          );
        }
      }
      if (SALARIO_MINIMO.test(p.fonte)) {
        this.aviso(
          passo,
          `${codigo}.salarioMinimo`,
          `${nome}: a fonte menciona salário mínimo. O valor deve ficar em reais, com data-base e índice de atualização, sem vinculação ao salário mínimo (Constituição, art. 7º, IV).`,
          SECOES.multas,
        );
      }
    }
    return p.valor;
  }

  fracao(passo: PassoId, codigo: string, nome: string, valor: number | null, opcoes: { permiteZero: boolean }): number | null {
    if (valor === null || !Number.isFinite(valor)) {
      this.erro(passo, `${codigo}.falta`, `Informe: ${nome}.`);
      return null;
    }
    if (valor < 0 || valor > 1 || (!opcoes.permiteZero && valor === 0)) {
      this.erro(passo, `${codigo}.valor`, `${nome}: use um número entre ${opcoes.permiteZero ? "0%" : "mais de 0%"} e 100%.`);
      return null;
    }
    return valor;
  }
}

function condicoesDoCredito(
  area: AreaCarbono,
  tipo: "projeto" | "area_recuperada",
  caso: Caso,
  pacote = false,
): { atendidas: boolean; motivos: string[] } {
  const motivos: string[] = [];
  // Faixa 1: proteção permanente e declaração são obrigações do termo do pacote (NT 026/2026, seção 5.1). Só o campo em
  // branco segue o pacote; "nenhum" informado pelo técnico continua sem crédito.
  const doPacote = pacote && area.regimeProtecao === null;
  if (!area.declaracaoNaoComercializacao && !doPacote) {
    motivos.push(
      `${tipo === "projeto" ? "Projeto de compensação" : "Área recuperada"}: falta a declaração de que as toneladas não serão vendidas como crédito de carbono nem usadas em outro compromisso. Sem ela, nenhum crédito é aceito.`,
    );
  }
  if (tipo === "projeto") {
    if (caso.compensacao.forma === "dinheiro") {
      motivos.push(
        "A compensação foi convertida em dinheiro: não há projeto executado pelo responsável e, por isso, não há toneladas de projeto a aceitar na conta de carbono.",
      );
    }
    if (caso.compensacao.permanencia !== "permanente") {
      motivos.push("O projeto é garantido por apenas 30 anos. O crédito do projeto exige permanência.");
    }
    if ((area.regimeProtecao === null && !doPacote) || area.regimeProtecao === "nenhum") {
      motivos.push("O projeto não tem instrumento de proteção permanente indicado (servidão ambiental averbada ou equivalente).");
    }
  } else {
    if ((area.regimeProtecao === null && !doPacote) || area.regimeProtecao === "nenhum") {
      motivos.push(
        "A área recuperada não está sob proteção permanente (reserva legal, área de preservação permanente ou servidão averbada). Sem ela, o crédito vale zero: credita-se apenas o projeto.",
      );
    }
    const fora = caso.rito?.areaSemAutorizacaoHa ?? null;
    if ((area.regimeProtecao === "app" || area.regimeProtecao === "reserva_legal" || area.regimeProtecao === "app_e_reserva_legal") && fora !== null && fora > 0) {
      motivos.push(
        `Parte da área recuperada (${hectares(fora)}) fica fora da área de preservação permanente e da reserva legal: essa parte só gera crédito com servidão ambiental averbada ou instrumento equivalente. Confira o regime de cada parte antes de creditar.`,
      );
    }
    if (caso.evento === "incendio" && !caso.contaCarbono.medidasPrevencaoManejo) {
      motivos.push(
        "No incêndio, a rebrota só é creditada se o termo trouxer medidas de prevenção e manejo (aceiros, controle de material combustível, monitoramento), porque a rebrota espontânea ocorreria sem o acordo.",
      );
    }
  }
  return { atendidas: motivos.length === 0, motivos };
}

/** "1 ano" ou "2,02 anos". */
const anosEscritos = (n: number): string => `${numCurto(n, 2)} ${Math.abs(n - 1) < 0.005 ? "ano" : "anos"}`;

/** Conferência do pacote quando falta a prova do início da recuperação no isolamento (versão 1.5.6). */
export const TEXTO_CONFERENCIA_PACOTE_ACORDO =
  "O pacote da faixa 1 usa o fator do Quadro A5 para a linha do tempo até o acordo, porque o início da recuperação no isolamento não está comprovado, e a coluna pactuada (NT 026/2026, seções 5.1, 5.3 e 8.2); a conta abaixo mostra de onde vem o fator.";
/** Frase da conferência do pacote na memória (versão 1.5.5). */
export const TEXTO_CONFERENCIA_PACOTE =
  "O pacote da faixa 1 usa o fator do Quadro A5 para a linha do isolamento comprovado e a coluna pactuada (NT 026/2026, seções 5.1 e 8.2); a conta abaixo mostra de onde vem o fator.";

/** Só para apontar erro de digitação: acima disso, a conta ano a ano travaria a página. Sem sentido técnico de prazo. */

export function calcularCaso(caso: Caso, referencias: Referencias = {}): Calculo {
  const L = new Leitor(caso);
  const completo = caso.modo === "completo";

  // ------------------------------------------------------------------ Passo 1: onde e quanto
  if (vazio(caso.identificacao.procedimento)) {
    L.aviso("onde", "id.procedimento", "Informe o número do procedimento. Ele identifica o caso nos documentos.");
  }
  if (vazio(caso.identificacao.poligono)) {
    L.aviso("onde", "id.poligono", "Informe o código do polígono. O caso se identifica por procedimento e polígono, sem dado pessoal.");
  }
  let A: number | null = null;
  if (caso.area.hectares === null || !Number.isFinite(caso.area.hectares)) {
    L.erro("onde", "area.falta", "Informe a área atingida, em hectares.");
  } else if (caso.area.hectares <= 0) {
    L.erro("onde", "area.valor", "A área precisa ser maior que zero.");
  } else {
    A = caso.area.hectares;
    L.fonte("onde", "area", "área atingida", caso.area.fonte);
  }
  if (vazio(caso.fitofisionomia.descricao) && !caso.fitofisionomia.id) {
    L.aviso("onde", "fito.falta", "Diga que vegetação havia na área (fitofisionomia).");
  }

  if (!completo) {
    if (caso.evento === "incendio") {
      L.aviso(
        "onde",
        "triagem.incendio",
        "A nota destina o protocolo completo aos incêndios. O modo de triagem serve aqui só como primeira aproximação: antes de levar o número a uma minuta, refaça a conta no modo completo, com o parecer.",
        "Seções 1 e 5.1",
      );
    }
    if (caso.fitofisionomia.id === "mata_ciliar_galeria") {
      L.aviso(
        "onde",
        "triagem.areaProtegida",
        "Mata ciliar e de galeria costuma estar em área de preservação permanente. A nota limita a triagem aos danos de pequena extensão fora de áreas úmidas e de preservação permanente: confira e, sendo o caso, use o modo completo.",
        "Seção 5.1",
      );
    }
  }

  // ------------------------------------------------------------------ Passo 2: desde quando
  let td: number | null = null;
  const { t0, t1 } = caso.marcos;
  if (!dataValida(t0)) L.erro("quando", "t0.falta", "Informe a data do evento (tE).");
  { const f = erroDataFutura(caso.atualizacao, t0, "A data do evento"); if (f) L.erro("quando", "t0.futura", f); }
  if (!dataValida(t1)) {
    L.erro("quando", "t1.falta", `Informe a data do ${caso.marcos.tipoT1 === "acordo" ? "acordo" : "ajuizamento"} (tA).`);
  }
  if (dataValida(t0) && dataValida(t1)) {
    const anos = anosEntre(t0, t1);
    if (anos === null || anos < 0) {
      L.erro("quando", "t1.antes", "A data do acordo ou do ajuizamento não pode ser anterior à data do evento.");
    } else {
      td = anos;
      L.fonte("quando", "t0", "data do evento", caso.marcos.fonteT0);
      if (completo) L.fonte("quando", "t1", "data do acordo ou do ajuizamento", caso.marcos.fonteT1);
    }
  }

  // ------------------------------------------------------------------ Passo 3: quanto se perdeu
  const d = L.fracao("perda", "d", "quanto dos serviços da vegetação foi perdido (déficit inicial)", caso.perda.deficitInicial, {
    permiteZero: true,
  });
  if (d === 0) {
    L.info(
      "perda",
      "d.zero",
      "Com déficit inicial de 0%, não há perda de serviços a compensar: os hectares-ano e a área de projeto ficam em zero. As demais parcelas (clima, proveito, dano moral) seguem as próprias contas.",
      SECOES.perda,
    );
  }
  let r = L.fracao("perda", "r", "o que não volta depois da recuperação (déficit residual)", caso.perda.deficitResidual, {
    permiteZero: true,
  });
  let tR: number | null = null;
  if (caso.perda.prazoRecuperacaoAnos === null || !Number.isFinite(caso.perda.prazoRecuperacaoAnos)) {
    L.erro("perda", "tR.falta", "Informe o prazo de recuperação, em anos, contado do acordo ou do ajuizamento.");
  } else if (caso.perda.prazoRecuperacaoAnos < 0) {
    L.erro("perda", "tR.valor", "O prazo de recuperação não pode ser negativo.");
  } else if (caso.perda.prazoRecuperacaoAnos > LIMITE_DIGITACAO_ANOS) {
    L.erro("perda", "tR.digitacao", "Confira o prazo de recuperação: o número passa de 1.000 anos e parece erro de digitação.");
  } else {
    tR = caso.perda.prazoRecuperacaoAnos;
  }
  // D: espera entre tA e o início efetivo da recuperação (seção 5.3). Em branco vale zero.
  let espera = 0;
  const esperaLancada: unknown = caso.perda.esperaAnos;
  if (typeof esperaLancada === "number") {
    if (!Number.isFinite(esperaLancada) || esperaLancada < 0) L.erro("perda", "espera.valor", "O tempo de espera até o início da recuperação não pode ser negativo.");
    else if (esperaLancada > LIMITE_DIGITACAO_ANOS) L.erro("perda", "espera.digitacao", "Confira o tempo de espera: o número passa de 1.000 anos e parece erro de digitação.");
    else espera = esperaLancada;
  }
  if (caso.evento === "supressao" && tR === 0 && d !== null && r !== null && d > r) {
    L.erro("perda", "tR.zero", "Prazo de recuperação de zero ano com perda a recuperar (déficit inicial maior que o residual). Informe prazo maior que zero ou corrija os déficits.", SECOES.perda);
  }
  if (d !== null && r !== null && r > d) {
    L.erro("perda", "r.maior", "O déficit residual não pode ser maior que o déficit inicial.");
    r = null;
  }
  if (d !== null || r !== null || tR !== null) {
    L.fonte("perda", "perda", "déficit inicial, déficit residual e prazo de recuperação (parecer técnico)", caso.perda.fonte);
  }
  if (caso.perda.residualIncluiCarbono) {
    L.erro(
      "perda",
      "trava.residualCarbono",
      "O déficit residual lançado inclui carbono. Como a emissão integral do evento é cobrada na parcela climática, o carbono fica fora do dano residual. Refaça o déficit residual sem o carbono e desmarque esta opção.",
      SECOES.naoDuplicidade,
    );
  }
  let intervalos: Intervalo[] | null = null;
  if (caso.perda.intervalosPassados.length > 0) {
    const lidos: Intervalo[] = [];
    let ok = true;
    caso.perda.intervalosPassados.forEach((i, idx) => {
      if (i.anos === null || i.anos <= 0 || i.deficitMedio === null || i.deficitMedio < 0 || i.deficitMedio > 1) {
        L.erro("perda", `intervalo.${idx}`, `Intervalo ${idx + 1} da perda passada: informe a duração em anos (maior que zero) e o déficit médio, de 0% a 100%.`);
        ok = false;
      } else {
        lidos.push({ anos: i.anos, deficitMedio: i.deficitMedio });
        L.fonte("perda", `intervalo.${idx}`, `intervalo ${idx + 1} da perda passada`, i.fonte);
      }
    });
    if (ok && td !== null) {
      const soma = lidos.reduce((s, i) => s + i.anos, 0);
      if (soma > td + 1e-6) {
        L.erro(
          "perda",
          "intervalo.soma",
          `Os intervalos da perda passada somam ${numCurto(soma, 2)} anos, mais que os ${numCurto(td, 2)} anos entre o evento e o acordo.`,
        );
        ok = false;
      } else if (soma < td - 1e-6) {
        L.aviso(
          "perda",
          "intervalo.resto",
          `Os intervalos somam ${numCurto(soma, 2)} anos. Os ${numCurto(td - soma, 2)} anos restantes até o acordo foram contados sem perda (déficit zero).`,
        );
      }
    }
    if (ok) intervalos = lidos;
  }

  // Recuperação iniciada e comprovada antes da assinatura (NT 026/2026, seções 4 e 8.1, i): a recuperação
  // conta-se dessa data e a perda do intervalo segue a trajetória observada.
  const ia = caso.perda.inicioAntecipado ?? { data: null, deficitNoAcordo: null, prova: "" };
  let antecipado: { s: number; dAc: number } | null = null;
  if (ia.data !== null || ia.deficitNoAcordo !== null || !vazio(ia.prova)) {
    let ok = true;
    let s: number | null = null;
    if (!dataValida(ia.data)) {
      L.erro("perda", "antecipado.data", "Informe a data comprovada do isolamento e do início da recuperação.", "Seção 4");
      ok = false;
    } else if (dataValida(t0) && td !== null) {
      s = anosEntre(t0, ia.data);
      if (s === null || s < 0 || s > td) {
        L.erro("perda", "antecipado.intervalo", "A data do início antecipado precisa ficar entre o evento (tE) e o acordo (tA).", "Seção 4");
        ok = false;
      }
    }
    const dAc = ia.deficitNoAcordo;
    if (dAc === null || !Number.isFinite(dAc) || dAc < 0 || dAc > 1) {
      L.erro("perda", "antecipado.deficit", "Informe o déficit observado na data do acordo, de 0% a 100% (trajetória observada).", "Seção 4");
      ok = false;
    } else if (d !== null && dAc > d) {
      L.erro("perda", "antecipado.maior", "O déficit observado no acordo não pode ser maior que o déficit inicial.", "Seção 4");
      ok = false;
    } else if (r !== null && dAc < r) {
      L.erro("perda", "antecipado.menor", "O déficit observado no acordo não pode ser menor que o déficit residual.", "Seção 4");
      ok = false;
    }
    if (vazio(ia.prova)) {
      L.erro("perda", "antecipado.prova", "O início antecipado só conta se comprovado: informe o documento (vistoria, relatório técnico, imagem datada).", "Seção 4");
      ok = false;
    }
    if (espera > 0) {
      L.erro("perda", "antecipado.espera", "Com a recuperação já iniciada antes do acordo, não há espera depois dele: zere a espera.", "Seção 4");
      ok = false;
    }
    if (ok && s !== null && tR !== null && td !== null && tR - (td - s) < 0) {
      L.erro("perda", "antecipado.prazo", "O prazo da recuperação, contado do início comprovado, termina antes do acordo: confira o prazo.", "Seção 4");
      ok = false;
    }
    if (ok && s !== null && dAc !== null) {
      antecipado = { s, dAc };
      L.info("perda", "antecipado.ok", `Recuperação contada do início comprovado (${dataBR(ia.data)}): o prazo de recuperação conta-se dessa data, e a perda até o acordo segue a trajetória observada (de ${porcento(d ?? 0)} a ${porcento(dAc)}).`, "Seção 4");
    }
  }

  // Faixa 1 (e faixa 2 pré-precificada): o isolamento comprovado do pacote marca o início da recuperação na memória
  // inteira (NT 026/2026, seção 5.3, e seção 8.2). Sem vistoria no acordo, o déficit do intervalo segue a trajetória
  // pactuada do Quadro A5, de d a r no prazo da recuperação pactuada (versão 1.5.5).
  const pa5 = caso.evento === "supressao" ? pacoteA5(caso) : null;
  let isolamentoDoPacote = false;
  if (!antecipado && ia.data === null && ia.deficitNoAcordo === null && vazio(ia.prova) && pa5?.tabelado && pa5.anosAteIsolamento !== null && td !== null && d !== null && r !== null && tR !== null && tR > 0 && espera === 0 && caso.perda.intervalosPassados.length === 0) {
    const s = pa5.anosAteIsolamento;
    if (s < td - 1e-9) {
      const decorrido = Math.min(td - s, tR);
      antecipado = { s, dAc: d - ((d - r) * decorrido) / tR };
      isolamentoDoPacote = true;
      L.info(
        "perda",
        "isolamento.pacote",
        `Recuperação contada do isolamento comprovado (${dataBR(pa5.dataIsolamento)}): a perda vai com déficit de ${porcento(d)} até o isolamento e segue a trajetória observada daí em diante. Sem medição do déficit na data do acordo, vale a premissa do Quadro A5, de queda até o déficit residual em ${numCurto(tR, 2)} anos, conferida no marco de cobertura.`,
        "NT 026/2026, seção 5.3",
      );
    }
  }

  // Autorização válida posterior (NT 026/2026, seção 5.2): na parte coberta, a perda passada vai até a
  // autorização e a futura deixa de correr.
  const au = caso.autorizacaoPosterior ?? { data: null, areaCobertaHa: null, conferida: { resposta: "nao_apurado", evidencia: "" }, documento: "" };
  let aut: { Ac: number; ta: number } | null = null;
  if (au.data !== null || au.areaCobertaHa !== null) {
    let ok = true;
    let ta: number | null = null;
    if (!dataValida(au.data)) {
      L.erro("perda", "autorizacao.data", "Informe a data da autorização válida posterior.", "Seção 5.2");
      ok = false;
    } else if (dataValida(t0) && td !== null) {
      ta = anosEntre(t0, au.data);
      if (ta === null || ta < 0) {
        L.erro("perda", "autorizacao.antes", "A autorização posterior não pode ser anterior ao evento.", "Seção 5.2");
        ok = false;
      } else if (ta > td) {
        L.erro("perda", "autorizacao.depois", "Autorização posterior ao acordo: a perda futura da parte coberta se revê no marco de verificação, não aqui.", "Seção 5.2");
        ok = false;
      }
    }
    const Ac = au.areaCobertaHa;
    if (Ac === null || !Number.isFinite(Ac) || Ac <= 0) {
      L.erro("perda", "autorizacao.area", "Informe a área que a autorização cobre, em hectares.", "Seção 5.2");
      ok = false;
    } else if (A !== null && Ac > A + 1e-9) {
      L.erro("perda", "autorizacao.maior", "A área coberta pela autorização não pode ser maior que a área atingida.", "Seção 5.2");
      ok = false;
    }
    if (au.conferida.resposta !== "sim") {
      L.erro("perda", "autorizacao.conferida", "A autorização só produz efeito conferidos o polígono, a conversão autorizada, as condições impostas e as compensações efetivamente cumpridas (NT 026/2026, seção 5.2).", "Seção 5.2");
      ok = false;
    }
    if (vazio(au.documento)) {
      L.erro("perda", "autorizacao.documento", "Informe o documento da autorização (número, órgão e data).", "Seção 5.2");
      ok = false;
    }
    if (caso.perda.intervalosPassados.length > 0 || antecipado) {
      L.erro("perda", "autorizacao.combinacao", "A autorização posterior não se combina, nesta calculadora, com intervalos da perda passada nem com o início antecipado: separe as áreas em casos distintos.", "Seção 5.2");
      ok = false;
    }
    if (ok && Ac !== null && ta !== null) {
      aut = { Ac, ta };
      L.aviso("proveito", "autorizacao.proveito", "Com autorização posterior, o proveito abrange os custos evitados do licenciamento e o ganho do período de antecipação (NT 026/2026, seção 5.2): informe-os no proveito, com prova.", "Seção 5.2");
    }
  }
  const Ar = A !== null ? A - (aut?.Ac ?? 0) : null;
  const intervalosEf: Intervalo[] | null = intervalos
    ? intervalos
    : antecipado && td !== null && d !== null
      ? isolamentoDoPacote && r !== null && tR !== null && td - antecipado.s > tR
        ? [
            ...(antecipado.s > 1e-9 ? [{ anos: antecipado.s, deficitMedio: d }] : []),
            ...intervalosDaQueda(antecipado.s, antecipado.s + tR, d, r),
            { anos: td - antecipado.s - tR, deficitMedio: r },
          ]
        : [
            ...(antecipado.s > 1e-9 ? [{ anos: antecipado.s, deficitMedio: d }] : []),
            // 1.5.18: a queda do isolamento ao acordo vai ano a ano, para a perda chegar exata à data do acordo.
            ...intervalosDaQueda(antecipado.s, td, d, antecipado.dAc),
          ]
      : null;
  const dFut = antecipado ? antecipado.dAc : d;
  const tRFut = antecipado && tR !== null && td !== null ? Math.max(0, tR - (td - antecipado.s)) : tR;

  let perda: ResultadoPerda | null = null;
  // 1.5.9: perda passada para os juros por parcela anual da compensação paga em dinheiro (NT 026/2026, seção 5.5).
  let basePassada: BasePerdaPassada | null = null;
  if (A !== null && d !== null && r !== null && tR !== null && td !== null && (caso.perda.intervalosPassados.length === 0 || intervalos)) {
    const entArea = ent("Área (A)", hectares(A), caso.area.fonte);
    const entD = ent("Déficit inicial (d)", porcento(d), caso.perda.fonte);
    const entR = ent("Déficit residual (r)", porcento(r), caso.perda.fonte);
    const entTd = ent(
      "Tempo entre o evento e o acordo (tA − tE)",
      `${numCurto(td, 2)} anos`,
      `de ${dataBR(t0)} (${caso.marcos.fonteT0 || "fonte não informada"}) a ${dataBR(t1)}`,
    );
    const entTR = ent("Duração da recuperação (Tr)", `${numCurto(tR, 2)} anos`, caso.perda.fonte);
    const entEspera = ent("Espera até o início da recuperação (D)", `${numCurto(espera, 2)} anos`, caso.perda.fonte);
    const nTd = numero("td", "Tempo entre o evento e o acordo", td, "anos", "tA − tE", `${dataBR(t1)} − ${dataBR(t0)}`, [entTd], "Seção 4");
    const AR = Ar as number;
    const vPassadaResto = intervalosEf ? perdaPassadaPorIntervalos(AR, intervalosEf) : perdaPassada(AR, d, td);
    const vPassadaCoberta = aut ? perdaPassada(aut.Ac, d, aut.ta) : 0;
    const vPassada = vPassadaResto + vPassadaCoberta;
    const passada = aut
      ? numero(
          "perda.passada",
          "Perda interina passada",
          vPassada,
          "ha-ano",
          "(A − Ac) × d × (tA − tE) + Ac × d × (tAut − tE)",
          `${numCurto(AR)} × ${numCurto(d)} × ${numCurto(td, 2)} + ${numCurto(aut.Ac)} × ${numCurto(d)} × ${numCurto(aut.ta, 2)}`,
          [entArea, entD, entTd, ent("Área coberta pela autorização (Ac)", hectares(aut.Ac), au.documento), ent("Tempo do evento à autorização (tAut − tE)", `${numCurto(aut.ta, 2)} anos`, au.documento)],
          SECOES.perda,
          "Na parte coberta pela autorização válida posterior, a perda passada conta-se até a autorização (NT 026/2026, seção 5.2).",
        )
      : antecipado && !intervalos && intervalosEf
      ? numero(
          "perda.passada",
          "Perda interina passada",
          vPassada,
          "ha-ano",
          "A × d × (tI − tE) + A × (d + dObs)/2 × (tA − tI)",
          `${numCurto(AR)} × ${numCurto(d)} × ${numCurto(antecipado.s, 2)} + ${numCurto(AR)} × (${numCurto(d)} + ${numCurto(antecipado.dAc)})/2 × ${numCurto(td - antecipado.s, 2)}`,
          isolamentoDoPacote
            ? [entArea, entD, entTd, ent("Isolamento comprovado (tI)", dataBR(pa5?.dataIsolamento ?? null), caso.pacote?.isolamento.prova ?? ""), ent("Déficit no acordo pela premissa do Quadro A5, conferida no marco de cobertura (dObs)", porcento(antecipado.dAc), `de ${porcento(d)} a ${porcento(r)} em ${numCurto(tR, 2)} anos, contados do isolamento (NT 026/2026, Quadro A5)`)]
            : [entArea, entD, entTd, ent("Início comprovado da recuperação (tI)", dataBR(ia.data), ia.prova), ent("Déficit observado no acordo (dObs)", porcento(antecipado.dAc), ia.prova)],
          SECOES.perda,
          isolamentoDoPacote
            ? "Isolamento comprovado antes do acordo: a recuperação conta-se dessa data e a perda do intervalo segue a trajetória (NT 026/2026, seção 5.3)."
            : "Recuperação iniciada e comprovada antes do acordo: a perda do intervalo segue a trajetória observada (NT 026/2026, seção 4).",
        )
      : intervalos
      ? numero(
          "perda.passada",
          "Perda interina passada",
          vPassada,
          "ha-ano",
          "A × soma de (déficit médio × duração) de cada intervalo",
          `${numCurto(A)} × (${intervalos.map((i) => `${numCurto(i.deficitMedio)} × ${numCurto(i.anos, 2)}`).join(" + ")})`,
          [entArea, ...caso.perda.intervalosPassados.map((i, idx) => ent(`Intervalo ${idx + 1}`, `${porcento(i.deficitMedio ?? 0)} por ${numCurto(i.anos ?? 0, 2)} anos`, i.fonte))],
          SECOES.perda,
          "Perda calculada pela soma dos intervalos observados ou reconstruídos, do evento até o acordo.",
        )
      : numero(
          "perda.passada",
          "Perda interina passada",
          vPassada,
          "ha-ano",
          "A × d × (tA − tE)",
          `${numCurto(A)} × ${numCurto(d)} × ${numCurto(td, 2)}`,
          [entArea, entD, entTd],
          SECOES.perda,
          "Definitiva, ressalvada a correção de erro material de área, data ou unidade: subsiste à promessa de recuperar e a revisão nos marcos não a alcança.",
        );
    const vFutura = perdaFutura(AR, dFut as number, r, tRFut as number, espera);
    {
      const dd = d;
      const tdd = td;
      const ints = intervalosEf;
      basePassada = {
        P: vPassada,
        PI: vPassada + vFutura,
        R: AR * r,
        ta: tdd,
        cum: (tau: number) => (ints ? AR * perdaAcumuladaIntervalos(ints, tau) : AR * dd * Math.max(0, Math.min(tau, tdd))) + (aut ? aut.Ac * dd * Math.max(0, Math.min(tau, aut.ta)) : 0),
      };
    }
    const futura = numero(
      "perda.futura",
      "Perda interina futura (estimada)",
      vFutura,
      "ha-ano",
      antecipado
        ? "A × (dObs + r)/2 × [Tr − (tA − tI)]: o restante da trajetória, contada do início da recuperação"
        : espera > 0 ? "A × [d × D + (d − r) × Tr/2 + r × Tr]" : "A × (d + r)/2 × Tr, que é a fórmula da nota com espera zero: A × [d × D + (d − r) × Tr/2 + r × Tr]",
      antecipado && td !== null
        ? `${numCurto(AR)} × (${numCurto(dFut as number, 3)} + ${numCurto(r)})/2 × (${numCurto(tR, 2)} − ${numCurto(td - antecipado.s, 2)})`
        : espera > 0
        ? `${numCurto(A)} × [${numCurto(d)} × ${numCurto(espera, 2)} + ${numCurto(d - r)} × ${numCurto(tR, 2)}/2 + ${numCurto(r)} × ${numCurto(tR, 2)}]`
        : `${numCurto(A)} × (${numCurto(d)} + ${numCurto(r)})/2 × ${numCurto(tR, 2)}`,
      espera > 0 ? [entArea, entD, entR, entEspera, entTR] : [entArea, entD, entR, entTR],
      SECOES.perda,
      antecipado
        ? "Estimativa pela trajetória pactuada, contada do início da recuperação; sujeita a revisão nos marcos de verificação."
        : "Estimativa pela trajetória pactuada ou de referência; sujeita a revisão nos marcos de verificação.",
    );
    const total = numero(
      "perda.total",
      "Perda interina passada e futura",
      vPassada + vFutura,
      "ha-ano",
      "perda passada + perda futura",
      `${num(vPassada, 1)} + ${num(vFutura, 1)}`,
      [],
      SECOES.perda,
    );
    const residualHaEquivalente = numero(
      "perda.residual",
      "Dano residual (hectare equivalente de déficit)",
      AR * r,
      "ha",
      aut ? "(A − Ac) × r" : "A × r",
      `${numCurto(AR)} × ${numCurto(r)}`,
      [entArea, entR],
      SECOES.residual,
      "Mede a perda permanente, contada a partir do fim da recuperação, e difere da área do projeto.",
    );
    // Cenário de recuperação de referência (seção 5.2 e Quadro 4): só informa.
    let referencia: Numero | null = null;
    let diferencaReferencia: Numero | null = null;
    const ref = caso.perda.referencia as Caso["perda"]["referencia"] | undefined;
    if (ref && (ref.esperaAnos !== null || ref.duracaoAnos !== null)) {
      const dRef = ref.esperaAnos ?? 0;
      const tRef = ref.duracaoAnos;
      if (tRef === null || !Number.isFinite(tRef) || tRef < 0 || !Number.isFinite(dRef) || dRef < 0) {
        L.aviso("perda", "referencia.campos", "Cenário de referência: informe a espera e a duração da recuperação, em anos, para calcular a linha informativa.", "Seção 5.2");
      } else {
        L.fonte("perda", "referencia", "cenário de recuperação de referência", ref.fonte);
        const vRef = perdaFutura(A, d, r, tRef, dRef);
        referencia = numero(
          "perda.referencia",
          "Perda futura no cenário de referência (informativa)",
          vRef,
          "ha-ano",
          "A × [d × D + (d − r) × Tr/2 + r × Tr], com a espera e a duração do cenário de referência",
          `${numCurto(A)} × [${numCurto(d)} × ${numCurto(dRef, 2)} + ${numCurto(d - r)} × ${numCurto(tRef, 2)}/2 + ${numCurto(r)} × ${numCurto(tRef, 2)}]`,
          [entArea, entD, entR, ent("Espera no cenário de referência", `${numCurto(dRef, 2)} anos`, ref.fonte), ent("Duração da recuperação no cenário de referência", `${numCurto(tRef, 2)} anos`, ref.fonte)],
          "Seções 5.2 e 9.1 (Quadro 4)",
          "Só informa. Não gera cobrança nem abatimento: a perda futura já foi estimada pela trajetória pactuada.",
        );
        const comp = comparacaoDeCenarios({ areaHa: A, deficitResidual: r, futuraPactuada: vFutura, fimPactuada: espera + tR, futuraReferencia: vRef, fimReferencia: dRef + tRef });
        diferencaReferencia = numero(
          "perda.diferencaReferencia",
          "Diferença entre o cenário de referência e a trajetória pactuada, em horizonte comum (informativa)",
          comp.diferenca,
          "ha-ano",
          "cenário de referência − trajetória pactuada, depois de estender com o déficit residual a curva que termina antes",
          `${num(comp.referenciaEstendida, 1)} − ${num(comp.pactuadaEstendida, 1)}`,
          [],
          "Seção 9.1",
          "Mostra o efeito da antecipação. Serve só para comparar cenários e não gera cobrança nem abatimento.",
        );
      }
    }
    const dataInicio = isolamentoDoPacote ? pa5?.dataIsolamento ?? null : ia.data;
    perda = {
      td: nTd,
      passada,
      futura,
      total,
      residualHaEquivalente,
      referencia,
      diferencaReferencia,
      ...(antecipado && dataInicio ? { inicio: { data: dataInicio as DataISO, anosAteInicio: antecipado.s, deficitNoAcordo: antecipado.dAc, origem: isolamentoDoPacote ? ("isolamento" as const) : ("informado" as const) } } : {}),
    };
  }

  // ------------------------------------------------------------------ Passo 4: como recuperar
  if (!caso.recuperacao.tecnica) L.erro("recuperar", "tecnica.falta", "Escolha a técnica de recuperação indicada pelo diagnóstico.");
  if (caso.recuperacao.emDinheiro) L.erro("recuperar", "recuperacao.dinheiro", ERRO_RECUPERACAO_DINHEIRO);
  if (caso.recuperacao.inviavelLaudo?.marcado)
    L.aviso(
      "recuperar",
      "recuperacao.inviavel",
      `Hipótese registrada: recuperação no local inviável, demonstrada em laudo (${caso.recuperacao.inviavelLaudo.laudo || "laudo não identificado"}). A substituição pecuniária é excepcional e depende de decisão motivada do órgão de execução. A calculadora não calcula valor substitutivo, e o caso sai da faixa 1.`,
      "NT 026/2026, seção 5.4",
    );
  const proj = caso.recuperacao.projetoAprovado;
  const comProjeto = usaProjetoAprovado(proj);
  if (proj?.existe === "sim" && !comProjeto) L.erro("recuperar", "projeto.orcamento", "Há projeto de recuperação aprovado: informe o orçamento total do projeto, com a fonte (NT 026/2026, seção 2).");
  if (comProjeto && (!proj.processo.trim() || !proj.orgao.trim())) L.aviso("recuperar", "projeto.identificacao", "Informe o número do processo e o órgão que aprovou o projeto de recuperação.");
  if (comProjeto) L.parametro("recuperar", "projeto.orcamento", "orçamento do projeto de recuperação aprovado", proj.orcamento, { obrigatorio: true, monetario: true, permiteZero: true });
  const custoRec = L.parametro("recuperar", "custoRec", "custo de recuperação por hectare", caso.recuperacao.custoPorHa, {
    obrigatorio: !comProjeto,
    monetario: true,
    permiteZero: true,
  });

  // ------------------------------------------------------------------ Passo 5: compensação
  const comp = caso.compensacao;
  const g = L.fracao("compensacao", "g", "ganho do projeto de compensação (g)", comp.ganho, { permiteZero: false });
  let tp: number | null = null;
  if (comp.prazoAnos === null || !Number.isFinite(comp.prazoAnos)) {
    L.erro("compensacao", "tp.falta", "Informe em quantos anos o projeto de compensação atinge o ganho previsto (tp).");
  } else if (comp.prazoAnos < 0) {
    L.erro("compensacao", "tp.valor", "O prazo do projeto não pode ser negativo.");
  } else if (comp.prazoAnos > LIMITE_DIGITACAO_ANOS) {
    L.erro("compensacao", "tp.digitacao", "Confira o prazo do projeto de compensação: o número passa de 1.000 anos e parece erro de digitação.");
  } else {
    tp = comp.prazoAnos;
  }
  if (g !== null || tp !== null) L.fonte("compensacao", "projeto", "ganho e prazo do projeto de compensação", comp.fonte);
  if (!comp.tecnica) {
    L.erro(
      "compensacao",
      "tecnicaComp.falta",
      completo
        ? "Escolha a técnica do projeto de compensação."
        : "Escolha a técnica do projeto de compensação. Na triagem, o custo por hectare vem da tabela de referência assim que a técnica é escolhida.",
    );
  }
  for (const [nome, partes] of [["recuperação", caso.recuperacao.tecnicas], ["compensação", caso.compensacao.tecnicas]] as const) {
    if ((partes ?? []).length >= 2) {
      const soma = somaTecnicas(partes);
      if (partes.some((x) => x.fracao === null) || Math.abs(soma - 1) > 1e-6) L.erro(nome === "recuperação" ? "recuperar" : "compensacao", `tecnicas.${nome}`, `Técnicas combinadas na ${nome}: as técnicas marcadas somam ${num(soma * 100, 1)}% da área; a soma precisa dar 100%.`, "NT 026/2026, seção 5.4");
    }
  }
  conferirCorrecao(L, "recuperar", "Seção 5.4", caso.correcaoCustos);
  const custoComp = L.parametro("compensacao", "custoComp", "custo do projeto de compensação por hectare", comp.custoPorHa, {
    // Na triagem, sem técnica escolhida, o custo ainda não pôde vir da tabela: a pendência é a técnica.
    obrigatorio: completo || Boolean(comp.tecnica),
    monetario: true,
  });
  // Fonte do orçamento (NT 026/2026, seção 5.4): projeto aprovado, orçamento local com ART, referência regional ou Quadro A7.
  const orcRec = caso.orcamentos?.recuperacao ?? orcamentoFonteVazio();
  const orcComp = caso.orcamentos?.compensacao ?? orcamentoFonteVazio();
  for (const [etapa, id, nomeEtapa, o, valorHa, projOk, prazoProj] of [
    ["recuperar", "orcamento.recuperacao", "Recuperação", orcRec, caso.recuperacao.custoPorHa, comProjeto, proj?.prazoAnos ?? null],
    ["compensacao", "orcamento.compensacao", "Compensação", orcComp, comp.custoPorHa, false, null],
  ] as const) {
    const efetivo = o.fonte === "projeto_aprovado" && o.prazoAnos === null ? { ...o, prazoAnos: prazoProj } : o;
    for (const m of faltasDoOrcamento(efetivo, nomeEtapa, valorHa, projOk)) L.erro(etapa, id, m, "Seção 5.4");
  }
  let areaProjeto: number | null = null;
  let areaProjetoPelaConta = false;
  if (comp.forma === "especie") {
    if (comp.areaProjetoHa === null || !Number.isFinite(comp.areaProjetoHa)) {
      // Sem área informada, o projeto tem o tamanho que a conta pede (definido adiante).
      areaProjetoPelaConta = true;
    } else if (comp.areaProjetoHa <= 0) {
      L.erro("compensacao", "areaProjeto.valor", "A área do projeto precisa ser maior que zero.");
    } else {
      areaProjeto = comp.areaProjetoHa;
    }
  }
  if (tp !== null && tp > HORIZONTE_SIMPLES_ANOS) {
    const texto = `A contabilidade simples conta o ganho do projeto por ${HORIZONTE_SIMPLES_ANOS} anos; um projeto que leva ${numCurto(tp, 2)} anos para atingir o ganho não cabe nessa conta.`;
    if (comp.permanencia !== "permanente") L.erro("compensacao", "tp.simples", `${texto} Use a contabilidade com ponderação temporal.`, SECOES.fatorSimples);
  }

  let compensacao: ResultadoCompensacao | null = null;
  if (perda && A !== null && d !== null && r !== null && tR !== null && td !== null && g !== null && tp !== null) {
    // 1.5.18 (NT 026/2026, seção 4, e nota do Quadro A5): com a recuperação iniciada antes do acordo, a conta leva a
    // perda passada, a perda futura e o resíduo à data do acordo, em que o projeto de compensação começa. A recuperação
    // conta-se do isolamento, e a soma dos hectares-ano é a mesma da perda acima.
    const tdConta = td;
    const dataBaseConta = "a data do acordo";
    const base = { d, r, td, tR: tRFut ?? tR, g, tp, espera, ...(intervalosEf ? { intervalosPassados: intervalosEf } : {}), ...(dFut !== null && dFut !== d ? { dFutura: dFut } : {}) };
    const nAcordo = antecipado ? td - antecipado.s : 0;
    // Parte coberta por autorização posterior: só a perda passada até a autorização, sem futura nem resíduo.
    const baseCoberta = aut
      ? { d, r: 0, td, tR: 0, g, tp, espera: 0, intervalosPassados: [{ anos: aut.ta, deficitMedio: d }, ...(td - aut.ta > 1e-9 ? [{ anos: td - aut.ta, deficitMedio: 0 }] : [])] }
      : null;
    const pR = aut ? (A - aut.Ac) / A : 1;
    const pC = aut ? aut.Ac / A : 0;
    const entG = ent("Ganho do projeto (g)", porcento(g), comp.fonte);
    const entTp = ent("Prazo do projeto (tp)", `${numCurto(tp, 2)} anos`, comp.fonte);
    const entArea = ent("Área degradada (A)", hectares(A), caso.area.fonte);

    // Regra simples
    const fs0 = fatorSimples(base);
    const fsC = baseCoberta ? fatorSimples(baseCoberta) : null;
    const fs = fsC
      ? { perdaPorHa: pR * fs0.perdaPorHa + pC * fsC.perdaPorHa, ganhoPorHa: fs0.ganhoPorHa, interina: pR * fs0.interina + pC * fsC.interina, residuo: pR * fs0.residuo, total: pR * fs0.total + pC * fsC.total }
      : fs0;
    const simplesValida = tp <= HORIZONTE_SIMPLES_ANOS;
    const simples: ResultadoFator = {
      memoria: [
        numero("simples.perdaPorHa", "Perda por hectare degradado", fs.perdaPorHa, "ha-ano/ha", espera > 0 ? "d × (tA − tE) + d × D + (d − r) × Tr/2 + r × Tr" : "d × (tA − tE) + (d + r)/2 × Tr", `${num(perda.passada.valor / A, 2)} + ${num(perda.futura.valor / A, 2)}`, [], SECOES.fatorSimples),
        numero("simples.ganhoPorHa", "Ganho por hectare de projeto em 30 anos", fs.ganhoPorHa, "ha-ano/ha", "g × tp/2 + g × (30 − tp)", `${numCurto(g)} × ${numCurto(tp, 2)}/2 + ${numCurto(g)} × (30 − ${numCurto(tp, 2)})`, [entG, entTp], SECOES.fatorSimples),
      ],
      fatorInterina: numero("simples.fatorInterina", "Fator da perda interina (regra simples)", fs.interina, "fator", "perda por hectare ÷ ganho por hectare de projeto", `${num(fs.perdaPorHa, 2)} ÷ ${num(fs.ganhoPorHa, 2)}`, [], SECOES.fatorSimples),
      fatorResiduo: numero("simples.fatorResiduo", "Fator do resíduo (regra simples)", fs.residuo, "fator", "r ÷ g", `${numCurto(r)} ÷ ${numCurto(g)}`, [entG], SECOES.residual),
      fatorTotal: numero("simples.fatorTotal", "Fator de compensação (regra simples)", fs.total, "fator", "fator da perda interina + fator do resíduo", `${num(fs.interina, 3)} + ${num(fs.residuo, 3)}`, [], SECOES.fatorSimples),
      areaInterina: numero("simples.areaInterina", "Projeto para a perda interina (regra simples)", areaExigida(A, fs.interina), "ha", "A × fator da perda interina", `${numCurto(A)} × ${num(fs.interina, 3)}`, [entArea], SECOES.fatorSimples),
      areaResiduo: numero("simples.areaResiduo", "Projeto para o resíduo (regra simples)", areaExigida(A, fs.residuo), "ha", "A × r ÷ g", `${numCurto(A)} × ${numCurto(r)} ÷ ${numCurto(g)}`, [entArea], SECOES.residual),
      areaTotal: numero("simples.areaTotal", "Área de projeto exigida (regra simples)", areaExigida(A, fs.total), "ha", "A × fator de compensação", `${numCurto(A)} × ${num(fs.total, 3)}`, [entArea], SECOES.fatorSimples, "Sem ponderação temporal, com o ganho do projeto contado por 30 anos."),
      residuoSatisfeito: true,
    };

    // Com desconto
    const permanente = comp.permanencia === "permanente";
    const fd0 = fatorComDesconto({ ...base, permanente });
    const fdC = baseCoberta ? fatorComDesconto({ ...baseCoberta, permanente }) : null;
    const fd = fdC
      ? { ...fd0, passada: pR * fd0.passada + pC * fdC.passada, futura: pR * fd0.futura, residuoPerda: pR * fd0.residuoPerda, interina: pR * fd0.interina + pC * fdC.interina, residuo: pR * fd0.residuo, total: pR * fd0.total + pC * fdC.total }
      : fd0;
    // 1.5.11: parcelas ponderadas para trocar, no pagamento em dinheiro, a ponderação da perda passada pelos juros (NT
    // 026/2026, seção 5.5). A data-base é o acordo, porque a perda passada e os juros contam-se até ele.
    if (basePassada && permanente) {
      const f0 = fd0;
      const passada = pR * f0.passada + pC * (fdC?.passada ?? 0);
      basePassada = { ...(basePassada as BasePerdaPassada), ponderada: { Pc: A * passada, P0: (basePassada as BasePerdaPassada).P, F: A * pR * f0.futura, R: A * pR * f0.residuoPerda } };
    }
    if (aut) L.info("compensacao", "autorizacao.fator", `Fatores médios por hectare: ${hectares(A - aut.Ac)} seguem a conta comum; ${hectares(aut.Ac)} cobertos pela autorização posterior entram só com a perda passada até a autorização, sem perda futura nem resíduo (NT 026/2026, seção 5.2).`, "Seção 5.2");
    const taxaTexto = porcento(TAXA_DESCONTO);
    const desconto: ResultadoFator = {
      memoria: [
        numero(
          "desconto.passada",
          `Perda passada, capitalizada até ${dataBaseConta}`,
          fd.passada,
          "ha-ano/ha",
          antecipado ? "soma da perda de cada ano anterior ao acordo × 1,03^(anos do meio desse ano ao acordo)" : "soma de d × 1,03^(k − 0,5), k = 1..(tA − tE)",
          antecipado
            ? `déficit de ${porcento(d)} durante ${anosEscritos(antecipado.s)} até o início da recuperação e, durante ${anosEscritos(nAcordo)} daí até o acordo, déficit em queda de ${porcento(d)} para ${porcento(antecipado.dAc)}, capitalizado a ${taxaTexto} ao ano`
            : `déficit dos ${numCurto(tdConta, 2)} anos anteriores ao acordo, capitalizado a ${taxaTexto} ao ano`,
          [],
          antecipado ? `${SECOES.fatorDesconto}; NT 026/2026, seção 4` : SECOES.fatorDesconto,
          isolamentoDoPacote && nAcordo > 1e-9 ? `O projeto começa no acordo, ${anosEscritos(nAcordo)} depois do isolamento; a perda foi levada até essa data.` : undefined,
        ),
        numero("desconto.futura", "Perda futura, ponderada a 3% ao ano", fd.futura, "ha-ano/ha", "soma de [d − (d − r)(j − 0,5)/tR] × 1,03^−(j − 0,5), j = 1..tR", antecipado ? `déficit que cai de ${porcento(antecipado.dAc)} para ${porcento(r)} em ${anosEscritos(tRFut ?? tR)}, o que resta da recuperação contada do início comprovado, ponderado a ${taxaTexto} ao ano` : `${espera > 0 ? `déficit de ${porcento(d)} durante ${numCurto(espera, 2)} anos de espera e, depois, ` : ""}déficit que cai de ${porcento(d)} para ${porcento(r)} em ${numCurto(tR, 2)} anos, ponderado a ${taxaTexto} ao ano`, [], SECOES.fatorDesconto),
        numero("desconto.residuo", "Dano residual, ponderado a 3% ao ano", fd.residuoPerda, "ha-ano/ha", "r × soma de 1,03^−(j − 0,5), j > tR", `${porcento(r)} de déficit permanente depois de ${numCurto(espera + (tRFut ?? tR), 2)} anos${antecipado ? " do acordo" : ""}, ponderado`, [], SECOES.fatorDesconto),
        numero("desconto.ganho", permanente ? "Ganho do projeto permanente" : "Ganho do projeto garantido por 30 anos", fd.ganho, "ha-ano/ha", permanente ? "ganho linear de 0 a g em tp anos e g depois, sem termo final, ponderado" : "ganho linear de 0 a g em tp anos e g até o 30º ano, ponderado", `0% a ${porcento(g)} em ${numCurto(tp, 2)} anos e ${porcento(g)} ${permanente ? "nos anos seguintes" : "até o 30º ano"}`, [entG, entTp], SECOES.fatorDesconto),
        ...(permanente
          ? []
          : [numero("desconto.ganhoPermanente", "Ganho de um projeto permanente (referência para o resíduo)", fd.ganhoPermanente, "ha-ano/ha", "ganho linear de 0 a g em tp anos e g depois, sem termo final, ponderado", `0% a ${porcento(g)} em ${numCurto(tp, 2)} anos e ${porcento(g)} nos anos seguintes`, [entG, entTp], SECOES.fatorDesconto)]),
      ],
      fatorInterina: numero("desconto.fatorInterina", "Fator da perda interina (com ponderação temporal)", fd.interina, "fator", "(perda passada + perda futura) ÷ ganho do projeto", `(${num(fd.passada, 2)} + ${num(fd.futura, 2)}) ÷ ${num(fd.ganho, 2)}`, [], SECOES.fatorDesconto),
      fatorResiduo: numero("desconto.fatorResiduo", "Fator do resíduo (com ponderação temporal)", fd.residuo, "fator", "dano residual ÷ ganho de projeto permanente", `${num(fd.residuoPerda, 2)} ÷ ${num(fd.ganhoPermanente, 2)}`, [], SECOES.fatorDesconto, permanente ? undefined : "O resíduo é permanente: o projeto garantido por 30 anos não o satisfaz. O fator indica o projeto permanente próprio que ele pede."),
      fatorTotal: numero("desconto.fatorTotal", "Fator de compensação (com ponderação temporal)", fd.total, "fator", "fator da perda interina + fator do resíduo", `${num(fd.interina, 3)} + ${num(fd.residuo, 3)}`, [], SECOES.fatorDesconto),
      areaInterina: numero("desconto.areaInterina", "Projeto para a perda interina (com ponderação temporal)", areaExigida(A, fd.interina), "ha", "A × fator da perda interina", `${numCurto(A)} × ${num(fd.interina, 3)}`, [entArea], SECOES.fatorDesconto),
      areaResiduo: numero("desconto.areaResiduo", "Projeto permanente para o resíduo (com ponderação temporal)", areaExigida(A, fd.residuo), "ha", "A × fator do resíduo", `${numCurto(A)} × ${num(fd.residuo, 3)}`, [entArea], SECOES.fatorDesconto),
      areaTotal: numero("desconto.areaTotal", "Área de projeto exigida (com ponderação temporal)", areaExigida(A, fd.total), "ha", "A × fator de compensação", `${numCurto(A)} × ${num(fd.total, 3)}`, [entArea], SECOES.fatorDesconto, `Taxa de ${taxaTexto} ao ano, data-base na data do acordo, cada ano contado pelo ponto médio.`),
      residuoSatisfeito: fd.residuoSatisfeito,
    };

    if (!Number.isInteger(tdConta) || !Number.isInteger(tR) || !Number.isInteger(tp) || !Number.isInteger(espera)) {
      L.info(
        "compensacao",
        "desconto.fracao",
        "Há prazo com fração de ano. Na contabilidade com ponderação temporal, a fração de ano foi contada pelo ponto médio do próprio intervalo, extensão da convenção do Quadro A10 (que usa anos inteiros).",
        SECOES.fatorDesconto,
      );
    }

    // Convenção temporal sem escolha na tela (versão 1.4.0): projeto permanente → contabilidade com ponderação temporal de
    // 3% ao ano; sem proteção permanente → regra simples (NT 026/2026, seção 5.5 e Quadro A5).
    const adotada: typeof comp.contabilidade = comp.permanencia === "permanente" ? "desconto" : "simples";
    const escolhido = adotada === "desconto" ? desconto : simples;
    if (adotada === "desconto" && !permanente && r > 0) {
      L.aviso(
        "compensacao",
        "residuo.semSatisfacao",
        `O projeto é garantido por apenas 30 anos. O dano residual, que é permanente, fica sem satisfação por esse projeto: é preciso projeto permanente próprio (cerca de ${hectares(desconto.areaResiduo.valor)}) ou conversão em dinheiro pelo custo de área equivalente.`,
        SECOES.fatorDesconto,
      );
    }
    if (adotada === "simples" && !permanente && r > 0) {
      L.aviso(
        "compensacao",
        "residuo.simplesSemPermanencia",
        `O projeto é garantido por apenas 30 anos. Na regra simples, a parte do projeto que responde pelo dano residual (cerca de ${hectares(simples.areaResiduo.valor)}) conta com ganho permanente: essa parte precisa de proteção permanente ou de conversão em dinheiro pelo custo de área equivalente.`,
        SECOES.residual,
      );
    }
    let areaEx = numero(
      "compensacao.areaExigida",
      "Área de projeto exigida (contabilidade adotada)",
      escolhido.areaTotal.valor,
      "ha",
      escolhido.areaTotal.formula,
      escolhido.areaTotal.conta,
      escolhido.areaTotal.entradas,
      escolhido.areaTotal.secao,
      adotada === "desconto"
        ? `Contabilidade com ponderação temporal de ${taxaTexto} ao ano e projeto ${permanente ? "permanente" : "garantido por 30 anos"}.`
        : "Contabilidade simples, sem ponderação temporal, com ganho contado por 30 anos.",
    );

    // Faixa 1 e faixa 2 pré-precificada: o pacote do Quadro A5 é a conta que vale; a contabilidade acima é a conferência
    // do fator (NT 026/2026, seções 5.1 e 8.2; versão 1.5.5).
    if (pa5?.tabelado && pa5.fator !== null && pa5.fatorA5) {
      const fConta = escolhido.fatorTotal.valor;
      const difHa = A * (pa5.fator - fConta);
      areaEx = numero(
        "compensacao.areaExigida",
        "Área de projeto exigida (pacote da faixa 1, Quadro A5)",
        A * pa5.fator,
        "ha",
        pa5.levado ? "A × fator do Quadro A5 (linha do início da recuperação, coluna da recuperação pactuada), levado à data do acordo" : "A × fator do Quadro A5 (linha do início da recuperação, coluna da recuperação pactuada)",
        `${numCurto(A)} × ${num(pa5.fator, casasDoFator(pa5))}`,
        [
          entArea,
          ent("Fator do Quadro A5", num(pa5.fatorA5.valor, pa5.fatorA5.interpolado ? 3 : 2), `${pa5.fatorA5.descricao} até o início da recuperação; recuperação em ${pa5.coluna} anos${pa5.fatorA5.interpolado ? `: ${pa5.fatorA5.conta} (NT 026/2026, nota do Quadro A5)` : ""}`),
          ...(pa5.levado ? [ent("Fator levado à data do acordo", num(pa5.levado.valor, 3), `${pa5.levado.conta} (${FONTE_LEVADO_AO_ACORDO})`)] : []),
        ],
        pa5.levado ? `NT 026/2026, seções 4, 5.1 e 8.2, e Quadro A5` : "NT 026/2026, seções 5.1 e 8.2, e Quadro A5",
        `${pa5.anosAteIsolamento !== null ? TEXTO_CONFERENCIA_PACOTE : caso.pacote?.isolamento.naoIsolada ? TEXTO_CONFERENCIA_PACOTE_ACORDO.replace("porque o início da recuperação no isolamento não está comprovado", "porque a área não foi isolada") : TEXTO_CONFERENCIA_PACOTE_ACORDO} ${pa5.levado ? `${pa5.levado.frase} ` : ""}Fator da conta: ${num(fConta, 3)}; fator do quadro${pa5.levado ? ", levado à data do acordo" : ""}: ${num(pa5.fator, casasDoFator(pa5))}${pa5.fatorA5.interpolado ? `, ${pa5.fatorA5.descricao}` : ""}${pa5.levado ? ` (${pa5.levado.conta})` : ""}; diferença de ${num(difHa, 2)} ha, arredondamento do quadro${pa5.fatorA5.interpolado ? " e da interpolação linear (NT 026/2026, nota do Quadro A5)" : ""}.`,
      );
    }

    // Compensação do SNUC já cumprida (NT 026/2026, seção 3.7): só o efetivamente cumprido, com a perda que satisfez.
    const snuc = comp.snuc ?? { areaCumpridaHa: null, perdaSatisfeita: "", prova: "" };
    if (snuc.areaCumpridaHa !== null) {
      const sv = snuc.areaCumpridaHa;
      if (!Number.isFinite(sv) || sv <= 0) L.erro("compensacao", "snuc.valor", "Compensação do SNUC: informe a área de projeto efetivamente cumprida, maior que zero.", "Seção 3.7");
      else if (vazio(snuc.prova) || vazio(snuc.perdaSatisfeita)) L.erro("compensacao", "snuc.prova", "Compensação do SNUC: a exclusão depende de qual prestação foi efetivamente cumprida e de qual perda ela satisfez (NT 026/2026, seção 3.7). Informe a prova e a perda satisfeita.", "Seção 3.7");
      else {
        const restante = Math.max(0, areaEx.valor - sv);
        areaEx = numero(
          "compensacao.areaExigida",
          "Área de projeto exigida, abatida a compensação do SNUC já cumprida",
          restante,
          "ha",
          "área exigida − área de projeto equivalente já cumprida no SNUC (mínimo zero)",
          `${num(areaEx.valor, 2)} − ${num(sv, 2)} = ${num(restante, 2)}`,
          [...areaEx.entradas, ent("Compensação do SNUC cumprida", hectares(sv), snuc.prova), ent("Perda que ela satisfez", snuc.perdaSatisfeita, snuc.prova)],
          "Seção 3.7",
          "Licença e compensação do SNUC não funcionam como quitação geral; o dano não previsto no licenciamento, ou causado fora dos limites da licença, segue o regime da reparação integral (NT 026/2026, seção 3.7).",
        );
        if (sv > escolhido.areaTotal.valor + 1e-9) L.aviso("compensacao", "snuc.excede", "A compensação do SNUC cumprida passa da área exigida: o excedente não alcança outras parcelas.", "Seção 3.7");
      }
    }

    if (areaProjetoPelaConta && areaEx.valor > 0) {
      areaProjeto = areaEx.valor;
      L.info(
        "compensacao",
        "areaProjeto.pelaConta",
        `A área do projeto não foi informada. A calculadora usa a área que a conta pede (${hectares(areaEx.valor)}), que acompanha as datas, os percentuais e os prazos. Se já houver projeto definido, informe a área dele.`,
        SECOES.conversao,
      );
    }
    let custoProjeto: Numero | null = null;
    let folga: number | null = null;
    if (custoComp !== null) {
      const entCusto = entP(`Custo por hectare (${nomeTecnica(comp.tecnica)})`, comp.custoPorHa, reaisUnitario(custoComp));
      if (comp.forma === "especie" && areaProjeto !== null) {
        custoProjeto = numero(
          "compensacao.custo",
          "Custo da restauração adicional (compensação do tempo de perda), obrigação de fazer",
          custoDoProjeto(areaProjeto, custoComp),
          "R$",
          "área do projeto × custo por hectare",
          `${numCurto(areaProjeto, 2)} × ${reaisUnitario(custoComp)}`,
          [ent("Área do projeto", hectares(areaProjeto), comp.fonte), entCusto],
          SECOES.conversao,
          "Executado pelo responsável: é obrigação de fazer e base da garantia. Não se soma à pecúnia.",
        );
      } else if (comp.forma === "dinheiro") {
        const cd = custoEmDinheiro(orcComp, custoComp);
        if (cd.falta) L.erro("compensacao", "orcamento.terceiro", cd.falta, "Seção 5.4");
        const custoDin = cd.custo ?? { porHa: custoComp, origem: "custo informado", substituiu: false, base: [] };
        const emEspecie = areaEx.valor * custoComp;
        const emDinheiro = areaEx.valor * custoDin.porHa;
        if (emDinheiro + 0.005 < emEspecie) {
          L.erro("compensacao", "esforco.dinheiro", `O esforço em dinheiro (${reais(emDinheiro)} = ${num(areaEx.valor, 2)} × ${reaisUnitario(custoDin.porHa)}) fica abaixo do esforço em espécie (${reais(emEspecie)} = ${num(areaEx.valor, 2)} × ${reaisUnitario(custoComp)}). Quem paga não paga menos do que custaria executar (NT 026/2026, seção 5.4).`, "Seção 5.4");
        }
        custoProjeto = numero(
          "compensacao.custo",
          "Restauração adicional (compensação do tempo de perda) convertida em dinheiro (custo do projeto equivalente)",
          custoDoProjeto(areaEx.valor, custoDin.porHa),
          "R$",
          "área de projeto exigida × custo por hectare da execução por terceiro",
          `${num(areaEx.valor, 2)} × ${reaisUnitario(custoDin.porHa)}`,
          [entCusto, ...(custoDin.substituiu ? [ent("Custo por hectare da execução por terceiro", reaisUnitario(custoDin.porHa), custoDin.origem), ...custoDin.base.map((x) => entP(x.nome, x.p, reaisUnitario(x.p.valor ?? 0)))] : [])],
          SECOES.conversao,
          "Quem não executa não paga menos: em dinheiro vale o custo da execução por terceiro, sem abatimento de insumos próprios (NT 026/2026, seção 5.4). Conversão pelo custo da compensação, e não pelo valor dos serviços. O orçamento completo inclui terra ou servidão, implantação, manutenção, monitoramento e margem de risco.",
        );
      }
    }
    // Orçamento completo do projeto (NT 026/2026, Anexo III e seção 8.2): terra ou servidão, garantia e monitoramento.
    const ca = comp.custosAdicionais;
    if (custoProjeto && ca) {
      const itens: { nome: string; p: Parametro; v: number }[] = [];
      for (const [k, nome] of [["terraOuServidao", "terra ou servidão ambiental"], ["garantia", "garantia"], ["monitoramento", "monitoramento"]] as const) {
        const v = L.parametro("compensacao", `custoAd.${k}`, `custo de ${nome} do projeto de compensação`, ca[k], { obrigatorio: false, monetario: true, permiteZero: true });
        if (v !== null) itens.push({ nome, p: ca[k], v });
      }
      if (itens.length > 0) {
        const total = custoProjeto.valor + itens.reduce((t, i) => t + i.v, 0);
        custoProjeto = numero(
          "compensacao.custo",
          custoProjeto.rotulo,
          total,
          "R$",
          `${custoProjeto.formula} + ${itens.map((i) => i.nome).join(" + ")}`,
          `${num(custoProjeto.valor, 0)} + ${itens.map((i) => num(i.v, 0)).join(" + ")}`,
          [...custoProjeto.entradas, ...itens.map((i) => entP(`Custo de ${i.nome}`, i.p, reais(i.v)))],
          custoProjeto.secao,
          "Orçamento completo do projeto compensatório: implantação, manutenção, disponibilidade da área e garantia (NT 026/2026, Anexo III); o monitoramento integra o orçamento e cabe ao responsável (seção 8.2).",
        );
      }
    }
    if (comp.forma === "especie" && areaProjeto !== null) {
      const referencia = adotada === "desconto" && !permanente ? desconto.areaInterina.valor : areaEx.valor;
      folga = areaProjeto - referencia;
      // A nota apresenta as áreas com uma casa decimal: só avisa quando a diferença passa do arredondamento.
      if (Math.round(areaProjeto * 10) < Math.round(referencia * 10)) {
        L.aviso(
          "compensacao",
          "projeto.menor",
          `O projeto informado (${hectares(areaProjeto)}) é menor que o exigido pela conta (${hectares(referencia)}). Faltam ${hectares(-folga)}: aumente o projeto ou trate a diferença no termo.`,
          SECOES.fatorDesconto,
        );
      }
    }
    compensacao = { simples, desconto, adotada, areaExigida: areaEx, custoProjeto, folgaProjetoHa: folga };
  }

  // ------------------------------------------------------------------ Passo 6: clima
  const preco = L.parametro("clima", "preco", "preço do carbono (US$ por tonelada de CO₂)", caso.clima.preco, {
    obrigatorio: true,
    monetario: true,
  });
  const ptaxFalta = pendenciaPtax(caso.atualizacao, caso.clima.cambio, caso.marcos.t0);
  if (ptaxFalta) L.erro("clima", "cambio.falta", ptaxFalta);
  const cambio = ptaxFalta ? null : L.parametro("clima", "cambio", "a cotação do dólar (quanto valia 1 dólar em reais), com a data da cotação e a fonte", caso.clima.cambio, {
    obrigatorio: true,
    monetario: true,
  });
  L.parametro("clima", "atualizacao.fator", "fator de correção pelo IPCA", caso.atualizacao?.fatorIpca ?? { valor: null, fonte: "", dataBase: null, tabela: null }, { obrigatorio: false, minimo: 0 });
  L.parametro("clima", "atualizacao.juros", "juros acumulados pela taxa legal (%)", caso.atualizacao?.jurosPercentual ?? { valor: null, fonte: "", dataBase: null, tabela: null }, { obrigatorio: false, permiteZero: true });
  {
    const aviso = pendenciaSeries(caso.atualizacao);
    if (aviso) L.erro("clima", "atualizacao.dataBase", aviso, SECOES.clima);
  }
  if (preco !== null && referencias.precoMinimoUSD != null && preco < referencias.precoMinimoUSD) {
    L.erro(
      "clima",
      "preco.abaixo",
      `Preço de US$ ${num(preco, 2)}, abaixo da referência de US$ ${num(referencias.precoMinimoUSD, 2)} por tCO₂e do Protocolo do CNJ. Use a referência ou outro maior, com motivação técnica.`,
      SECOES.clima,
    );
  }

  let emissaoCO2: number | null = null;
  let demaisGases = 0;
  let clima: ResultadoClima | null = null;
  let numEmissao: Numero | null = null;
  let numDemais: Numero | null = null;

  if (caso.evento === "supressao") {
    const C = L.parametro("clima", "estoque", "estoque de carbono da vegetação (tC por hectare)", caso.clima.supressao.estoqueCarbono, { obrigatorio: true });
    if (A !== null && C !== null) {
      emissaoCO2 = emissaoSupressao(A, C);
      numEmissao = numero(
        "clima.emissao",
        "Emissão do evento",
        emissaoCO2,
        "tCO2",
        "A × C × 3,67",
        `${numCurto(A)} × ${numCurto(C)} × ${numCurto(FATOR_C_PARA_CO2)}`,
        [ent("Área (A)", hectares(A), caso.area.fonte), entP("Estoque de carbono (C)", caso.clima.supressao.estoqueCarbono, `${numCurto(C)} tC/ha`), ent("Razão entre as massas de CO₂ e de carbono", numCurto(FATOR_C_PARA_CO2), "Protocolo do CNJ")],
        SECOES.clima,
        "A emissão é devida por inteiro. A recuperação da área não a reduz.",
      );
    }
  } else {
    const inc = caso.clima.incendio;
    const M = L.parametro("clima", "material", "material combustível (toneladas de matéria seca por hectare)", inc.materialCombustivel, { obrigatorio: true });
    const FC = L.parametro("clima", "fc", "fator de combustão", inc.fatorCombustao, { obrigatorio: true, maximo: 1 });
    const FE = L.parametro("clima", "fe", "fator de emissão (g de CO₂ por kg de matéria seca)", inc.fatorEmissao, { obrigatorio: true });
    let unidadeOk = false;
    if (inc.unidadeMaterial === null) {
      L.erro("clima", "material.unidade", "Diga em que unidade o material combustível foi obtido: matéria seca ou carbono. A equação do incêndio pede matéria seca.", SECOES.clima);
    } else if (inc.unidadeMaterial === "carbono") {
      L.erro(
        "clima",
        "trava.materialCarbono",
        "O material combustível foi lançado em carbono, mas a equação do incêndio pede matéria seca. O fator de emissão é expresso por quilo de matéria seca, e o carbono corresponde a cerca de metade dessa massa: lançar carbono altera o resultado em cerca de duas vezes. Converta para matéria seca, com fator justificado no parecer, ou registre a limitação em vez de apresentar valor.",
        SECOES.clima,
      );
    } else {
      unidadeOk = true;
    }
    if (A !== null && M !== null && FC !== null && FE !== null && unidadeOk) {
      const e = emissaoIncendio({ areaHa: A, materialSecoTHa: M, fatorCombustao: FC, fatorEmissao: FE, acrescimoDemaisGases: inc.acrescimoDemaisGases });
      emissaoCO2 = e.co2;
      demaisGases = e.demaisGases;
      numEmissao = numero(
        "clima.emissao",
        "Emissão de CO₂ do incêndio",
        e.co2,
        "tCO2",
        "A × M × FC × FE ÷ 1.000",
        `${numCurto(A)} × ${numCurto(M)} × ${numCurto(FC)} × ${numCurto(FE)} × 0,001`,
        [
          ent("Área queimada (A)", hectares(A), caso.area.fonte),
          entP("Material combustível, em matéria seca (M)", inc.materialCombustivel, `${numCurto(M)} t/ha`),
          entP("Fator de combustão (FC)", inc.fatorCombustao, numCurto(FC)),
          entP("Fator de emissão (FE)", inc.fatorEmissao, `${numCurto(FE)} g/kg`),
        ],
        SECOES.clima,
        "A fração consumida pelo fogo aplica-se uma única vez. A rebrota posterior não apaga a emissão já ocorrida.",
      );
      if (inc.acrescimoDemaisGases) {
        numDemais = numero(
          "clima.demaisGases",
          "Demais gases do fogo (acréscimo de 6%)",
          e.demaisGases,
          "tCO2e",
          "emissão de CO₂ × 6%",
          `${num(e.co2, 1)} × ${numCurto(ACRESCIMO_DEMAIS_GASES)}`,
          [ent("Acréscimo para os demais gases", porcento(ACRESCIMO_DEMAIS_GASES), "Protocolo do CNJ")],
          SECOES.clima,
          "Aproximação do Protocolo: não se soma a estimativa que já inclua os demais gases. Continua devida em dinheiro mesmo com a conta de carbono.",
        );
      }
    }
  }

  let precoReais: number | null = null;
  if (numEmissao && emissaoCO2 !== null && preco !== null && cambio !== null) {
    precoReais = preco * cambio;
    const entPreco = entP("Preço", caso.clima.preco, `US$ ${num(preco, 2)} por tonelada`);
    const entCambio = entS("Câmbio", caso.clima.cambio, `${reaisCentavos(cambio)} por US$`);
    const nPreco = numero("clima.precoReais", "Preço por tonelada, em reais", precoReais, "R$/t", "preço × câmbio", `${num(preco, 2)} × ${num(cambio, 2)}`, [entPreco, entCambio], SECOES.clima);
    const totalT = emissaoCO2 + demaisGases;
    const emissaoTotal =
      demaisGases > 0
        ? numero("clima.emissaoTotal", "Emissão total, em CO₂ equivalente", totalT, "tCO2e", "emissão de CO₂ × 1,06", `${num(emissaoCO2, 1)} × 1,06`, [], SECOES.clima)
        : numero("clima.emissaoTotal", "Emissão total", totalT, "tCO2", numEmissao.formula, numEmissao.conta, numEmissao.entradas, SECOES.clima);
    const valorIntegral = numero(
      "clima.valor",
      "Dano climático em dinheiro (emissão integral)",
      valorClima(totalT, preco, cambio),
      "R$",
      "emissão × preço × câmbio",
      `${num(totalT, demaisGases > 0 ? 1 : 0)} × ${num(preco, 2)} × ${num(cambio, 2)}`,
      [entPreco, entCambio],
      SECOES.clima,
      "Sem redutor pelo tempo nem pela recuperação esperada: a nota não adota fator de redução da massa precificada.",
    );
    const valorDemaisGases = numDemais
      ? numero("clima.valorDemaisGases", "Demais gases, em dinheiro", valorClima(demaisGases, preco, cambio), "R$", "toneladas × preço × câmbio", `${num(demaisGases, 1)} × ${num(preco, 2)} × ${num(cambio, 2)}`, [entPreco, entCambio], SECOES.clima)
      : null;
    const fixP = carbonoPrevisto(caso).fixacao;
    const fix = fixP.valor;
    const projetoAdicionalHa =
      fix !== null && fix > 0
        ? numero(
            "clima.projetoAdicional",
            "Projeto adicional de restauração que removeria toda a emissão",
            emissaoCO2 / fix,
            "ha",
            "emissão ÷ fixação por hectare de projeto",
            `${num(emissaoCO2, 0)} ÷ ${numCurto(fix)}`,
            [entP("Fixação por hectare de projeto", fixP, `${numCurto(fix)} tCO₂/ha`)],
            SECOES.clima,
            "Informativo: medida de mitigação em massa equivalente, sujeita a demonstração de adicionalidade, permanência e monitoramento.",
          )
        : null;
    clima = { emissaoCO2: numEmissao, emissaoTotal, demaisGases: numDemais, precoReaisPorT: nPreco, valorIntegral, valorDemaisGases, projetoAdicionalHa };
  }

  // ------------------------------------------------------------------ Passo 6 (continuação): conta de carbono
  let conta: ResultadoContaCarbono | null = null;
  // Faixas 2 e 3: sem a fixação prevista, os cenários da conta de carbono ficam pendentes, nunca com crédito zero.
  const fixacaoPendente = carbonoPrevisto(caso).faltaFixacao && caso.compensacao.forma !== "dinheiro";
  let aceitoProjeto = 0;
  let aceitoArea = 0;
  if (clima && emissaoCO2 !== null && precoReais !== null) {
    const cc = caso.contaCarbono;
    const cp = carbonoPrevisto(caso);
    const fix = cp.fixacao;
    const frac = cp.fracao;
    const pacoteClima = !!pa5?.tabelado;
    if (cp.doPacote) L.info("clima", "carbono.pacote", `Carbono previsto pelas tabelas da nota: ${numCurto(fix.valor ?? 0)} tCO₂ por hectare de projeto e ${porcento(frac.valor ?? 0)} do estoque recomposto na área recuperada (${FONTE_CARBONO_PACOTE}). Para outro valor, use "alterar".`, "NT 026/2026, seção 5.7, e Quadros A5 e A7");
    if (fixacaoPendente) L.aviso("clima", "fixacao.falta", `Fixação prevista pelo projeto não informada: o cenário da conta de carbono fica pendente. Diligência: ${DILIGENCIA_FIXACAO}`, "NT 026/2026, seção 5.7");
    const areaParaCredito = comp.forma === "especie" && areaProjeto !== null && areaProjeto > 0 ? areaProjeto : 0;
    if (fix.valor !== null && fix.valor > 0 && !fix.tabela) L.fonte("clima", "fixacao", "fixação prevista por hectare de projeto", fix.fonte);
    if (frac.valor !== null && frac.valor > 0 && !frac.tabela) L.fonte("clima", "fracaoEstoque", "fração do estoque que a área recuperada recompõe", frac.fonte);
    if (frac.valor !== null && (frac.valor < 0 || frac.valor > 1)) {
      L.erro("clima", "fracaoEstoque.valor", "A fração do estoque que a área recuperada recompõe fica entre 0% e 100%.");
    }
    const fracValida = frac.valor !== null && frac.valor >= 0 && frac.valor <= 1 ? frac.valor : 0;
    const previstos = creditosPrevistos({
      areaProjetoHa: areaParaCredito,
      fixacaoProjetoTCO2PorHa: fix.valor !== null && fix.valor > 0 ? fix.valor : 0,
      fracaoEstoqueRecomposta: fracValida,
      emissaoCO2,
    });
    const condProjeto = condicoesDoCredito(cc.projeto, "projeto", caso, pacoteClima);
    const condArea = condicoesDoCredito(cc.areaRecuperada, "area_recuperada", caso, pacoteClima);
    if (pacoteClima && ((cc.projeto.regimeProtecao === null && !cc.projeto.declaracaoNaoComercializacao) || (cc.areaRecuperada.regimeProtecao === null && !cc.areaRecuperada.declaracaoNaoComercializacao))) {
      L.info("clima", "carbono.condicoesPacote", "Na faixa 1, a previsão conta com a proteção permanente da área recomposta e do projeto e com a declaração de não comercialização como obrigações do termo (NT 026/2026, seção 5.1). O crédito só se confirma pela medição nos marcos.", "NT 026/2026, seções 5.1 e 5.7");
    }
    aceitoProjeto = condProjeto.atendidas ? previstos.projeto : 0;
    aceitoArea = condArea.atendidas ? previstos.areaRecuperada : 0;
    if (cc.projeto.regimeProtecao === "reserva_legal" || cc.projeto.regimeProtecao === "app") {
      L.aviso(
        "clima",
        "projeto.adicionalidade",
        "O projeto de compensação está em reserva legal ou em área de preservação permanente. Verifique a adicionalidade: o ganho precisa ir além das obrigações legais que a área já tem.",
        SECOES.residual,
      );
    }
    const obsPrevisto = "Projeção. Só a medição nos marcos conta como cumprimento.";
    const credProjeto: CreditoArea = {
      previsto: numero("conta.projeto.previsto", "Fixação prevista no projeto de compensação", previstos.projeto, "tCO2", "área do projeto × fixação por hectare", `${numCurto(areaParaCredito, 2)} × ${numCurto(fix.valor ?? 0)}`, [ent("Área do projeto", hectares(areaParaCredito), comp.fonte), entP("Fixação por hectare", fix, `${numCurto(fix.valor ?? 0)} tCO₂/ha`)], SECOES.contaCarbono, obsPrevisto),
      aceitoPrevisto: numero("conta.projeto.aceito", "Previsto que atende às condições (projeto)", aceitoProjeto, "tCO2", "previsto, se houver permanência, proteção e declaração; senão, zero", condProjeto.atendidas ? num(previstos.projeto, 0) : "0", [], SECOES.contaCarbono, obsPrevisto),
      condicoesAtendidas: condProjeto.atendidas,
      motivos: condProjeto.motivos,
    };
    const credArea: CreditoArea = {
      previsto: numero("conta.area.previsto", "Fixação prevista na área recuperada", previstos.areaRecuperada, "tCO2", "fração do estoque recomposta × emissão", `${numCurto(fracValida)} × ${num(emissaoCO2, 0)}`, [entP("Fração do estoque que a área recuperada recompõe", frac, porcento(fracValida))], SECOES.contaCarbono, obsPrevisto),
      aceitoPrevisto: numero("conta.area.aceito", "Previsto que atende às condições (área recuperada)", aceitoArea, "tCO2", "previsto, se houver proteção permanente e declaração; senão, zero", condArea.atendidas ? num(previstos.areaRecuperada, 0) : "0", [ent("Regime de proteção", nomeRegime(cc.areaRecuperada.regimeProtecao), "conta de carbono do caso")], SECOES.contaCarbono, obsPrevisto),
      condicoesAtendidas: condArea.atendidas,
      motivos: condArea.motivos,
    };
    const duas = saldoDaConta(emissaoCO2, aceitoProjeto + aceitoArea);
    const soProjeto = saldoDaConta(emissaoCO2, aceitoProjeto);

    // Marcos: previsto, medido, aceito, saldo.
    const marcos: ResultadoMarcoCarbono[] = [];
    const ordenados = [...cc.marcos].sort((a, b) => (a.data ?? "").localeCompare(b.data ?? ""));
    let ultimoAceito: number | null = null;
    for (const m of ordenados) {
      const notas: string[] = [];
      if (!dataValida(m.data)) L.erro("marcos", `marcoCarbono.${m.id}.data`, `Marco "${m.rotulo || "sem nome"}": informe a data.`);
      else if (dataValida(t1) && (anosEntre(t1, m.data) ?? 0) < 0) L.erro("marcos", `marcoCarbono.${m.id}.antes`, `Marco "${m.rotulo}": a data é anterior à do acordo.`);
      const previsto = (m.projeto.previstoTCO2 ?? 0) + (m.areaRecuperada.previstoTCO2 ?? 0);
      let medido: number | null = null;
      let aceito = 0;
      const medir = (rotulo: string, med: typeof m.projeto, area: AreaCarbono, cond: { atendidas: boolean; motivos: string[] }): void => {
        if (med.estoqueMedidoTCO2 === null) return;
        if (med.estoqueMedidoTCO2 < 0) {
          L.erro("marcos", `marcoCarbono.${m.id}.${rotulo}.valor`, `Marco "${m.rotulo}": o estoque medido (${rotulo}) não pode ser negativo.`);
          return;
        }
        if (area.linhaDeBaseTCO2 === null) {
          L.erro("marcos", `marcoCarbono.${m.id}.${rotulo}.base`, `Marco "${m.rotulo}": há medição (${rotulo}), mas falta a linha de base da área (estoque na data do acordo).`, SECOES.contaCarbono);
          return;
        }
        if (vazio(med.metodo)) {
          L.aviso("marcos", `marcoCarbono.${m.id}.${rotulo}.metodo`, `Marco "${m.rotulo}": indique o método de medição e o parecer técnico que o atesta (${rotulo}).`, SECOES.contaCarbono);
        }
        const fixado = fixadoAlemDaLinhaDeBase(med.estoqueMedidoTCO2, area.linhaDeBaseTCO2);
        medido = (medido ?? 0) + fixado;
        if (cond.atendidas) aceito += fixado;
        else notas.push(`Medição (${rotulo}) não aceita: ${cond.motivos.join(" ")}`);
      };
      medir("projeto", m.projeto, cc.projeto, condProjeto);
      medir("área recuperada", m.areaRecuperada, cc.areaRecuperada, condArea);
      if (medido === null) notas.push("Sem medição neste marco: a projeção não conta como cumprimento.");
      else {
        ultimoAceito = aceito;
        if (vazio(m.fonte)) L.aviso("marcos", `marcoCarbono.${m.id}.fonte`, `Marco "${m.rotulo || "sem nome"}": indique a fonte da medição (laudo ou parecer técnico e a sua data).`, SECOES.contaCarbono);
      }
      const s = saldoDaConta(emissaoCO2, aceito);
      const p = precoDoSaldoNoMarco({
        precoInicialReaisPorT: precoReais,
        fatorAtualizacao: m.fatorAtualizacao,
        precoProtocoloUSDNoMarco: m.precoProtocoloUSD,
        cambioNoMarco: m.cambioNaData,
      });
      if (demaisGases > 0) notas.push("Os demais gases do fogo não entram na conta de carbono e continuam devidos em dinheiro.");
      if (m.tipo === "resultado" && s.saldo > 0) notas.push("Marco de resultado: o saldo não fixado é pago em dinheiro, sem necessidade de novo ajuste.");
      marcos.push({
        id: m.id,
        rotulo: m.rotulo,
        data: m.data,
        tipo: m.tipo,
        previsto,
        medido,
        aceito,
        saldoTCO2: s.saldo,
        excedenteTCO2: s.excedente,
        precoReaisPorT: p.preco,
        criterioPreco: p.criterio,
        saldoReais: s.saldo * p.preco,
        diferencaPrevistoAceito: Math.max(0, previsto - aceito),
        fonte: m.fonte.trim(),
        notas,
      });
    }

    const tdSim = td;
    const simulacao =
      tdSim !== null && tR !== null && tp !== null && aceitoProjeto + aceitoArea > 0
        ? simulacaoDefasagem({ debitoCO2: emissaoCO2, anosAteAcordo: tdSim, prazoRecuperacaoAnos: tR, prazoProjetoAnos: tp, creditoProjeto: aceitoProjeto, creditoAreaRecuperada: aceitoArea, esperaAnos: espera })
        : null;

    conta = {
      debito: numero("conta.debito", "Débito da conta de carbono (emissão integral)", emissaoCO2, "tCO2", clima.emissaoCO2.formula, clima.emissaoCO2.conta, clima.emissaoCO2.entradas, SECOES.contaCarbono),
      projeto: credProjeto,
      areaRecuperada: credArea,
      saldoPrevistoDuasAreas: numero("conta.saldoDuas", "Saldo previsto, com as duas áreas creditadas", duas.saldo, "tCO2", "débito − créditos previstos aceitos (projeto e área recuperada); mínimo zero", `${num(emissaoCO2, 0)} − (${num(aceitoProjeto, 0)} + ${num(aceitoArea, 0)})`, [], SECOES.contaCarbono, obsPrevisto),
      excedentePrevistoDuasAreas: numero("conta.excedenteDuas", "Excedente previsto, com as duas áreas creditadas", duas.excedente, "tCO2", "créditos previstos aceitos − débito; mínimo zero", `(${num(aceitoProjeto, 0)} + ${num(aceitoArea, 0)}) − ${num(emissaoCO2, 0)}`, [], SECOES.contaCarbono, "O excedente compensa a defasagem entre a emissão e a remoção e fica protegido por prazo indeterminado."),
      saldoPrevistoSoProjeto: numero("conta.saldoProjeto", "Saldo previsto, só com o projeto creditado", soProjeto.saldo, "tCO2", "débito − crédito previsto aceito do projeto; mínimo zero", `${num(emissaoCO2, 0)} − ${num(aceitoProjeto, 0)}`, [], SECOES.contaCarbono, obsPrevisto),
      emissaoNaoCreditada: numero("conta.naoCreditada", "Emissão ainda não creditada por medição (base da garantia)", Math.max(0, emissaoCO2 - (ultimoAceito ?? 0)), "tCO2", "débito − créditos medidos e aceitos no último marco", `${num(emissaoCO2, 0)} − ${num(ultimoAceito ?? 0, 0)}`, [], SECOES.contaCarbono, "A garantia cobre, desde a assinatura, a emissão ainda não creditada."),
      marcos,
      simulacao,
    };
  }

  // ------------------------------------------------------------------ Passo 7: proveito e dano moral
  let proveito: Numero | null = null;
  const pv = caso.proveito;
  const temRenda = pv.rendaPorHaAno.valor !== null && pv.rendaPorHaAno.valor !== 0;
  if ((temRenda || (pv.anos !== null && pv.anos !== 0)) && pv.estado !== "comprovado") {
    L.aviso("proveito", "proveito.estado", "Há renda e anos lançados, mas o proveito não está marcado como comprovado: a parcela fica fora da soma até a prova.", SECOES.proveito);
  }
  if (pv.estado === "comprovado" && !temRenda && (pv.anos === null || pv.anos === 0)) {
    L.erro("proveito", "proveito.semValor", "Proveito marcado como comprovado: informe a renda provada por hectare por ano e os anos de vantagem.", SECOES.proveito);
  }
  if (pv.estado === "comprovado" && (temRenda || (pv.anos !== null && pv.anos !== 0))) {
    const renda = L.parametro("proveito", "renda", "renda provada por hectare por ano", pv.rendaPorHaAno, { obrigatorio: true, monetario: true });
    let anosP: number | null = null;
    if (pv.anos === null || !Number.isFinite(pv.anos) || pv.anos <= 0) L.erro("proveito", "anos.falta", "Informe por quantos anos a vantagem ficou provada.");
    else anosP = pv.anos;
    if (vazio(pv.prova)) {
      L.erro(
        "proveito",
        "trava.prova",
        "O proveito econômico exige prova da vantagem e de sua relação com a conduta. Indique a prova (contrato, imagens temporais, relatórios). Sem prova, o proveito não se presume.",
        SECOES.proveito,
      );
    }
    if (A !== null && renda !== null && anosP !== null && !vazio(pv.prova)) {
      proveito = numero(
        "proveito",
        "Proveito econômico ilícito",
        proveitoEconomico(A, renda, anosP),
        "R$",
        "A × renda provada × anos",
        `${numCurto(A)} × ${num(renda, 0)} × ${numCurto(anosP, 2)}`,
        [ent("Área (A)", hectares(A), caso.area.fonte), entP("Renda provada por hectare por ano", pv.rendaPorHaAno, reais(renda)), ent("Anos de vantagem provada", numCurto(anosP, 2), pv.prova), ent("Medida adotada", pv.medida || "não informada", pv.prova)],
        SECOES.proveito,
        "Mede a vantagem do agente, e não a perda da coletividade: não substitui nem duplica a perda interina.",
      );
    }
  }
  const dm = caso.danoMoral;
  const criterios = [dm.contribuicaoCausal, dm.situacaoSocioeconomica, dm.extensaoPerenidade, dm.gravidadeCulpa, dm.proveitoObtido];
  const preenchidos = criterios.filter((c) => !vazio(c)).length;
  if (dm.valorArbitrado !== null && dm.valorArbitrado > 0) {
    if (preenchidos === 0) {
      L.aviso("proveito", "danoMoral.motivacao", "O dano moral coletivo é arbitrado com motivação própria. Escreva a motivação pelos critérios do REsp 2.200.069/MT: sem ela, o valor fica sinalizado na memória.", SECOES.danoMoral);
    } else if (preenchidos < criterios.length) {
      L.aviso("proveito", "danoMoral.criterios", "Há critério do dano moral coletivo sem motivação. Explique cada um: contribuição causal, situação socioeconômica, extensão e perenidade do dano, gravidade da culpa e proveito obtido.", SECOES.danoMoral);
    }
    if (!dataValida(dm.dataBase)) L.aviso("proveito", "danoMoral.dataBase", "Informe a data-base do valor arbitrado para o dano moral coletivo.", SECOES.multas);
  }

  // ------------------------------------------------------------------ Passo 8: conferência
  const cf = caso.conferencia;
  let v: number | null = null;
  if (cf.valorServicos.valor !== null) {
    if (!cf.vExcluiEmissao) {
      L.erro(
        "conferencia",
        "trava.vEmissao",
        "O valor anual dos serviços (v) só pode ser usado se excluir a emissão do evento, que já é cobrada como dano climático. Confirme que o estudo de origem exclui a emissão, ou retire o valor v.",
        SECOES.naoDuplicidade,
      );
    } else {
      v = L.parametro("conferencia", "v", "valor anual dos serviços por hectare (v)", cf.valorServicos, { obrigatorio: false, monetario: true });
    }
  }
  const terra = cf.valorTerra.valor !== null ? L.parametro("conferencia", "terra", "valor da terra comparável por hectare", cf.valorTerra, { obrigatorio: false, monetario: true }) : null;
  const custoPlantio = cf.custoPlantioPorHa.valor !== null ? L.parametro("conferencia", "custoPlantio", "custo do plantio por hectare", cf.custoPlantioPorHa, { obrigatorio: false, monetario: true }) : null;
  if (cf.multaInformada !== null && cf.multaInformada > 0) {
    L.info(
      "conferencia",
      "multa.registro",
      `Multa administrativa de ${reais(cf.multaInformada)} registrada só como informação. Multa é sanção: não abate a reparação nem lhe serve de teto (Constituição, art. 225, § 3º).`,
      SECOES.multas,
    );
  }

  // ------------------------------------------------------------------ Passo 9: cenários
  let cenarios: ResultadoCenarios | null = null;
  if (A !== null && (custoRec !== null || comProjeto) && compensacao && compensacao.custoProjeto && clima && emissaoCO2 !== null && precoReais !== null) {
    const fazerRec = comProjeto
      ? numero(
          "fazer.recuperacao",
          "Recomposição no local: projeto de recuperação aprovado",
          proj.orcamento.valor,
          "R$",
          "orçamento do projeto aprovado pelo órgão ambiental",
          `processo ${proj.processo || "não informado"}, ${proj.orgao || "órgão não informado"}${proj.prazoAnos !== null ? `, prazo de ${numCurto(proj.prazoAnos, 2)} anos` : ""}: ${reais(proj.orcamento.valor)}`,
          [entP("Orçamento do projeto aprovado", proj.orcamento, reais(proj.orcamento.valor))],
          "NT 026/2026, seção 2",
          "O compromisso manda cumprir o projeto aprovado; o orçamento dele substitui o custo de referência da recuperação, e os indicadores dele são os marcos de verificação. Obrigação de fazer, sem cobrança em dinheiro.",
        )
      : numero(
      "fazer.recuperacao",
      "Recomposição no local (recuperação da área lesada)",
      (Ar ?? A) * (custoRec as number),
      "R$",
      aut ? "(A − Ac) × custo por hectare da técnica" : "A × custo por hectare da técnica",
      `${numCurto(Ar ?? A)} × ${reaisUnitario(custoRec as number)}`,
      [ent("Área (A)", hectares(A), caso.area.fonte), entP(`Custo por hectare (${nomeTecnica(caso.recuperacao.tecnica)})`, caso.recuperacao.custoPorHa, reaisUnitario(custoRec as number))],
      "Seção 5.4",
      "Obrigação de fazer. O orçamento dimensiona a execução e a garantia, sem cobrança em dinheiro.",
    );
    const monRec = caso.recuperacao.monitoramento ? L.parametro("recuperar", "recMonitoramento", "custo do monitoramento da recuperação", caso.recuperacao.monitoramento, { obrigatorio: false, monetario: true, permiteZero: true }) : null;
    const fazerMon =
      monRec !== null
        ? numero("fazer.monitoramento", "Monitoramento da recuperação", monRec, "R$", "orçamento do monitoramento", reais(monRec), [entP("Monitoramento", caso.recuperacao.monitoramento, reais(monRec))], "Seção 8.2", "O custo do monitoramento integra o orçamento do projeto e cabe ao responsável (NT 026/2026, seção 8.2).")
        : null;
    const fazerParcelas = [fazerRec, ...(fazerMon ? [fazerMon] : []), ...(comp.forma === "especie" ? [compensacao.custoProjeto] : [])];
    // 1.5.12: o que já foi pago ou executado em outra esfera sai do que falta cumprir, sem mudar a parcela. Os avisos da
    // conciliação saem uma só vez, em calcularExtrasDesmatamento.
    const conc = conciliarDeducoes(
      new RegistroDeducoes(),
      "conferencia",
      "",
      caso.deducoes ?? [],
      [
        { id: "recomposicao", nome: "", valor: fazerRec.valor },
        { id: "restauracao", nome: "", valor: compensacao.custoProjeto.valor },
        { id: "clima", nome: "", valor: clima.valorIntegral.valor },
        { id: "proveito", nome: "", valor: proveito?.valor ?? null },
      ],
      "",
    );
    const ab = conc.porParcela;
    const emEspecie = comp.forma === "especie";
    const mkAb = (parcela: ResultadoCenarios["abatidos"][number]["parcela"], onde: ResultadoCenarios["abatidos"][number]["onde"], nome: string): ResultadoCenarios["abatidos"] =>
      (ab[parcela] ?? 0) > 0 ? [{ parcela, onde, numero: numero(`abatido.${parcela}`, `Já pago ou executado em outra esfera: ${nome}`, ab[parcela]!, "R$", "valor comprovado, até o valor da parcela", reais(ab[parcela]!), [], "NT 026/2026, seção 7.1", "Não muda o valor do dano: reduz só o que falta cumprir.") }] : [];
    const abatidos = [...mkAb("recomposicao", "fazer", "recuperação da área"), ...mkAb("restauracao", emEspecie ? "fazer" : "dinheiro", "restauração adicional"), ...mkAb("clima", "clima", "clima"), ...mkAb("proveito", "dinheiro", "proveito")];
    const somaAb = (onde: string): number => abatidos.filter((x) => x.onde === onde).reduce((s, x) => s + x.numero.valor, 0);
    const abFazer = somaAb("fazer");
    const abDinheiro = somaAb("dinheiro");
    const abClima = ab["clima"] ?? 0;
    const menos = (v: number): string => (v > 0 ? ` − ${num(v, 0)}` : "");
    const fazer = numero(
      "fazer.total",
      "Obrigações de fazer",
      fazerParcelas.reduce((s, n) => s + n.valor, 0) - abFazer,
      "R$",
      `recuperação da área + projeto de compensação em espécie${abFazer > 0 ? " − já pago ou executado em outra esfera" : ""}`,
      fazerParcelas.map((n) => num(n.valor, 0)).join(" + ") + menos(abFazer),
      [],
      SECOES.acordo,
      ["Serve de base para a garantia, fora da pecúnia.", notaAbatido(abFazer)].filter(Boolean).join(" "),
    );
    const pecuniaComum: Numero[] = [];
    if (comp.forma === "dinheiro") pecuniaComum.push(compensacao.custoProjeto);
    if (proveito) pecuniaComum.push(proveito);
    const somaComum = pecuniaComum.reduce((s, n) => s + n.valor, 0) - abDinheiro;
    const unidadeClima: Unidade = demaisGases > 0 ? "tCO2e" : "tCO2";

    const montar = (id: Cenario["id"], titulo: string, descricao: string, saldoCO2: number, contaSaldo: string, notas: string[], pendenteFixacao = false): Cenario => {
      const tons = saldoCO2 + demaisGases;
      // 1.5.6: antes da primeira medição, a conta de carbono só tem créditos previstos; o rótulo diz isso.
      const previsto = id !== "clima_dinheiro";
      const saldoClimaTCO2 = numero(`cenario.${id}.saldoT`, previsto ? "Saldo climático previsto a pagar em dinheiro" : "Saldo climático a pagar em dinheiro", tons, unidadeClima, demaisGases > 0 ? "saldo de CO₂ + demais gases" : previsto ? "débito − créditos previstos; mínimo zero" : "débito − créditos aceitos; mínimo zero", demaisGases > 0 ? `${contaSaldo} + ${num(demaisGases, 1)}` : contaSaldo, [], SECOES.contaCarbono);
      // O pagamento do clima abate primeiro o saldo em dinheiro; o que sobrar abate o que está pendente até a medição.
      const climaCheio = tons * precoReais!;
      const abSaldo = Math.min(climaCheio, abClima);
      const saldoClimaReais = numero(`cenario.${id}.saldoR`, previsto ? "Saldo climático previsto em dinheiro" : "Saldo climático em dinheiro", climaCheio - abSaldo, "R$", `saldo em toneladas × preço por tonelada em reais${abSaldo > 0 ? " − já pago em outra esfera" : ""}`, `${num(tons, demaisGases > 0 ? 1 : 0)} × ${num(precoReais!, 2)}${menos(abSaldo)}`, [], SECOES.contaCarbono);
      const semMedicao = !(conta?.marcos ?? []).some((m) => m.medido !== null);
      const naoCreditadas = previsto && semMedicao ? Math.max(0, emissaoCO2! - saldoCO2) : 0;
      const abPendente = Math.min(naoCreditadas * precoReais!, abClima - abSaldo);
      const valorPendente = naoCreditadas * precoReais! - abPendente;
      const pendenteMedicao =
        naoCreditadas > 1e-9 && valorPendente > 0.005
          ? numero(`cenario.${id}.pendenteMedicao`, "Pendente até a medição nos marcos", valorPendente, "R$", `toneladas previstas ainda não creditadas × preço por tonelada em reais${abPendente > 0 ? " − já pago em outra esfera" : ""}`, `${num(naoCreditadas, 0)} × ${num(precoReais!, 2)}${menos(abPendente)}`, [], SECOES.contaCarbono, `${reais(valorPendente)} (${num(naoCreditadas, 0)} tCO₂ ainda não creditados${abPendente > 0 ? `, descontados ${reais(abPendente)} já pagos` : ""}): exigível em dinheiro se a medição não confirmar a fixação.`)
          : null;
      const pecunia = numero(
        `cenario.${id}.pecunia`,
        "Pecúnia, antes do dano moral coletivo",
        somaComum + saldoClimaReais.valor,
        "R$",
        "saldo climático em dinheiro + proveito" + (comp.forma === "dinheiro" ? " + compensação convertida em dinheiro" : "") + (abDinheiro > 0 ? " − já pago em outra esfera" : ""),
        [num(saldoClimaReais.valor, 0), ...pecuniaComum.map((n) => num(n.valor, 0))].join(" + ") + menos(abDinheiro),
        [],
        SECOES.acordo,
        "Não inclui o dano moral coletivo, arbitrado à parte.",
      );
      const esforcoTotal = numero(`cenario.${id}.esforco`, "Subtotal antes do dano moral coletivo", fazer.valor + pecunia.valor, "R$", "obrigações de fazer + pecúnia", `${num(fazer.valor, 0)} + ${num(pecunia.valor, 0)}`, [], SECOES.acordo, AVISO_SUBTOTAL);
      const esforcoPorHa = numero(`cenario.${id}.porHa`, "Subtotal por hectare, antes do dano moral coletivo", esforcoTotal.valor / A!, "R$/ha", "esforço total ÷ A", `${num(esforcoTotal.valor, 0)} ÷ ${numCurto(A!)}`, [], SECOES.valorTerra);
      // Correção e juros só sobre o saldo que falta pagar em dinheiro (regra "juros-saldo").
      const compDinheiro = comp.forma === "dinheiro" ? saldoDaParcela(compensacao.custoProjeto?.valor ?? 0, ab["restauracao"]) : 0;
      const numerosAtu = numerosAtualizacao(`cenario.${id}`, titulo, { clima: pendenteFixacao ? 0 : saldoClimaReais.valor, proveito: saldoDaParcela(proveito?.valor ?? 0, ab["proveito"]), semAtualizacao: compDinheiro }, caso.atualizacao, "NT 026/2026, seção 3.5 e Quadro A13", basePassada, valoresPagos(conc.aceitas, { clima: !pendenteFixacao && saldoClimaReais.valor + abSaldo > 0, proveito: true, combate: false, compensacao: comp.forma === "dinheiro" }));
      // 1.5.14: sem o parecer sobre a fixação, o clima fica fora do quadro de juros desta forma.
      const atualizacao = pendenteFixacao && numerosAtu && numerosAtu.linhas.length === 0 ? null : numerosAtu;
      return { id, titulo, descricao, saldoClimaTCO2, saldoClimaReais, pecunia, esforcoTotal, esforcoPorHa, notas: pendenteFixacao ? [`Pendente: ${DILIGENCIA_FIXACAO}`, ...notas] : notas, atualizacao, ...(pendenteFixacao ? { pendente: DILIGENCIA_FIXACAO } : {}), ...(pendenteMedicao && !pendenteFixacao ? { pendenteMedicao } : {}) };
    };

    const SEM_CONTA = "Conta de carbono não informada: o cenário sai sem crédito de carbono, com a emissão integral em dinheiro. Preencha a conta de carbono para ver o crédito previsto.";
    const notasPrevisao = "Planejamento com a fixação prevista. O crédito só se confirma pela medição nos marcos; se a fixação medida for menor, o saldo é pago em dinheiro.";
    const lista: Cenario[] = [
      montar(
        "conta_duas_areas",
        "Conta de carbono com as duas áreas",
        "A parcela climática é cumprida em espécie: contam-se as toneladas fixadas no projeto de compensação e na área recuperada.",
        conta ? conta.saldoPrevistoDuasAreas.valor : emissaoCO2,
        conta ? conta.saldoPrevistoDuasAreas.conta : num(emissaoCO2, 0),
        conta ? [notasPrevisao, ...conta.projeto.motivos, ...conta.areaRecuperada.motivos] : [SEM_CONTA],
        fixacaoPendente,
      ),
      montar(
        "so_projeto",
        "Só o projeto creditado",
        "Credita-se apenas o projeto de compensação permanente. O restante da emissão é pago em dinheiro.",
        conta ? conta.saldoPrevistoSoProjeto.valor : emissaoCO2,
        conta ? conta.saldoPrevistoSoProjeto.conta : num(emissaoCO2, 0),
        conta ? [notasPrevisao, ...conta.projeto.motivos] : [SEM_CONTA],
        fixacaoPendente,
      ),
      montar("clima_dinheiro", "Clima em dinheiro", "A parcela climática é paga toda em dinheiro, pela emissão integral.", emissaoCO2, num(emissaoCO2, 0), []),
    ];

    let maisOneroso: Numero | null = null;
    if (custoPlantio !== null && v !== null && perda) {
      const servicos = valorDosServicos(perda.total.valor, v);
      maisOneroso = numero(
        "cenario.maisOneroso",
        "Configuração mais onerosa (plantio na área lesada e conversão pelo valor dos serviços)",
        A * custoPlantio + servicos + clima.valorIntegral.valor + (proveito?.valor ?? 0),
        "R$",
        "A × custo do plantio + perda × v + dano climático em dinheiro + proveito",
        `${num(A * custoPlantio, 0)} + ${num(servicos, 0)} + ${num(clima.valorIntegral.valor, 0)} + ${num(proveito?.valor ?? 0, 0)}`,
        [entP("Custo do plantio por hectare", cf.custoPlantioPorHa, reaisUnitario(custoPlantio)), entP("Valor anual dos serviços (v)", cf.valorServicos, reais(v))],
        SECOES.acordo,
        "Só para comparação. A diferença para os cenários acima vem da técnica, da via de conversão e da forma de cumprir cada parcela, sem redução do dano.",
      );
    }
    cenarios = { fazer, fazerParcelas, pecuniaComum, lista, maisOneroso, aviso: AVISO_SUBTOTAL, abatidos };
  }

  // ------------------------------------------------------------------ Conferência (valor dos serviços e valor da terra)
  let conferencia: ResultadoConferencia | null = null;
  if (perda) {
    const valorServicos =
      v !== null
        ? numero(
            "conferencia.servicos",
            "Perda interina pelo valor dos serviços (conferência)",
            valorDosServicos(perda.total.valor, v),
            "R$",
            "perda em hectares-ano × v",
            `${num(perda.total.valor, 1)} × ${num(v, 0)}`,
            [entP("Valor anual dos serviços (v)", cf.valorServicos, `${reais(v)} por hectare por ano`)],
            SECOES.conversao,
            "Via subsidiária e de conferência. Não entra no total: a conversão em dinheiro se faz pelo custo da compensação. O valor v exclui a emissão do evento.",
          )
        : null;
    const razoesTerra: RazaoTerra[] = [];
    if (terra !== null && A !== null && cenarios) {
      const linha = (rotulo: string, valor: number): void => {
        razoesTerra.push({ rotulo, valorPorHa: valor / A!, razao: valor / A! / terra });
      };
      for (const c of cenarios.lista) if (!c.pendente) linha(`Pecúnia, cenário "${c.titulo}"`, c.pecunia.valor);
      if (clima) linha("Parcela: dano climático em dinheiro (emissão integral)", clima.valorIntegral.valor);
      if (proveito) linha("Parcela: proveito econômico", proveito.valor);
      if (compensacao?.custoProjeto) linha("Parcela: compensação pelo custo do projeto", compensacao.custoProjeto.valor);
      if (valorServicos && clima) linha("Saldo pela via do valor dos serviços (perda × v + clima + proveito)", valorServicos.valor + clima.valorIntegral.valor + (proveito?.valor ?? 0));
      L.aviso(
        "conferencia",
        "terra.aviso",
        "A comparação com o valor da terra serve para conferir as premissas. Ela não limita valor, não forma parcela do dano e não altera nenhum valor. Razão alta pede reexame de área, referência, déficit, prazo, valor v, unidades e sobreposição de parcelas; razão baixa pede verificar parcela omitida. Razão alta não autoriza reduzir o dano.",
        SECOES.valorTerra,
      );
    }
    conferencia = { valorServicos, razoesTerra };
  }

  // ------------------------------------------------------------------ Revisões nos marcos de trajetória
  const revisoes: ResultadoRevisao[] = [];
  if (A !== null && d !== null && r !== null && tR !== null) {
    const ordenadas = [...caso.revisoes].sort((a, b) => (a.data ?? "").localeCompare(b.data ?? ""));
    for (const rv of ordenadas) {
      const nome = rv.rotulo || "marco sem nome";
      if (!dataValida(rv.data) || !dataValida(t1)) {
        L.erro("marcos", `revisao.${rv.id}.data`, `Revisão "${nome}": informe a data do marco.`);
        continue;
      }
      const anos = anosEntre(t1, rv.data);
      if (anos === null || anos <= 0) {
        L.erro("marcos", `revisao.${rv.id}.antes`, `Revisão "${nome}": a data do marco precisa ser posterior à do acordo. A revisão não alcança a perda anterior ao acordo.`, SECOES.revisao);
        continue;
      }
      const campos = [rv.deficitMedioObservado, rv.deficitNoMarco, rv.deficitResidualProjetado];
      if (campos.some((c) => c === null || c < 0 || c > 1) || rv.prazoRestanteAnos === null || rv.prazoRestanteAnos < 0) {
        L.erro("marcos", `revisao.${rv.id}.campos`, `Revisão "${nome}": informe o déficit médio do período, o déficit na data do marco, o déficit residual projetado (de 0% a 100%) e o prazo restante em anos.`);
        continue;
      }
      L.fonte("marcos", `revisao.${rv.id}`, `medição do marco "${nome}"`, rv.fonte);
      const satisfeita = rv.compensacaoSatisfeitaHaAno ?? 0;
      const s = revisaoNoMarco({
        areaHa: Ar ?? A,
        deficitInicial: dFut ?? d,
        deficitResidual: r,
        prazoRecuperacaoAnos: tRFut ?? tR,
        esperaAnos: espera,
        anosDesdeAcordo: anos,
        deficitMedioObservado: rv.deficitMedioObservado as number,
        deficitNoMarco: rv.deficitNoMarco as number,
        deficitResidualProjetado: rv.deficitResidualProjetado as number,
        prazoRestanteAnos: rv.prazoRestanteAnos,
        compensacaoSatisfeitaHaAno: satisfeita,
      });
      const notas = [
        "A perda anterior ao acordo fica fora da revisão: é definitiva e exigível.",
        "A reestimativa não altera o cronograma da obrigação de fazer, não sana inadimplemento e não implica quitação ou devolução automática.",
      ];
      if (s.variacao > 0) notas.push("Trajetória mais lenta que a pactuada: o saldo aumenta. O acréscimo é formalizado por termo aditivo ou convertido em extensão da compensação ecológica.");
      if (s.variacao > 0) notas.push("O custo necessário para concluir o projeto e o acréscimo de perda interina causado pelo atraso são objetos diferentes, ainda que tenham a mesma causa (NT 026/2026, seção 5.4).");
      // Passagem à técnica ativa (NT 026/2026, seção 5.4)
      let custoConcluir: Numero | null = null;
      const tt = rv.trocaTecnica ?? { nova: null, custoPorHa: null, motivo: "" };
      if (tt.nova !== null || tt.custoPorHa !== null) {
        if (tt.nova === null) L.erro("marcos", `revisao.${rv.id}.troca`, `Revisão "${nome}": escolha a nova técnica.`, "Seção 5.4");
        else if (tt.custoPorHa === null || !Number.isFinite(tt.custoPorHa) || tt.custoPorHa <= 0) L.erro("marcos", `revisao.${rv.id}.trocaCusto`, `Revisão "${nome}": informe o custo por hectare da nova técnica, com orçamento.`, "Seção 5.4");
        else if (vazio(tt.motivo)) L.erro("marcos", `revisao.${rv.id}.trocaMotivo`, `Revisão "${nome}": diga quais indicadores a regeneração conduzida não atingiu.`, "Seção 5.4");
        else {
          if (caso.recuperacao.tecnica !== "conducao") L.aviso("marcos", `revisao.${rv.id}.trocaOrigem`, `Revisão "${nome}": a nota prevê a passagem à técnica ativa quando a regeneração conduzida não atinge os indicadores; a técnica pactuada difere da condução.`, "Seção 5.4");
          const area = (Ar ?? A) as number;
          custoConcluir = numero(`revisao.${rv.id}.custoConcluir`, `Custo para concluir pela nova técnica (${nomeTecnica(tt.nova)})`, area * tt.custoPorHa, "R$", "área a recuperar × custo por hectare da nova técnica", `${numCurto(area)} × ${num(tt.custoPorHa, 0)}`, [ent("Motivo da troca", tt.motivo, rv.fonte)], "Seção 5.4", "Obrigação de fazer. O acréscimo de perda interina que o atraso produzir é outro objeto e aparece na variação deste marco.");
          notas.push(`Passagem à técnica ativa (${nomeTecnica(tt.nova)}): a regeneração conduzida não atingiu os indicadores (${tt.motivo}). O acréscimo de perda interina que o atraso produzir entra na variação deste marco (NT 026/2026, seção 5.4).`);
        }
      }
      if (s.variacao < 0) notas.push("Trajetória mais rápida que a pactuada: a parcela ainda não satisfeita diminui, sem devolução automática.");
      const ganhoSimples = compensacao?.simples.memoria.find((m) => m.id === "simples.ganhoPorHa")?.valor ?? null;
      revisoes.push({
        id: rv.id,
        rotulo: rv.rotulo,
        data: rv.data,
        anosDesdeAcordo: anos,
        deficitPrevistoNoMarco: s.deficitPrevistoNoMarco,
        perdaPrevistaAteMarco: s.perdaPrevistaAteMarco,
        perdaObservada: s.perdaObservada,
        perdaProjetada: s.perdaProjetada,
        perdaRevista: s.perdaRevista,
        perdaFuturaEstimada: s.perdaFuturaEstimada,
        variacao: s.variacao,
        compensacaoSatisfeita: satisfeita,
        saldo: s.saldo,
        variacaoEmAreaHa: ganhoSimples && ganhoSimples > 0 ? s.variacao / ganhoSimples : null,
        custoConcluir,
        notas,
      });
    }
  }

  const restauracao = avaliarRestauracaoAtiva(L, "recuperar", "NT 026/2026, seção 5.4", caso.restauracaoAtiva, {
    areaRecuperar: caso.area.hectares,
    areaCompensacao: compensacao?.areaExigida.valor ?? null,
    tecnicaCompensacao: caso.compensacao.tecnica,
    climaSoCo2Adicional: false,
  });

  return { problemas: L.problemas, perda, compensacao, clima, contaCarbono: conta, proveito, cenarios, conferencia, revisoes, restauracao };
}

/** Há erro bloqueante? */
export function temErro(calculo: Calculo): boolean {
  return calculo.problemas.some((p) => p.nivel === "erro");
}

/** Problemas de um passo, para a interface. */
export function problemasDoPasso(calculo: Calculo, passo: PassoId): Problema[] {
  return calculo.problemas.filter((p) => p.passo === passo);
}
