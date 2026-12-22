/**
 * Casos guardados só neste aparelho (IndexedDB). Sem servidor, sem login, sem telemetria.
 * Aqui não há conta: só leitura e gravação.
 */
import { nomeOficialMunicipio, type CasoQualquer } from "@caoma/core";
import { TABELAS } from "@caoma/params";
import { NO_ARTEFATO } from "./rota";

export interface Registro {
  id: string;
  atualizadoEm: string;
  /** Data e hora da primeira gravação (versão 1.5.4). Registro antigo: vale a da última alteração. */
  criadoEm?: string;
  caso: CasoQualquer;
}

const NOME_MODULO = { desmatamento: "Desmatamento", incendio: "Incêndio", mineracao: "Mineração" } as const;

function areaDoCaso(c: CasoQualquer): number | null {
  const x = c as unknown as { modulo?: string; area?: { hectares?: number | null }; estratos?: { areaHa: number | null }[]; componentes?: { areaHa: number | null }[] };
  if (x.modulo === "incendio") return x.estratos?.some((e) => e.areaHa !== null) ? x.estratos.reduce((s, e) => s + (e.areaHa ?? 0), 0) : null;
  if (x.modulo === "mineracao") return x.componentes?.some((e) => e.areaHa !== null) ? x.componentes.reduce((s, e) => s + (e.areaHa ?? 0), 0) : null;
  return x.area?.hectares ?? null;
}

/**
 * Nome do caso na lista: o número do procedimento; sem ele, módulo, município, área e data e hora de criação
 * (por exemplo, "Desmatamento, Araguaína, 10 ha, 18/12/2026 9h40").
 */
export function nomeDoCaso(r: { caso: CasoQualquer; atualizadoEm: string; criadoEm?: string }): string {
  const proc = r.caso.identificacao.procedimento.trim();
  if (proc) return proc;
  const c = r.caso as unknown as { modulo?: keyof typeof NOME_MODULO; pacote?: { municipio?: string | null } };
  const quando = new Date(r.criadoEm ?? r.atualizadoEm);
  const dois = (n: number): string => String(n).padStart(2, "0");
  const data = Number.isNaN(quando.getTime()) ? "" : `${dois(quando.getDate())}/${dois(quando.getMonth() + 1)}/${quando.getFullYear()} ${quando.getHours()}h${dois(quando.getMinutes())}`;
  const area = areaDoCaso(r.caso);
  return [NOME_MODULO[c.modulo ?? "desmatamento"] ?? "Caso", nomeOficialMunicipio(TABELAS, c.pacote?.municipio ?? null), area !== null ? `${String(Math.round(area * 100) / 100).replace(".", ",")} ha` : null, data || null].filter(Boolean).join(", ");
}

const BANCO = "calculadora-caoma";
const LOJA = "casos";

let memoria: Map<string, Registro> | null = null;

function abrir(): Promise<IDBDatabase> {
  return new Promise((resolver, rejeitar) => {
    // Em página embutida, o pedido pode ficar sem resposta: depois de 3 s, vale a guarda em memória.
    const espera = setTimeout(() => rejeitar(new Error("sem resposta do armazenamento")), 3000);
    const pedido = indexedDB.open(BANCO, 1);
    pedido.onupgradeneeded = () => {
      if (!pedido.result.objectStoreNames.contains(LOJA)) pedido.result.createObjectStore(LOJA, { keyPath: "id" });
    };
    pedido.onsuccess = () => {
      clearTimeout(espera);
      resolver(pedido.result);
    };
    pedido.onerror = () => {
      clearTimeout(espera);
      rejeitar(pedido.error);
    };
  });
}

async function operar<T>(modo: IDBTransactionMode, acao: (loja: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const banco = await abrir();
  try {
    return await new Promise<T>((resolver, rejeitar) => {
      const transacao = banco.transaction(LOJA, modo);
      const pedido = acao(transacao.objectStore(LOJA));
      transacao.oncomplete = () => resolver(pedido.result);
      transacao.onerror = () => rejeitar(transacao.error);
      transacao.onabort = () => rejeitar(transacao.error);
    });
  } finally {
    banco.close();
  }
}

/** Se o navegador não oferecer IndexedDB (modo restrito), guarda só enquanto a página estiver aberta. */
async function comReserva<T>(acao: () => Promise<T>, reserva: (m: Map<string, Registro>) => T): Promise<T> {
  if (memoria) return reserva(memoria);
  try {
    return await acao();
  } catch {
    memoria = new Map();
    return reserva(memoria);
  }
}

export function guardaSoNaMemoria(): boolean {
  return memoria !== null;
}

/** Há caso que se perde ao fechar a página, porque o navegador não permitiu guardar (versão 1.5.16). */
export function casosSoNaMemoria(): boolean {
  return memoria !== null && memoria.size > 0;
}

export function listarCasos(): Promise<Registro[]> {
  return comReserva(
    () => operar<Registro[]>("readonly", (l) => l.getAll() as IDBRequest<Registro[]>),
    (m) => [...m.values()],
  ).then((lista) => lista.sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm)));
}

export function lerCaso(id: string): Promise<Registro | undefined> {
  return comReserva(
    () => operar<Registro | undefined>("readonly", (l) => l.get(id) as IDBRequest<Registro | undefined>),
    (m) => m.get(id),
  );
}

