/**
 * Versão 1.5.7, testes de aceitação do incêndio e da mineração: respostas em bloco pelo padrão da faixa 1, camada
 * "Para a reunião", página de rosto, resumo em uma página e ficha interna. Nenhum número dos exemplos das NT 027 e 028
 * muda: a versão só lê o resultado dos módulos.
 */
import { describe, expect, it } from "vitest";
import {
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  aplicarRespostasEmBlocoIncendio,
  aplicarRespostasEmBlocoMineracao,
  calcularIncendio,
  calcularMineracao,
  casoIncendioVazio,
  casoMineracaoVazio,
  dadosReuniaoModulo,
  ENTRADAS_NT027,
  ENTRADAS_NT028,
  estratoVazio,
  exemploIncendioNT027,
  exemploIncendioResidual,
  exemploMineracaoComProveito,
  exemploMineracaoNT028,
  fraseFichaModulo,
  gerarFichaModulo,
  gerarMemoriaIncendio,
  gerarMemoriaMineracao,
  gerarResumoReuniaoModulo,
  importarQualquer,
  pagamentoVazio,
  PADRAO_FAIXA1_AGUA,
  PADRAO_FAIXA1_INCENDIO,
  PADRAO_FAIXA1_MINERACAO,
  pendenciasDoModulo,
  reais,
  VERSAO_ESQUEMA_INCENDIO,
  VERSAO_ESQUEMA_MINERACAO,
  type CasoIncendio,
  type CasoMineracao,
} from "../src/index";
import { META, r0, T, txt } from "./apoio-coerencia";

const par = (valor: number, fonte: string) => ({ valor, fonte, dataBase: null, tabela: null });

/** Caso novo de incêndio na faixa 1, com as seis entradas da NT 027, seção 1, mais município e nexo. */
function incendioNovo(o: { nexo?: boolean } = {}): CasoIncendio {
  let c = casoIncendioVazio("novo-incendio");
  c = aplicarRespostasEmBlocoIncendio(c, "ficha_remota", "ficha hipotética de teste");
  c.rito.areaCumulativaHa = 50;
  c.rito.fonteAreaCumulativa = "ficha hipotética";
  if (o.nexo !== false) c.nexo = { ...c.nexo, origem: "confirmada", fundamentacao: "Ponto de ignição na borda do imóvel, sem aceiro (hipotético)." };
  c.datas = { ...c.datas, fogo: "2025-09-10", fonteFogo: "parecer hipotético", acordo: "2026-12-18", fonteAcordo: "data do acordo" };
  c.estratos = [{ ...estratoVazio("e1"), areaHa: 50, formacao: "savanica", d: 0.6, T: 5, r: 0, fonte: "parecer hipotético por imagens", material: par(8, "parecer hipotético por imagens") }];
  c.compensacao = { ...c.compensacao, forma: "especie", tecnica: "conducao", formacao: "savanica" };
  c.municipio = "Araguaína";
  return aplicarReferenciasIncendio(c, T);
}

/** Caso novo de mineração na faixa 1, com as entradas da NT 028, seção 1, mais município. */
function mineracaoNovo(): CasoMineracao {
  let c = casoMineracaoVazio("novo-mineracao");
  c = aplicarRespostasEmBlocoMineracao(c, "ficha_remota", "ficha hipotética de teste");
  c.datas = { ...c.datas, inicioLavra: "2024-06-10", fonteInicio: "parecer hipotético", acordo: "2026-12-18", fonteAcordo: "data do acordo" };
  c.reconformacao = { DAnos: 1, fonte: "parecer hipotético" };
  c.componentes = [{ id: "c1", tipo: "cava", nome: "Cava", areaHa: 1.5, vegetacaoSuprimidaHa: 1.5, fonte: "parecer hipotético" }];
  c.linhas = [{ ...c.linhas[0]!, componenteId: "c1", d: 1, T: 10, r: 0.1, fonte: "parecer hipotético" }];
  c.volumes = { ...c.volumes, vendidoM3: 6000, metodo: "parecer hipotético" };
  c.recuperacao = { ...c.recuperacao, orcamentoPorHa: par(40000, "orçamento hipotético do plano") };
  c.compensacao = { ...c.compensacao, forma: "especie", tecnica: "conducao", formacao: "savanica" };
  c.clima.estoqueC = par(30, "calculadora de carbono, valor hipotético");
  c.municipio = "Araguaína";
  return aplicarReferenciasMineracao(c, T);
}

