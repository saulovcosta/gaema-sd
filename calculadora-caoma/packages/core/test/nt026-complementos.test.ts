/**
 * Complementos do desmatamento (NT 026/2026): nenhum valor do cálculo muda; rito, atribuição,
 * duas moedas, limite de viabilidade, referência de arbitramento do dano moral coletivo,
 * rótulos tE, tA e dA, e importação de casos antigos.
 */
import { avaliarReducao } from "../src/danoMoral";
import { describe, expect, it } from "vitest";
import { TABELAS } from "../../params/src/index";
import {
  calcularCaso,
  calcularExtrasDesmatamento,
  calcularIncendio,
  calcularMineracao,
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  citaVersaoDeNota,
  exemploIncendio93,
  exemploIncendioNT027,
  exemploMineracaoNT028,
  exemploRevisao92,
  exemploSupressao91,
  referenciaArbitramento,
  exportarCaso,
  exportarQualquer,
  gerarClausulas,
  gerarComunicacaoMineracao,
  gerarFicha,
  gerarMemoria,
  gerarMemoriaIncendio,
  gerarMemoriaMineracao,
  gerarPropostaIncendio,
  gerarQuesitos,
  importarQualquer,
  precoMinimoDaTabela,
  type Caso,
  type Documento,
} from "../src/index";

const META = { dataEmissao: "2026-12-11", versaoAplicativo: "teste" };
const calc = (c: Caso) => calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(TABELAS) });

function perto(v: number, e: number, tol: number): void {
  expect(Math.abs(v - e), `${v} ≠ ${e}`).toBeLessThanOrEqual(tol);
}

function texto(d: Documento): string {
  return JSON.stringify(d);
}

function com91(muda: (c: Caso) => void): Caso {
  const c = exemploSupressao91();
  muda(c);
  return c;
}

describe("Os valores do desmatamento não mudam", () => {
  it("exemplo 9.1: R$ 9.000, R$ 31.220 e R$ 49.370 de pecúnia; R$ 28.500 de obrigações de fazer", () => {
    const r = calc(exemploSupressao91());
    expect(r.cenarios?.lista.map((x) => Math.round(x.pecunia.valor))).toEqual([9000, 31220, 49370]);
    expect(Math.round(r.cenarios?.fazer.valor ?? 0)).toBe(28500);
  });
  it("a referência de arbitramento do dano moral não toca nenhuma parcela material", () => {
    const sem = calc(exemploSupressao91());
    const comRef = com91((c) => {
      c.conferencia.valorTerra = { valor: 5837, fonte: "VTN hipotético", dataBase: "2026-12-10", tabela: null };
      c.danoMoral.referencia = { classes: [{ id: "k", areaHa: 10, regime: "fora", fg: 1, ff: 1 }], fv: 1, fi: 0.85, conduta: { adesaoVoluntaria: true, isolamento60dias: true, carRetificado: true, compensacaoPrimeiroAno: true }, pisoReais: { valor: null, fonte: "", dataBase: null, tabela: null }, reducao: { valor: null, criterios: [], motivacao: "" } };
    });
    const r = calc(comRef);
    expect(r.cenarios?.lista.map((x) => x.pecunia.valor)).toEqual(sem.cenarios?.lista.map((x) => x.pecunia.valor));
    expect(r.cenarios?.fazer.valor).toBe(sem.cenarios?.fazer.valor);
    expect(r.clima?.valorIntegral.valor).toBe(sem.clima?.valorIntegral.valor);
    expect(r.proveito?.valor).toBe(sem.proveito?.valor);
  });
});