const criacao = new Map<string, string>();

export async function gravarCaso(caso: CasoQualquer): Promise<void> {
  const agora = new Date().toISOString();
  if (!criacao.has(caso.id)) {
    const antes = await lerCaso(caso.id).catch(() => undefined);
    criacao.set(caso.id, antes?.criadoEm ?? antes?.atualizadoEm ?? agora);
  }
  const registro: Registro = { id: caso.id, atualizadoEm: agora, criadoEm: criacao.get(caso.id), caso };
  return comReserva(
    () => operar("readwrite", (l) => l.put(registro)).then(() => undefined),
    (m) => void m.set(registro.id, registro),
  );
}

export function apagarCaso(id: string): Promise<void> {
  return comReserva(
    () => operar("readwrite", (l) => l.delete(id)).then(() => undefined),
    (m) => void m.delete(id),
  );
}

export function novoId(): string {
  return typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `caso-${Date.now()}-${Math.round(Math.random() * 1e9)}`;
}

/** Data de hoje (AAAA-MM-DD) no fuso do aparelho. O núcleo recebe a data como parâmetro. */
export function hojeISO(): string {
  const d = new Date();
  const dois = (n: number): string => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

/**
 * baixado: salvo pelo canal do Claude ou pelo navegador fora do artefato; navegador: dentro do artefato,
 * sem resposta do canal, o download comum foi tentado (o navegador pode não entregá-lo); recusado: a pessoa
 * recusou o salvamento no Claude; indisponivel: o canal respondeu com erro.
 */
export type ResultadoDeBaixar = "baixado" | "navegador" | "recusado" | "indisponivel";

interface SalvarDoClaude {
  save(pedido: { filename: string; data: Blob | string }): Promise<{ status: string }>;
}

let salvarDoClaude: Promise<SalvarDoClaude | null> | null = null;

/** Recurso que a página do Claude oferece (ou `null`, se esta vista não o tiver). A resposta pode demorar. */
export function recursoDoClaude<T>(nome: string): Promise<T | null> {
  const claude = (window as unknown as { claude?: { use(nome: string): Promise<unknown> } }).claude;
  if (!claude) return Promise.resolve(null);
  return claude.use(nome).then(
    (r) => (r as T | null) ?? null,
    () => null,
  );
}

/**
 * Dentro do artefato, o próprio Claude salva o arquivo, depois de confirmação de quem usa.
 * O pedido é feito uma vez, quando a tela abre; cada clique espera no máximo 6 s pela resposta.
 */
function pedirSalvarDoClaude(): Promise<SalvarDoClaude | null> {
  if (!salvarDoClaude) salvarDoClaude = recursoDoClaude<SalvarDoClaude>("downloads");
  const espera = new Promise<null>((resolver) => setTimeout(() => resolver(null), 6000));
  return Promise.race([salvarDoClaude, espera]);
}

/** Download comum do navegador: Blob, endereço temporário e link com "download". */
function baixarPeloNavegador(conteudo: Blob, nome: string): void {
  const url = URL.createObjectURL(conteudo);
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * Entrega um arquivo a quem usa. No artefato dentro do Claude, usa o canal "downloads"; sem
 * window.claude ou sem resposta do canal em 6 s (página publicada fora do Claude), cai no download
 * comum do navegador. Se a pessoa recusar o salvamento no Claude, não cai no download comum.
 */
export async function baixarArquivo(conteudo: Blob, nome: string): Promise<ResultadoDeBaixar> {
  if (NO_ARTEFATO) {
    const salvar = await pedirSalvarDoClaude();
    if (!salvar) {
      baixarPeloNavegador(conteudo, nome);
      return "navegador";
    }
    try {
      await salvar.save({ filename: nome, data: conteudo });
      return "baixado";
    } catch (erro) {
      const codigo = (erro as { code?: string } | null)?.code;
      if (codigo === "declined") return "recusado";
      if (codigo === "rate_limited") throw new Error("Já há um pedido de salvamento aberto. Responda a ele e tente de novo.");
      return "indisponivel";
    }
  }
  baixarPeloNavegador(conteudo, nome);
  return "baixado";
}

/** Prepara o salvamento assim que a tela abre, para o primeiro clique não esperar. */
export function prepararSalvamento(): void {
  if (NO_ARTEFATO) void pedirSalvarDoClaude();
}

/**
 * Órgão de execução e endereço (versão 1.5.1, parte E7): vai ao cabeçalho e ao rodapé da memória e da ficha.
 * Fica neste aparelho; sem preenchimento, o rodapé leva só o nome da calculadora e a versão.
 */
const CHAVE_ORGAO = "caoma.orgao";
let orgaoNaMemoria = "";
export function lerOrgao(): string {
  try {
    return globalThis.localStorage?.getItem(CHAVE_ORGAO) ?? orgaoNaMemoria;
  } catch {
    return orgaoNaMemoria;
  }
}
export function gravarOrgao(texto: string): void {
  orgaoNaMemoria = texto;
  try {
    globalThis.localStorage?.setItem(CHAVE_ORGAO, texto);
  } catch {
    /* navegador sem armazenamento: fica só nesta visita */
  }
}
