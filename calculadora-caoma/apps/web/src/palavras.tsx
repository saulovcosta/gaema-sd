/** Vocabulário: as frases do Anexo V da nota e as explicações da própria calculadora, separadas. */
import { PALAVRAS_DA_CALCULADORA, TEXTO_CONVENCAO, VOCABULARIO_DA_NOTA, VOCABULARIO_NT027_NT028 } from "@caoma/core";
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
      <div className="palavras-corpo">
        <h2 id="titulo-palavras">Palavras usadas</h2>
        <h3>Vocabulário da NT 026/2026 (desmatamento)</h3>
        <p className="ajuda">Frases do Anexo V da NT 026/2026.</p>
        <dl>
          {VOCABULARIO_DA_NOTA.map((v) => (
            <div key={v.termo}>
              <dt>{v.termo}</dt>
              <dd>{v.frase}</dd>
            </div>
          ))}
        </dl>
        <h3>NT 027/2026 (incêndio) e NT 028/2026 (mineração)</h3>
        <p className="ajuda">Frases da seção 3.3 das duas notas.</p>
        <dl>
          {VOCABULARIO_NT027_NT028.map((v) => (
            <div key={v.termo}>
              <dt>{v.termo}</dt>
              <dd>{v.frase}</dd>
            </div>
          ))}
          <div>
            <dt>Convenção de compensação</dt>
            <dd>{TEXTO_CONVENCAO}</dd>
          </div>
        </dl>
        <h3>Outras palavras da calculadora</h3>
        <p className="ajuda">Explicações da própria calculadora. Não são texto da nota.</p>
        <dl>
          {PALAVRAS_DA_CALCULADORA.map((v) => (
            <div key={v.termo}>
              <dt>{v.termo}</dt>
              <dd>{v.frase}</dd>
            </div>
          ))}
        </dl>
        <button type="button" className="botao" onClick={fechar}>
          Fechar
        </button>
      </div>
    </dialog>
  );
}
