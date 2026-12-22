/**
 * Versão 1.5.4, testes de aceitação (item H) e da linha da ação civil pública (item B.3). Números do exemplo da seção 9.1
 * da NT 026/2026 de 18/12/2026, conferidos com a nota: R$ 67.626 e R$ 17.756 (seção 8.1); referência de R$ 8.756,
 * R$ 6.567, R$ 5.582 e R$ 4.465 (seção 5.9); desembolso mínimo de R$ 13.465 e saldo climático de R$ 40.370 (seção 9.1).
 */
import { describe, expect, it } from "vitest";
import { TABELAS } from "../../params/src/index";
import {
  aplicarFichaRemota,
  aplicarPadroesDasNotas,
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  aplicarRespostasEmBloco,
  calcularCaso,
  calcularExtrasDesmatamento,
  calcularIncendio,
  calcularMineracao,
  calendarioPagamentos,
  casoVazio,
  dmcNaAcao,
  dmcNasContas,
  exemploIncendioNT027,
  exemploMineracaoComProveito,
  exemploSupressao91,
  exportarCaso,
  gerarFicha,
  gerarMemoria,
  gerarMemoriaIncendio,
  gerarMemoriaMineracao,
  gerarResumoReuniao,
  importarCaso,
  importarQualquer,
  lerFichaRemota,
  pagamentoVazio,
  reais,
  type Caso,
  type Documento,
  VERSAO_ESQUEMA,
} from "../src/index";

const r0 = (v: number | null | undefined): number => Math.round(v ?? NaN);
const txt = (d: Documento): string => JSON.stringify(d.blocos);
const META = { dataEmissao: "2026-12-18", versaoAplicativo: "1.5.4" };
const T = { ...TABELAS, series: { ...TABELAS.series, hoje: "2026-12-18" } };

function caso91(f?: (c: Caso) => void): Caso {
  const c = exemploSupressao91();
  c.conferencia.valorTerra = { valor: 5837, fonte: "NT 026/2026, seção 7.2: Valor da Terra Nua de pastagem plantada", dataBase: null, tabela: null };
  c.rito.areaAppHa = 0;
  c.rito.areaReservaLegalHa = 0;
  c.rito.areaSemAutorizacaoHa = 10;
  for (const k of ["veredaAreaUmida", "ucProtecaoIntegral", "reincidencia", "fraudeDocumental", "quebraEmbargo", "imovelAcima1000ha", "lavouraSemRegenerantes"] as const) c.rito[k] = { resposta: "nao", evidencia: "exemplo 9.1" };
  c.rito.potencialRegeneracao = { resposta: "sim", evidencia: "exemplo 9.1" };
  c.pacote.usoAtual = "pastagem";
  c.pacote.isolamento = { data: "2026-12-10", naoIsolada: false, prova: "exemplo 9.1", inicioRecuperacao: { resposta: "sim", evidencia: "regenerantes na área isolada (hipótese do teste)" } };
  c.danoMoral.referencia.classes = [{ id: "k", areaHa: 10, regime: "fora", fg: 1, ff: 1 }];
  c.danoMoral.referencia.fv = 1;
  c.danoMoral.referencia.fi = 1;
  f?.(c);
  return aplicarPadroesDasNotas(c, T);
}
const arbitrar = (x: Caso, v = 8756): void => {
  x.danoMoral.valorArbitrado = v;
  x.danoMoral.dataBase = "2026-12-10";
  x.danoMoral.gravidadeCulpa = "supressão para pastagem (exemplo)";
};
const ext = (c: Caso) => calcularExtrasDesmatamento(c, calcularCaso(c));

