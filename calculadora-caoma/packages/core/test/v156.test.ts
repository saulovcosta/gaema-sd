/**
 * Versão 1.5.6, testes de aceitação. A linha do isolamento no Quadro A5 só vale com o início da recuperação
 * comprovado (NT 026/2026, seção 5.3, e fonte do Quadro A5 na versão de 18/12/2026, 13h30); carbono previsto sem
 * aparência de quitação; custo de executar no resumo; alternativa escolhida na ficha; rótulos dos totais.
 */
import { describe, expect, it } from "vitest";
import {
  ALTERNATIVA_A_PREENCHER,
  AVISO_SEM_INICIO,
  calcularCaso,
  calcularExtrasDesmatamento,
  dmcNaAcao,
  dmcNasContas,
  exemploSupressao91,
  aplicarPadroesDasNotas,
  FRASE_FICHA_AUTOS,
  FRASE_PACOTE_TRAJETORIA,
  gerarFicha,
  gerarMemoria,
  gerarResumoReuniao,
  importarCaso,
  exportarCaso,
  REGRAS_DE_APLICACAO,
  REGRA_INTERPOLACAO_A5,
  fatorDoQuadroA5,
  hectares,
  reais,
  type Caso,
  VERSAO_ESQUEMA,
} from "../src/index";
import { CASO6, casoExpresso, divergencias, HA_CASO6, META, r0, T, txt } from "./apoio-coerencia";

function caso91(arbitrar: boolean): Caso {
  const c = exemploSupressao91();
  c.conferencia.valorTerra = { valor: 5837, fonte: "NT 026/2026, seção 7.2", dataBase: null, tabela: null };
  c.rito.areaAppHa = 0;
  c.rito.areaReservaLegalHa = 0;
  c.rito.areaSemAutorizacaoHa = 10;
  for (const k of ["veredaAreaUmida", "ucProtecaoIntegral", "reincidencia", "fraudeDocumental", "quebraEmbargo", "imovelAcima1000ha", "lavouraSemRegenerantes"] as const) c.rito[k] = { resposta: "nao", evidencia: "exemplo 9.1" };
  c.rito.potencialRegeneracao = { resposta: "sim", evidencia: "exemplo 9.1" };
  c.pacote.usoAtual = "pastagem";
  c.danoMoral.referencia.classes = [{ id: "k", areaHa: 10, regime: "fora", fg: 1, ff: 1 }];
  c.danoMoral.referencia.fv = 1;
  c.danoMoral.referencia.fi = 1;
  if (arbitrar) {
    c.danoMoral.valorArbitrado = 8756;
    c.danoMoral.dataBase = "2026-12-10";
    c.danoMoral.gravidadeCulpa = "supressão para pastagem (exemplo)";
  }
  return aplicarPadroesDasNotas(c, T);
}

describe("G.1: exemplo 9.1 com R$ 8.756 arbitrados", () => {
  const c = caso91(true);
  const calc = calcularCaso(c);
  const pk = calcularExtrasDesmatamento(c, calc).pacote;
  it("R$ 67.626, R$ 17.756, saldo climático de R$ 40.370 e coerência", () => {
    expect(r0(pk.doisDesembolsos?.dinheiro.valor)).toBe(67626);
    expect(r0(pk.doisDesembolsos?.especie.valor)).toBe(17756);
    expect(r0(pk.clima.pendente?.valor)).toBe(40370);
    expect(divergencias(c)).toEqual([]);
  });
  it("desembolso mínimo de R$ 13.465 e juros da ação de R$ 2.033,44", () => {
    const m = caso91(false);
    m.pacote.isolamento = { data: "2024-12-10", naoIsolada: false, prova: "hipótese da seção 9.1", inicioRecuperacao: { resposta: "sim", evidencia: "regenerantes (hipótese)" } };
    m.pacote.recuperacaoPactuada = 10;
    m.danoMoral.referencia.fi = 0.85;
    m.danoMoral.referencia.conduta = { adesaoVoluntaria: true, isolamento60dias: true, carRetificado: true, compensacaoPrimeiroAno: true };
    m.danoMoral.referencia.reducao = { valor: 0.15, criterios: ["baixaPerenidade", "semProveito"], motivacao: "Regeneração em curso e ausência de proveito (exemplo)." };
    expect(r0(calcularExtrasDesmatamento(m, calcularCaso(m)).pacote.desembolso?.valor)).toBe(13465);
    const j = caso91(true);
    j.marcos.t0 = "2023-12-10";
    const a = dmcNaAcao(dmcNasContas({ origem: "arbitrado", valor: 8756, dataBase: "2026-12-10", secao: "NT 026/2026, seção 5.9" }), j.atualizacao?.jurosDmcAcao, j.marcos.t0, "NT 026/2026, seção 5.9");
    expect(a?.juros.valor).toBeCloseTo(2033.44, 1);
  });
});

