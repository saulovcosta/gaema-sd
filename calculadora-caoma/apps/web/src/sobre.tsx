/** Sobre a calculadora: as regras de aplicação das notas, com a fonte de cada uma. Não entra na memória. */
import { REGRAS_DE_APLICACAO } from "@caoma/core";
import { useEffect, useRef, type ReactNode } from "react";

const NOME_MODULO = { desmatamento: "desmatamento", incendio: "incêndio", mineracao: "mineração" } as const;

export function Sobre({ aberto, fechar }: { aberto: boolean; fechar: () => void }): ReactNode {
  const caixa = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    if (aberto && !el.open) el.showModal();
    if (!aberto && el.open) el.close();
  }, [aberto]);
  return (
    <dialog ref={caixa} className="palavras" aria-labelledby="titulo-sobre" onClose={fechar} onClick={(e) => (e.target === caixa.current ? fechar() : undefined)}>
      <div className="palavras-corpo">
        <h2 id="titulo-sobre">Sobre a calculadora</h2>
        <p>
          A calculadora aplica as NT 026/2026 (desmatamento ilegal), NT 027/2026 (incêndio florestal e queimada ilegal) e NT 028/2026 (mineração ilegal) do CAOMA. Faz as contas e mostra a fórmula, a conta, as entradas e a fonte de cada número. Não substitui o parecer técnico.
        </p>
        <h3>Regras de aplicação</h3>
        <p className="ajuda">Como a calculadora aplica as notas onde o texto pede uma leitura. Cada regra traz a fonte.</p>
        <dl>
          {REGRAS_DE_APLICACAO.map((r) => (
            <div key={r.id} data-regra={r.id}>
              <dt>
                {r.tema} <span className="ajuda">({r.modulos.map((m) => NOME_MODULO[m]).join(", ")})</span>
              </dt>
              <dd>
                {r.regra} Fonte: {r.fonte}.
              </dd>
            </div>
          ))}
        </dl>
        <form method="dialog">
          <button type="submit" className="botao">
            Fechar
          </button>
        </form>
      </div>
    </dialog>
  );
}
