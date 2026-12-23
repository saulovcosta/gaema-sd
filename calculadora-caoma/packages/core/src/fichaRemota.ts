/**
 * Ficha remota da faixa 1 (versão 1.5.1, parte H). A NT 026/2026, seção 5.1, pede seis dados na faixa 1: a área
 * por regime de proteção, a data do evento, a data do isolamento, a fitofisionomia, o uso atual e o município; e
 * diz que o diagnóstico mínimo é uma ficha remota preparada com o Radar Ambiental.
 *
 * O formato lido aqui é PRÓPRIO da calculadora (JSON ou CSV, descrito em docs/FICHA_REMOTA.md). A nota não descreve
 * o formato de exportação do Radar Ambiental e a calculadora não o leu: a ficha do Radar precisa ser transcrita
 * para este formato. Sem rede, sem relógio: só lê o texto recebido e devolve o que muda no caso.
 */
import type { Caso, DataISO } from "./tipos";
import { dataBR } from "./datas";
import { numCurto } from "./formato";
import { nomeOficialMunicipio, type TabelasTriagem } from "./triagem";
import type { UsoAtual } from "./pacote";

/**
 * Circunstâncias do rito que a ficha pode trazer (versão 1.5.4, colunas opcionais): sim, nao ou nao_apurado. A
 * evidência vem da coluna evidencia_circunstancias e se copia para cada resposta.
 */
export const COLUNAS_CIRCUNSTANCIAS = [
  { coluna: "vereda_area_umida", campo: "veredaAreaUmida" },
  { coluna: "uc_protecao_integral", campo: "ucProtecaoIntegral" },
  { coluna: "uc_uso_sustentavel", campo: "ucUsoSustentavel" },
  { coluna: "reincidencia", campo: "reincidencia" },
  { coluna: "fraude_documental", campo: "fraudeDocumental" },
  { coluna: "quebra_embargo", campo: "quebraEmbargo" },
  { coluna: "lavoura_sem_regenerantes", campo: "lavouraSemRegenerantes" },
  { coluna: "imovel_acima_1000ha", campo: "imovelAcima1000ha" },
  { coluna: "mais_de_uma_comarca", campo: "maisDeUmaComarca" },
  { coluna: "fogo_associado", campo: "fogoAssociado" },
  { coluna: "potencial_regeneracao", campo: "potencialRegeneracao" },
] as const;

export type CampoCircunstanciaFicha = (typeof COLUNAS_CIRCUNSTANCIAS)[number]["campo"];

/** Nome das colunas (CSV) e das chaves (JSON) do formato da calculadora. */
export const COLUNAS_FICHA_REMOTA = [
  "poligono",
  "area_app_ha",
  "area_reserva_legal_ha",
  "area_sem_autorizacao_ha",
  "data_evento",
  "data_isolamento",
  "fitofisionomia",
  "uso_atual",
  "municipio",
  "fonte",
  ...COLUNAS_CIRCUNSTANCIAS.map((c) => c.coluna),
  "inicio_recuperacao",
  "evidencia_circunstancias",
] as const;

export interface FichaRemota {
  poligono: string;
  areaAppHa: number | null;
  areaReservaLegalHa: number | null;
  areaSemAutorizacaoHa: number | null;
  dataEvento: DataISO | null;
  dataIsolamento: DataISO | null;
  fitofisionomia: string | null;
  usoAtual: UsoAtual | null;
  municipio: string | null;
  fonte: string;
  /** Regenerantes ou outro sinal de início da recuperação depois do isolamento (versão 1.5.6). */
  inicioRecuperacao?: "sim" | "nao" | "nao_apurado" | null;
  /** Circunstâncias trazidas pela ficha (versão 1.5.4); ausente = não trazida. */
  circunstancias: Partial<Record<CampoCircunstanciaFicha, "sim" | "nao" | "nao_apurado">>;
  evidenciaCircunstancias: string;
}

export interface LeituraFicha {
  ficha: FichaRemota;
  /** Problemas que impedem usar um dado (o dado fica de fora; o resto entra). */
  erros: string[];
}

export interface MudancaFicha {
  campo: string;
  rotulo: string;
  antes: string;
  depois: string;
}

const USOS: UsoAtual[] = ["pastagem", "lavoura", "abandono", "outro"];

function semAcento(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().trim().replace(/\s+/g, " ");
}