describe("H.1: exemplo 9.1 com R$ 8.756 arbitrados", () => {
  const c = caso91((x) => arbitrar(x));
  const pk = ext(c).pacote;
  it("dois desembolsos de R$ 67.626 e R$ 17.756, com o rótulo do valor arbitrado", () => {
    expect(r0(pk.doisDesembolsos?.dinheiro.valor)).toBe(67626);
    expect(r0(pk.doisDesembolsos?.especie.valor)).toBe(17756);
    expect(pk.doisDesembolsos?.dinheiro.rotulo).toContain("com o dano moral coletivo arbitrado");
  });
  it("R1 e R2 incluem o dano moral coletivo, um por cenário, sem rótulo repetido", () => {
    expect(r0(pk.desembolso?.valor)).toBe(17756);
    expect(pk.r1?.rotulo).toContain("R1, clima em espécie");
    expect(pk.r1ClimaDinheiro?.rotulo).toContain("R1, clima em dinheiro");
    expect(pk.r2?.rotulo).toContain("R2, clima em espécie");
    const rotulos = [pk.r1, pk.r2, pk.r1ClimaDinheiro, pk.r2ClimaDinheiro].map((x) => x?.rotulo);
    expect(new Set(rotulos).size).toBe(4);
  });
  it("referência: R$ 8.756; R$ 6.567 com conduta 0,25; R$ 5.582 com Fi 0,85; R$ 4.465 com a redução motivada máxima, e desembolso mínimo de R$ 13.465", () => {
    expect(r0(ext(caso91()).pacote.dmc.valor?.valor)).toBe(8756);
    const conduta = { adesaoVoluntaria: true, isolamento60dias: true, carRetificado: true, compensacaoPrimeiroAno: true };
    expect(r0(ext(caso91((x) => void (x.danoMoral.referencia.conduta = conduta))).pacote.dmc.valor?.valor)).toBe(6567);
    expect(r0(ext(caso91((x) => ((x.danoMoral.referencia.conduta = conduta), (x.danoMoral.referencia.fi = 0.85)))).pacote.dmc.valor?.valor)).toBe(5582);
    const min = ext(
      caso91((x) => {
        x.pacote.isolamento = { data: "2024-12-10", naoIsolada: false, prova: "hipótese da seção 9.1", inicioRecuperacao: { resposta: "sim", evidencia: "regenerantes na área isolada (hipótese do teste)" } };
        x.pacote.recuperacaoPactuada = 10;
        x.danoMoral.referencia.fi = 0.85;
        x.danoMoral.referencia.conduta = conduta;
        x.danoMoral.referencia.reducao = { valor: 0.15, criterios: ["baixaPerenidade", "semProveito"], motivacao: "Regeneração em curso e ausência de proveito (exemplo)." };
      }),
    ).pacote;
    expect(r0(min.dmc.valor?.valor)).toBe(4465);
    expect(r0(min.desembolso?.valor)).toBe(13465);
  });
  it("saldo climático pendente de R$ 40.370", () => {
    expect(r0(pk.clima.pendente?.valor)).toBe(40370);
  });
  it("a memória para os autos traz o valor arbitrado nos totais, a página de rosto e nenhum R1", () => {
    const m = txt(gerarMemoria(c, calcularCaso(c), META));
    expect(m).toContain("Página de rosto");
    expect(m).toContain("Desembolso em dinheiro, com o dano moral coletivo arbitrado");
    expect(m).toContain(reais(67626));
    expect(m).not.toMatch(/\bR1\b|\bR2\b/);
  });
});

describe("H.2: sem valor arbitrado, os totais usam a referência a arbitrar e a pendência aparece", () => {
  const c = caso91();
  const e = ext(c);
  it("rótulo 'referência a arbitrar' e pendência de arbitramento", () => {
    expect(e.pacote.desembolso?.rotulo).toContain("com o dano moral coletivo, referência a arbitrar");
    expect(e.problemas.some((p) => p.mensagem === "Arbitrar o dano moral coletivo com motivação (NT 026/2026, seção 5.9).")).toBe(true);
    expect(r0(e.pacote.cenariosComDmc.find((x) => x.id === "conta_duas_areas")?.desembolso?.valor)).toBe(9000 + 8756);
  });
  it("o resumo para a reunião leva só o arbitrado: sem a referência, sem R1, R2, margem nem Quadro A13", () => {
    const r = txt(gerarResumoReuniao(c, calcularCaso(c), META));
    expect(r).not.toContain(reais(8756));
    expect(r).not.toMatch(/\bR1\b|\bR2\b|Quadro A13|margem|sensibilidade/i);
    expect(r).toContain("a arbitrar, com motivação");
  });
});