describe("Referência de arbitramento do dano moral coletivo (seção 5.9)", () => {
  const caso = (fi: number, r: number): Caso =>
    com91((c) => {
      c.conferencia.valorTerra = { valor: 5837, fonte: "VTN de pastagem plantada (seção 7.2)", dataBase: "2026-12-10", tabela: null };
      c.danoMoral.referencia = { classes: [{ id: "k", areaHa: 10, regime: "fora", fg: 1, ff: 1 }], fv: 1, fi, conduta: r >= 0.25 ? { adesaoVoluntaria: true, isolamento60dias: true, carRetificado: true, compensacaoPrimeiroAno: true } : { adesaoVoluntaria: false, isolamento60dias: false, carRetificado: false, compensacaoPrimeiroAno: false }, pisoReais: { valor: null, fonte: "", dataBase: null, tabela: null }, reducao: { valor: null, criterios: [], motivacao: "" } };
      c.rito.areaAppHa = 0;
      c.rito.areaReservaLegalHa = 0;
      c.rito.areaSemAutorizacaoHa = 10;
    });
  const ref = (c: Caso) => calcularExtrasDesmatamento(c, calc(c)).referenciaDmc;
  it("fatores neutros: R$ 8.756", () => perto(ref(caso(1, 0))?.valor.valor ?? NaN, 8756, 1));
  it("com ajustes de conduta de 0,25: R$ 6.567", () => perto(ref(caso(1, 0.25))?.valor.valor ?? NaN, 6567, 1));
  it("integridade de 0,85 com os quatro componentes: 0,85 × 0,75 = 0,6375, R$ 5.582; o piso de metade não é alcançado", () => {
    const r = ref(caso(0.85, 0.25));
    perto(r?.valor.valor ?? NaN, 5582, 1);
    expect(r?.trava).toBe(false);
  });
  it("J1: redução motivada máxima (0,15) com Fi de 0,85: 0,85 × 0,60 = 0,51, R$ 4.465, acima do piso de metade de R$ 4.378", () => {
    const c = caso(0.85, 0.25);
    c.danoMoral.referencia.reducao = { valor: 0.15, criterios: ["semProveito"], motivacao: "Regeneração em curso e ausência de proveito, conforme o diagnóstico (exemplo)." };
    const r = ref(c);
    perto(r?.valor.valor ?? NaN, 4465, 1);
    perto(r?.pisoMetade ?? NaN, 4378, 1);
    expect(r?.trava).toBe(false);
    expect(r?.rAplicado).toBeCloseTo(0.4, 6);
  });
  it("J1: com entrada fora da faixa (Fi 0,85 e r 0,60), o piso de metade segura a referência em R$ 4.378", () => {
    const c = caso(0.85, 0.25);
    c.danoMoral.referencia.fi = 0.7;
    c.danoMoral.referencia.reducao = { valor: 0.15, criterios: ["semProveito"], motivacao: "teste da função com Fi fora da faixa" };
    const r = referenciaArbitramento(c, false);
    perto(r?.valor.valor ?? NaN, 4378, 1);
    expect(r?.trava).toBe(true);
  });
  it("J2: redução motivada sem critério ou sem texto é recusada e não entra em r; na faixa 3, não se aplica", () => {
    const semCriterio = caso(0.85, 0.25);
    semCriterio.danoMoral.referencia.reducao = { valor: 0.15, criterios: [], motivacao: "texto" };
    const semTexto = caso(0.85, 0.25);
    semTexto.danoMoral.referencia.reducao = { valor: 0.15, criterios: ["semProveito"], motivacao: "   " };
    for (const c of [semCriterio, semTexto]) {
      perto(ref(c)?.valor.valor ?? NaN, 5582, 1);
      expect(calcularExtrasDesmatamento(c, calc(c)).problemas.some((p) => p.codigo === "dmc.reducao" && p.nivel === "erro")).toBe(true);
    }
    expect(avaliarReducao({ valor: 0.15, criterios: ["semProveito"], motivacao: "x" }, true).estado).toBe("faixa3");
    expect(avaliarReducao({ valor: 0.2, criterios: ["semProveito"], motivacao: "x" }, false).estado).toBe("recusada");
  });
  it("na faixa 3, a referência não recebe Fi nem os ajustes de conduta", () => {
    const c = caso(0.85, 0.25);
    c.rito.veredaAreaUmida = { resposta: "sim", evidencia: "imagem" };
    perto(ref(c)?.valor.valor ?? NaN, 8756, 1);
  });
  it("o piso entra como valor fixo em reais", () => {
    const c = caso(1, 0);
    c.danoMoral.referencia.pisoReais = { valor: 9000, fonte: "valor fixo em reais na data-base", dataBase: "2026-12-10", tabela: null };
    expect(ref(c)?.valor.valor).toBe(9000);
  });
});