describe("A: linha do isolamento só com o início da recuperação comprovado (caso de 6 ha)", () => {
  const rodar = (inicio: "sim" | "nao" | "nao_apurado", t1 = CASO6.t1) => {
    const c = casoExpresso({ ...CASO6, t1, inicio });
    const calc = calcularCaso(c);
    const ex = calcularExtrasDesmatamento(c, calc);
    return { c, calc, ex, pk: ex.pacote };
  };
  it("sim, com evidência: linha de 1 ano levada ao acordo (1.5.18), 2,68 ha e R$ 5.103, sem aviso", () => {
    const { c, calc, pk, ex } = rodar("sim");
    expect(pk.linha).toBe(1);
    expect(pk.compensacaoHa?.valor).toBeCloseTo(HA_CASO6, 6);
    expect(r0(pk.compensacaoReais?.valor)).toBe(r0(HA_CASO6 * (c.compensacao.custoPorHa.valor as number)));
    expect(r0(pk.compensacaoReais?.valor)).toBe(5103);
    expect(calc.perda?.inicio?.origem).toBe("isolamento");
    expect(ex.problemas.some((p) => p.codigo === "pacote.semInicio")).toBe(false);
    expect(divergencias(c)).toEqual([]);
  });
  it("não: a recuperação conta-se do acordo; 8 dias depois dos 3 anos, interpola-se entre as linhas de 3 e 5 anos: 3,01 ha", () => {
    const { c, calc, pk, ex } = rodar("nao");
    expect(pk.linha).toBeNull();
    expect(pk.fatorA5?.interpolado).toBe(true);
    expect(pk.fatorA5?.inferior).toBe(3);
    expect(pk.fatorA5?.superior).toBe(5);
    const anos = pk.tempoIsolamento!.valor;
    expect(pk.fator?.valor).toBeCloseTo(0.5 + (0.09 * (anos - 3)) / 2, 12);
    expect(pk.fator?.valor).toBeCloseTo(0.501, 3);
    expect(hectares(pk.compensacaoHa!.valor)).toBe("3,01 ha");
    expect(calc.compensacao?.areaExigida.valor).toBeCloseTo(pk.compensacaoHa!.valor, 9);
    expect(calc.perda?.inicio).toBeUndefined();
    const aviso = ex.problemas.find((p) => p.codigo === "pacote.semInicio");
    expect(aviso?.mensagem).toBe(`${AVISO_SEM_INICIO}.`);
    expect(divergencias(c)).toEqual([]);
  });
  it("não, com o acordo exatamente três anos depois do evento: linha de 3 anos, 3,00 ha (6 × 0,50)", () => {
    const { c, pk } = rodar("nao", "2026-12-10");
    expect(pk.linha).toBe(3);
    expect(pk.compensacaoHa?.valor).toBeCloseTo(3, 6);
    expect(divergencias(c)).toEqual([]);
  });
  it("não apurado: linha do tempo até o acordo e a pendência com a diligência, também na página de rosto", () => {
    const { c, calc, pk, ex } = rodar("nao_apurado", "2026-12-10");
    expect(pk.compensacaoHa?.valor).toBeCloseTo(3, 6);
    const aviso = ex.problemas.find((p) => p.codigo === "pacote.semInicio");
    expect(aviso?.mensagem).toContain("Diligência: Comprovar regenerantes na área isolada: vistoria, fotografias georreferenciadas ou imagem.");
    expect(txt(gerarMemoria(c, calc, META))).toContain("Comprovar regenerantes na área isolada");
    expect(divergencias(c)).toEqual([]);
  });
  it("sim sem evidência não vale como prova", () => {
    const c = casoExpresso({ ...CASO6, inicio: "sim" });
    c.pacote.isolamento.inicioRecuperacao.evidencia = "";
    expect(calcularExtrasDesmatamento(c, calcularCaso(c)).pacote.fatorA5?.inferior).toBe(3);
  });
  it("memória: rótulo do tempo até o início da recuperação e a frase da seção 8.2", () => {
    const { c, calc } = rodar("sim");
    const m = txt(gerarMemoria(c, calc, META));
    expect(m).toContain("Linha do Quadro A5 (tempo entre o evento e o início da recuperação)");
    expect(m).toContain(FRASE_PACOTE_TRAJETORIA);
    expect(m).toContain("Tempo entre o evento e o acordo");
  });
  it("faixa 2 com início antecipado informado e déficit observado maior que o projetado: segue a trajetória observada", () => {
    const c = casoExpresso({ ...CASO6, id: "f2", inicio: "sim" });
    c.rito.lavouraSemRegenerantes = { resposta: "sim", evidencia: "imagem hipotética" };
    c.perda.inicioAntecipado = { data: "2024-12-10", deficitNoAcordo: 0.97, prova: "vistoria hipotética" };
    const calc = calcularCaso(c);
    expect(calcularExtrasDesmatamento(c, calc).rito.faixa).toBe(2);
    expect(calc.perda?.inicio).toEqual(expect.objectContaining({ origem: "informado", deficitNoAcordo: 0.97 }));
    expect(calc.perda?.passada.conta).toContain("0,97");
  });
  it("o botão em bloco não responde à pergunta, e o arquivo guarda a resposta (esquema 13)", () => {
    const c = casoExpresso({ ...CASO6, inicio: "nao" });
    const volta = importarCaso(exportarCaso(c)).caso;
    expect(volta.schemaVersion).toBe(VERSAO_ESQUEMA);
    expect(volta.pacote.isolamento.inicioRecuperacao).toEqual({ resposta: "nao", evidencia: "vistoria hipotética" });
    const antigo = JSON.parse(exportarCaso(c));
    delete antigo.caso.pacote.isolamento.inicioRecuperacao;
    antigo.schemaVersion = 12;
    antigo.caso.schemaVersion = 12;
    expect(importarCaso(antigo).caso.pacote.isolamento.inicioRecuperacao).toEqual({ resposta: "nao_apurado", evidencia: "" });
  });
  it("Sobre: a regra do isolamento pede a prova do início da recuperação", () => {
    const r = REGRAS_DE_APLICACAO.find((x) => x.id === "isolamento-pacote");
    expect(r?.regra).toContain("Sem a prova de regenerantes");
  });
});

