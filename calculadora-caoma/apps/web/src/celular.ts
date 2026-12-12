import { useSyncExternalStore } from "react";

const CONSULTA = "(max-width: 39.99rem)";

function assinar(aviso: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => undefined;
  const m = window.matchMedia(CONSULTA);
  m.addEventListener("change", aviso);
  return () => m.removeEventListener("change", aviso);
}

/** Tela de celular na vertical (menos de 640 px de largura). */
export function useCelular(): boolean {
  return useSyncExternalStore(
    assinar,
    () => (typeof window !== "undefined" && !!window.matchMedia ? window.matchMedia(CONSULTA).matches : false),
    () => false,
  );
}
