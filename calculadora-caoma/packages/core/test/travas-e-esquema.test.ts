/**
 * Travas do desmatamento (NT 026/2026, que conserva o método da minuta anterior), esquema versionado e triagem.
 */
import { describe, expect, it } from "vitest";
import { TABELAS } from "../../params/src/index";
import {
  anosEntre,
  aplicarTriagem,
  calcularCaso,
  casoVazio,
  ErroDeImportacao,
  exemploIncendio93,
  exemploRevisao92,
  exemploSupressao91,
  exportarCaso,
  fatorComDesconto,
  fatorSimples,
  importarCaso,
  marcoCarbonoVazio,
  temErro,
  VERSAO_ESQUEMA,
  type Calculo,
  type Caso,
} from "../src/index";
import casoV1 from "./fixtures/caso-9-1.schema-v1.json";

function codigos(c: Calculo, nivel: "erro" | "aviso" | "info"): string[] {
  return c.problemas.filter((p) => p.nivel === nivel).map((p) => p.codigo);
}

function perto(valor: number, esperado: number, tolerancia: number): void {
  expect(Math.abs(valor - esperado), `${valor} ≠ ${esperado}`).toBeLessThanOrEqual(tolerancia);
}

describe("Datas (sem relógio do sistema)", () => {
  it("anos de calendário exatos", () => {
    expect(anosEntre("2023-12-10", "2026-12-10")).toBe(3);
    expect(anosEntre("2024-02-29", "2025-02-28")).toBe(1);
    perto(anosEntre("2026-01-01", "2026-07-02") ?? 0, 0.5, 0.002);
  });
  it("data inválida devolve null; ordem invertida devolve negativo", () => {
    expect(anosEntre("2026-02-30", "2026-03-01")).toBeNull();
    expect(anosEntre("2026-12-10", "2023-12-10")).toBe(-3);
  });
});

describe("Quadro A5: fatores de compensação", () => {
  const quadro: Record<number, Record<number, [number, number]>> = {
    1: { 10: [0.35, 0.43], 15: [0.42, 0.57], 25: [0.54, 0.84] },
    3: { 10: [0.43, 0.53], 15: [0.5, 0.67], 25: [0.63, 0.94] },
    5: { 10: [0.52, 0.63], 15: [0.59, 0.77], 25: [0.72, 1.04] },
    10: { 10: [0.78, 0.88], 15: [0.85, 1.01], 25: [0.97, 1.28] },
  };
  for (const [td, linha] of Object.entries(quadro)) {
    for (const [tR, [comDesconto, simples]] of Object.entries(linha)) {
      it(`evento há ${td} ano(s), recuperação em ${tR} anos: ${comDesconto} (${simples})`, () => {
        const e = { d: 1, r: 0.1, td: Number(td), tR: Number(tR), g: 0.9, tp: 15 };
        // Tolerância de 0,01. Na célula de 1 ano e 10 anos a conta dá 0,3449 (0,34 no
        // arredondamento) e o quadro traz 0,35: diferença de arredondamento, relatada no README.
        perto(fatorComDesconto({ ...e, permanente: true }).total, comDesconto, 0.01);
        perto(fatorSimples(e).total, simples, 0.01);
      });
    }
  }
});

