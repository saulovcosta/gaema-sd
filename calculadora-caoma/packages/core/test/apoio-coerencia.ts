/**
 * Apoio dos testes de coerência (versões 1.5.5 e 1.5.6): caso novo de faixa 1 pelo rito expresso e conferência de que
 * o mesmo rótulo tem o mesmo valor no núcleo, na tela "Para a reunião", na memória, no resumo e na ficha.
 */
import { TABELAS } from "../../params/src/index";
import {
  aplicarPadroesDasNotas,
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  aplicarRespostasEmBloco,
  calcularCaso,
  calcularExtrasDesmatamento,
  calcularIncendio,
  calcularMineracao,
  carbonoPrevisto,
  casoVazio,
  dadosReuniao,
  exemploIncendioNT027,
  exemploMineracaoComProveito,
  exemploSupressao91,
  FONTE_CARBONO_PACOTE,
  FRASE_CORRECAO_DMC,
  gerarFicha,
  gerarMemoria,
  gerarMemoriaIncendio,
  gerarMemoriaMineracao,
  gerarResumoReuniao,
  hectares,
  municipiosVtn,
  nomeOficialMunicipio,
  reais,
  TEXTO_CONFERENCIA_PACOTE,
  valorTerraDoMunicipio,
  type Caso,
  type Documento,
} from "../src/index";

export const r0 = (v: number | null | undefined): number => Math.round(v ?? NaN);
export const txt = (d: Documento): string => JSON.stringify(d.blocos);
export const META = { dataEmissao: "2026-12-18", versaoAplicativo: "1.5.5" };
export const T = { ...TABELAS, series: { ...TABELAS.series, hoje: "2026-12-18" } };

/** Caso novo de faixa 1 pelo rito expresso: áreas, respostas em bloco e os seis dados. */
export function casoExpresso(o: { id: string; ha: number; rl?: number; t0: string; t1: string; isolamento: string | null; fito?: string; uso?: "pastagem" | "abandono"; municipio?: string; col?: 10 | 15 | 25; dmc?: number | null; inicio?: "sim" | "nao" | "nao_apurado" }): Caso {
  let c = casoVazio(o.id);
  const rl = o.rl ?? 0;
  c.rito.areaAppHa = 0;
  c.rito.areaReservaLegalHa = rl;
  c.rito.areaSemAutorizacaoHa = o.ha - rl;
  c.rito.fonteAreas = "ficha hipotética";
  c.area.hectares = o.ha;
  c.area.fonte = "ficha hipotética";
  c = aplicarRespostasEmBloco(c, "ficha_remota", "ficha hipotética de teste");
  c.marcos.t0 = o.t0;
  c.marcos.fonteT0 = "ficha hipotética";
  c.marcos.t1 = o.t1;
  const inicio = o.inicio ?? "sim";
  c.pacote.isolamento = o.isolamento
    ? { data: o.isolamento, naoIsolada: false, prova: "imagem datada hipotética", inicioRecuperacao: { resposta: inicio, evidencia: inicio === "nao_apurado" ? "" : "vistoria hipotética" } }
    : { data: null, naoIsolada: true, prova: "", inicioRecuperacao: { resposta: "nao_apurado", evidencia: "" } };
  const fito = TABELAS.estoques.itens.find((i) => i.id === (o.fito ?? "cerrado_denso_tipico_ralo"))!;
  c.fitofisionomia.id = fito.id;
  c.fitofisionomia.descricao = fito.rotulo;
  c.fitofisionomia.formacao = fito.formacaoSugerida ?? "savanica";
  c.pacote.usoAtual = o.uso ?? "pastagem";
  c.pacote.municipio = o.municipio ?? "ARAGUAINA";
  if (o.col) {
    c.pacote.recuperacaoPactuada = o.col;
    c.perda.prazoRecuperacaoAnos = o.col;
  }
  if (o.dmc) {
    c.danoMoral.valorArbitrado = o.dmc;
    c.danoMoral.dataBase = o.t1;
    c.danoMoral.gravidadeCulpa = "motivação hipotética";
  }
  return aplicarPadroesDasNotas(c, T);
}

export const CASO6 = { id: "c6", ha: 6, t0: "2023-12-10", t1: "2026-12-18", isolamento: "2024-12-10" };

/**
 * 1.5.18 (NT 026/2026, seção 4, e nota do Quadro A5): no caso de 6 ha, o isolamento vem 2 anos e 8 dias antes do acordo,
 * e o fator de 0,42 do quadro vai à data do acordo. Conta refeita aqui, fora do motor.
 */