function numero(bruto: unknown, nome: string, erros: string[]): number | null {
  if (bruto === undefined || bruto === null || String(bruto).trim() === "") return null;
  if (typeof bruto === "number") return Number.isFinite(bruto) && bruto >= 0 ? bruto : (erros.push(`${nome}: número inválido.`), null);
  let s = String(bruto).trim().replace(/\s/g, "");
  // Vírgula decimal (padrão brasileiro): o ponto é separador de milhar.
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) {
    erros.push(`${nome}: "${String(bruto)}" não é um número de hectares.`);
    return null;
  }
  return n;
}

function data(bruto: unknown, nome: string, erros: string[]): DataISO | null {
  if (bruto === undefined || bruto === null || String(bruto).trim() === "") return null;
  const s = String(bruto).trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  const br = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  const [a, m, d] = iso ? [iso[1], iso[2], iso[3]] : br ? [br[3], br[2], br[1]] : [];
  if (!a || !m || !d) {
    erros.push(`${nome}: "${s}" não é data (use AAAA-MM-DD ou DD/MM/AAAA).`);
    return null;
  }
  const dt = new Date(Date.UTC(Number(a), Number(m) - 1, Number(d)));
  if (dt.getUTCFullYear() !== Number(a) || dt.getUTCMonth() !== Number(m) - 1 || dt.getUTCDate() !== Number(d)) {
    erros.push(`${nome}: "${s}" não é data válida.`);
    return null;
  }
  return `${a}-${m}-${d}`;
}

/** Divide uma linha de CSV com aspas, pelo separador dado. */
function dividir(linha: string, sep: string): string[] {
  const out: string[] = [];
  let atual = "";
  let aspas = false;
  for (let i = 0; i < linha.length; i += 1) {
    const c = linha[i] as string;
    if (c === '"') {
      if (aspas && linha[i + 1] === '"') {
        atual += '"';
        i += 1;
      } else aspas = !aspas;
    } else if (c === sep && !aspas) {
      out.push(atual);
      atual = "";
    } else atual += c;
  }
  out.push(atual);
  return out.map((x) => x.trim());
}

function registroDoTexto(texto: string): Record<string, unknown> {
  const t = texto.replace(/^﻿/, "").trim();
  if (t.startsWith("{")) {
    const obj = JSON.parse(t) as unknown;
    if (typeof obj !== "object" || obj === null || Array.isArray(obj)) throw new Error("O JSON da ficha deve ser um objeto com as chaves do formato.");
    return obj as Record<string, unknown>;
  }
  const linhas = t.split(/\r?\n/).filter((l) => l.trim());
  if (linhas.length < 2) throw new Error("O CSV da ficha precisa de uma linha de cabeçalho e uma linha de dados.");
  const sep = (linhas[0] as string).includes(";") ? ";" : ",";
  const cab = dividir(linhas[0] as string, sep).map((c) => c.toLowerCase());
  const val = dividir(linhas[1] as string, sep);
  if (linhas.length > 2) throw new Error("O CSV traz mais de uma linha de dados: a ficha é de um polígono só.");
  return Object.fromEntries(cab.map((c, i) => [c, val[i] ?? ""]));
}

