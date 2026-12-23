/**
 * Versão 1.5.8, testes de aceitação: parcelas sem indício e dano moral coletivo a arbitrar fora da memória parcial;
 * textos de regra fiéis às NTs; juros do proveito desde a realização; recuperação por condução no incêndio; mercúrio e
 * reconformação conforme as decisões do usuário; autonomia das notas; exemplos sem mudança.
 */
import { describe, expect, it } from "vitest";
import {
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  calcularCaso,
  calcularExtrasDesmatamento,
  calcularIncendio,
  calcularMineracao,
  exemploIncendioNT027,
  exemploIncendioResidual,
  exemploMineracaoComProveito,
  exemploMineracaoNT028,
  exemploSupressao91,
  exportarQualquer,
  fatorDoQuadroA5,
  gerarFicha,
  gerarFichaModulo,
  gerarMemoria,
  gerarMemoriaIncendio,
  gerarMemoriaMineracao,
  gerarPropostaIncendio,
  gerarPropostaMineracao,
  gerarQuesitos,
  gerarResumoReuniaoModulo,
  gerarComunicacaoMineracao,
  importarQualquer,
  NOME_ESTADO,
  pagamentoVazio,
  prazoReconformacao,
  REGRAS_DE_APLICACAO,
  TOXICO_NAO_SE_APLICA,
  type Documento,
} from "../src/index";
import { CASO6, casoExpresso, HA_CASO6, META, r0, T, txt } from "./apoio-coerencia";
import { incendio158, mineracao158 } from "./apoio-modulos";

const regra = (id: string): string => REGRAS_DE_APLICACAO.find((r) => r.id === id)!.regra;
const docsIncendio = (c = incendio158()): Documento[] => {
  const k = calcularIncendio(c);
  return [gerarMemoriaIncendio(c, k, META), gerarPropostaIncendio(c, k, META), gerarQuesitos("incendio", c, META), gerarResumoReuniaoModulo(c, k, META), gerarFichaModulo(c, k, META)];
};
const docsMineracao = (c = mineracao158()): Documento[] => {
  const k = calcularMineracao(c);
  return [gerarMemoriaMineracao(c, k, META), gerarPropostaMineracao(c, k, META), gerarQuesitos("mineracao", c, META), gerarResumoReuniaoModulo(c, k, META), gerarFichaModulo(c, k, META), gerarComunicacaoMineracao(c, k, META)];
};

describe("F.1: exemplos das notas de 22/12/2026", () => {
  it("incêndio R$ 7.601 e R$ 13.061; mineração R$ 70.854 e R$ 190.854", () => {
    expect(r0(calcularIncendio(aplicarReferenciasIncendio(exemploIncendioNT027(), T)).cenarios[0]?.esforco.valor)).toBe(7601);
    expect(r0(calcularIncendio(aplicarReferenciasIncendio(exemploIncendioResidual(), T)).cenarios[0]?.esforco.valor)).toBe(13061);
    expect(r0(calcularMineracao(aplicarReferenciasMineracao(exemploMineracaoNT028(), T)).cenarios[0]?.esforco.valor)).toBe(70854);
    expect(r0(calcularMineracao(aplicarReferenciasMineracao(exemploMineracaoComProveito(), T)).cenarios[0]?.esforco.valor)).toBe(190854);
  });
  it("9.1: R$ 37.500, R$ 59.720 e R$ 77.870 nas formas de cumprir", () => {
    const c = calcularCaso(exemploSupressao91());
    expect(c.cenarios?.lista.map((x) => r0(x.esforcoTotal.valor))).toEqual([37500, 59720, 77870]);
  });
  it("caso de 6 ha: 2,68 ha com sim (0,42 levado do isolamento ao acordo, 1.5.18); 3,01 ha com não e com não apurado", () => {
    const ha = (inicio: "sim" | "nao" | "nao_apurado") => {
      const c = casoExpresso({ ...CASO6, inicio });
      return calcularExtrasDesmatamento(c, calcularCaso(c)).pacote.compensacaoHa?.valor;
    };
    expect(ha("sim")).toBeCloseTo(HA_CASO6, 6);
    expect(HA_CASO6).toBeCloseTo(2.675, 3);
    expect(ha("nao")).toBeCloseTo(3.01, 2);
    expect(ha("nao_apurado")).toBeCloseTo(3.01, 2);
  });
});