export const ANOS_ISOLAMENTO_ACORDO_CASO6 = 2 + 8 / 365;
export const FATOR_CASO6 = 0.42 * Math.pow(1.03, ANOS_ISOLAMENTO_ACORDO_CASO6);
export const HA_CASO6 = 6 * FATOR_CASO6;

/**
 * Coerência entre telas e documentos: o mesmo rótulo tem o mesmo valor no núcleo (que alimenta as telas), na tela
 * "Para a reunião", na memória (página de rosto, quadros 3, 4 e 5 e anexo), no resumo e na ficha. Devolve as divergências.
 */
export function divergencias(caso: Caso): string[] {
  const calc = calcularCaso(caso);
  const ex = calcularExtrasDesmatamento(caso, calc);
  const pk = ex.pacote;
  const erros: string[] = [];
  const igual = (rotulo: string, a: number | null | undefined, b: number | null | undefined, tol = 0.5): void => {
    if (a === null || a === undefined || b === null || b === undefined || Math.abs(a - b) > tol) erros.push(`${rotulo}: ${a} × ${b}`);
  };
  const comp = pk.compensacaoHa?.valor;
  const compR = pk.compensacaoReais?.valor;
  igual("área de compensação (pacote × conta)", comp, calc.compensacao?.areaExigida.valor, 0.005);
  igual("custo da compensação (pacote × conta)", compR, calc.compensacao?.custoProjeto?.valor);
  const rec = calc.cenarios?.fazerParcelas[0]?.valor ?? null;
  // 1.5.12: o já pago em outra esfera e a compensação paga em dinheiro saem das obrigações de fazer.
  const ab = (id: string): number => ex.deducoes.porParcela[id] ?? 0;
  igual("obrigações de fazer (cenários × pacote)", calc.cenarios?.fazer.valor, rec !== null && compR !== undefined ? rec + (caso.compensacao.forma === "dinheiro" ? 0 : compR) - ab("recomposicao") - (caso.compensacao.forma === "dinheiro" ? 0 : ab("restauracao")) : null);
  // 1.5.14: sem o parecer sobre a fixação, o cenário da conta fica pendente, e a parcela do clima fica fora do pacote.
  const climaFalta = pk.clima.aApurar !== null;
  if (!climaFalta) igual("esforço antes do dano moral coletivo (pacote × cenário da conta)", pk.antesDmc.esforco?.valor, calc.cenarios?.lista.find((x) => x.id === "conta_duas_areas")?.esforcoTotal.valor);
  if (!climaFalta) igual("desembolso antes do dano moral coletivo (pacote × cenário da conta)", pk.antesDmc.desembolso.valor, calc.cenarios?.lista.find((x) => x.id === "conta_duas_areas")?.pecunia.valor);
  for (const cen of calc.cenarios?.lista ?? []) {
    const s = pk.cenariosComDmc.find((x) => x.id === cen.id);
    if (pk.dmc.contas.valor && !cen.pendente) igual(`desembolso com o dano moral coletivo (${cen.id})`, s?.desembolso?.valor, cen.pecunia.valor + pk.dmc.contas.valor.valor);
  }
  const tela = dadosReuniao(caso, calc, ex, false);
  igual("tela Para a reunião: desembolso", tela.pagar.total?.valor, pk.desembolso?.valor);
  igual("tela Para a reunião: restauração adicional", tela.fazer.restauracaoHa, comp, 0.005);
  const prop = dadosReuniao(caso, calc, ex, true);
  const memoria = txt(gerarMemoria(caso, calc, META));
  const resumo = txt(gerarResumoReuniao(caso, calc, META));
  const ficha = txt(gerarFicha(caso, calc, META));
  // Hectares de restauração adicional: o mesmo número em toda frase que os cita.
  for (const [nome, t] of [["memória", memoria], ["resumo", resumo], ["ficha", ficha]] as const) {
    for (const m of t.matchAll(/([\d.]+,\d{2} ha) de restauração adicional/g)) if (comp !== undefined && m[1] !== hectares(comp)) erros.push(`${nome}: ${m[1]} de restauração adicional × ${hectares(comp)}`);
    for (const m of t.matchAll(/Área exigida \([^"]*\)", "([\d.]+,\d{2} ha)/g)) if (comp !== undefined && m[1] !== hectares(comp)) erros.push(`${nome}: área exigida ${m[1]} × ${hectares(comp)}`);
    for (const m of t.matchAll(/Restauração adicional \(compensação do tempo de perda\)", "quantificada: (R\$ \d{1,3}(?:\.\d{3})*)/g)) if (compR !== undefined && m[1] !== reais(compR)) erros.push(`${nome}: Quadro 3 ${m[1]} × ${reais(compR)}`);
    for (const m of t.matchAll(/"Obrigações de fazer", "(R\$ \d{1,3}(?:\.\d{3})*)"/g)) if (calc.cenarios && m[1] !== reais(calc.cenarios.fazer.valor)) erros.push(`${nome}: obrigações de fazer ${m[1]} × ${reais(calc.cenarios.fazer.valor)}`);
    for (const m of t.matchAll(/"Compensação", "([\d.]+,\d{2} ha)[^"]*?; (R\$ \d{1,3}(?:\.\d{3})*)"/g)) {
      if (comp !== undefined && m[1] !== hectares(comp)) erros.push(`${nome}: Quadro 5 ${m[1]} × ${hectares(comp)}`);
      if (compR !== undefined && m[2] !== reais(compR)) erros.push(`${nome}: Quadro 5 ${m[2]} × ${reais(compR)}`);
    }
    for (const m of t.matchAll(/A calculadora usa a área que a conta pede \(([\d.]+,\d{2} ha)\)/g)) if (comp !== undefined && m[1] !== hectares(comp)) erros.push(`${nome}: aviso ${m[1]} × ${hectares(comp)}`);
    for (const m of t.matchAll(/(\d[\d.]*,\d{2} ha), que custam cerca de (R\$ \d{1,3}(?:\.\d{3})*)/g)) {
      if (comp !== undefined && m[1] !== hectares(comp)) erros.push(`${nome}: linguagem simples ${m[1]} × ${hectares(comp)}`);
      if (compR !== undefined && m[2] !== reais(compR)) erros.push(`${nome}: linguagem simples ${m[2]} × ${reais(compR)}`);
    }
  }
  // Esforço e desembolso da página de rosto e do Quadro 5 da memória: os totais da memória.
  const totalMem = pk.dmc.contas.origem === "arbitrado" || pk.dmc.contas.origem === "afastado" ? pk : pk.antesDmc;
  if (totalMem.esforco) {
    for (const m of memoria.matchAll(/"Esforço total[^"]*", "(R\$ \d{1,3}(?:\.\d{3})*)/g)) if (m[1] !== reais(totalMem.esforco.valor)) erros.push(`memória: esforço ${m[1]} × ${reais(totalMem.esforco.valor)}`);
  }
  if (totalMem.desembolso) {
    for (const m of memoria.matchAll(/"Desembolso em dinheiro[^"]*", "(?:soma parcial de )?(R\$ \d{1,3}(?:\.\d{3})*)/g)) if (m[1] !== reais(totalMem.desembolso.valor)) erros.push(`memória: desembolso ${m[1]} × ${reais(totalMem.desembolso.valor)}`);
  }
  if (prop.pagar.total) {
    const m = /(?:Desembolso|Pagamento) em dinheiro[^:]*: (?:soma parcial de )?(R\$ \d{1,3}(?:\.\d{3})*)\./.exec(resumo);
    if (climaFalta && Math.abs(prop.pagar.total.valor) < 0.005) {
      if (!/em dinheiro[^:]*: a apurar\./.test(resumo)) erros.push("resumo: desembolso sem o clima deveria sair a apurar");
    } else if (!m || m[1] !== reais(prop.pagar.total.valor)) erros.push(`resumo: desembolso ${m?.[1]} × ${reais(prop.pagar.total.valor)}`);
  }
  // O cenário em que o clima se cumpre em espécie não pode cobrar em dinheiro o que o pacote dá como satisfeito.
  if (pk.clima.emEspecie) {
    const conta = calc.cenarios?.lista.find((x) => x.id === "conta_duas_areas");
    if (conta && !conta.pendente) igual("clima em espécie: saldo do cenário da conta × desembolso do pacote", conta.pecunia.valor, pk.antesDmc.desembolso.valor);
  }
  // 1.5.6: o pendente até a medição do cenário da conta é o saldo climático pendente do pacote, e o custo de executar
  // do resumo é o das obrigações de fazer.
  const contaC = calc.cenarios?.lista.find((x) => x.id === "conta_duas_areas");
  if (contaC?.pendenteMedicao && contaC.saldoClimaTCO2.valor < 1e-9 && pk.clima.pendente) igual("pendente até a medição × saldo climático pendente", contaC.pendenteMedicao.valor, pk.clima.pendente.valor);
  if (calc.cenarios) {
    const m = /Custo estimado da execução, pela referência da nota: (R\$ \d{1,3}(?:\.\d{3})*)/.exec(resumo);
    if (!m || m[1] !== reais(calc.cenarios.fazer.valor)) erros.push(`resumo: custo de executar ${m?.[1]} × ${reais(calc.cenarios.fazer.valor)}`);
  }
  return erros;
}

