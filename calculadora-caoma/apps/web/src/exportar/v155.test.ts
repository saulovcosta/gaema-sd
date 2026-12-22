/**
 * Versão 1.5.5, item C.3: o resumo para a reunião do exemplo 9.1 cabe em uma página, com o item 4 e o
 * encerramento curto; nenhuma página da memória do caso novo de 6 ha termina só com o encerramento.
 */
import { TABELAS } from "@caoma/params";
import { aplicarPadroesDasNotas, aplicarRespostasEmBloco, calcularCaso, casoVazio, exemploSupressao91, gerarMemoria, gerarResumoReuniao, type Caso } from "@caoma/core";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { pdfEmTexto } from "./v150.test";

const T = { ...TABELAS, series: { ...TABELAS.series, hoje: "2026-12-18" } };
const META = { dataEmissao: "2026-12-18", versaoAplicativo: "1.5.5" };
const temPdftotext = (() => {
  try {
    execFileSync("pdftotext", ["-v"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

function caso91(): Caso {
  const c = exemploSupressao91();
  c.conferencia.valorTerra = { valor: 5837, fonte: "NT 026/2026, seção 7.2", dataBase: null, tabela: null };
  c.rito.areaAppHa = 0;
  c.rito.areaReservaLegalHa = 0;
  c.rito.areaSemAutorizacaoHa = 10;
  for (const k of ["veredaAreaUmida", "ucProtecaoIntegral", "reincidencia", "fraudeDocumental", "quebraEmbargo", "imovelAcima1000ha", "lavouraSemRegenerantes"] as const) c.rito[k] = { resposta: "nao", evidencia: "exemplo 9.1" };
  c.rito.potencialRegeneracao = { resposta: "sim", evidencia: "exemplo 9.1" };
  c.pacote.usoAtual = "pastagem";
  c.pacote.isolamento = { data: "2026-12-10", naoIsolada: false, prova: "exemplo 9.1", inicioRecuperacao: { resposta: "sim", evidencia: "regenerantes na área isolada (hipótese do teste)" } };
  c.danoMoral.valorArbitrado = 8756;
  c.danoMoral.dataBase = "2026-12-10";
  c.danoMoral.gravidadeCulpa = "supressão para pastagem (exemplo)";
  return aplicarPadroesDasNotas(c, T);
}

function caso6(): Caso {
  let c = casoVazio("c6");
  c.rito.areaAppHa = 0;
  c.rito.areaReservaLegalHa = 0;
  c.rito.areaSemAutorizacaoHa = 6;
  c.rito.fonteAreas = "ficha hipotética";
  c.area.hectares = 6;
  c.area.fonte = "ficha hipotética";
  c = aplicarRespostasEmBloco(c, "ficha_remota", "ficha hipotética de teste");
  c.marcos.t0 = "2023-12-10";
  c.marcos.fonteT0 = "ficha hipotética";
  c.marcos.t1 = "2026-12-18";
  c.pacote.isolamento = { data: "2024-12-10", naoIsolada: false, prova: "imagem datada hipotética", inicioRecuperacao: { resposta: "sim", evidencia: "regenerantes na área isolada (hipótese do teste)" } };
  c.fitofisionomia.id = "cerrado_denso_tipico_ralo";
  c.fitofisionomia.descricao = "Cerrado denso, típico e ralo";
  c.fitofisionomia.formacao = "savanica";
  c.pacote.usoAtual = "pastagem";
  c.pacote.municipio = "ARAGUAINA";
  return aplicarPadroesDasNotas(c, T);
}

describe("1.5.5, C.3: resumo em uma página", () => {
  it.skipIf(!temPdftotext)("resumo do exemplo 9.1 em uma página, com a linha do pagamento em dinheiro e o encerramento", async () => {
    const c = caso91();
    const { paginas, texto } = await pdfEmTexto(gerarResumoReuniao(c, calcularCaso(c), META));
    expect(paginas).toBe(1);
    expect(texto.replace(/\s+/g, " ")).toContain("Pagar em dinheiro o que admite espécie: R$ 67.626 em dinheiro");
    expect(texto).toContain("ENCERRAMENTO");
  }, 60000);
  it.skipIf(!temPdftotext)("memória do caso de 6 ha: a última página não traz só o encerramento", async () => {
    const c = caso6();
    const { porPagina } = await pdfEmTexto(gerarMemoria(c, calcularCaso(c), META));
    const ultima = porPagina[porPagina.length - 1] ?? "";
    expect(ultima.indexOf("ENCERRAMENTO")).toBeGreaterThan(200);
  }, 60000);
});