describe("B: carbono previsto sem aparência de quitação", () => {
  const c = casoExpresso(CASO6);
  const calc = calcularCaso(c);
  const docs = [gerarMemoria(c, calc, META), gerarResumoReuniao(c, calc, META), gerarFicha(c, calc, META)].map(txt);
  it("Quadro 4: créditos previstos, saldo previsto e a linha pendente até a medição", () => {
    const m = docs[0]!;
    expect(m).toContain("débito − créditos previstos; mínimo zero");
    expect(m).toContain("Saldo climático previsto em dinheiro");
    expect(m).toContain(`Pendente até a medição nos marcos","${reais(21606)} (879 tCO₂ ainda não creditados)`);
    const conta = calc.cenarios!.lista.find((x) => x.id === "conta_duas_areas")!;
    expect(conta.pendenteMedicao?.valor).toBeCloseTo(calc.clima!.valorIntegral.valor, 6);
  });
  it("busca automática: 'quitado' ou 'zero' nunca afirmam o saldo climático satisfeito antes da medição", () => {
    const achados: string[] = [];
    for (const t of docs) {
      for (const frase of t.split(/(?<=[.;])\s|","/)) {
        if (!/clim|carbono|tCO/i.test(frase)) continue;
        if (/quitad|\bzero\b/i.test(frase) && !/n[ãa]o vale R\$ 0 nem está quitado|mínimo zero|não fixa data de quitação/.test(frase)) achados.push(frase.slice(0, 200));
      }
    }
    expect(achados).toEqual([]);
  });
});

describe("C: resumo para a reunião", () => {
  it("6 ha: custo de executar com o detalhe e 'Pagamento em dinheiro, antes do dano moral coletivo: R$ 0.'", () => {
    const c = casoExpresso(CASO6);
    const r = txt(gerarResumoReuniao(c, calcularCaso(c), META));
    expect(r).toContain(`Custo estimado da execução, pela referência da nota: ${reais(16549)} (recuperação dos 6,00 ha, ${reais(11446)}; restauração adicional, ${reais(5103)}). O custo real depende do projeto e do orçamento do caso.`);
    expect(r).toContain("Pagamento em dinheiro, antes do dano moral coletivo: R$ 0.");
    expect(r).not.toContain("pendente de arbitramento:");
  });
});

describe("D: ficha interna", () => {
  it("vazio: 'A preencher antes da juntada'; preenchido: o texto, com a versão do cálculo e a data; frase dos autos", () => {
    const c = casoExpresso(CASO6);
    expect(txt(gerarFicha(c, calcularCaso(c), META))).toContain(ALTERNATIVA_A_PREENCHER);
    c.pacote.alternativaEscolhida = "Clima em espécie, pela conta de carbono (motivação hipotética).";
    const f = txt(gerarFicha(c, calcularCaso(c), META));
    expect(f).toContain("Clima em espécie, pela conta de carbono (motivação hipotética).");
    expect(f).toContain("1, emitida em 18/12/2026");
    expect(f).toContain(FRASE_FICHA_AUTOS);
    expect(FRASE_FICHA_AUTOS).toBe("Documento de trabalho do órgão de execução, com as margens do Quadro A13. Fica fora dos autos até a celebração do termo. Celebrado o compromisso, a ficha da versão usada na decisão, com a motivação da alternativa escolhida, junta-se ao procedimento e acompanha os autos no controle do Conselho Superior do Ministério Público.");
    expect(txt(gerarMemoria(c, calcularCaso(c), META))).not.toContain("motivação hipotética");
    expect(txt(gerarResumoReuniao(c, calcularCaso(c), META))).not.toContain("motivação hipotética");
  });
});