describe("Duas moedas e limite de viabilidade (seção 7.2)", () => {
  const base = com91((c) => (c.conferencia.valorTerra = { valor: 5837, fonte: "VTN", dataBase: "2026-12-10", tabela: null }));
  const ex = (c: Caso) => calcularExtrasDesmatamento(c, calc(c));
  it("R1 fica entre 0,15 e 0,85, como na nota", () => {
    const r1 = ex(base).viabilidade.porCenario.map((x) => x.r1 ?? NaN);
    perto(r1[0] ?? NaN, 0.15, 0.005);
    perto(r1[2] ?? NaN, 0.85, 0.005);
  });
  it("hectares de obrigação de fazer separados dos reais: 10 ha de recomposição + 5 ha de restauração adicional", () => {
    const h = ex(base).hectaresFazer;
    expect(h).toEqual({ recomposicao: 10, restauracao: 5, total: 15 });
  });
  it("o excedente acima do limite vira hectares adicionais, sem tocar a parcela", () => {
    const c = com91((x) => {
      x.conferencia.valorTerra = { valor: 5837, fonte: "VTN", dataBase: "2026-12-10", tabela: null };
      x.viabilidade.caixaDocumentado = { valor: 20000, fonte: "extratos", dataBase: "2026-12-10", tabela: null };
    });
    const v = ex(c).viabilidade;
    expect(v.limitePadrao?.valor).toBe(20000);
    const ultimo = v.porCenario[2];
    expect(ultimo?.desembolso).toBe(calc(c).cenarios?.lista[2]?.pecunia.valor);
    perto(ultimo?.excedente ?? NaN, 49370 - 20000, 1);
    perto(ultimo?.hectaresAdicionais ?? NaN, (49370 - 20000) / 1900, 0.01);
  });
  it("alterar o limite exige justificativa, e a ficha (não a memória) mostra o valor original", () => {
    const c = com91((x) => {
      x.conferencia.valorTerra = { valor: 5837, fonte: "VTN", dataBase: "2026-12-10", tabela: null };
      x.viabilidade.limiteAlterado = 30000;
    });
    expect(calcularExtrasDesmatamento(c, calc(c)).problemas.some((p) => p.codigo === "viab.justificativa" && p.nivel === "erro")).toBe(true);
    c.viabilidade.justificativa = "Parcelamento em 48 meses demonstrado";
    const t = texto(gerarFicha(c, calc(c), META));
    expect(t).toContain("valor original R$ 58.370");
    expect(texto(gerarMemoria(c, calc(c), META))).not.toContain("valor original R$ 58.370");
    expect(t).toContain("Parcelamento em 48 meses demonstrado");
  });
});

describe("Parcelas: nenhuma sai da memória", () => {
  it("as cinco parcelas aparecem mesmo com o caso em branco, com estado", () => {
    const c = com91((x) => {
      x.recuperacao.tecnica = null;
      x.proveito.estado = "nao_apurado";
    });
    const ids = calcularExtrasDesmatamento(c, calc(c)).parcelas.map((p) => p.id);
    expect(ids).toEqual(["recomposicao", "restauracao", "clima", "proveito", "dano_moral"]);
  });
  it("supressão posterior a 22/7/2008: recomposição no local é obrigação de fazer separada", () => {
    const e = calcularExtrasDesmatamento(exemploSupressao91(), calc(exemploSupressao91()));
    expect(e.posterior2008).toBe("sim");
    expect(e.parcelas[0]?.nome).toBe("Recomposição no local");
    expect(e.parcelas[0]?.natureza).toBe("fazer");
  });
});