describe("Travas", () => {
  it("custo da recuperação executada não soma à pecúnia", () => {
    const c = calcularCaso(exemploSupressao91());
    const cen = c.cenarios!;
    for (const cenario of cen.lista) {
      perto(cenario.esforcoTotal.valor, cen.fazer.valor + cenario.pecunia.valor, 1e-6);
      expect(cenario.pecunia.valor).toBeLessThan(cenario.esforcoTotal.valor);
    }
    // Pecúnia do cenário em dinheiro = clima + proveito, sem os R$ 28.500 de obrigações de fazer.
    perto(cen.lista[2]!.pecunia.valor, 40370 + 9000, 1);
    expect(cen.aviso).toBe("Subtotal antes de monitoramento e garantia.");
  });

  it("o valor v só entra se excluir a emissão do evento", () => {
    const caso = exemploSupressao91();
    caso.conferencia.vExcluiEmissao = false;
    const c = calcularCaso(caso);
    expect(codigos(c, "erro")).toContain("trava.vEmissao");
    expect(c.conferencia?.valorServicos ?? null).toBeNull();
    expect(c.cenarios?.maisOneroso ?? null).toBeNull();
  });

  it("o valor v é só conferência: não altera nenhum cenário", () => {
    const com = calcularCaso(exemploSupressao91());
    const caso = exemploSupressao91();
    caso.conferencia.valorServicos = { valor: null, fonte: "", dataBase: null, tabela: null };
    const sem = calcularCaso(caso);
    expect(sem.cenarios!.lista.map((x) => x.esforcoTotal.valor)).toEqual(com.cenarios!.lista.map((x) => x.esforcoTotal.valor));
  });

  it("carbono fica fora do dano residual quando a emissão foi cobrada", () => {
    const caso = exemploSupressao91();
    caso.perda.residualIncluiCarbono = true;
    expect(codigos(calcularCaso(caso), "erro")).toContain("trava.residualCarbono");
  });

  it("sem a declaração de não comercialização, nenhum crédito", () => {
    const caso = exemploSupressao91();
    caso.contaCarbono.projeto.declaracaoNaoComercializacao = false;
    caso.contaCarbono.areaRecuperada.declaracaoNaoComercializacao = false;
    const c = calcularCaso(caso);
    expect(c.contaCarbono!.projeto.aceitoPrevisto.valor).toBe(0);
    expect(c.contaCarbono!.areaRecuperada.aceitoPrevisto.valor).toBe(0);
    // Os três cenários igualam o de clima em dinheiro.
    for (const cen of c.cenarios!.lista) perto(cen.esforcoTotal.valor, 77870, 1);
  });

  it("crédito do projeto exige permanência", () => {
    const caso = exemploSupressao91();
    caso.compensacao.permanencia = "trinta_anos";
    const c = calcularCaso(caso);
    expect(c.contaCarbono!.projeto.aceitoPrevisto.valor).toBe(0);
    expect(c.contaCarbono!.projeto.condicoesAtendidas).toBe(false);
    // Sem proteção permanente, vale a regra simples (versão 1.4.0), com o aviso do resíduo sem permanência.
    expect(c.compensacao?.adotada).toBe("simples");
    expect(codigos(c, "aviso")).toContain("residuo.simplesSemPermanencia");
  });

  it("projeção nunca conta como cumprimento: marco sem medição não credita nada", () => {
    const caso = exemploSupressao91();
    const marco = marcoCarbonoVazio("m1");
    marco.rotulo = "Marco do 5º ano";
    marco.data = "2031-12-10";
    marco.projeto.previstoTCO2 = 220;
    marco.areaRecuperada.previstoTCO2 = 440;
    caso.contaCarbono.marcos = [marco];
    const m = calcularCaso(caso).contaCarbono!.marcos[0]!;
    expect(m.previsto).toBe(660);
    expect(m.medido).toBeNull();
    expect(m.aceito).toBe(0);
    expect(m.saldoTCO2).toBe(1468);
  });

  it("marco medido: crédito = estoque medido além da linha de base; saldo pelo maior preço", () => {
    const caso = exemploSupressao91();
    caso.contaCarbono.projeto.linhaDeBaseTCO2 = 50;
    const marco = marcoCarbonoVazio("m1");
    marco.rotulo = "Marco de resultado";
    marco.tipo = "resultado";
    marco.data = "2041-12-10";
    marco.projeto = { previstoTCO2: 660, estoqueMedidoTCO2: 650, metodo: "Inventário florestal, parecer técnico" };
    marco.areaRecuperada = { previstoTCO2: 1321, estoqueMedidoTCO2: 500, metodo: "Inventário florestal, parecer técnico" };
    marco.precoProtocoloUSD = 6;
    marco.cambioNaData = 5;
    marco.fatorAtualizacao = 1.2;
    caso.contaCarbono.marcos = [marco];
    const c = calcularCaso(caso);
    const m = c.contaCarbono!.marcos[0]!;
    expect(m.medido).toBe(600 + 500);
    expect(m.aceito).toBe(1100);
    expect(m.saldoTCO2).toBe(368);
    // Protocolo: 6 × 5 = 30; inicial atualizado: 27,50 × 1,2 = 33 → vale o maior.
    perto(m.precoReaisPorT, 33, 1e-9);
    perto(m.saldoReais, 368 * 33, 1e-6);
    expect(m.diferencaPrevistoAceito).toBe(1981 - 1100);
    perto(c.contaCarbono!.emissaoNaoCreditada.valor, 368, 1e-9);
  });

  it("no incêndio, o crédito de rebrota exige medidas de prevenção e manejo", () => {
    const caso = exemploIncendio93();
    caso.contaCarbono.areaRecuperada.regimeProtecao = "reserva_legal";
    caso.contaCarbono.areaRecuperada.declaracaoNaoComercializacao = true;
    caso.contaCarbono.areaRecuperada.fracaoEstoqueRecomposta = { valor: 1, fonte: "hipótese de teste", dataBase: null, tabela: null };
    const sem = calcularCaso(caso);
    expect(sem.contaCarbono!.areaRecuperada.aceitoPrevisto.valor).toBe(0);
    caso.contaCarbono.medidasPrevencaoManejo = true;
    const com = calcularCaso(caso);
    perto(com.contaCarbono!.areaRecuperada.aceitoPrevisto.valor, 235.5, 0.05);
    // Os demais gases (14,1 tCO2e, cerca de R$ 388) continuam devidos em dinheiro.
    perto(com.cenarios!.lista[0]!.saldoClimaReais.valor, 388, 1);
  });

  it("incêndio: material combustível em carbono bloqueia o cálculo, com explicação", () => {
    const caso = exemploIncendio93();
    caso.clima.incendio.unidadeMaterial = "carbono";
    const c = calcularCaso(caso);
    expect(codigos(c, "erro")).toContain("trava.materialCarbono");
    expect(c.clima).toBeNull();
  });

  it("valores em reais com data-base: sem data-base, aviso, sem travar a conta (critério neutro)", () => {
    const caso = exemploSupressao91();
    caso.recuperacao.custoPorHa.dataBase = null;
    const c = calcularCaso(caso);
    expect(codigos(c, "aviso")).toContain("custoRec.dataBase");
    expect(codigos(c, "erro")).not.toContain("custoRec.dataBase");
    expect(c.cenarios).not.toBeNull();
  });

  it("fonte que menciona salário mínimo gera aviso", () => {
    const caso = exemploSupressao91();
    caso.recuperacao.custoPorHa.fonte = "um salário mínimo por hectare";
    expect(codigos(calcularCaso(caso), "aviso")).toContain("custoRec.salarioMinimo");
  });

  it("multa não abate nem serve de teto: registrar a multa não muda nenhum valor", () => {
    const base = calcularCaso(exemploSupressao91());
    const caso = exemploSupressao91();
    caso.conferencia.multaInformada = 10000;
    const c = calcularCaso(caso);
    expect(codigos(c, "info")).toContain("multa.registro");
    expect(c.cenarios!.lista.map((x) => x.pecunia.valor)).toEqual(base.cenarios!.lista.map((x) => x.pecunia.valor));
  });

  it("valor da terra só gera aviso e razão: não muda nenhum valor", () => {
    // Valor de terra comparável de R$ 8.000/ha, como no texto da seção 9.1 (o exemplo usa o VTN de R$ 5.837/ha no pacote).
    const c8000 = exemploSupressao91();
    c8000.conferencia.valorTerra = { valor: 8000, fonte: "NT 026/2026, seção 9.1: valor de terra comparável", dataBase: null, tabela: null };
    const com = calcularCaso(c8000);
    expect(codigos(com, "aviso")).toContain("terra.aviso");
    const viaServicos = com.conferencia!.razoesTerra.find((x) => x.rotulo.includes("valor dos serviços"))!;
    perto(viaServicos.razao, 3.43, 0.01); // R$ 274.370 ÷ 10 ha ÷ R$ 8.000
    const caso = exemploSupressao91();
    caso.conferencia.valorTerra = { valor: 100, fonte: "teste", dataBase: "2026-12-10", tabela: null };
    const barata = calcularCaso(caso);
    expect(barata.cenarios!.lista.map((x) => x.esforcoTotal.valor)).toEqual(com.cenarios!.lista.map((x) => x.esforcoTotal.valor));
  });

  it("proveito exige prova: sem prova, não se presume", () => {
    const caso = exemploSupressao91();
    caso.proveito.prova = "";
    const c = calcularCaso(caso);
    expect(codigos(c, "erro")).toContain("trava.prova");
    expect(c.proveito).toBeNull();
  });

  it("dano moral coletivo: valor só com motivação; nunca entra por fórmula nos cenários", () => {
    const base = calcularCaso(exemploSupressao91());
    const caso = exemploSupressao91();
    caso.danoMoral.valorArbitrado = 50000;
    caso.danoMoral.dataBase = "2026-12-10";
    expect(codigos(calcularCaso(caso), "aviso")).toContain("danoMoral.motivacao");
    caso.danoMoral.contribuicaoCausal = "a";
    caso.danoMoral.situacaoSocioeconomica = "b";
    caso.danoMoral.extensaoPerenidade = "c";
    caso.danoMoral.gravidadeCulpa = "d";
    caso.danoMoral.proveitoObtido = "e";
    const c = calcularCaso(caso);
    expect(temErro(c)).toBe(false);
    expect(c.cenarios!.lista.map((x) => x.pecunia.valor)).toEqual(base.cenarios!.lista.map((x) => x.pecunia.valor));
  });

  it("sem conta de carbono, os cenários saem mesmo assim, sem crédito", () => {
    const caso = exemploSupressao91();
    caso.contaCarbono.projeto.fixacaoPrevistaTCO2PorHa = { valor: null, fonte: "", dataBase: null, tabela: null };
    caso.contaCarbono.areaRecuperada.fracaoEstoqueRecomposta = { valor: null, fonte: "", dataBase: null, tabela: null };
    const c = calcularCaso(caso);
    expect(c.cenarios).not.toBeNull();
  });

  it("não há redutor temporal do carbono: o débito não depende do prazo nem do déficit residual", () => {
    const a = exemploSupressao91();
    const b = exemploSupressao91();
    b.perda.prazoRecuperacaoAnos = 5;
    b.perda.deficitResidual = 0;
    expect(calcularCaso(b).clima!.valorIntegral.valor).toBe(calcularCaso(a).clima!.valorIntegral.valor);
    expect(calcularCaso(b).contaCarbono!.debito.valor).toBe(calcularCaso(a).contaCarbono!.debito.valor);
  });

  it("fonte em branco avisa nos dois modos e não trava a conta (critério neutro)", () => {
    const caso = exemploSupressao91();
    caso.area.fonte = "";
    expect(codigos(calcularCaso(caso), "aviso")).toContain("area.fonte");
    expect(codigos(calcularCaso(caso), "erro")).not.toContain("area.fonte");
    expect(calcularCaso(caso).cenarios).not.toBeNull();
    caso.modo = "triagem";
    const c = calcularCaso(caso);
    expect(codigos(c, "erro")).not.toContain("area.fonte");
    expect(codigos(c, "aviso")).toContain("area.fonte");
  });
});

