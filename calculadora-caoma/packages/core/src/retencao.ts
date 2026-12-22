/**
 * Peças com cálculo incompleto (versão 1.5.16): com erro de entrada, nenhuma peça traz valor calculado. Os valores do
 * motor saem como "a apurar", e os dados informados no caso ficam. A regra atua só no texto pronto da peça: nenhuma
 * conta muda, e a peça sem erro sai igual.
 */
import type { Bloco, Documento } from "./documentos";
import { num, numCurto } from "./formato";
import { blocosCalculoIncompleto, type BloqueioDasPecas } from "./pecas";

export const A_APURAR = "a apurar";

/** Quadros feitos só de contas: dão lugar a uma linha. */
const SO_CONTAS =
  /^(Três cenários|Pacote e desembolso|Perda em hectares-ano|Dano residual|Fator de compensação|Emissão e valor|Conta de carbono|Marcos da conta de carbono|Correção e juros|Juros por parcela|Compensação mínima|Demais números|Fórmula e conta de cada|Perda ano a ano|Razão sobre|Referência de arbitramento|Se não houver acordo|Limite de viabilidade|Leitura ao lado|Quadro A12|Variação de|Revis)/;
/** Quadros de resultado em que os nomes das linhas ajudam a leitura: ficam os nomes, sem os valores. */
const SO_NOMES = /^(Totais|Desembolso e esforço|Formas de cumprir|Parcela climática em quatro linhas|Obrigações de fazer)/;
/** Tabelas de referência copiadas para o caso: seus números não são dado informado. */
const FORA_DO_INFORMADO = new Set(["quadroA5", "atualizacao", "correcao", "schemaVersion"]);

const VALOR = /(?:[−-]\s?)?R\$\s?[−-]?(\d(?:[\d.]*\d)?(?:,\d+)?)|[−-]?(\d(?:[\d.]*\d)?,\d+) (?:ha-ano|hectares-ano|hectares?|ha)(?![\wá-ú])|[−-]?(\d(?:[\d.]*\d)?(?:,\d+)?) (?:tCO₂e?|toneladas-ano|toneladas)(?![\wá-ú-])|[−-]?(\d(?:[\d.]*\d)?,\d{2,})%|fator (?:de )?(\d,\d+)|[−-]?(\d(?:[\d.]*\d)?,\d+) anos/g;

/** Linhas de resultado, mesmo quando o valor coincide com um dado informado. */
const LINHA_DE_RESULTADO = /^(Desembolso|Dois desembolsos|Esforço|Soma das parcelas|Saldo climático pendente|Área exigida)/;
/** Linhas que só trazem dado do caso ou referência de tabela oficial, com a fonte. */
const LINHA_DE_DADO = /^(Município|Custo por hectare|Técnica e custo por hectare|Fogo sobre desmatamento)/;
/** Entradas que são referência de tabela, e não conta do caso. */
const REFERENCIA = /^(Preço =|Câmbio|Custo por hectare|Orçamento por hectare|FC|FE|Estoque|Acréscimo|Ganho por hectare)/;

/** Frase que é conta ou resultado, ainda que os números coincidam com dados do caso. */
const CONTA = /\d \+ \d|sai do fator/;

interface Informado {
  numeros: Set<string>;
  textos: string[];
}

function informadoNoCaso(caso: unknown): Informado {
  const numeros = new Set<string>();
  const textos = new Set<string>();
  const junta = (v: number): void => {
    if (!v) return;
    for (const s of [num(Math.abs(v), 0), num(Math.abs(v), 1), num(Math.abs(v), 2), numCurto(Math.abs(v))]) if (Math.abs(Number(s.replace(/\./g, "").replace(",", ".")) - Math.abs(v)) < 0.005) numeros.add(s);
  };
  const anda = (x: unknown): void => {
    if (typeof x === "number") {
      junta(x);
      // Percentual guardado como fração.
      if (Math.abs(x) <= 1) junta(x * 100);
    }
    else if (typeof x === "string") {
      if (x.length >= 8 && /\d/.test(x) && !/^\d{4}-\d{2}-\d{2}/.test(x)) textos.add(x);
    } else if (Array.isArray(x)) x.forEach(anda);
    else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) if (!FORA_DO_INFORMADO.has(k)) anda(v);
  };
  anda(caso);
  // A soma das áreas informadas por estrato ou componente é a área do caso.
  const c = caso as { estratos?: { areaHa: number | null }[]; componentes?: { areaHa: number | null }[] };
  for (const l of [c.estratos, c.componentes]) if (l?.length && l.every((x) => (x.areaHa ?? 0) > 0)) junta(l.reduce((a, x) => a + (x.areaHa ?? 0), 0));
  return { numeros, textos: [...textos].sort((a, b) => b.length - a.length) };
}

function temCalculado(t: string, inf: Informado): boolean {
  if (CONTA.test(t)) return true;
  for (const m of t.matchAll(VALOR)) {
    if (/não val(?:e|em) $/.test(t.slice(0, m.index))) continue;
    if (!inf.numeros.has((m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5] ?? m[6])!)) return true;
  }
  return false;
}