describe("E.1: exemplos das NT 027 e 028 pelas notas de 22/12/2026", () => {
  it("NT 027: R$ 7.601; com perda final de 20%, 12 ha-ano, 3,26 ha e R$ 13.061", () => {
    const a = calcularIncendio(aplicarReferenciasIncendio(exemploIncendioNT027(), T));
    expect(r0(a.cenarios[0]?.esforco.valor)).toBe(7601);
    const b = calcularIncendio(aplicarReferenciasIncendio(exemploIncendioResidual(), T));
    expect(b.perda?.interina.valor).toBeCloseTo(12, 12);
    expect(b.compensacao?.areaTotal.valor).toBeCloseTo(3.2645, 4);
    expect(r0(b.cenarios[0]?.esforco.valor)).toBe(13061);
  });
  it("NT 028: R$ 70.854; com proveito provado, R$ 190.854", () => {
    expect(r0(calcularMineracao(aplicarReferenciasMineracao(exemploMineracaoNT028(), T)).cenarios[0]?.esforco.valor)).toBe(70854);
    expect(r0(calcularMineracao(aplicarReferenciasMineracao(exemploMineracaoComProveito(), T)).cenarios[0]?.esforco.valor)).toBe(190854);
  });
  it("frases da seção 1 das notas, como estão", () => {
    expect(ENTRADAS_NT027).toContain("a data do fogo, a data do acordo ou do ajuizamento, a área queimada de cada estrato");
    expect(ENTRADAS_NT028).toContain("elas não dispensam o diagnóstico.");
  });
});

describe("Respostas em bloco", () => {
  it("sem fonte ou sem evidência, nada muda", () => {
    const c = casoIncendioVazio("x");
    expect(aplicarRespostasEmBlocoIncendio(c, "", "algo")).toBe(c);
    expect(aplicarRespostasEmBlocoIncendio(c, "laudo", "  ")).toBe(c);
  });
  it("incêndio: cada pergunta recebe a resposta do padrão e a mesma evidência", () => {
    const c = aplicarRespostasEmBlocoIncendio(casoIncendioVazio("x"), "vistoria", "vistoria hipotética");
    for (const p of PADRAO_FAIXA1_INCENDIO) expect(c.rito[p.campo]).toEqual({ resposta: p.resposta, evidencia: "Vistoria: vistoria hipotética" });
  });
  it("mineração: rito e água; o mercúrio também responde pelo bloco", () => {
    const c = aplicarRespostasEmBlocoMineracao(casoMineracaoVazio("x"), "laudo", "laudo hipotético");
    for (const p of PADRAO_FAIXA1_MINERACAO) expect(c.rito[p.campo].resposta).toBe(p.resposta);
    for (const k of PADRAO_FAIXA1_AGUA) expect(c.agua[k].resposta).toBe("nao");
  });
});