describe("F.2: Quadro A5 nos limites", () => {
  const tab = casoExpresso(CASO6).pacote.quadroA5;
  it("abaixo de 1 ano, exatamente em 1, 3, 5 e 10 anos, entre duas linhas e acima de 10 anos", () => {
    expect(fatorDoQuadroA5(tab, 0.3, 15, true)?.valor).toBe(fatorDoQuadroA5(tab, 1, 15, true)?.valor);
    for (const a of [1, 3, 5, 10]) expect(fatorDoQuadroA5(tab, a, 15, true)?.interpolado ?? false).toBe(false);
    const f3 = fatorDoQuadroA5(tab, 3, 15, true)!.valor;
    const f5 = fatorDoQuadroA5(tab, 5, 15, true)!.valor;
    expect(fatorDoQuadroA5(tab, 4, 15, true)?.valor).toBeCloseTo((f3 + f5) / 2, 12);
    expect(fatorDoQuadroA5(tab, 10, 15, true)).not.toBeNull();
    expect(fatorDoQuadroA5(tab, 10.5, 15, true)).toBeNull();
  });
  it("critério confirmado de faixa 3 nunca é rebaixado pela regra temporal", () => {
    const c = casoExpresso({ ...CASO6, t0: "2015-06-10" });
    c.rito.reincidencia = { resposta: "sim", evidencia: "hipotético" };
    const ex = calcularExtrasDesmatamento(c, calcularCaso(c));
    expect(ex.rito.faixa).toBe(3);
    expect(ex.rito.faixaMinima).toBe(3);
  });
});

describe("A e F.3: incêndio novo de faixa 1 sem combate, proveito ou fauna", () => {
  const c = incendio158();
  const k = calcularIncendio(c);
  it("faixa 1 definitiva, sem erro, memória sem 'parcial' e dano moral coletivo a arbitrar", () => {
    expect(k.rito.faixa).toBe(1);
    expect(k.rito.definitiva).toBe(true);
    expect(k.problemas.filter((p) => p.nivel === "erro")).toEqual([]);
    const m = txt(gerarMemoriaIncendio(c, k, META));
    expect(m).not.toMatch(/Memória parcial|Cálculo incompleto|\(parcial\)/);
    expect(k.parcelas.find((p) => p.id === "dano_moral")?.estado).toBe("a_arbitrar");
    for (const id of ["combate", "proveito"]) expect(k.parcelas.find((p) => p.id === id)?.estado).toBe("sem_indicio");
    expect(k.parcelas.find((p) => p.id === "fauna")).toBeUndefined();
    expect(NOME_ESTADO.sem_indicio).toBe("sem indício: fora da conta, sem quitação");
  });
  it("recuperação pela condução: área queimada × custo da Portaria corrigida, com a fonte", () => {
    const rec = k.parcelas.find((p) => p.id === "recuperacao")!;
    expect(rec.estado).toBe("quantificada");
    expect(rec.valor?.valor).toBeCloseTo(40 * (c.recuperacao.custoPorHa.valor as number), 6);
    expect(c.recuperacao.custoPorHa.fonte).toMatch(/Portaria Ibama nº 118\/2022/);
  });
  it("proposta com hectares, técnica e custo estimado; dano moral coletivo a arbitrar, com motivação", () => {
    const pr = txt(gerarPropostaIncendio(c, k, META));
    expect(pr).toContain("Recuperar 40,00 ha");
    expect(pr).toMatch(/Implantar 1,47 ha de restauração adicional, em área equivalente \(custo estimado de R\$ [\d.]+\)/);
    expect(pr).toContain("Dano moral coletivo: a arbitrar, com motivação.");
    expect(pr).toContain("sem indício, fora da conta e sem quitação");
  });
  it("variante: ignição indeterminada, memória sem imputação e dever de conservação registrado", () => {
    const ci = incendio158({ nexo: "indeterminada" });
    const ki = calcularIncendio(ci);
    expect(ki.imputacao.permitida).toBe(false);
    const doc = gerarMemoriaIncendio(ci, ki, META);
    expect(doc.titulo).toContain("sem imputação");
    expect(txt(doc)).toContain("O dever de conservação");
    expect(txt(gerarPropostaIncendio(ci, ki, META))).toContain("Documento bloqueado");
  });
  it("variante: sobreposição com área desmatada leva a sugestão do Gaema, sem mudar a faixa", () => {
    const cs = incendio158({ sobreposto: true });
    const ks = calcularIncendio(cs);
    expect(ks.rito.faixa).toBe(1);
    expect(ks.atribuicao.sugestoes.find((s) => s.orgao === "gaema")?.situacao).toBe("sugerida");
  });
  it("sem respostas para combate, proveito e fauna: pendentes de prova, com diligência", () => {
    const cn = incendio158({ semRespostas: true });
    const kn = calcularIncendio(cn);
    for (const id of ["combate", "proveito", "fauna"]) expect(kn.parcelas.find((p) => p.id === id)?.estado).toBe("pendente_prova");
  });
});