describe("E: totais na data-base e desembolso atualizado à parte", () => {
  it("Sobre e quadro de atualização com os nomes próprios", () => {
    expect(REGRAS_DE_APLICACAO.map((r) => r.regra).join(" ")).toContain("Os totais estão na data-base. A pecúnia atualizada aparece à parte, como desembolso atualizado para a data da proposta, e não se soma de novo.");
    const c = caso91(true);
    const m = txt(gerarMemoria(c, calcularCaso(c), META));
    expect(m).not.toContain("fora dos totais");
    if (m.includes("Correção e juros por parcela")) expect(m).toContain("Desembolso atualizado para a data da proposta");
  });
});

describe("Interpolação do Quadro A5 (nota do quadro, NT 026/2026 das 14h20)", () => {
  const c0 = casoExpresso(CASO6);
  const tab = c0.pacote.quadroA5;
  it("linhas exatas, abaixo de 1 ano, entre linhas em todas as colunas e acima de 10 anos", () => {
    expect(fatorDoQuadroA5(tab, 3, 15, true)?.valor).toBe(0.5);
    expect(fatorDoQuadroA5(tab, 0.4, 15, true)?.valor).toBe(0.42);
    expect(fatorDoQuadroA5(tab, 0.4, 15, true)?.descricao).toContain("primeira linha");
    expect(fatorDoQuadroA5(tab, 4, 10, true)?.valor).toBeCloseTo(0.475, 12);
    expect(fatorDoQuadroA5(tab, 4, 25, true)?.valor).toBeCloseTo(0.675, 12);
    expect(fatorDoQuadroA5(tab, 7.5, 15, true)?.valor).toBeCloseTo(0.72, 12);
    expect(fatorDoQuadroA5(tab, 2, 15, false)?.valor).toBeCloseTo(0.62, 12);
    expect(fatorDoQuadroA5(tab, 10.01, 15, true)).toBeNull();
  });
  it("compensação mínima e saldo garantido também interpolados (caso de 6 ha com não)", () => {
    const c = casoExpresso({ ...CASO6, inicio: "nao" });
    const pk = calcularExtrasDesmatamento(c, calcularCaso(c)).pacote;
    const anos = pk.tempoIsolamento!.valor;
    const f10 = 0.43 + (0.09 * (anos - 3)) / 2;
    const f15 = 0.5 + (0.09 * (anos - 3)) / 2;
    const f25 = 0.63 + (0.09 * (anos - 3)) / 2;
    expect(pk.saldoGarantido?.minimoHa.valor).toBeCloseTo(6 * f10, 9);
    expect(pk.saldoGarantido?.saldoHa.valor).toBeCloseTo(6 * (f15 - f10), 9);
    expect(pk.saldoGarantido?.lentaHa.valor).toBeCloseTo(6 * (f25 - f10), 9);
  });
  it("a memória mostra as linhas usadas, os fatores, o tempo exato, a conta e a fonte", () => {
    const c = casoExpresso({ ...CASO6, inicio: "nao" });
    const m = txt(gerarMemoria(c, calcularCaso(c), META));
    expect(m).toContain("entre as linhas de 3 e 5 anos (3,02 anos, interpolação linear)");
    expect(m).toMatch(/0,50 \+ \(0,59 − 0,50\) × \(3,02\d* − 3\) ÷ \(5 − 3\) = 0,5010/);
    expect(m).toContain("NT 026/2026, nota do Quadro A5");
    expect(m).toContain(REGRA_INTERPOLACAO_A5);
    expect(divergencias(c)).toEqual([]);
  });
  it("acima de 10 anos: faixa 2, pendência e fator pela memória com as premissas do quadro", () => {
    const c = casoExpresso({ id: "a10", ha: 6, t0: "2015-06-10", t1: "2026-12-18", isolamento: null });
    const calc = calcularCaso(c);
    const ex = calcularExtrasDesmatamento(c, calc);
    expect(ex.rito.faixa).toBe(2);
    expect(ex.rito.motivos.join(" ")).toMatch(/10 anos/);
    expect(ex.problemas.some((p) => p.codigo === "pacote.foraA5" && p.mensagem.startsWith("Calcular o fator com as premissas do Quadro A5 (caso acima de 10 anos)"))).toBe(true);
    expect(ex.pacote.tabelado).toBe(false);
    expect(calc.compensacao?.areaExigida.valor).toBeGreaterThan(0);
  });
});
