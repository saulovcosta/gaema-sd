/**
 * Casos guardados só neste aparelho (IndexedDB). Sem servidor, sem login, sem telemetria.
 * Aqui não há conta: só leitura e gravação.
 */
import type { Caso } from "@caoma/core";

export interface Registro {
  id: string;
  atualizadoEm: string;
  caso: Caso;
}

const BANCO = "calculadora-caoma";
const LOJA = "casos";

let memoria: Map<string, Registro> | null = null;

function abrir(): Promise<IDBDatabase> {
  return new Promise((resolver, rejeitar) => {
    const pedido = indexedDB.open(BANCO, 1);
    pedido.onupgradeneeded = () => {
      if (!pedido.result.objectStoreNames.contains(LOJA)) pedido.result.createObjectStore(LOJA, { keyPath: "id" });
    };
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => rejeitar(pedido.error);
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

export function gravarCaso(caso: Caso): Promise<void> {
  const registro: Registro = { id: caso.id, atualizadoEm: new Date().toISOString(), caso };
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

export function baixarArquivo(conteudo: Blob, nome: string): void {
  const url = URL.createObjectURL(conteudo);
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
