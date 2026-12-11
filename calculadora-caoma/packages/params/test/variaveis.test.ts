/**
 * Todas as variáveis funcionam? Cada campo do caso é alterado, um por vez, em nove
 * situações (os três exemplos da nota e variações), e o teste exige que a alteração
 * chegue a algum lugar: ao cálculo, aos avisos ou aos documentos de saída.
 * Campo que não muda nada em nenhuma situação é campo morto, e o teste falha.
 */
import {
  aplicarTriagem,
  calcularCaso,
  clonarCaso,
  exemploIncendio93,
  exemploRevisao92,
  exemploSupressao91,
  gerarClausulas,
  gerarFicha,
  gerarMemoria,
  marcoCarbonoVazio,
  precoMinimoDaTabela,
  type Caso,
} from "@caoma/core";
import { describe, expect, it } from "vitest";
import { TABELAS } from "../src/index";

const META = { dataEmissao: "2026-12-11", versaoAplicativo: "teste" };

/** Só identificam o arquivo; não são entradas do cálculo. */
const SEM_EFEITO_ESPERADO = new Set(["schemaVersion", "versaoNota", "id"]);

function saida(caso: Caso): string {
  const c = caso.modo === "triagem" ? aplicarTriagem(caso, TABELAS) : caso;
  const calc = calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(TABELAS) });
  return JSON.stringify([calc, gerarMemoria(c, calc, META), gerarFicha(c, calc, META), gerarClausulas(c, calc, META)]);
}

function folhas(o: unknown, pre: string[] = [], out: string[][] = []): string[][] {
  if (o === null || typeof o !== "object") {
    out.push(pre);
    return out;
  }
  if (Array.isArray(o)) o.forEach((v, i) => folhas(v, [...pre, String(i)], out));
  else for (const [k, v] of Object.entries(o as Record<string, unknown>)) folhas(v, [...pre, k], out);
  return out;
}

type Solto = Record<string, unknown>;
const pegar = (o: unknown, c: string[]): unknown => c.reduce<unknown>((a, k) => (a as Solto | null)?.[k], o);
function por(o: unknown, c: string[], v: unknown): void {
  const pai = c.slice(0, -1).reduce<unknown>((a, k) => (a as Solto)[k], o) as Solto;
  pai[c[c.length - 1] as string] = v;
}

const OPCOES = ["conducao", "semeadura", "plantio", "savanica", "florestal", "reserva_legal", "app", "servidao_averbada", "nenhum", "permanente", "trinta_anos", "desconto", "simples", "especie", "dinheiro", "materia_seca", "carbono", "supressao", "incendio", "acordo", "ajuizamento", "trajetoria", "resultado", "triagem", "completo", "cerrado_denso", "cerradao"];

function alternativas(v: unknown): unknown[] {
  if (typeof v === "number") return [v * 1.1 + 0.01, v * 0.9, v + 1];
  if (typeof v === "boolean") return [!v];
  if (v === null) return [1, 0.5, "2020-01-01", "texto", ...OPCOES];
  if (typeof v === "string") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return [`${Number(v.slice(0, 4)) + 1}${v.slice(4)}`, `${Number(v.slice(0, 4)) - 1}${v.slice(4)}`];
    return ["", `${v} alterado`, ...OPCOES.filter((o) => o !== v)];
  }
  return [];
}