describe("A e F.4: mineração nova de faixa 1 com proveito provado", () => {
  const c = mineracao158();
  c.agua.toxico = { resposta: "nao_apurado", evidencia: "" };
  const k = calcularMineracao(c);
  it("faixa 1, mercúrio não se aplica, proveito de 6.000 m³ × R$ 30, sem desconto de custos (1.5.18), e memória sem 'parcial'", () => {
    expect(k.rito.faixa).toBe(1);
    expect(k.rito.definitiva).toBe(true);
    expect(k.rito.criterios.find((x) => x.id === "toxico")?.evidencia).toBe(TOXICO_NAO_SE_APLICA);
    expect(k.parcelas.find((p) => p.id === "proveito")?.valor?.valor).toBe(6000 * 30);
    expect(txt(gerarMemoriaMineracao(c, k, META))).not.toMatch(/Memória parcial|Cálculo incompleto|\(parcial\)/);
  });
  it("variante: garimpo com mercúrio não apurado fica pendente de perícia e fora da faixa 1", () => {
    const g = mineracao158({ garimpo: true });
    const kg = calcularMineracao(g);
    expect(kg.parcelas.find((p) => p.id === "contaminacao")?.estado).toBe("exige_pericia");
    expect(kg.rito.faixaMinima).toBeGreaterThan(1);
  });
  it("pagamento federal parcial comprovado abate pelo mesmo objeto; CFEM não abate", () => {
    const x = mineracao158();
    x.proveito.pagamentosFederais = [
      { ...pagamentoVazio("p"), tipo: "restituicao", objeto: "cascalho do período", valor: 10000, documento: "guia hipotética", identidadeReconhecida: true, decisao: "decisão hipotética" },
      { ...pagamentoVazio("cf"), tipo: "cfem", valor: 5000, documento: "guia CFEM hipotética" },
    ];
    expect(calcularMineracao(x).parcelas.find((p) => p.id === "proveito")?.valor?.valor).toBe(6000 * 30 - 10000);
  });
  it("reconformação pela data prevista: D em anos do acordo até ela", () => {
    const x = mineracao158();
    x.reconformacao.dataConclusao = "2027-12-18";
    expect(prazoReconformacao(x)).toBeCloseTo(1, 6);
    x.reconformacao.dataConclusao = x.datas.acordo;
    expect(prazoReconformacao(x)).toBe(0);
  });
});

describe("F.6: autonomia das notas", () => {
  it("nenhum documento do incêndio ou da mineração cita a NT 026/2026", () => {
    for (const d of [...docsIncendio(), ...docsMineracao(), ...docsIncendio(aplicarReferenciasIncendio(exemploIncendioNT027(), T)), ...docsMineracao(aplicarReferenciasMineracao(exemploMineracaoNT028(), T))]) {
      expect(JSON.stringify(d), d.titulo).not.toContain("NT 026/2026");
    }
  });
});

describe("F.7: coerência entre tela e documentos nos módulos", () => {
  it("custo de executar e pagamento iguais na memória, na proposta, no resumo e na ficha", () => {
    for (const [docs, k] of [
      [docsIncendio(), calcularIncendio(incendio158())],
      [docsMineracao(), calcularMineracao(mineracao158())],
    ] as const) {
      const cen = k.cenarios[0]!;
      for (const d of docs.slice(0, 2)) for (const v of [cen.fazer.valor, cen.dinheiro.valor]) expect(txt(d), d.titulo).toContain(`R$ ${Math.round(v).toLocaleString("pt-BR")}`);
      expect(txt(docs[3]!)).toContain(`R$ ${Math.round(cen.dinheiro.valor).toLocaleString("pt-BR")}`);
      expect(txt(docs[4]!)).toContain(`R$ ${Math.round(cen.fazer.valor).toLocaleString("pt-BR")}`);
    }
  });
  it("a contagem de pendências da memória bate com a lista", () => {
    const c = incendio158();
    c.datas.fogo = null;
    c.estratos[0]!.d = null;
    const k = calcularIncendio(c);
    const m = gerarMemoriaIncendio(c, k, META);
    const n = k.problemas.filter((p) => p.nivel === "erro").length;
    expect(txt(m)).toContain(`há ${n} pendências de entrada`);
    const lista = m.blocos.find((b, i) => b.tipo === "lista" && m.blocos[i - 1]?.tipo === "aviso" && (m.blocos[i - 1] as { texto: string }).texto.startsWith("Cálculo incompleto")) as { itens: string[] } | undefined;
    expect(lista?.itens.length).toBe(n);
  });
});

