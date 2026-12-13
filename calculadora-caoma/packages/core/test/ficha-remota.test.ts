/** 1.5.1, parte H: ficha remota da faixa 1 (formato próprio da calculadora; docs/FICHA_REMOTA.md). */
import { describe, expect, it } from "vitest";
import { TABELAS } from "../../params/src/index";
import { aplicarFichaRemota, casoVazio, lerFichaRemota } from "../src/index";

const CSV = [
  "poligono;area_app_ha;area_reserva_legal_ha;area_sem_autorizacao_ha;data_evento;data_isolamento;fitofisionomia;uso_atual;municipio;fonte",
  "P-EXEMPLO;0;2,5;7,5;10/12/2023;15/01/2024;Cerrado denso, típico e ralo;pastagem;Araguaína;ficha hipotética de teste",
].join("\n");

describe("1.5.1, H: ficha remota", () => {
  it("lê o CSV com vírgula decimal e data brasileira, e preenche os seis dados da faixa 1", () => {
    const { ficha, erros } = lerFichaRemota(CSV, TABELAS);
    expect(erros).toEqual([]);
    expect(ficha).toMatchObject({ areaAppHa: 0, areaReservaLegalHa: 2.5, areaSemAutorizacaoHa: 7.5, dataEvento: "2023-12-10", dataIsolamento: "2024-01-15", fitofisionomia: "cerrado_denso_tipico_ralo", usoAtual: "pastagem", municipio: "ARAGUAINA" });
    const { caso, mudancas } = aplicarFichaRemota(casoVazio("x"), ficha, TABELAS);
    expect(caso.area.hectares).toBe(10);
    expect(caso.marcos.t0).toBe("2023-12-10");
    expect(caso.pacote.isolamento.data).toBe("2024-01-15");
    expect(caso.pacote.municipio).toBe("ARAGUAINA");
    expect(caso.fitofisionomia.id).toBe("cerrado_denso_tipico_ralo");
    expect(caso.marcos.fonteT0).toBe("Ficha remota: ficha hipotética de teste");
    expect(mudancas.map((m) => m.campo)).toEqual(expect.arrayContaining(["rito.areaReservaLegalHa", "area.hectares", "marcos.t0", "pacote.isolamento.data", "fitofisionomia.id", "pacote.usoAtual", "pacote.municipio"]));
  });

  it("lê o JSON e recusa dado fora das tabelas sem inventar valor", () => {
    const { ficha, erros } = lerFichaRemota(JSON.stringify({ area_app_ha: "abc", data_evento: "2023-02-30", municipio: "Cidade Inexistente", uso_atual: "soja", fitofisionomia: "floresta qualquer", extra: 1 }), TABELAS);
    expect(ficha.areaAppHa).toBeNull();
    expect(ficha.dataEvento).toBeNull();
    expect(ficha.municipio).toBeNull();
    expect(ficha.usoAtual).toBeNull();
    expect(ficha.fitofisionomia).toBeNull();
    expect(erros.length).toBe(6);
    const { mudancas } = aplicarFichaRemota(casoVazio("x"), ficha, TABELAS);
    expect(mudancas).toEqual([]);
  });

  it("recusa CSV com mais de um polígono", () => {
    expect(() => lerFichaRemota(`${CSV}\nP-2;0;0;1;;;;;;`, TABELAS)).toThrow(/um polígono só/);
  });
});