describe("Revisão no marco pelo orquestrador (seção 9.2)", () => {
  const c = calcularCaso(exemploRevisao92());
  const rev = c.revisoes[0]!;
  it("28,2 + 73,5 = 101,7 ha-ano; acréscimo de 19,2", () => {
    perto(rev.perdaObservada, 28.2, 1e-9);
    perto(rev.perdaProjetada, 73.5, 1e-9);
    perto(rev.perdaRevista, 101.7, 1e-9);
    perto(rev.variacao, 19.2, 1e-9);
  });
  it("acréscimo equivale a cerca de 0,95 ha de projeto", () => perto(rev.variacaoEmAreaHa ?? 0, 0.95, 0.005));
  it("a perda anterior ao acordo continua em 30 ha-ano", () => perto(c.perda!.passada.valor, 30, 1e-9));
  it("marco anterior ao acordo é recusado", () => {
    const caso = exemploRevisao92();
    caso.revisoes[0]!.data = "2025-01-01";
    const r = calcularCaso(caso);
    expect(r.revisoes).toEqual([]);
    expect(codigos(r, "erro").some((x) => x.endsWith(".antes"))).toBe(true);
  });
});

describe("Esquema versionado e migração", () => {
  it("exportar e importar devolve o mesmo caso e o mesmo resultado", () => {
    const original = exemploSupressao91();
    const { caso, versaoOrigem, avisos } = importarCaso(exportarCaso(original));
    expect(versaoOrigem).toBe(VERSAO_ESQUEMA);
    expect(avisos).toEqual([]);
    expect(caso).toEqual(original);
    expect(calcularCaso(caso)).toEqual(calcularCaso(original));
  });

  it("importar um JSON de versão anterior do esquema dá o mesmo resultado", () => {
    const { caso, versaoOrigem, avisos } = importarCaso(casoV1);
    expect(versaoOrigem).toBe(1);
    expect(avisos.some((a) => a.includes("convertido"))).toBe(true);
    expect(caso.schemaVersion).toBe(VERSAO_ESQUEMA);
    const migrado = calcularCaso(caso);
    const atual = calcularCaso(exemploSupressao91());
    expect(temErro(migrado)).toBe(false);
    perto(migrado.perda!.total.valor, 112.5, 1e-9);
    perto(migrado.compensacao!.desconto.fatorTotal.valor, 0.5, 0.01);
    perto(migrado.clima!.valorIntegral.valor, 40370, 1);
    perto(migrado.cenarios!.fazer.valor, 28500, 1);
    expect(migrado.cenarios!.lista.map((x) => x.esforcoTotal.valor)).toEqual(atual.cenarios!.lista.map((x) => x.esforcoTotal.valor));
    expect(migrado.cenarios!.lista.map((x) => Math.round(x.esforcoTotal.valor))).toEqual([37500, 59720, 77870]);
    perto(migrado.cenarios!.maisOneroso!.valor, 464370, 1);
    expect(migrado.contaCarbono!.excedentePrevistoDuasAreas.valor).toBe(atual.contaCarbono!.excedentePrevistoDuasAreas.valor);
  });

  it("recusa arquivo sem versão, de versão futura ou que não é JSON", () => {
    expect(() => importarCaso("{")).toThrow(ErroDeImportacao);
    expect(() => importarCaso({ foo: 1 })).toThrow(/schemaVersion/);
    expect(() => importarCaso({ schemaVersion: 99 })).toThrow(/mais nova/);
  });

  it("ignora, com aviso, campos de redutor temporal, abatimento por conduta e fração do VTN", () => {
    const arquivo = JSON.parse(exportarCaso(exemploSupressao91())) as { caso: Record<string, unknown> };
    arquivo.caso.redutorTemporalCarbono = 0.5;
    arquivo.caso.fatorAbatimentoConduta = 0.3;
    arquivo.caso.fracaoVTN = 0.15;
    const { caso, avisos } = importarCaso(arquivo);
    expect(avisos.filter((a) => a.includes("ignorado")).length).toBe(3);
    expect(JSON.stringify(caso)).not.toMatch(/redutor|abatimento|fracaoVTN/i);
    expect(calcularCaso(caso)).toEqual(calcularCaso(exemploSupressao91()));
  });

  it("o caso não tem campo de dado pessoal", () => {
    const chaves = JSON.stringify(casoVazio("x"));
    expect(chaves).not.toMatch(/cpf|cnpj|nome|email|telefone|endereco/i);
  });
});

