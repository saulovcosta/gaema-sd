/** Palavras usadas: as frases das notas e os termos da calculadora, em listas separadas. */
import { PALAVRAS_DA_CALCULADORA, VOCABULARIO_DA_NOTA, VOCABULARIO_NT027_NT028 } from "@caoma/core";
import { useEffect, useRef, type ReactNode } from "react";

export function Palavras({ aberto, fechar }: { aberto: boolean; fechar: () => void }): ReactNode {
  const caixa = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    if (aberto && !el.open) el.showModal();
    if (!aberto && el.open) el.close();
  }, [aberto]);

  return (
    <dialog ref={caixa} className="palavras" aria-labelledby="titulo-palavras" onClose={fechar} onClick={(e) => (e.target === caixa.current ? fechar() : undefined)}>
      <div className="palavras-topo">
        <h2 id="titulo-palavras">Palavras usadas</h2>
        <button type="button" className="botao" onClick={fechar}>
          Fechar
        </button>
      </div>
      <div className="palavras-corpo">
        <h3>NT 026/2026, Anexo V</h3>
        <dl>
          {VOCABULARIO_DA_NOTA.map((v) => (
            <div key={v.termo}>
              <dt>{v.termo}</dt>
              <dd>{v.frase}</dd>
              {v.termo === "Hectare-ano"
                ? VOCABULARIO_NT027_NT028.filter((x) => x.termo === "Hectare-ano").map((x) => (
                    <dd key="nt027-028" data-fonte="NT 027/2026 e NT 028/2026">
                      {x.frase}
                    </dd>
                  ))
                : null}
            </div>
          ))}
        </dl>
        <h3>NT 027/2026 e NT 028/2026, seção 3.3</h3>
        <dl>
          {VOCABULARIO_NT027_NT028.filter((v) => v.termo !== "Hectare-ano").map((v) => (
            <div key={v.termo}>
              <dt>{v.termo}</dt>
              <dd>{v.frase}</dd>
            </div>
          ))}
        </dl>
        <h3>Termos da calculadora</h3>
        <dl>
          {PALAVRAS_DA_CALCULADORA.map((v) => (
            <div key={v.termo}>
              <dt>{v.termo}</dt>
              <dd>{v.frase}</dd>
            </div>
          ))}
        </dl>
      </div>
    </dialog>
  );
}
