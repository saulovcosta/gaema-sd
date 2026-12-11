/**
 * Rota do aplicativo. No navegador, no celular e no computador a rota fica no endereço
 * (#/caso/<id>/<passo>), para que voltar e recarregar funcionem. Dentro de uma página de
 * artefato do Claude o endereço só aceita nomes simples, então a rota fica na memória.
 */
export const NO_ARTEFATO: boolean = import.meta.env.MODE === "artefato";

export interface RotaBruta {
  casoId: string | null;
  passo: string | null;
}

let naMemoria: RotaBruta = { casoId: null, passo: null };
const ouvintes = new Set<() => void>();

export function lerRotaBruta(): RotaBruta {
  if (NO_ARTEFATO) return naMemoria;
  const partes = window.location.hash.replace(/^#\/?/, "").split("/");
  if (partes[0] === "caso" && partes[1]) return { casoId: decodeURIComponent(partes[1]), passo: partes[2] ?? null };
  return { casoId: null, passo: null };
}

export function enderecoDe(casoId: string | null, passo = "onde"): string {
  if (NO_ARTEFATO) return "#conteudo";
  return casoId ? `#/caso/${encodeURIComponent(casoId)}/${passo}` : "#/";
}

// Histórico próprio, para os botões Voltar e Avançar da calculadora: dentro do Claude o botão
// do navegador não alcança a rota, que fica na memória.
let pilha: RotaBruta[] = [lerRotaBruta()];
let posicao = 0;
let movendoPilha = false;
const mesma = (a: RotaBruta | undefined, b: RotaBruta): boolean => !!a && a.casoId === b.casoId && (a.passo ?? "") === (b.passo ?? "");

function registrar(r: RotaBruta): void {
  if (mesma(pilha[posicao], r)) return;
  pilha = [...pilha.slice(0, posicao + 1), r];
  posicao = pilha.length - 1;
}

function aplicar(r: RotaBruta): void {
  if (NO_ARTEFATO) {
    naMemoria = r;
    ouvintes.forEach((f) => f());
    return;
  }
  const alvo = enderecoDe(r.casoId, r.passo ?? "onde");
  if (window.location.hash === alvo) return;
  movendoPilha = true;
  window.location.hash = alvo;
}

export function podeVoltar(): boolean {
  return posicao > 0;
}

export function podeAvancar(): boolean {
  return posicao < pilha.length - 1;
}

export function voltar(): void {
  if (!podeVoltar()) return;
  posicao -= 1;
  aplicar(pilha[posicao] as RotaBruta);
}

export function avancar(): void {
  if (!podeAvancar()) return;
  posicao += 1;
  aplicar(pilha[posicao] as RotaBruta);
}

export function irPara(casoId: string | null, passo = "onde"): void {
  const destino: RotaBruta = { casoId, passo: casoId ? passo : null };
  if (NO_ARTEFATO) {
    registrar(destino);
    naMemoria = destino;
    ouvintes.forEach((f) => f());
    return;
  }
  window.location.hash = enderecoDe(casoId, passo);
}

export function assinarRota(aoMudar: () => void): () => void {
  if (NO_ARTEFATO) {
    ouvintes.add(aoMudar);
    return () => void ouvintes.delete(aoMudar);
  }
  const mudou = (): void => {
    const atual = lerRotaBruta();
    if (movendoPilha) movendoPilha = false;
    else if (mesma(pilha[posicao - 1], atual)) posicao -= 1;
    else if (mesma(pilha[posicao + 1], atual)) posicao += 1;
    else registrar(atual);
    aoMudar();
  };
  window.addEventListener("hashchange", mudou);
  return () => window.removeEventListener("hashchange", mudou);
}
