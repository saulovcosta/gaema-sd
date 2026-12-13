/**
 * 1.5.0, parte F: inventário dos campos de cada módulo. Gerado por mutação: cada campo dos exemplos é alterado e
 * classificado pelo que muda. "Entra na conta": muda algum número calculado. "Condiciona parcela": muda o estado
 * de parcela, o enquadramento ou os avisos, sem mudar número. "Só descreve": muda só o texto dos documentos.
 * Para regerar: GERAR_INVENTARIO=1 npx vitest run packages/params/test/inventario.test.ts
 */
import {
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  aplicarTriagem,
  calcularCaso,
  calcularExtrasDesmatamento,
  calcularIncendio,
  calcularMineracao,
  clonarCaso,
  exemploIncendioNT027,
  exemploIncendioResidual,
  exemploMineracaoComProveito,
  exemploMineracaoNT028,
  exemploRevisao92,
  exemploSupressao91,
  gerarClausulas,
  gerarFicha,
  gerarMemoria,
  gerarMemoriaIncendio,
  gerarMemoriaMineracao,
  type Caso,
} from "@caoma/core";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TABELAS } from "../src/index";

const ARQUIVO = new URL("../../../docs/Inventario_campos_calculadora-caoma.md", import.meta.url);
const CAMPOS = new URL("../../../docs/CAMPOS.md", import.meta.url);
const SELOS = new URL("../../../apps/web/src/selos.json", import.meta.url);
const META = { dataEmissao: "2026-12-12", versaoAplicativo: "inventário" };

type Obj = Record<string, unknown>;
const ehObj = (x: unknown): x is Obj => typeof x === "object" && x !== null && !Array.isArray(x);
const ehParametro = (x: unknown): boolean => ehObj(x) && "valor" in x && "fonte" in x && "dataBase" in x && "tabela" in x;
const ehCircunstancia = (x: unknown): boolean => ehObj(x) && "resposta" in x && Object.keys(x).length <= 3;

/** Campos: parâmetro e circunstância contam como um campo só; listas entram pelo primeiro item. */
function campos(o: unknown, pre: string[] = [], out: string[][] = []): string[][] {
  if (ehParametro(o) || ehCircunstancia(o) || !ehObj(o) && !Array.isArray(o)) {
    out.push(pre);
    return out;
  }
  if (Array.isArray(o)) {
    if (o.length) campos(o[0], [...pre, "0"], out);
    return out;
  }
  for (const [k, v] of Object.entries(o)) campos(v, [...pre, k], out);
  return out;
}

const pegar = (o: unknown, c: string[]): unknown => c.reduce<unknown>((a, k) => (a as Obj | null)?.[k], o);
function por(o: unknown, c: string[], v: unknown): void {
  const pai = c.slice(0, -1).reduce<unknown>((a, k) => (a as Obj)[k], o) as Obj;
  pai[c[c.length - 1] as string] = v;
}

const OPCOES = ["sim", "nao", "nao_apurado", "conducao", "plantio", "savanica", "florestal", "app", "reserva_legal", "nenhum", "dinheiro", "especie", "comprovado", "inexistente", "acordo", "ajuizamento", "triagem", "completo", "pesos", "carbono", "lavoura", "pastagem"];

function alternativas(v: unknown): unknown[] {
  if (ehParametro(v)) {
    const p = v as { valor: number | null };
    return [{ ...(v as Obj), valor: p.valor === null ? 3 : p.valor * 1.37 + 0.1 }];
  }
  if (ehCircunstancia(v)) return ["sim", "nao", "nao_apurado"].filter((r) => r !== (v as Obj).resposta).map((r) => ({ ...(v as Obj), resposta: r }));
  if (typeof v === "number") return [v * 1.37 + 0.1, v * 0.5];
  if (typeof v === "boolean") return [!v];
  if (v === null) return [3, 0.5, "2021-06-15", "2026-09", "texto", ...OPCOES];
  if (typeof v === "string") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return [`${Number(v.slice(0, 4)) - 1}${v.slice(4)}`];
    return [`${v} alterado`, ...OPCOES.filter((o) => o !== v)];
  }
  return [];
}

