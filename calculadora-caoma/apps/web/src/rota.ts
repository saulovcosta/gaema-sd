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

export function irPara(casoId: string | null, passo = "onde"): void {
  if (NO_ARTEFATO) {
    naMemoria = { casoId, passo: casoId ? passo : null };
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
  window.addEventListener("hashchange", aoMudar);
  return () => window.removeEventListener("hashchange", aoMudar);
}
