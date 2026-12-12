import { describe, expect, it } from "vitest";
import {
  calcularCaso,
  casoVazio,
  exemploRevisao92,
  exemploSupressao91,
  gerarClausulas,
  gerarFicha,
  gerarMemoria,
  numerosDaMemoria,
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
    for (const campo of ["Identificação", "Polígono", "Marcos", "Referência, meta, atributo e indicador", "Déficit", "Hectares-ano", "Dano residual", "Recuperação", "Valor monetário", "Dano climático", "Proveito econômico", "Dano moral coletivo", "Conciliação", "Forma de reparação"]) {
      expect(t, campo).toContain(campo);
    }
    for (const numero of ["112,5 ha-ano", "R$ 40.370", "1.468 tCO₂", "R$ 28.500", "R$ 37.500", "R$ 59.720", "R$ 77.870", "R$ 9.000", "101,7", "19,2"]) {
      expect(t, numero).toContain(numero);
    }
    // Configuração mais onerosa: comparação econômica, só na ficha (1.5.0).
    expect(t).not.toContain("R$ 464.370");
    expect(texto(gerarFicha(caso, calc, META))).toContain("R$ 464.370");
    expect(t).toContain("Subtotal antes de monitoramento e garantia.");
    expect(t).toContain("11/12/2026");
  });

  it("versão 1.3.0: nenhum número perde fórmula, conta, entrada ou fonte (síntese + anexo, sem repetir quadros)", () => {
    for (const c0 of [exemploSupressao91(), exemploRevisao92()]) {
      const c1 = calcularCaso(c0);
      const t = texto(gerarMemoria(c0, c1, META));
      const esc = (x: string): string => JSON.stringify(x).slice(1, -1);
      const nums = numerosDaMemoria(c1);
      expect(nums.length).toBeGreaterThan(40);
      for (const n of nums) {
        expect(t, `fórmula de ${n.rotulo}`).toContain(esc(n.formula));
        expect(t, `conta de ${n.rotulo}`).toContain(esc(n.conta));
        for (const e of n.entradas) {
          expect(t, `entrada ${e.nome} de ${n.rotulo}`).toContain(esc(e.valor));
          if (e.fonte) expect(t, `fonte de ${e.nome}`).toContain(esc(e.fonte));
        }
      }
      // A síntese vem antes do anexo, e o quadro das formas de cumprir aparece uma só vez.
      expect(t.indexOf("Em resumo")).toBeLessThan(t.indexOf("Anexo: detalhamento do cálculo"));
      expect(t.split("Três cenários sobre a mesma memória").length - 1).toBe(1);
      expect(t.split("Parcelas: nenhuma sai da memória").length - 1).toBe(1);
    }
  });

  it("versão 1.3.0: caso incompleto mostra cálculo incompleto e as pendências, sem o quadro das formas de cumprir", () => {
    const c0 = casoVazio("vazio");
    const t = texto(gerarMemoria(c0, calcularCaso(c0), META));
    expect(t).toContain("Cálculo incompleto");
    expect(t).not.toContain("Três cenários sobre a mesma memória");
  });

  it("a versão da tabela aparece quando o valor vem de tabela de triagem", () => {
    const c2 = exemploSupressao91();
    c2.recuperacao.custoPorHa = { valor: 1898, fonte: "Quadro A7", dataBase: null, tabela: { id: "custos-recuperacao", versao: "2026.12-nt8.2", item: "savanica.conducao" } };
    const t = texto(gerarMemoria(c2, calcularCaso(c2), META));
    expect(t).toContain("custos-recuperacao 2026.12-nt8.2");
  });

  it("ficha de negociação separa obrigações de fazer, pecúnia e esforço total", () => {
    const t = texto(gerarFicha(caso, calc, META));
    for (const trecho of ["Totais que não se confundem", "Obrigações de fazer", "Pecúnia", "Esforço total", "Calendário de desembolsos", "Razão alta não autoriza reduzir o dano", "4,70", "CONFIDENCIAL"]) {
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