/**
 * Troca só o trecho que traz valor calculado. Valor depois de dois-pontos ou entre parênteses vira "a apurar" no lugar
 * dele; nos demais casos sai a frase inteira, e "A apurar." fica onde responde a uma pergunta ou abre uma célula.
 */
function frases(texto: string, inf: Informado, emCelula = false): string {
  if (texto.startsWith("Configuração mais onerosa")) return `Configuração mais onerosa, só para comparação: ${A_APURAR}.`;
  const guardados: string[] = [];
  let t = texto.startsWith("Desde quando?") ? texto.replace(/: [−-]?[\d.,]+ anos\.$/, ".") : texto;
  for (const x of inf.textos) if (t.includes(x)) t = t.split(x).join(`\u0001${guardados.push(x) - 1}\u0002`);
  if (temCalculado(t, inf)) {
    const v = VALOR.source;
    const troca = (antes: string, depois: string) => (m: string): string => (temCalculado(m, inf) ? `${antes}${A_APURAR}${depois}` : m);
    t = t.replace(new RegExp(`\\((?:${v})\\)`, "g"), troca("(", ")")).replace(new RegExp(`: (?:${v})(?=[.;]\\s|[.;]?$)`, "g"), troca(": ", ""));
    const saida: string[] = [];
    for (const f of t.split(/(?<=[.!?])(?<!\b(?:Min|Rel|art|arts|Quad)\.)\s+(?=["“(A-ZÁÉÍÓÚÂÊÔÃÕ\u0001])/)) {
      const anterior = saida[saida.length - 1];
      if (!temCalculado(f, inf)) saida.push(f);
      else if (anterior === undefined ? emCelula : anterior.endsWith("?")) saida.push("A apurar.");
    }
    t = saida.join(" ");
  }
  return t.replace(/\u0001(\d+)\u0002/g, (_, i: string) => guardados[Number(i)]!);
}

function celula(texto: string, inf: Informado, linha: string): string {
  if (LINHA_DE_DADO.test(linha)) return texto;
  if (LINHA_DE_RESULTADO.test(linha) && /\d/.test(texto)) {
    const falta = /Falta apurar: [^,.]*/.exec(texto);
    return falta ? `A apurar. ${falta[0]}.` : A_APURAR;
  }
  if (/^quantificada: /.test(texto) || /implanta/.test(texto)) return A_APURAR;
  const t = frases(texto, inf, true);
  return t === texto ? t : /^(A apurar\.(?!\s)|$)/.test(t) ? A_APURAR : t;
}

/** Quadro de entradas: ficam os dados informados e as referências; saem as linhas que são conta. */
function entradas(linhas: string[][], inf: Informado): string[][] {
  return linhas.flatMap((l) => {
    const itens = l[1]!.split("; ").filter((x) => {
      const n = /= [^\d−-]*[−-]?(\d[\d.]*(?:,\d+)?)/.exec(x)?.[1];
      return !n || REFERENCIA.test(x) || inf.numeros.has(n) || (/^0(,0+)?$/.test(n) && /^[dDrT] =/.test(x));
    });
    return itens.length ? [[l[0]!, itens.join("; "), ...l.slice(2)]] : [];
  });
}

function bloco(b: Bloco, inf: Informado): Bloco[] {
  if (b.tipo === "lista") return [{ ...b, itens: b.itens.map((x) => frases(x, inf)).filter(Boolean) }];
  if (b.tipo === "titulo") return [b];
  if (b.tipo !== "tabela") {
    const texto = frases(b.texto, inf);
    return texto ? [{ ...b, texto }] : [];
  }
  if (SO_CONTAS.test(b.legenda)) return [{ tipo: "paragrafo", texto: `${b.legenda.replace(/\s*\(.*$/, "").replace(/:.*$/, "")}: ${A_APURAR}.` }];
  if (SO_NOMES.test(b.legenda)) return [{ ...b, linhas: b.linhas.map((l) => l.map((x, i) => (i === 0 || !x.trim() ? x : A_APURAR))) }];
  if (b.legenda.startsWith("Entradas")) return [{ ...b, linhas: entradas(b.linhas, inf) }];
  const duracao = b.cabecalho.indexOf("t (anos)");
  return [{ ...b, linhas: b.linhas.map((l) => l.map((x, i) => (i === duracao && /\d/.test(x) ? A_APURAR : i === 0 ? (x.trim() ? frases(x, inf) || A_APURAR : x) : celula(x, inf, l[0] ?? "")))) }];
}

/** Peça que ainda pode ser gerada com erro de entrada. Sem erro, devolve o mesmo documento. */
export function reterValores(doc: Documento, bloqueio: BloqueioDasPecas | null, caso: unknown): Documento {
  if (!bloqueio) return doc;
  const inf = informadoNoCaso(caso);
  const aviso = doc.id === "ficha" ? [] : blocosCalculoIncompleto(bloqueio);
  return { ...doc, blocos: [...aviso, ...doc.blocos.flatMap((b) => bloco(b, inf))] };
}