describe("C: textos de regra e motor", () => {
  it("termos iniciais por parcela, recuperação em espécie, afastamento, atribuição e regra simples", () => {
    expect(regra("termos-iniciais")).toContain("O termo inicial de correção e de juros se define por parcela.");
    expect(regra("termos-iniciais")).toContain("O proveito conta juros da data em que se realizou");
    expect(regra("recuperacao-especie")).toContain("A substituição pecuniária é excepcional");
    expect(regra("recuperacao-especie")).not.toContain("bloqueia qualquer forma em dinheiro");
    expect(regra("dmc-afastamento")).toContain("Na faixa 3 ele fica indisponível, nos três módulos");
    expect(regra("incendio-faixa3")).toContain("um resultado não determina o outro");
    expect(JSON.stringify(REGRAS_DE_APLICACAO)).not.toContain("deixa a atribuição como estava");
    expect(JSON.stringify(REGRAS_DE_APLICACAO)).not.toContain("trajetória pactuada daí em diante");
  });
  it("juros do proveito desde a data em que se realizou; sem ela, desde o evento", () => {
    const base = exemploSupressao91();
    const a = aplicarReferenciasIncendio(exemploIncendioNT027(), T);
    expect(a.atualizacao.jurosDesde?.proveito).toBe(a.datas.fogo);
    const b = exemploIncendioNT027();
    b.proveito.dataRealizacao = "2025-03-10";
    const bb = aplicarReferenciasIncendio(b, T);
    expect(bb.atualizacao.jurosDesde?.proveito).toBe("2025-03-10");
    expect(bb.atualizacao.jurosProveito.valor!).toBeLessThan(a.atualizacao.jurosProveito.valor!);
    const i = incendio158();
    const mi = txt(gerarMemoriaIncendio(i, calcularIncendio(i), META));
    expect(mi).toContain("Correção e juros por parcela");
    expect(mi).toContain("Juros desde");
    expect(mi).toContain(`desde a data da coluna \\"Juros desde\\"`);
    void base;
  });
  it("parcela climática em quatro linhas na memória e na ficha dos três módulos", () => {
    const d = exemploSupressao91();
    const i = incendio158();
    const m = mineracao158();
    for (const doc of [gerarMemoria(d, calcularCaso(d), META), gerarFicha(d, calcularCaso(d), META), gerarMemoriaIncendio(i, calcularIncendio(i), META), gerarFichaModulo(i, calcularIncendio(i), META), gerarMemoriaMineracao(m, calcularMineracao(m), META)]) {
      const t = txt(doc);
      for (const l of ["Emissão", "Remoção prevista", "Remoção verificada", "Saldo garantido"]) expect(t, doc.titulo).toContain(l);
    }
    expect(txt(gerarMemoriaIncendio(i, calcularIncendio(i), META))).toContain("a rebrota espontânea não gera crédito");
  });
  it("recuperação inviável demonstrada em laudo tira o desmatamento da faixa 1, sem valor substitutivo", () => {
    const c = casoExpresso(CASO6);
    c.recuperacao.inviavelLaudo = { marcado: true, laudo: "laudo hipotético nº 1" };
    const calc = calcularCaso(c);
    const ex = calcularExtrasDesmatamento(c, calc);
    expect(ex.rito.faixa).toBeGreaterThan(1);
    expect(calc.problemas.some((p) => p.codigo === "recuperacao.inviavel" && p.mensagem.includes("não calcula valor substitutivo"))).toBe(true);
  });
  it("campos opcionais novos voltam pelo arquivo sem aviso", () => {
    const d = exemploSupressao91();
    d.recuperacao.inviavelLaudo = { marcado: true, laudo: "laudo X" };
    d.proveito.dataRealizacao = "2025-01-10";
    const i = exemploIncendioNT027();
    i.rito.area2000 = { resposta: "nao", evidencia: "ficha" };
    i.proveito.dataRealizacao = "2025-01-10";
    const m = exemploMineracaoNT028();
    m.reconformacao.dataConclusao = "2027-01-01";
    for (const c of [d, i, m]) {
      const r = importarQualquer(exportarQualquer(c as never));
      expect(r.avisos.filter((a: string) => /desconhecido/.test(a))).toEqual([]);
      expect(r.caso).toEqual(c);
    }
  });
});