describe("Triagem com as tabelas versionadas", () => {
  function casoTriagem(): Caso {
    const caso = casoVazio("t1");
    caso.identificacao.procedimento = "TESTE";
    caso.identificacao.poligono = "P-1";
    caso.area = { hectares: 1, fonte: "teste", jaDegradadaHa: null, obrigacoesPreexistentes: "" };
    caso.fitofisionomia = { id: "cerrado_denso_tipico_ralo", descricao: "Cerrado típico", formacao: "savanica" };
    caso.marcos = { t0: "2023-12-10", fonteT0: "teste", t1: "2026-12-10", tipoT1: "acordo", fonteT1: "teste" };
    caso.perda.prazoRecuperacaoAnos = 15;
    caso.recuperacao.tecnica = "conducao";
    caso.compensacao.tecnica = "conducao";
    caso.compensacao.forma = "dinheiro";
    caso.clima.cambio = { valor: 5.5, fonte: "hipotético", dataBase: "2026-12-10", tabela: null };
    return caso;
  }

  it("reproduz a referência de triagem do Anexo III para 1 ha de cerrado típico", () => {
    const caso = aplicarTriagem(casoTriagem(), TABELAS);
    expect(caso.recuperacao.custoPorHa.tabela).toEqual({ id: "custos-portaria-118-ipca", versao: TABELAS.custos.versao, item: "conducao.savanica" });
    const c = calcularCaso(caso);
    expect(temErro(c)).toBe(false);
    // "compensação de 0,50 ha (R$ 949 por condução ...) e dano climático de 146,4 tCO2 (R$ 4.026)".
    perto(c.compensacao!.desconto.fatorTotal.valor, 0.5, 0.01);
    perto(c.compensacao!.custoProjeto!.valor, 954, 7); // a nota multiplica 0,50 por R$ 1.898 (set/2026); com o último IPCA (nov/2026), R$ 1.908
    perto(c.clima!.emissaoCO2.valor, 146.4, 0.15);
    perto(c.clima!.valorIntegral.valor, 4026, 4);
    // Cada número carrega a versão da tabela.
    const custo = c.compensacao!.custoProjeto!.entradas.find((e) => e.nome.startsWith("Custo por hectare"))!;
    expect(custo.tabela).toBe(`custos-portaria-118-ipca ${TABELAS.custos.versao}`);
  });

  it("valor digitado pelo usuário não é sobrescrito pela tabela", () => {
    const caso = casoTriagem();
    caso.recuperacao.custoPorHa = { valor: 2500, fonte: "orçamento do projeto", dataBase: "2026-11-01", tabela: null };
    expect(aplicarTriagem(caso, TABELAS).recuperacao.custoPorHa.valor).toBe(2500);
  });

  it("trocar a tabela muda o resultado sem mexer no código", () => {
    const outra = JSON.parse(JSON.stringify(TABELAS)) as typeof TABELAS;
    outra.custos.versao = "teste";
    outra.custos.itens.find((i) => i.id === "conducao.savanica")!.valor = 2000;
    const caso = aplicarTriagem(casoTriagem(), outra);
    expect(caso.recuperacao.custoPorHa.valor).toBe(2000);
    expect(caso.recuperacao.custoPorHa.tabela?.versao).toBe("teste");
  });

  it("incêndio: fatores do Protocolo por formação, sem padrão para o material combustível", () => {
    const caso = casoTriagem();
    caso.evento = "incendio";
    const t = aplicarTriagem(caso, TABELAS);
    expect(t.clima.incendio.fatorCombustao.valor).toBe(0.73);
    expect(t.clima.incendio.fatorEmissao.valor).toBe(1613);
    expect(t.clima.incendio.materialCombustivel.valor).toBeNull();
    expect(t.perda.deficitInicial).toBeNull(); // as premissas do Quadro A5 não se aplicam a incêndio
  });
});