describe("E.2: caso novo de faixa 1 em cada módulo, coerente entre tela, resumo, memória e ficha", () => {
  for (const [nome, monta, calc, memoria] of [
    ["incêndio", incendioNovo, (c: CasoIncendio | CasoMineracao) => calcularIncendio(c as CasoIncendio), (c: CasoIncendio | CasoMineracao, k: ReturnType<typeof calcularIncendio> | ReturnType<typeof calcularMineracao>) => gerarMemoriaIncendio(c as CasoIncendio, k as ReturnType<typeof calcularIncendio>, META)],
    ["mineração", mineracaoNovo, (c: CasoIncendio | CasoMineracao) => calcularMineracao(c as CasoMineracao), (c: CasoIncendio | CasoMineracao, k: ReturnType<typeof calcularIncendio> | ReturnType<typeof calcularMineracao>) => gerarMemoriaMineracao(c as CasoMineracao, k as ReturnType<typeof calcularMineracao>, META)],
  ] as const) {
    it(`${nome}: faixa 1 definitiva, sem erro, e os mesmos números nos quatro lugares`, () => {
      const caso = monta();
      const k = calc(caso);
      expect(k.rito.faixa).toBe(1);
      expect(k.rito.definitiva).toBe(true);
      expect(k.problemas.filter((p) => p.nivel === "erro")).toEqual([]);
      const r = dadosReuniaoModulo(caso, k);
      const cen = k.cenarios[0]!;
      expect(r.fazer.custo?.total).toBe(cen.fazer.valor);
      expect(r.pagar.total?.valor).toBe(cen.dinheiro.valor);
      expect(r.pagar.pendenteDmc).toBe(true);
      const resumo = txt(gerarResumoReuniaoModulo(caso, k, META));
      const mem = txt(memoria(caso, k));
      const ficha = txt(gerarFichaModulo(caso, k, META));
      for (const v of [cen.fazer.valor, cen.dinheiro.valor]) {
        expect(resumo, `resumo sem ${reais(v)}`).toContain(reais(v));
        expect(mem, `memória sem ${reais(v)}`).toContain(reais(v));
      }
      expect(ficha).toContain(reais(cen.fazer.valor));
      expect(resumo).toContain("a arbitrar, com motivação");
    });
  }
  it("incêndio novo: os números do navegador (3,01 ha, R$ 5.748 de execução e R$ 13.511 de clima)", () => {
    const caso = incendioNovo();
    const k = calcularIncendio(caso);
    const r = dadosReuniaoModulo(caso, k);
    expect(r.fazer.restauracaoHa).toBeCloseTo(3.0131, 3);
    expect(r0(r.fazer.custo?.total)).toBe(5748);
    expect(r0(r.pagar.itens.find((i) => i.nome === "Parcela climática em dinheiro")?.valor)).toBe(13511);
  });
  it("mineração nova: os números do navegador (R$ 61.263 de execução e R$ 4.431 de clima)", () => {
    const caso = mineracaoNovo();
    const k = calcularMineracao(caso);
    const r = dadosReuniaoModulo(caso, k);
    expect(r0(r.fazer.custo?.total)).toBe(61263);
    expect(r0(r.pagar.total?.valor)).toBe(4431);
  });
  it("rebrota sem medida de prevenção e manejo no termo não gera crédito climático", () => {
    const k = calcularIncendio(incendioNovo());
    expect(k.cenarios[1]?.dinheiro.valor).toBe(k.cenarios[0]?.dinheiro.valor);
  });
});

describe("E.3: incêndio sem nexo", () => {
  const caso = incendioNovo({ nexo: false });
  const k = calcularIncendio(caso);
  it("a proposta mostra a pendência do nexo, sem esconder a conta", () => {
    expect(k.imputacao.permitida).toBe(false);
    expect(pendenciasDoModulo(caso, k)[0]).toMatch(/^Nexo causal: /);
    expect(k.cenarios[0]?.fazer.valor).toBeGreaterThan(0);
    // 1.5.17: o resumo é a folha levada ao investigado e fica bloqueado junto com a proposta.
    expect(txt(gerarResumoReuniaoModulo(caso, k, META))).toContain("Documento bloqueado");
  });
});

describe("E.4: mineração com mercúrio não apurado", () => {
  it("1.5.8, decisão do usuário: na extração de agregados sem garimpo, o mercúrio não apurado não se aplica e não segura a faixa 1", () => {
    const caso = mineracaoNovo();
    caso.agua.toxico = { resposta: "nao_apurado", evidencia: "" };
    const k = calcularMineracao(caso);
    expect(k.parcelas.find((x) => x.id === "contaminacao")?.estado).toBe("nao_aplicavel");
    expect(k.rito.faixa).toBe(1);
    expect(k.rito.definitiva).toBe(true);
  });
  it("no garimpo, o mercúrio não apurado fica pendente de perícia, nunca R$ 0, e impede a faixa 1", () => {
    const caso = mineracaoNovo();
    caso.rito.agregadosCeuAberto = { resposta: "nao", evidencia: "hipotético" };
    caso.rito.garimpo = { resposta: "sim", evidencia: "hipotético" };
    caso.rito.beneficiamentoDocumentado = { resposta: "sim", evidencia: "hipotético" };
    caso.agua.toxico = { resposta: "nao_apurado", evidencia: "" };
    const k = calcularMineracao(caso);
    const p = k.parcelas.find((x) => x.id === "contaminacao")!;
    expect(p.estado).toBe("exige_pericia");
    expect(p.valor).toBeNull();
    expect(k.rito.faixaMinima).toBeGreaterThan(1);
    expect(pendenciasDoModulo(caso, k).some((l) => l.startsWith("Contaminação ou rejeitos"))).toBe(true);
  });
  it("com mercúrio \"sim\", exige perícia e a faixa é 3", () => {
    const caso = mineracaoNovo();
    caso.agua.toxico = { resposta: "sim", evidencia: "indício hipotético" };
    const k = calcularMineracao(caso);
    expect(k.parcelas.find((x) => x.id === "contaminacao")?.estado).toBe("exige_pericia");
    expect(k.rito.faixa).toBe(3);
  });
});