interface Saida {
  numeros: string;
  estados: string;
  texto: string;
}

/** Números: só os valores numéricos dos resultados (sem textos). Estados: parcelas, faixa e códigos de aviso. */
function separar(calc: unknown, extras: unknown, docs: unknown): Saida {
  const nums: number[] = [];
  const est: string[] = [];
  const andar = (x: unknown, k = ""): void => {
    if (typeof x === "number") nums.push(Math.round(x * 1e6) / 1e6);
    else if (Array.isArray(x)) x.forEach((y) => andar(y, k));
    else if (ehObj(x)) for (const [kk, v] of Object.entries(x)) {
      if (kk === "estado" || kk === "codigo" || kk === "nivel" || kk === "faixa" || kk === "orgao" || kk === "resposta" || kk === "permitida") est.push(`${kk}=${String(v)}`);
      if (kk === "problemas" || kk === "conta" || kk === "formula" || kk === "entradas" || kk === "observacao" || kk === "motivo") {
        if (kk === "problemas" && Array.isArray(v)) v.forEach((p) => est.push(`p=${(p as Obj).codigo}`));
        continue;
      }
      andar(v, kk);
    }
  };
  andar(calc);
  andar(extras);
  return { numeros: JSON.stringify(nums), estados: JSON.stringify(est), texto: JSON.stringify(docs) };
}

type Classe = "entra na conta" | "condiciona parcela" | "só descreve" | "sem efeito nos exemplos";

/** O que um campo condiciona: categorias dos estados que mudaram (1.5.1, parte G). */
const NOME_ESTADO_MUDADO: Record<string, string> = { estado: "estado da parcela", faixa: "faixa", orgao: "atribuição", p: "avisos", codigo: "avisos", resposta: "enquadramento", permitida: "forma de cumprir", nivel: "rito" };
const CONDICIONA = new Map<string, Set<string>>();
function mudancas(a: string, b: string): string[] {
  const x = JSON.parse(a) as string[];
  const y = JSON.parse(b) as string[];
  const conta = (l: string[]) => l.reduce((m, s) => m.set(s, (m.get(s) ?? 0) + 1), new Map<string, number>());
  const cx = conta(x);
  const cy = conta(y);
  const dif = new Set<string>();
  for (const k of new Set([...cx.keys(), ...cy.keys()])) if (cx.get(k) !== cy.get(k)) dif.add(NOME_ESTADO_MUDADO[k.split("=")[0] ?? ""] ?? "enquadramento");
  return [...dif];
}

function classificar<C>(casos: C[], saida: (c: C) => Saida, modulo = ""): Map<string, Classe> {
  const ordem: Classe[] = ["entra na conta", "condiciona parcela", "só descreve", "sem efeito nos exemplos"];
  const r = new Map<string, Classe>();
  for (const caso of casos) {
    const base = saida(caso);
    for (const c of campos(caso)) {
      const chave = c.filter((p) => !/^\d+$/.test(p)).join(".");
      let classe: Classe = "sem efeito nos exemplos";
      for (const alt of alternativas(pegar(caso, c))) {
        const copia = JSON.parse(JSON.stringify(caso)) as C;
        por(copia, c, alt);
        let s: Saida;
        try {
          s = saida(copia);
        } catch {
          continue;
        }
        const k: Classe = s.numeros !== base.numeros ? "entra na conta" : s.estados !== base.estados ? "condiciona parcela" : s.texto !== base.texto ? "só descreve" : "sem efeito nos exemplos";
        if (k === "condiciona parcela") {
          const ch = `${modulo}:${c.filter((q) => !/^\d+$/.test(q)).join(".")}`;
          const set = CONDICIONA.get(ch) ?? new Set<string>();
          for (const m of mudancas(base.estados, s.estados)) set.add(m);
          CONDICIONA.set(ch, set);
        }
        if (ordem.indexOf(k) < ordem.indexOf(classe)) classe = k;
        if (classe === "entra na conta") break;
      }
      const antes = r.get(chave);
      if (!antes || ordem.indexOf(classe) < ordem.indexOf(antes)) r.set(chave, classe);
    }
  }
  return r;
}