describe("Rito e atribuição do desmatamento (seções 5.1 e 8.7)", () => {
  const caso = (app: number, rl: number, sa: number): Caso =>
    com91((c) => {
      c.rito.areaAppHa = app;
      c.rito.areaReservaLegalHa = rl;
      c.rito.areaSemAutorizacaoHa = sa;
      c.rito.areaIrregularImovelHa = app + rl + sa;
      for (const k of ["veredaAreaUmida", "ucProtecaoIntegral", "reincidencia", "fraudeDocumental", "quebraEmbargo", "lavouraSemRegenerantes", "imovelAcima1000ha", "maisDeUmaComarca", "fogoAssociado"] as const) c.rito[k] = { resposta: "nao", evidencia: "x" };
      c.rito.potencialRegeneracao = { resposta: "sim", evidencia: "diagnóstico" };
    });
  const ex = (c: Caso) => calcularExtrasDesmatamento(c, calc(c));
  it("10 ha sem autorização: faixa 1 e Promotoria local", () => {
    const e = ex(caso(0, 0, 10));
    expect(e.rito.faixa).toBe(1);
    expect(e.atribuicao.sugestoes.map((s) => s.orgao)).toEqual(["local"]);
  });
  it("APP de 6 ha: faixa 2 e Regional", () => {
    const e = ex(caso(6, 0, 0));
    expect(e.rito.faixa).toBe(2);
    expect(e.atribuicao.sugestoes.map((s) => s.orgao)).toEqual(["regional"]);
  });
  it("120 ha sem autorização: faixa 3; Regional e Gaema", () => {
    const e = ex(caso(0, 0, 120));
    expect(e.rito.faixa).toBe(3);
    expect(e.atribuicao.sugestoes.map((s) => s.orgao)).toEqual(["regional", "gaema"]);
  });
  it("APP 4 + RL 10 + 8 sem autorização = 22 ha: faixa 2 e Regional (toda a supressão irregular, seção 8.7)", () => {
    const e = ex(caso(4, 10, 8));
    expect(e.rito.faixa).toBe(2);
    expect(e.atribuicao.sugestoes.map((s) => s.orgao)).toEqual(["regional"]);
  });
  it("evento de 22 ha em imóvel com 105 ha de supressões irregulares: Regional e Gaema", () => {
    const c = caso(4, 10, 8);
    c.rito.areaIrregularImovelHa = 105;
    const e = ex(c);
    expect(e.atribuicao.sugestoes.map((s) => s.orgao)).toEqual(["regional", "gaema"]);
  });
  it("sem a soma no imóvel, o Gaema fica pendente (não apurado não vale não)", () => {
    const c = caso(4, 10, 8);
    c.rito.areaIrregularImovelHa = null;
    const g = ex(c).atribuicao.sugestoes.find((s) => s.orgao === "gaema");
    expect(g?.situacao).toBe("pendente");
    expect(g?.diligencias.join(" ")).toContain("Somar as supressões irregulares do imóvel");
  });
  it("vereda leva à faixa 3 sem mudar a atribuição", () => {
    const c = caso(0, 0, 10);
    c.rito.veredaAreaUmida = { resposta: "sim", evidencia: "imagem" };
    const e = ex(c);
    expect(e.rito.faixa).toBe(3);
    expect(e.atribuicao.sugestoes.map((s) => s.orgao)).toEqual(["local"]);
  });
  it("área não informada: não apurado, nunca 'não'", () => {
    const e = ex(
      com91((c) => {
        c.rito.areaAppHa = null;
        c.rito.areaReservaLegalHa = null;
        c.rito.areaSemAutorizacaoHa = null;
      }),
    );
    expect(e.rito.definitiva).toBe(false);
    expect(e.atribuicao.sugestoes[0]?.situacao).toBe("pendente");
  });
});

describe("Rótulos do desmatamento: tE, tA e dA, nunca t0, t1 ou d1", () => {
  const PROIBIDO = /\b(t0|t1|d1|T0|T1)\b/;
  it("documentos, números e avisos do módulo não trazem t0, t1 ou d1", () => {
    for (const c of [exemploSupressao91(), exemploRevisao92(), com91((x) => (x.marcos.t0 = null))]) {
      const r = calc(c);
      const extras = calcularExtrasDesmatamento(c, r);
      const tudo = [
        texto(gerarMemoria(c, r, META)),
        texto(gerarFicha(c, r, META)),
        texto(gerarClausulas(c, r, META)),
        ...r.problemas.map((p) => p.mensagem),
        ...extras.problemas.map((p) => p.mensagem),
      ].join("\n");
      expect(tudo.match(PROIBIDO)?.[0] ?? null).toBeNull();
    }
  });
});