describe("E.5: pagamentos à União", () => {
  it("título federal não cumprido não abate; pagamento comprovado abate até o proveito", () => {
    const c = aplicarReferenciasMineracao(exemploMineracaoComProveito(), T);
    const base = calcularMineracao(c).parcelas.find((p) => p.id === "proveito")!.valor!.valor;
    c.proveito.pagamentosFederais = [{ ...pagamentoVazio("p1"), tipo: "restituicao", objeto: "acordo hipotético", valor: 5000, documento: "acordo", identidadeReconhecida: true, decisao: "decisão", situacao: "titulo_nao_cumprido" }];
    const naoCumprido = calcularMineracao(c);
    expect(naoCumprido.parcelas.find((p) => p.id === "proveito")!.valor!.valor).toBe(base);
    expect(txt(gerarMemoriaMineracao(c, naoCumprido, META))).toContain("Título ou acordo ainda não cumprido");
    c.proveito.pagamentosFederais = [{ ...pagamentoVazio("p2"), tipo: "restituicao", objeto: "minério do período", valor: 10000, documento: "guia hipotética", identidadeReconhecida: true, decisao: "decisão hipotética" }];
    const pago = calcularMineracao(c);
    expect(pago.parcelas.find((p) => p.id === "proveito")!.valor!.valor).toBe(base - 10000);
  });
});

describe("Ficha, rosto e esquemas", () => {
  it("ficha com a alternativa a preencher e a frase dos autos; rosto na memória", () => {
    for (const caso of [incendioNovo(), mineracaoNovo()]) {
      const k = caso.modulo === "incendio" ? calcularIncendio(caso) : calcularMineracao(caso);
      const ficha = txt(gerarFichaModulo(caso, k, META));
      expect(ficha).toContain("A preencher antes da juntada");
      expect(ficha).toContain(JSON.stringify(fraseFichaModulo(caso)).slice(1, -1));
      const com = { ...caso, alternativaEscolhida: "Execução em espécie, pela capacidade documentada (hipotético)." } as typeof caso;
      expect(txt(gerarFichaModulo(com, k, META))).toContain("Execução em espécie, pela capacidade documentada");
      const mem = caso.modulo === "incendio" ? gerarMemoriaIncendio(caso, k as ReturnType<typeof calcularIncendio>, META) : gerarMemoriaMineracao(caso, k as ReturnType<typeof calcularMineracao>, META);
      expect(txt(mem)).toContain("Página de rosto");
      expect(txt(mem)).not.toContain("A preencher antes da juntada");
    }
    expect(fraseFichaModulo(incendioNovo())).toContain("NT 027/2026, seção 2.3");
    expect(fraseFichaModulo(mineracaoNovo())).toContain("NT 028/2026, seção 2.4");
  });
  it("resumo curto: sem a referência de arbitramento nem margens", () => {
    for (const caso of [incendioNovo(), mineracaoNovo()]) {
      const k = caso.modulo === "incendio" ? calcularIncendio(caso) : calcularMineracao(caso);
      const s = txt(gerarResumoReuniaoModulo(caso, k, META));
      expect(s).not.toMatch(/margem|Quadro A13/i);
    }
  });
  it("esquemas 13 (incêndio) e 14 (mineração), da 1.5.18, com município e alternativa; caso de esquema 9 migra", () => {
    expect(VERSAO_ESQUEMA_INCENDIO).toBe(13);
    expect(VERSAO_ESQUEMA_MINERACAO).toBe(14);
    for (const c of [exemploIncendioNT027(), exemploMineracaoNT028()]) {
      const velho = JSON.parse(JSON.stringify(c)) as Record<string, unknown>;
      delete velho.municipio;
      delete velho.alternativaEscolhida;
      velho.schemaVersion = 9;
      const ida = importarQualquer(JSON.stringify({ aplicativo: "calculadora-caoma-dano-ambiental", schemaVersion: 9, caso: velho }));
      const novo = ida.caso as CasoIncendio | CasoMineracao;
      expect(novo.schemaVersion).toBe(novo.modulo === "mineracao" ? 14 : 13);
      expect(novo.municipio).toBeNull();
      expect(novo.alternativaEscolhida).toBe("");
    }
  });
});