const PASSOS_DESMATAMENTO: [RegExp, string][] = [
  [/^(identificacao|modo|evento)/, "Identificação"],
  [/^rito/, "Faixa e atribuição"],
  [/^pacote\.(usoAtual|municipio|aptidao|alegaIncapacidade|climaEmDinheiro|prePrecificar|marcoCobertura|quadroA5)/, "Faixa e atribuição"],
  [/^(area|fitofisionomia)/, "Onde e quanto"],
  [/^(marcos|pacote\.isolamento|pacote\.recuperacaoPactuada)/, "Desde quando"],
  [/^perda/, "Quanto se perdeu"],
  [/^(recuperacao|correcaoCustos|restauracaoAtiva|autorizacaoPosterior)/, "Como recuperar"],
  [/^compensacao/, "Restauração adicional"],
  [/^contaCarbono\.marcos/, "Marcos"],
  [/^(clima|contaCarbono|atualizacao)/, "Clima e carbono"],
  [/^(proveito|danoMoral|dissuasao)/, "Proveito e dano moral"],
  [/^(conferencia|viabilidade|deducoes)/, "Conferência"],
  [/^revisoes/, "Marcos"],
];

/** Decisão por campo (pedido da 1.5.0, parte F). */
const DECISOES: [RegExp, string][] = [
  [/^(schemaVersion|modulo|nota|id)$/, "manter (identifica o arquivo)"],
  [/^clima\.incendio\./, "ocultar (legado: o incêndio tem módulo próprio; lido em arquivo antigo)"],
  [/^rito\.areaIrregularImovelHa$/, "retirar (substituído pela pergunta sobre outras supressões; lido em arquivo antigo)"],
  [/^rito\.outrasNoImovel/, "manter (pergunta sim/não; a soma é da calculadora)"],
  [/^fitofisionomia\.descricao$/, "ocultar quando a fitofisionomia estiver selecionada"],
  [/(^|\.)(fonte|fonteT0|fonteT1|fonteAreas|fonteFogo|fonteAcordo|fonteInicio|fonteAreaCumulativa)$/, "fundir em \"Fonte e prova\" do passo"],
  [/^(correcaoCustos|compensacao\.correcao|atualizacao\.(fatorIpca|jurosPercentual)|clima\.cambio)/, "ocultar no modo completo (substituição das séries)"],
  [/^atualizacao\.mesBase$/, "manter (data-base editável; padrão: fim das séries)"],
  [/^danoMoral\.referencia|^pacote\.alegaIncapacidade$|^viabilidade\.caixaDocumentado|^dissuasao/, "mover para a ficha"],
  [/^viabilidade\.(limiteAlterado|justificativa)/, "ocultar no modo completo (ficha)"],
  [/^agregacao|^linhas\.peso$/, "ocultar no modo completo"],
  [/^clima\.(acrescimoDemaisGases|demaisGasesEmSeparado|demaisGasesTCO2e)/, "ocultar no modo completo"],
  [/unidadeMaterial$/, "ocultar no modo completo"],
  [/^contaCarbono\.marcos\.(precoProtocoloUSD|cambioNaData|fatorAtualizacao)/, "ocultar (só na revisão de marco)"],
];

function decisao(campo: string, classe: Classe): string {
  for (const [re, d] of DECISOES) if (re.test(campo)) return d;
  return classe === "só descreve" ? "manter (só descreve)" : "manter";
}

function passo(campo: string, mapa: [RegExp, string][]): string {
  for (const [re, p] of mapa) if (re.test(campo)) return p;
  return campo.split(".")[0] ?? campo;
}