/** Lê a ficha (JSON ou CSV no formato da calculadora) e confere cada dado com as tabelas embutidas. */
export function lerFichaRemota(texto: string, tabelas: TabelasTriagem): LeituraFicha {
  const r = registroDoTexto(texto);
  const desconhecidas = Object.keys(r).filter((k) => !(COLUNAS_FICHA_REMOTA as readonly string[]).includes(k));
  const erros: string[] = [];
  if (desconhecidas.length) erros.push(`Colunas não reconhecidas, ignoradas: ${desconhecidas.join(", ")}.`);
  const fito = String(r.fitofisionomia ?? "").trim();
  let fitofisionomia: string | null = null;
  if (fito) {
    const item = tabelas.estoques.itens.find((i) => i.id === fito || semAcento(String(i.rotulo ?? "")) === semAcento(fito));
    if (item) fitofisionomia = item.id;
    else erros.push(`Fitofisionomia "${fito}" fora da lista da tabela ${tabelas.estoques.id}: escolha na tela.`);
  }
  const usoBruto = semAcento(String(r.uso_atual ?? "")).toLowerCase();
  let usoAtual: UsoAtual | null = null;
  if (usoBruto) {
    const achado = USOS.find((u) => u === usoBruto || (u === "outro" && usoBruto === "outro uso"));
    if (achado) usoAtual = achado;
    else erros.push(`Uso atual "${String(r.uso_atual)}" fora da lista (pastagem, lavoura, abandono, outro).`);
  }
  const munBruto = String(r.municipio ?? "").trim();
  let municipio: string | null = null;
  if (munBruto) {
    const linha = tabelas.vtn?.linhas.find((l) => semAcento(l.municipio) === semAcento(munBruto));
    if (linha) municipio = nomeOficialMunicipio(tabelas, linha.municipio);
    else erros.push(`Município "${munBruto}" não está na tabela de Valores de Terra Nua embutida: escolha na tela.`);
  }
  const circunstancias: FichaRemota["circunstancias"] = {};
  for (const k of COLUNAS_CIRCUNSTANCIAS) {
    const v = semAcento(String(r[k.coluna] ?? "")).toLowerCase().replace(/ /g, "_");
    if (!v) continue;
    if (v === "sim" || v === "nao" || v === "nao_apurado") circunstancias[k.campo] = v;
    else erros.push(`${k.coluna}: "${String(r[k.coluna])}" fora da lista (sim, nao, nao_apurado).`);
  }
  // 1.5.6: regenerantes ou outro sinal de início da recuperação depois do isolamento (coluna opcional).
  let inicioRecuperacao: "sim" | "nao" | "nao_apurado" | null = null;
  const vi = semAcento(String(r.inicio_recuperacao ?? "")).toLowerCase().replace(/ /g, "_");
  if (vi === "sim" || vi === "nao" || vi === "nao_apurado") inicioRecuperacao = vi;
  else if (vi) erros.push(`inicio_recuperacao: "${String(r.inicio_recuperacao)}" fora da lista (sim, nao, nao_apurado).`);
  const evidenciaCircunstancias = String(r.evidencia_circunstancias ?? "").trim();
  if (inicioRecuperacao && !evidenciaCircunstancias) erros.push("Início da recuperação sem a coluna evidencia_circunstancias: ficou de fora. Responda na tela, com a evidência.");
  if (Object.keys(circunstancias).length && !evidenciaCircunstancias) erros.push("Circunstâncias sem a coluna evidencia_circunstancias: ficaram de fora. Responda na tela, com a evidência.");
  return {
    ficha: {
      poligono: String(r.poligono ?? "").trim(),
      areaAppHa: numero(r.area_app_ha, "Área em preservação permanente", erros),
      areaReservaLegalHa: numero(r.area_reserva_legal_ha, "Área em reserva legal", erros),
      areaSemAutorizacaoHa: numero(r.area_sem_autorizacao_ha, "Área sem autorização fora delas", erros),
      dataEvento: data(r.data_evento, "Data do evento", erros),
      dataIsolamento: data(r.data_isolamento, "Data do isolamento", erros),
      fitofisionomia,
      usoAtual,
      municipio,
      fonte: String(r.fonte ?? "").trim(),
      circunstancias: evidenciaCircunstancias ? circunstancias : {},
      inicioRecuperacao: evidenciaCircunstancias ? inicioRecuperacao : null,
      evidenciaCircunstancias,
    },
    erros,
  };
}

/** Valor para a tela: número com vírgula decimal, data no formato brasileiro. */
const texto = (v: unknown): string => {
  if (v === null || v === undefined || v === "") return "vazio";
  if (typeof v === "number") return numCurto(v, 4);
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) return dataBR(v);
  return String(v);
};

/**
 * Aplica a ficha a uma cópia do caso: só os dados presentes na ficha mudam, e cada mudança é listada para a tela
 * mostrar o que veio do registro remoto. A área total do evento passa a ser a soma das três áreas, cada hectare uma vez.
 */
