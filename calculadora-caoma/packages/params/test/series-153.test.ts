/**
 * 1.5.3, parte B: data-base padrão pela data do cálculo, pendência quando as séries acabam antes dela e PTAX
 * obrigatória quando o evento passa do fim da série. O relógio é simulado: o núcleo recebe a data pela série.
 */
import {
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  calcularCaso,
  calcularIncendio,
  calcularMineracao,
  carregarAtualizacao,
  exemploIncendioNT027,
  exemploMineracaoNT028,
  exemploSupressao91,
  gerarMemoria,
  gerarMemoriaIncendio,
  gerarMemoriaMineracao,
  mesBasePadrao,
  precoMinimoDaTabela,
  ultimoIpcaPossivel,
} from "@caoma/core";
import { describe, expect, it } from "vitest";
import { TABELAS } from "../src/index";

const comHoje = (hoje: string) => ({ ...TABELAS, series: { ...TABELAS.series, hoje } });
const META = { dataEmissao: "2027-04-15", versaoAplicativo: "teste" };
const texto = (d: { blocos: unknown }) => JSON.stringify(d.blocos);

function desmat(hoje: string, evento?: string) {
  const T = comHoje(hoje);
  const c = exemploSupressao91();
  c.atualizacao.mesBase = null;
  if (evento) {
    c.marcos.t0 = evento;
    c.clima.cambio = { valor: null, fonte: "", dataBase: null, tabela: null };
  }
  carregarAtualizacao(c, c.marcos.t0, T.series, c.proveito.rendaPorHaAno.dataBase);
  return { c, calc: calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(T) }) };
}
function incendio(hoje: string, evento?: string) {
  const T = comHoje(hoje);
  const c0 = exemploIncendioNT027();
  c0.atualizacao.mesBase = null;
  if (evento) {
    c0.datas.fogo = evento;
    c0.clima.cambio = { valor: null, fonte: "", dataBase: null, tabela: null };
  }
  const c = aplicarReferenciasIncendio(c0, T);
  return { c, calc: calcularIncendio(c) };
}
function mineracao(hoje: string, evento?: string) {
  const T = comHoje(hoje);
  const c0 = exemploMineracaoNT028();
  c0.atualizacao.mesBase = null;
  if (evento) {
    c0.datas.inicioLavra = evento;
    c0.clima.cambio = { valor: null, fonte: "", dataBase: null, tabela: null };
  }
  const c = aplicarReferenciasMineracao(c0, T);
  return { c, calc: calcularMineracao(c) };
}
const MODULOS = [
  ["desmatamento", desmat],
  ["incêndio", incendio],
  ["mineração", mineracao],
] as const;
const erro = (calc: { problemas: { nivel: string; codigo: string; mensagem: string }[] }, codigo: string) => calc.problemas.find((p) => p.nivel === "erro" && p.codigo === codigo);

describe("último IPCA que pode estar divulgado", () => {
  it("até o dia 12, o do mês retrasado; depois, o do mês anterior", () => {
    expect(ultimoIpcaPossivel("2027-04-12")).toBe("2027-02");
    expect(ultimoIpcaPossivel("2027-04-13")).toBe("2027-03");
    expect(ultimoIpcaPossivel("2027-01-05")).toBe("2026-11");
    expect(ultimoIpcaPossivel("2027-02-20")).toBe("2027-01");
  });
  it("a data-base padrão é a mais recente entre o fim das séries e esse mês", () => {
    expect(mesBasePadrao({ ...TABELAS.series, hoje: "2027-04-15" })).toBe("2027-03");
    expect(mesBasePadrao({ ...TABELAS.series, hoje: "2026-12-05" })).toBe("2026-11");
    expect(mesBasePadrao({ ...TABELAS.series, hoje: "2026-01-20" })).toBe("2026-11");
    expect(mesBasePadrao(TABELAS.series)).toBe("2026-11");
  });
});