function tabelaMd(titulo: string, r: Map<string, Classe>, mapa: [RegExp, string][]): string {
  const linhas = [...r].sort((a, b) => passo(a[0], mapa).localeCompare(passo(b[0], mapa)) || a[0].localeCompare(b[0]));
  const x = (b: boolean) => (b ? "sim" : "");
  const corpo = linhas.map(([c, k]) => `| ${c} | ${passo(c, mapa)} | ${x(k === "entra na conta")} | ${x(k === "condiciona parcela")} | ${x(k === "só descreve")} | ${decisao(c, k)} |`);
  return [`## ${titulo}`, "", `${linhas.length} campos.`, "", "| Campo | Passo | Entra na conta | Condiciona parcela | Só descreve | Decisão |", "|---|---|---|---|---|---|", ...corpo, ""].join("\n");
}

let ULTIMO: { desm: Map<string, Classe>; inc: Map<string, Classe>; min: Map<string, Classe>; passosSimples: [RegExp, string][] } | null = null;

const EFEITO: Record<Classe, string> = { "entra na conta": "entra na conta", "condiciona parcela": "condiciona parcela", "só descreve": "só registra", "sem efeito nos exemplos": "sem efeito nos exemplos" };

/** Selos da tela e docs/CAMPOS.md (1.5.1, parte G). */
function selosECampos(): { selos: Record<string, Record<string, [string, string]>>; md: string } {
  if (!ULTIMO) throw new Error("gere o inventário antes");
  const { desm, inc, min, passosSimples } = ULTIMO;
  const mods: [string, string, Map<string, Classe>, [RegExp, string][]][] = [
    ["desmatamento", "Desmatamento (NT 026/2026)", desm, PASSOS_DESMATAMENTO],
    ["incendio", "Incêndio florestal e queimada ilegal (NT 027/2026)", inc, passosSimples],
    ["mineracao", "Mineração ilegal (NT 028/2026)", min, passosSimples],
  ];
  const selos: Record<string, Record<string, [string, string]>> = {};
  const linhas: string[] = [];
  for (const [id, nome, mapa, passos] of mods) {
    selos[id] = {};
    for (const [campo, classe] of [...mapa].sort((a, b) => passo(a[0], passos).localeCompare(passo(b[0], passos)) || a[0].localeCompare(b[0]))) {
      const cond = classe === "condiciona parcela" ? [...(CONDICIONA.get(`${id}:${campo}`) ?? [])].sort().join(", ") : "";
      (selos[id] as Record<string, [string, string]>)[campo] = [EFEITO[classe], cond];
      linhas.push(`| ${campo} | ${passo(campo, passos)} | ${nome} | ${EFEITO[classe]}${cond ? ` (${cond})` : ""} | ${decisao(campo, classe)} |`);
    }
  }
  const md = [
    "# Campos da Calculadora CAOMA de Dano Ambiental",
    "",
    "Gerado por teste (packages/params/test/inventario.test.ts), pela mesma mutação dos exemplos das notas que gera o inventário. Efeito: entra na conta (muda algum número calculado), condiciona parcela (muda estado de parcela, faixa, atribuição, enquadramento ou avisos, sem mudar número; entre parênteses, o que muda), só registra (muda só o texto dos documentos) ou sem efeito nos exemplos (o campo vale em situação que os exemplos não cobrem, ou é lido de arquivo antigo). A tela mostra o mesmo efeito num selo ao lado do campo.",
    "",
    "| Campo | Passo | Módulo | Efeito | Decisão |",
    "|---|---|---|---|---|",
    ...linhas,
    "",
  ].join("\n");
  return { selos, md };
}