describe("B.3: dano moral coletivo na ação civil pública, com juros desde o evento", () => {
  const c = caso91((x) => {
    arbitrar(x);
    x.marcos.t0 = "2023-12-10";
  });
  it("evento em 10/12/2023 e R$ 8.756 arbitrados em 10/12/2026: juros só desde o evento, pela rotina do intervalo só de juros", () => {
    const j = c.atualizacao?.jurosDmcAcao;
    expect(j?.valor).toBeCloseTo(23.223442, 5);
    expect(j?.fonte).toContain("Selic menos IPCA do mês");
    expect(j?.fonte).toContain("pela taxa legal desde 30/08/2024");
    const a = dmcNaAcao(dmcNasContas({ origem: "arbitrado", valor: 8756, dataBase: "2026-12-10", secao: "NT 026/2026, seção 5.9" }), j, c.marcos.t0, "NT 026/2026, seção 5.9");
    expect(a?.juros.valor).toBeCloseTo(2033.44, 1);
    expect(a?.acao.valor).toBeCloseTo(10789.44, 1);
    expect(a?.passos).toHaveLength(4);
  });
  it("a linha vai à ficha e ao resumo da reunião, e fica fora da memória", () => {
    const calc = calcularCaso(c);
    expect(txt(gerarFicha(c, calc, META))).toContain("Na ação civil pública, o dano moral coletivo com juros desde o evento");
    expect(txt(gerarResumoReuniao(c, calc, META))).toContain("Na ação civil pública, o dano moral coletivo com juros desde o evento");
    expect(txt(gerarMemoria(c, calc, META))).not.toContain("com juros desde o evento:");
  });
  it("a ficha termina com a frase do Conselho Superior", () => {
    expect(txt(gerarFicha(c, calcularCaso(c), META))).toContain("acompanha os autos no controle do Conselho Superior do Ministério Público");
  });
});

describe("H.3: caso de faixa 1 criado do zero pelo rito expresso (6 ha, pastagem, cerrado, isolamento um ano depois)", () => {
  let c = casoVazio("h3");
  c.rito.areaAppHa = 0;
  c.rito.areaReservaLegalHa = 0;
  c.rito.areaSemAutorizacaoHa = 6;
  c.rito.fonteAreas = "ficha hipotética";
  c.area.hectares = 6;
  c.area.fonte = "ficha hipotética";
  c = aplicarRespostasEmBloco(c, "ficha_remota", "ficha hipotética de teste");
  c.marcos.t0 = "2025-06-10";
  c.marcos.t1 = "2026-12-18";
  c.pacote.isolamento = { data: "2026-06-10", naoIsolada: false, prova: "ficha hipotética", inicioRecuperacao: { resposta: "sim", evidencia: "regenerantes na área isolada (hipótese do teste)" } };
  c.fitofisionomia.id = "cerrado_denso_tipico_ralo";
  c.fitofisionomia.descricao = "Cerrado denso, típico e ralo";
  c.fitofisionomia.formacao = "savanica";
  c.pacote.usoAtual = "pastagem";
  c.pacote.municipio = "ARAGUAINA";
  c = aplicarPadroesDasNotas(c, T);
  const calc = calcularCaso(c);
  const e = calcularExtrasDesmatamento(c, calc);
  it("faixa 1 definitiva, sem pendência que impeça o cálculo, e os valores das tabelas com fonte", () => {
    expect(e.rito.faixa).toBe(1);
    expect(e.rito.definitiva).toBe(true);
    expect(calc.problemas.filter((p) => p.nivel === "erro")).toEqual([]);
    expect(c.conferencia.valorTerra.valor).not.toBeNull();
    expect(c.conferencia.valorTerra.fonte).not.toBe("");
    expect(c.perda.prazoRecuperacaoAnos).toBe(15);
  });
  it("linha de 1 ano do Quadro A5 (isolamento um ano depois do evento), compensação, referência e totais", () => {
    expect(e.pacote.linha).toBe(1);
    expect(e.pacote.compensacaoHa?.valor).toBeGreaterThan(0);
    expect(e.pacote.dmc.contas.origem).toBe("referencia");
    expect(e.pacote.desembolso?.valor).toBeGreaterThan(0);
  });
  it("a memória registra as respostas em bloco com a evidência", () => {
    expect(txt(gerarMemoria(c, calc, META))).toContain("Circunstâncias respondidas em bloco pelo técnico, com a evidência: Ficha remota do Radar Ambiental: ficha hipotética de teste.");
  });
});