describe("Nomes das notas, sem versão", () => {
  it("a detecção de versão pega a nota, mas não a ferramenta externa nem o aplicativo", () => {
    expect(citaVersaoDeNota("Nota Técnica CAOMA v8.2")).toBe(true);
    expect(citaVersaoDeNota("Nota Técnica CAOMA sobre quantificação do dano ambiental, versão 8.2")).toBe(true);
    expect(citaVersaoDeNota("NT 026/2026, versão 1.0")).toBe(true);
    expect(citaVersaoDeNota("Calculadora de Carbono do IPAM, versão 2.1")).toBe(false);
    expect(citaVersaoDeNota("CCAL versão 2.1")).toBe(false);
    expect(citaVersaoDeNota("Segue a NT 026/2026, com a CCAL versão 2.1")).toBe(false);
    expect(citaVersaoDeNota("Calculadora CAOMA de Dano Ambiental, versão 0.3.0. Segue a NT 026/2026.")).toBe(false);
  });
  it("nenhum documento dos três módulos cita versão de nota", () => {
    const d = exemploSupressao91();
    const rd = calc(d);
    const i = aplicarReferenciasIncendio(exemploIncendioNT027(), TABELAS);
    const ri = calcularIncendio(i);
    const m = aplicarReferenciasMineracao(exemploMineracaoNT028(), TABELAS);
    const rm = calcularMineracao(m);
    const docs = [gerarMemoria(d, rd, META), gerarFicha(d, rd, META), gerarClausulas(d, rd, META), gerarMemoriaIncendio(i, ri, META), gerarQuesitos("incendio", i, META), gerarPropostaIncendio(i, ri, META), gerarMemoriaMineracao(m, rm, META), gerarQuesitos("mineracao", m, META), gerarComunicacaoMineracao(m, rm, META)];
    for (const doc of docs) expect(citaVersaoDeNota(texto(doc)), doc.titulo).toBe(false);
    for (const doc of docs) expect(texto(doc)).not.toContain("—");
  });
});

describe("Memória dos módulos novos sai com fórmulas e critérios", () => {
  it("incêndio: fórmula, conta, critérios do rito e atribuição", () => {
    const i = aplicarReferenciasIncendio(exemploIncendioNT027(), TABELAS);
    const t = texto(gerarMemoriaIncendio(i, calcularIncendio(i), META));
    for (const trecho of ["PI = A × d × D + A × (d + r) ÷ 2 × T", "E = A × M × FC × FE ÷ 1.000", "Critérios do rito", "Atribuição sugerida"]) expect(t).toContain(trecho);
    expect(t).not.toContain("Conflitos registrados");
  });
  it("proposta de compromisso do incêndio bloqueada sem nexo", () => {
    const i = aplicarReferenciasIncendio(exemploIncendioNT027(), TABELAS);
    i.nexo = { ...i.nexo, origem: null, fundamentacao: "" };
    expect(texto(gerarMemoriaIncendio(i, calcularIncendio(i), META))).toContain("Memória de cálculo preliminar");
    expect(texto(gerarPropostaIncendio(i, calcularIncendio(i), META))).toContain("Documento bloqueado");
  });
  it("mineração: fórmula, critérios e minuta à ANM e ao MPF", () => {
    const m = aplicarReferenciasMineracao(exemploMineracaoNT028(), TABELAS);
    const r = calcularMineracao(m);
    const t = texto(gerarMemoriaMineracao(m, r, META));
    for (const trecho of ["PI = A × d × t + A × d × D + A × (d + r) ÷ 2 × T", "A_suprimida × C × 3,67", "Critérios do rito"]) expect(t).toContain(trecho);
    expect(texto(gerarComunicacaoMineracao(m, r, META))).toContain("Minuta gerada pela calculadora");
  });
});

describe("Arquivos", () => {
  it("incêndio e mineração vão e voltam pelo arquivo sem perder nada", () => {
    for (const c of [exemploIncendioNT027(), exemploMineracaoNT028()]) {
      const r = importarQualquer(exportarQualquer(c));
      expect(r.caso).toEqual(c);
      expect(r.avisos).toEqual([]);
    }
  });
  it("desmatamento do esquema 3 abre no esquema 4 com os mesmos valores", () => {
    const atual = exemploSupressao91();
    const antigo = JSON.parse(exportarCaso(atual));
    antigo.schemaVersion = 3;
    antigo.caso.schemaVersion = 3;
    delete antigo.caso.modulo;
    delete antigo.caso.nota;
    delete antigo.caso.rito;
    delete antigo.caso.viabilidade;
    delete antigo.caso.danoMoral.referencia;
    delete antigo.caso.proveito.estado;
    antigo.caso.versaoNota = "8.2";
    const r = importarQualquer(antigo);
    expect(r.caso.modulo).toBe("desmatamento");
    expect(calc(r.caso as Caso).cenarios?.lista.map((x) => x.pecunia.valor)).toEqual(calc(atual).cenarios?.lista.map((x) => x.pecunia.valor));
  });
  it("incêndio feito no desmatamento vai para o módulo de incêndio, com aviso", () => {
    const r = importarQualquer(exportarCaso(exemploIncendio93()));
    expect(r.caso.modulo).toBe("incendio");
    expect(r.avisos.join(" ")).toContain("NT 027/2026");
  });
});