function gerar(): string {
  const prepD = (c: Caso) => (c.modo === "triagem" ? aplicarTriagem(c, TABELAS) : c);
  const desm = classificar([exemploSupressao91(), exemploRevisao92(), Object.assign(exemploSupressao91(), { modo: "triagem" as const })], (c) => {
    const x = prepD(clonarCaso(c));
    const calc = calcularCaso(x);
    return separar(calc, calcularExtrasDesmatamento(x, calc), [gerarMemoria(x, calc, META), gerarFicha(x, calc, META), gerarClausulas(x, calc, META)]);
  }, "desmatamento");
  const inc = classificar([exemploIncendioNT027(), exemploIncendioResidual()], (c) => {
    const x = aplicarReferenciasIncendio(c, TABELAS);
    const r = calcularIncendio(x);
    return separar(r, null, gerarMemoriaIncendio(x, r, META));
  }, "incendio");
  const min = classificar([exemploMineracaoNT028(), exemploMineracaoComProveito()], (c) => {
    const x = aplicarReferenciasMineracao(c, TABELAS);
    const r = calcularMineracao(x);
    return separar(r, null, gerarMemoriaMineracao(x, r, META));
  }, "mineracao");
  const passosSimples: [RegExp, string][] = [
    [/^(identificacao|modulo|nota|id|schemaVersion)/, "Identificação"],
    [/^(datas|reconformacao|atividade)/, "Evento e datas"],
    [/^(estratos|componentes|linhas|agregacao|volumes)/, "Áreas e perda"],
    [/^(recuperacao|compensacao|restauracaoAtiva|cavaAlagada|agua)/, "Recuperar e compensar"],
    [/^(clima|atualizacao)/, "Clima"],
    [/^(proveito|combate)/, "Proveito e custos"],
    [/^(danoMoral|deducoes|multaInformada|reparacaoOutraEsfera)/, "Dano moral e conciliação"],
    [/^(rito|nexo|queima|mortandade)/, "Faixa, nexo e atribuição"],
  ];
  ULTIMO = { desm, inc, min, passosSimples };
  return [
    "# Inventário de campos da Calculadora CAOMA de Dano Ambiental",
    "",
    "Gerado por teste (packages/params/test/inventario.test.ts), por mutação dos exemplos das notas: cada campo é alterado e classificado pelo que muda. Entra na conta: muda algum número calculado. Condiciona parcela: muda o estado de parcela, a faixa, a atribuição ou os avisos, sem mudar número. Só descreve: muda só o texto dos documentos. A decisão segue a parte F do pedido da versão 1.5.0. Parâmetros (valor, fonte, data-base e tabela) e respostas (sim, não, não apurado, com a evidência) contam como um campo só. Campo sem efeito nos exemplos não marca nenhuma coluna: o efeito aparece em outras situações, conferidas pelo teste de variáveis.",
    "",
    tabelaMd("Desmatamento (NT 026/2026)", desm, PASSOS_DESMATAMENTO),
    tabelaMd("Incêndio florestal e queimada ilegal (NT 027/2026)", inc, passosSimples),
    tabelaMd("Mineração ilegal (NT 028/2026)", min, passosSimples),
  ].join("\n");
}

describe("1.5.0, parte F: inventário de campos", () => {
  it("o inventário existe e cobre os três módulos", () => {
    if (process.env.GERAR_INVENTARIO === "1") {
      writeFileSync(ARQUIVO, gerar());
      const { selos, md } = selosECampos();
      writeFileSync(CAMPOS, md);
      writeFileSync(SELOS, `${JSON.stringify(selos, null, 1)}\n`);
    }
    expect(existsSync(CAMPOS)).toBe(true);
    expect(existsSync(SELOS)).toBe(true);
    const selos = JSON.parse(readFileSync(SELOS, "utf8")) as Record<string, Record<string, [string, string]>>;
    expect(Object.keys(selos).sort()).toEqual(["desmatamento", "incendio", "mineracao"]);
    expect(readFileSync(CAMPOS, "utf8")).toContain("| Campo | Passo | Módulo | Efeito | Decisão |");
    expect(existsSync(ARQUIVO)).toBe(true);
    const t = readFileSync(ARQUIVO, "utf8");
    for (const m of ["Desmatamento (NT 026/2026)", "Incêndio florestal e queimada ilegal (NT 027/2026)", "Mineração ilegal (NT 028/2026)"]) expect(t).toContain(m);
    expect(t).toContain("rito.outrasNoImovel");
  }, 600000);
});