describe("H.4: circunstância impeditiva e 'não apurado'", () => {
  it("vereda: faixa 3, com o motivo", () => {
    const e = ext(caso91((x) => void (x.rito.veredaAreaUmida = { resposta: "sim", evidencia: "imagem hipotética" })));
    expect(e.rito.faixa).toBe(3);
    expect(e.rito.motivos.join(" ")).toMatch(/vereda/i);
  });
  it("não apurado: faixa provisória e diligência listada", () => {
    const e = ext(caso91((x) => void (x.rito.reincidencia = { resposta: "nao_apurado", evidencia: "" })));
    expect(e.rito.definitiva).toBe(false);
    expect(e.problemas.some((p) => p.codigo === "rito.reincidencia" && /Diligência/.test(p.mensagem))).toBe(true);
  });
  it("o botão em bloco exige fonte e evidência; cada resposta continua editável", () => {
    const c = caso91();
    expect(aplicarRespostasEmBloco(c, "", "algo")).toBe(c);
    expect(aplicarRespostasEmBloco(c, "laudo", "  ")).toBe(c);
    const b = aplicarRespostasEmBloco(c, "laudo", "laudo 12/2026");
    expect(b.rito.veredaAreaUmida).toEqual({ resposta: "nao", evidencia: "Laudo: laudo 12/2026" });
    expect(b.rito.potencialRegeneracao.resposta).toBe("sim");
  });
});

describe("H.6: clima pendente e conversão: três cenários e dois desembolsos com o dano moral coletivo", () => {
  const c = caso91((x) => arbitrar(x));
  const calc = calcularCaso(c);
  const pk = calcularExtrasDesmatamento(c, calc).pacote;
  it("cada forma de cumprir soma o dano moral coletivo ao desembolso e ao esforço", () => {
    for (const cen of calc.cenarios!.lista) {
      const s = pk.cenariosComDmc.find((x) => x.id === cen.id)!;
      expect(r0(s.desembolso?.valor)).toBe(r0(cen.pecunia.valor + 8756));
      expect(r0(s.esforco?.valor)).toBe(r0(cen.esforcoTotal.valor + 8756));
    }
    expect(pk.doisDesembolsos?.especie.rotulo).toContain("com o dano moral coletivo arbitrado");
  });
  it("sem valor e sem referência, o total fica antes do dano moral coletivo e nunca soma R$ 0 escondido", () => {
    const sem = caso91((x) => (x.conferencia.valorTerra = { valor: null, fonte: "", dataBase: null, tabela: null }));
    const p = ext(sem).pacote;
    if (p.dmc.contas.origem === "pendente") {
      expect(p.desembolso?.rotulo).toContain("antes do dano moral coletivo, que falta arbitrar");
      expect(p.cenariosComDmc.every((x) => x.desembolso === null)).toBe(true);
    }
  });
});

describe("H.7: incêndio e mineração com os rótulos novos", () => {
  it("incêndio sem nexo: 'Subtotal antes do dano moral coletivo' e o arbitrado soma-se ao desembolso", () => {
    const c = aplicarReferenciasIncendio(exemploIncendioNT027(), T);
    c.danoMoral.valorArbitrado = 5000;
    c.danoMoral.dataBase = "2026-12-10";
    for (const k of ["contribuicaoCausal", "situacaoSocioeconomica", "extensaoPerenidade", "gravidadeCulpa", "proveitoObtido"] as const) c.danoMoral[k] = "motivação hipotética";
    const r = calcularIncendio(c);
    const cen = r.cenarios[0]!;
    expect(cen.esforco.rotulo).toBe("Subtotal antes do dano moral coletivo");
    expect(cen.comDmc.dinheiroComDmc?.valor).toBeCloseTo(cen.dinheiro.valor + 5000, 2);
    expect(txt(gerarMemoriaIncendio(c, r, META))).toContain("Subtotal antes do dano moral coletivo");
  });
  it("mineração: proveito sem prova, contaminação para perícia e restituição à União já paga; título não cumprido registra-se sem abatimento", () => {
    const c = aplicarReferenciasMineracao(exemploMineracaoComProveito(), T);
    c.proveito.estado = "nao_apurado";
    c.agua.toxico = { resposta: "sim", evidencia: "indício hipotético" };
    c.proveito.pagamentosFederais = [
      { ...pagamentoVazio("p1"), objeto: "minério do período", valor: 10000, documento: "guia hipotética", identidadeReconhecida: true, decisao: "decisão hipotética" },
      { ...pagamentoVazio("p2"), objeto: "acordo hipotético", valor: 5000, documento: "acordo", identidadeReconhecida: true, decisao: "decisão", situacao: "titulo_nao_cumprido" },
    ];
    const r = calcularMineracao(c);
    expect(r.parcelas.find((p) => p.id === "contaminacao")?.estado).toBe("exige_pericia");
    expect(r.parcelas.find((p) => p.id === "proveito")?.estado).toBe("pendente_prova");
    expect(r.cenarios[0]!.esforco.rotulo).toBe("Subtotal antes do dano moral coletivo");
    const m = txt(gerarMemoriaMineracao(c, r, META));
    expect(m).toContain("Título ou acordo ainda não cumprido: registra-se na memória, sem abatimento");
  });
  it("o esquema da mineração sobe para 9 e lê a situação do pagamento", () => {
    const c = exemploMineracaoComProveito();
    c.proveito.pagamentosFederais = [{ ...pagamentoVazio("p"), situacao: "titulo_nao_cumprido" }];
    const ida = importarQualquer(JSON.stringify({ aplicativo: "calculadora-caoma-dano-ambiental", schemaVersion: 9, caso: c }));
    expect((ida.caso as typeof c).proveito.pagamentosFederais[0]?.situacao).toBe("titulo_nao_cumprido");
  });
});