describe("Ajustes da revisão de dezembro de 2026", () => {
  it("déficit inicial zero é aceito e dá perda nula, sem derrubar o cálculo (teste pedido na seção 10 da nota)", () => {
    const caso = exemploSupressao91();
    caso.perda.deficitInicial = 0;
    caso.perda.deficitResidual = 0;
    caso.compensacao.areaProjetoHa = null;
    const c = calcularCaso(caso);
    expect(codigos(c, "erro")).toEqual([]);
    expect(c.perda!.total.valor).toBe(0);
    expect(c.compensacao!.areaExigida.valor).toBe(0);
    expect(codigos(c, "info")).toContain("d.zero");
  });

  it("sem área de projeto informada, vale a área que a conta pede, e ela acompanha os passos anteriores", () => {
    const caso = exemploSupressao91();
    caso.compensacao.areaProjetoHa = null;
    const c = calcularCaso(caso);
    expect(codigos(c, "erro")).toEqual([]);
    expect(codigos(c, "info")).toContain("areaProjeto.pelaConta");
    expect(c.compensacao!.custoProjeto!.valor).toBeCloseTo(c.compensacao!.areaExigida.valor * 1900, 6);
    const antes = c.cenarios!.lista[0]!.esforcoTotal.valor;
    caso.perda.prazoRecuperacaoAnos = 20;
    const depois = calcularCaso(caso).cenarios!.lista[0]!.esforcoTotal.valor;
    expect(depois).toBeGreaterThan(antes);
  });

  it("a diferença de arredondamento do exemplo (5,0 ha informados, 5,03 ha calculados) não gera aviso", () => {
    expect(codigos(calcularCaso(exemploSupressao91()), "aviso")).not.toContain("projeto.menor");
    const caso = exemploSupressao91();
    caso.compensacao.areaProjetoHa = 4;
    expect(codigos(calcularCaso(caso), "aviso")).toContain("projeto.menor");
  });

  it("compensação convertida em dinheiro não gera crédito de projeto na conta de carbono", () => {
    const caso = exemploSupressao91();
    caso.compensacao.forma = "dinheiro";
    const c = calcularCaso(caso);
    expect(c.contaCarbono!.projeto.aceitoPrevisto.valor).toBe(0);
    expect(c.contaCarbono!.projeto.previsto.valor).toBe(0);
    expect(c.contaCarbono!.projeto.motivos.join(" ")).toContain("convertida em dinheiro");
  });

  it("regra simples com projeto de 30 anos avisa que o resíduo pede permanência", () => {
    const caso = exemploSupressao91();
    caso.compensacao.contabilidade = "simples";
    caso.compensacao.permanencia = "trinta_anos";
    expect(codigos(calcularCaso(caso), "aviso")).toContain("residuo.simplesSemPermanencia");
  });
});