export function aplicarFichaRemota(caso: Caso, ficha: FichaRemota, tabelas: TabelasTriagem): { caso: Caso; mudancas: MudancaFicha[] } {
  const c = JSON.parse(JSON.stringify(caso)) as Caso;
  const m: MudancaFicha[] = [];
  const fonte = ficha.fonte ? `Ficha remota: ${ficha.fonte}` : "Ficha remota (fonte não informada na ficha)";
  const por = (campo: string, rotulo: string, antes: unknown, depois: unknown, aplicar: () => void): void => {
    if (depois === null || depois === undefined || depois === "") return;
    if (texto(antes) !== texto(depois)) m.push({ campo, rotulo, antes: texto(antes), depois: texto(depois) });
    aplicar();
  };
  por("identificacao.poligono", "Polígono", c.identificacao.poligono, ficha.poligono, () => void (c.identificacao.poligono = ficha.poligono));
  por("rito.areaAppHa", "Área em preservação permanente (ha)", c.rito.areaAppHa, ficha.areaAppHa, () => void (c.rito.areaAppHa = ficha.areaAppHa));
  por("rito.areaReservaLegalHa", "Área em reserva legal (ha)", c.rito.areaReservaLegalHa, ficha.areaReservaLegalHa, () => void (c.rito.areaReservaLegalHa = ficha.areaReservaLegalHa));
  por("rito.areaSemAutorizacaoHa", "Área sem autorização fora delas (ha)", c.rito.areaSemAutorizacaoHa, ficha.areaSemAutorizacaoHa, () => void (c.rito.areaSemAutorizacaoHa = ficha.areaSemAutorizacaoHa));
  const partes = [ficha.areaAppHa, ficha.areaReservaLegalHa, ficha.areaSemAutorizacaoHa];
  if (partes.some((x) => x !== null)) {
    const soma = Math.round(partes.reduce<number>((s, x) => s + (x ?? 0), 0) * 1e6) / 1e6;
    por("area.hectares", "Área do evento (soma das três, ha)", c.area.hectares, soma, () => {
      c.area.hectares = soma;
      c.area.fonte = fonte;
    });
    c.rito.fonteAreas = fonte;
  }
  por("marcos.t0", "Data do evento (tE)", c.marcos.t0, ficha.dataEvento, () => {
    c.marcos.t0 = ficha.dataEvento;
    c.marcos.fonteT0 = fonte;
  });
  por("pacote.isolamento.data", "Data do isolamento", c.pacote.isolamento.data, ficha.dataIsolamento, () => {
    c.pacote.isolamento.data = ficha.dataIsolamento;
    c.pacote.isolamento.naoIsolada = false;
    if (!c.pacote.isolamento.prova.trim()) c.pacote.isolamento.prova = fonte;
  });
  if (ficha.fitofisionomia) {
    const item = tabelas.estoques.itens.find((i) => i.id === ficha.fitofisionomia);
    por("fitofisionomia.id", "Fitofisionomia", c.fitofisionomia.descricao || c.fitofisionomia.id, item?.rotulo ?? ficha.fitofisionomia, () => {
      c.fitofisionomia.id = ficha.fitofisionomia;
      c.fitofisionomia.descricao = String(item?.rotulo ?? ficha.fitofisionomia);
      const f = (item as { formacaoSugerida?: "savanica" | "florestal" } | undefined)?.formacaoSugerida;
      if (f) c.fitofisionomia.formacao = f;
    });
  }
  por("pacote.usoAtual", "Uso atual", c.pacote.usoAtual, ficha.usoAtual, () => void (c.pacote.usoAtual = ficha.usoAtual));
  por("pacote.municipio", "Município", c.pacote.municipio, ficha.municipio, () => void (c.pacote.municipio = ficha.municipio));
  const ev = ficha.evidenciaCircunstancias ? `${fonte}. ${ficha.evidenciaCircunstancias}` : "";
  for (const k of COLUNAS_CIRCUNSTANCIAS) {
    const r = ficha.circunstancias?.[k.campo];
    if (!r || !ev) continue;
    const antes = c.rito[k.campo];
    if (antes.resposta !== r) m.push({ campo: `rito.${k.campo}`, rotulo: `Circunstância: ${k.coluna.replace(/_/g, " ")}`, antes: antes.resposta.replace("_", " "), depois: r.replace("_", " ") });
    c.rito[k.campo] = { resposta: r, evidencia: ev };
  }
  if (ficha.inicioRecuperacao && ev) {
    const antes = c.pacote.isolamento.inicioRecuperacao;
    if (antes.resposta !== ficha.inicioRecuperacao) m.push({ campo: "pacote.isolamento.inicioRecuperacao", rotulo: "Início da recuperação depois do isolamento", antes: antes.resposta.replace("_", " "), depois: ficha.inicioRecuperacao.replace("_", " ") });
    c.pacote.isolamento.inicioRecuperacao = { resposta: ficha.inicioRecuperacao, evidencia: ev };
  }
  return { caso: c, mudancas: m };
}