describe("E.1 e E.6: calendário, marcos de cobertura e esquema atual", () => {
  it("parcelas iguais em centavos, mensal e por safra; a última absorve a sobra", () => {
    const m = calendarioPagamentos(1000, { parcelas: 3, primeiroVencimento: "2027-01-31", periodicidade: "mensal" })!;
    expect(m.map((x) => x.vencimento)).toEqual(["2027-01-31", "2027-02-28", "2027-03-31"]);
    expect(m.map((x) => x.valor)).toEqual([333.33, 333.33, 333.34]);
    const s = calendarioPagamentos(17756, { parcelas: 2, primeiroVencimento: "2027-05-10", periodicidade: "safra" })!;
    expect(s.map((x) => x.vencimento)).toEqual(["2027-05-10", "2028-05-10"]);
    expect(calendarioPagamentos(100, { parcelas: null, primeiroVencimento: "2027-01-01", periodicidade: "anual" })).toBeNull();
  });
  it("o resumo da reunião traz o calendário quando o técnico informa o parcelamento", () => {
    const c = caso91((x) => {
      arbitrar(x);
      x.pacote.parcelamento = { parcelas: 4, primeiroVencimento: "2027-03-01", periodicidade: "trimestral" };
    });
    const r = txt(gerarResumoReuniao(c, calcularCaso(c), META));
    expect(r).toContain("Calendário de pagamento, trimestral");
    expect(r).toContain("01/12/2027");
  });
  it("marcos de cobertura na memória, com a vistoria amostral da faixa 1, e ida e volta no esquema atual", () => {
    const c = caso91((x) => {
      x.pacote.marcosCobertura = [{ id: "m1", data: "2031-12-10", indicador: "cobertura nativa (hipotético)", limiar: "70% (hipotético)", metodo: "imagem e fotografias", responsavelTecnico: "engenheiro florestal (hipotético)" }];
    });
    const m = txt(gerarMemoria(c, calcularCaso(c), META));
    expect(m).toContain("indicador: cobertura nativa (hipotético)");
    expect(m).toContain("Vistoria de campo amostral");
    const volta = importarCaso(exportarCaso(c)).caso;
    expect(volta.pacote.marcosCobertura[0]?.limiar).toBe("70% (hipotético)");
    expect(volta.schemaVersion).toBe(VERSAO_ESQUEMA);
  });
});

describe("C.3: ficha remota com as circunstâncias", () => {
  it("as circunstâncias da ficha entram com a evidência; sem evidência, ficam de fora com mensagem", () => {
    const csv = "poligono;area_sem_autorizacao_ha;data_evento;vereda_area_umida;potencial_regeneracao;evidencia_circunstancias\nP-1;6;10/06/2025;nao;sim;ficha 12/2026";
    const { ficha, erros } = lerFichaRemota(csv, TABELAS);
    expect(erros).toEqual([]);
    const r = aplicarFichaRemota(casoVazio("f"), ficha, TABELAS);
    expect(r.caso.rito.veredaAreaUmida).toEqual({ resposta: "nao", evidencia: "Ficha remota (fonte não informada na ficha). ficha 12/2026" });
    expect(r.caso.rito.potencialRegeneracao.resposta).toBe("sim");
    const sem = lerFichaRemota("poligono;vereda_area_umida\nP-1;nao", TABELAS);
    expect(sem.erros.join(" ")).toContain("evidencia_circunstancias");
    expect(sem.ficha.circunstancias).toEqual({});
  });
});