function situacoes(): { nome: string; caso: Caso }[] {
  const moral = exemploSupressao91();
  Object.assign(moral.danoMoral, {
    contribuicaoCausal: "texto do critério",
    situacaoSocioeconomica: "texto do critério",
    extensaoPerenidade: "texto do critério",
    gravidadeCulpa: "texto do critério",
    proveitoObtido: "texto do critério",
    valorArbitrado: 50000,
    dataBase: "2026-12-10",
  });

  const marco = exemploSupressao91();
  const m = marcoCarbonoVazio("m1");
  Object.assign(m, { rotulo: "Marco de 3 anos", data: "2029-12-10", tipo: "resultado", precoProtocoloUSD: 6, cambioNaData: 5.6, fatorAtualizacao: 1.1, fonte: "medição hipotética" });
  m.projeto = { previstoTCO2: 100, estoqueMedidoTCO2: 80, metodo: "inventário hipotético" };
  m.areaRecuperada = { previstoTCO2: 100, estoqueMedidoTCO2: 90, metodo: "inventário hipotético" };
  marco.contaCarbono.marcos.push(m);
  marco.contaCarbono.projeto.linhaDeBaseTCO2 = 10;
  marco.contaCarbono.areaRecuperada.linhaDeBaseTCO2 = 10;

  const triagem = exemploSupressao91();
  triagem.modo = "triagem";
  triagem.fitofisionomia.id = "cerrado_denso";
  for (const p of [triagem.recuperacao.custoPorHa, triagem.compensacao.custoPorHa, triagem.conferencia.custoPlantioPorHa, triagem.clima.preco, triagem.clima.supressao.estoqueCarbono]) {
    Object.assign(p, { valor: null, fonte: "", dataBase: null, tabela: null });
  }

  const fogoTriagem = exemploIncendio93();
  fogoTriagem.modo = "triagem";
  for (const p of [fogoTriagem.clima.incendio.fatorCombustao, fogoTriagem.clima.incendio.fatorEmissao, fogoTriagem.clima.preco]) {
    Object.assign(p, { valor: null, fonte: "", dataBase: null, tabela: null });
  }

  const intervalos = exemploSupressao91();
  intervalos.perda.intervalosPassados = [
    { anos: 1, deficitMedio: 1, fonte: "imagem hipotética" },
    { anos: 2, deficitMedio: 0.8, fonte: "imagem hipotética" },
  ];

  const dinheiro = exemploSupressao91();
  dinheiro.compensacao.forma = "dinheiro";

  return [
    { nome: "exemplo 9.1", caso: exemploSupressao91() },
    { nome: "exemplo 9.2", caso: exemploRevisao92() },
    { nome: "exemplo 9.3", caso: exemploIncendio93() },
    { nome: "9.1 com dano moral arbitrado", caso: moral },
    { nome: "9.1 com marco da conta de carbono", caso: marco },
    { nome: "9.1 em triagem", caso: triagem },
    { nome: "9.3 em triagem", caso: fogoTriagem },
    { nome: "9.1 com perda passada por intervalos", caso: intervalos },
    { nome: "9.1 com compensação em dinheiro", caso: dinheiro },
  ];
}

/** Caminho sem os índices de lista, para juntar o mesmo campo de itens diferentes. */
const campo = (c: string[]): string => c.filter((p) => !/^\d+$/.test(p)).join(".");

describe("Todas as variáveis do caso produzem efeito", () => {
  const efeito = new Map<string, string[]>();
  for (const { nome, caso } of situacoes()) {
    const referencia = saida(caso);
    for (const c of folhas(caso)) {
      const chave = campo(c);
      if (!efeito.has(chave)) efeito.set(chave, []);
      for (const alt of alternativas(pegar(caso, c))) {
        const copia = clonarCaso(caso);
        por(copia, c, alt);
        let nova: string;
        try {
          nova = saida(copia);
        } catch (erro) {
          nova = `falha: ${String(erro)}`;
        }
        if (nova !== referencia) {
          efeito.get(chave)?.push(nome);
          break;
        }
      }
    }
  }

  it("percorre todos os campos do caso", () => {
    expect(efeito.size).toBeGreaterThan(110);
  });

  it("nenhum campo fica sem efeito, salvo os três que só identificam o arquivo", () => {
    const mortos = [...efeito].filter(([chave, onde]) => onde.length === 0 && !SEM_EFEITO_ESPERADO.has(chave)).map(([chave]) => chave);
    expect(mortos).toEqual([]);
  });

  it("os campos que só identificam o arquivo continuam sem efeito no cálculo", () => {
    for (const chave of SEM_EFEITO_ESPERADO) expect(efeito.get(chave), chave).toEqual([]);
  });

  it("nenhuma alteração derruba o cálculo", () => {
    for (const { caso } of situacoes()) {
      for (const c of folhas(caso)) {
        for (const alt of alternativas(pegar(caso, c))) {
          const copia = clonarCaso(caso);
          por(copia, c, alt);
          expect(() => calcularCaso(copia, { precoMinimoUSD: 5 }), `${c.join(".")} = ${JSON.stringify(alt)}`).not.toThrow();
        }
      }
    }
  });
});