describe.each(MODULOS)("%s: séries e data do cálculo", (_nome, montar) => {
  it("em 15/04/2027 a data-base é mar/2027, há a pendência Falta e a memória diz até nov/2026", () => {
    const { c, calc } = montar("2027-04-15");
    expect(c.atualizacao.limites?.mesBase).toBe("2027-03");
    const e = erro(calc, "atualizacao.dataBase");
    expect(e?.mensagem).toBe(
      "As séries da calculadora vão até nov/2026. Para atualizar até mar/2027, informe o fator do IPCA e os juros da taxa legal pelos botões do Banco Central e do IBGE, ou escolha a data-base nov/2026 e registre o motivo.",
    );
  });

  it("em 05/12/2026 a data-base é nov/2026 e não há pendência", () => {
    const { c, calc } = montar("2026-12-05");
    expect(c.atualizacao.limites?.mesBase).toBe("2026-11");
    expect(erro(calc, "atualizacao.dataBase")).toBeUndefined();
  });

  it("evento em 05/01/2027: a PTAX fica obrigatória, com a mensagem pedida", () => {
    const { calc } = montar("2027-01-20", "2027-01-05");
    const e = erro(calc, montar === desmat ? "cambio.falta" : "clima.cambio");
    expect(e?.mensagem).toBe(
      "A série de câmbio da calculadora vai até 11/12/2026. Informe a cotação de venda (PTAX) de 05/01/2027, ou do último dia útil anterior, pelo botão do Banco Central.",
    );
    expect(JSON.stringify(calc.problemas)).not.toContain("para a calculadora buscar");
  });
});

describe("com o fator e os juros informados à mão, a pendência some e a memória registra a fonte", () => {
  const FONTE = "Calculadora do Cidadão do Banco Central, consulta em 15/04/2027, https://www3.bcb.gov.br/CALCIDADAO";
  const mao = (a: { fatorIpca: { valor: number | null; fonte: string; dataBase: string | null; tabela: unknown }; jurosPercentual: typeof a.fatorIpca }) => {
    a.fatorIpca = { valor: 1.12, fonte: FONTE, dataBase: "2027-03-31", tabela: null };
    a.jurosPercentual = { valor: 20, fonte: FONTE, dataBase: "2027-03-31", tabela: null };
  };

  it("desmatamento", () => {
    const { c } = desmat("2027-04-15");
    mao(c.atualizacao as never);
    const calc = calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(comHoje("2027-04-15")) });
    expect(erro(calc, "atualizacao.dataBase")).toBeUndefined();
    const t = texto(gerarMemoria(c, calc, META));
    expect(t).toContain("informado pelo técnico");
    expect(t).toContain("Calculadora do Cidadão do Banco Central, consulta em 15/04/2027");
  });
  it("incêndio e mineração", () => {
    const i = incendio("2027-04-15");
    mao(i.c.atualizacao as never);
    const ci = calcularIncendio(i.c);
    expect(erro(ci, "atualizacao.dataBase")).toBeUndefined();
    expect(texto(gerarMemoriaIncendio(i.c, ci, META))).toContain("informado pelo técnico");
    const m = mineracao("2027-04-15");
    mao(m.c.atualizacao as never);
    const cm = calcularMineracao(m.c);
    expect(erro(cm, "atualizacao.dataBase")).toBeUndefined();
    expect(texto(gerarMemoriaMineracao(m.c, cm, META))).toContain("informado pelo técnico");
  });
});

describe("a memória e a ficha dizem em destaque até quando a pecúnia foi atualizada", () => {
  it("desmatamento, com pendência", async () => {
    const { c, calc } = desmat("2027-04-15");
    const mem = texto(gerarMemoria(c, calc, META));
    expect(mem).toContain("A pecúnia está atualizada até nov/2026. A data-base é mar/2027");
    const { gerarFicha } = await import("@caoma/core");
    expect(texto(gerarFicha(c, calc, META))).toContain("A pecúnia está atualizada até nov/2026.");
  });
  it("incêndio e mineração, com pendência", () => {
    const i = incendio("2027-04-15");
    expect(texto(gerarMemoriaIncendio(i.c, i.calc, META))).toContain("A pecúnia está atualizada até nov/2026.");
    const m = mineracao("2027-04-15");
    expect(texto(gerarMemoriaMineracao(m.c, m.calc, META))).toContain("A pecúnia está atualizada até nov/2026.");
  });
  it("sem pendência, diz a data-base", () => {
    const { c, calc } = desmat("2026-12-05");
    expect(texto(gerarMemoria(c, calc, META))).toContain("A pecúnia está atualizada até nov/2026.");
  });
});
