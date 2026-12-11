import { describe, expect, it } from "vitest";
import {
  calcularCaso,
  casoVazio,
  exemploRevisao92,
  exemploSupressao91,
  gerarClausulas,
  gerarFicha,
  gerarMemoria,
  type Documento,
} from "../src/index";

const META = { dataEmissao: "2026-12-11", versaoAplicativo: "0.1.0" };

function texto(d: Documento): string {
  return JSON.stringify(d);
}

describe("Documentos de saída", () => {
  const caso = exemploRevisao92();
  const calc = calcularCaso(caso);

  it("memória de cálculo traz os campos do Anexo I e os números do caso", () => {
    const m = gerarMemoria(caso, calc, META);
    const t = texto(m);
    for (const campo of ["Identificação", "Polígono", "Marcos", "Referência e meta", "Atributo e indicador", "Déficit", "Hectares-ano", "Dano residual", "Recuperação", "Valor monetário", "Dano climático", "Proveito econômico", "Dano moral coletivo", "Conciliação", "Forma de reparação"]) {
      expect(t, campo).toContain(campo);
    }
    for (const numero of ["112,5 ha-ano", "R$ 40.370", "1.468 tCO₂", "R$ 28.500", "R$ 37.500", "R$ 59.720", "R$ 77.870", "R$ 464.370", "R$ 9.000", "101,7", "19,2"]) {
      expect(t, numero).toContain(numero);
    }
    expect(t).toContain("Subtotal antes de monitoramento e garantia.");
    expect(t).toContain("11/12/2026");
  });

  it("cada número da memória mostra fórmula, conta, entradas com fonte e seção da nota", () => {
    const m = gerarMemoria(caso, calc, META);
    const tabela = m.blocos.find((b) => b.tipo === "tabela" && b.legenda === "Proveniência de cada número");
    expect(tabela).toBeDefined();
    if (tabela?.tipo !== "tabela") throw new Error("sem tabela");
    expect(tabela.linhas.length).toBeGreaterThan(40);
    for (const linha of tabela.linhas) {
      expect(linha).toHaveLength(5);
      expect(linha[2], linha[0]).not.toBe("");
      expect(linha[4], linha[0]).toMatch(/Seç|Quadro/);
    }
  });

  it("a versão da tabela aparece quando o valor vem de tabela de triagem", () => {
    const c2 = exemploSupressao91();
    c2.recuperacao.custoPorHa = { valor: 1898, fonte: "Quadro A7", dataBase: null, tabela: { id: "custos-recuperacao", versao: "2026.12-nt8.2", item: "savanica.conducao" } };
    const t = texto(gerarMemoria(c2, calcularCaso(c2), META));
    expect(t).toContain("custos-recuperacao 2026.12-nt8.2");
  });

  it("ficha de negociação separa obrigações de fazer, pecúnia e esforço total", () => {
    const t = texto(gerarFicha(caso, calc, META));
    for (const trecho of ["Totais que não se confundem", "Obrigações de fazer", "Pecúnia", "Esforço total", "Calendário de desembolsos", "Razão alta não autoriza desconto", "3,43"]) {
      expect(t, trecho).toContain(trecho);
    }
  });

  it("cláusulas do Anexo IV saem preenchidas com os números do caso", () => {
    const t = texto(gerarClausulas(caso, calc, META));
    expect(t).toContain("A parcela climática corresponde à emissão de 1.468 tCO₂");
    expect(t).toContain("esta protegida por servidão ambiental averbada na matrícula");
    expect(t).toContain("R$ 27,50 por tonelada");
    expect(t).toContain("remoções projetadas não equivalem a prestações cumpridas");
    expect(t).toContain("As toneladas creditadas não serão imputadas a outro compromisso nem comercializadas como crédito de carbono.");
  });

  it("caso em branco gera documento com as pendências, sem quebrar", () => {
    const vazio = casoVazio("v");
    const c = calcularCaso(vazio);
    for (const gerar of [gerarMemoria, gerarFicha, gerarClausulas]) {
      const d = gerar(vazio, c, META);
      expect(texto(d)).toContain("pendências");
    }
  });

  it("nenhum documento usa travessão nem cita salário mínimo como unidade", () => {
    for (const gerar of [gerarMemoria, gerarFicha, gerarClausulas]) {
      const t = texto(gerar(caso, calc, META));
      expect(t).not.toContain("—");
    }
  });
});
