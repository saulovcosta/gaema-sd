/** Sobre a calculadora: as regras de aplicação das notas, com a fonte de cada uma. Não entra na memória. */
import { REGRAS_DE_APLICACAO, regrasDoModulo, type ModuloId, type RegraAplicacao } from "@caoma/core";
import { useEffect, useRef, type ReactNode } from "react";

const NOME_MODULO = { desmatamento: "desmatamento", incendio: "incêndio", mineracao: "mineração" } as const;

/** Primeiro parágrafo, na redação fixada pelo CAOMA. */
export const ABERTURA_SOBRE =
  "Aplica as NT 026/2026 (desmatamento ilegal), NT 027/2026 (incêndio florestal e queimada ilegal) e NT 028/2026 (mineração ilegal) do CAOMA, na versão de 14/12/2026. Cada número traz a fórmula, a conta, as entradas e a fonte. O parecer técnico do caso prevalece.";

/** Regras do módulo em uso primeiro; as demais em "Regras dos outros módulos". Sem módulo em uso, todas, na ordem do cadastro. */
export function separarRegras(modulo: ModuloId | null): { doModulo: RegraAplicacao[]; outras: RegraAplicacao[] } {
  if (!modulo) return { doModulo: [...REGRAS_DE_APLICACAO], outras: [] };
  const doModulo = regrasDoModulo(modulo);
  return { doModulo, outras: REGRAS_DE_APLICACAO.filter((r) => !doModulo.includes(r)) };
}

function ListaRegras({ regras }: { regras: RegraAplicacao[] }): ReactNode {
  return (
    <div className="regras-lista">
      {regras.map((r) => (
        <details key={r.id} data-regra={r.id} className="saiba-mais">
          <summary>
            {r.tema} <span className="ajuda">{r.modulos.map((m) => NOME_MODULO[m]).join(", ")}</span>
          </summary>
          <p>{r.regra}</p>
          <p className="ajuda">{r.leituraCaoma ? "Leitura do CAOMA, não texto expresso da nota. " : ""}Fonte: {r.fonte}.</p>
        </details>
      ))}
    </div>
  );
}

export function Sobre({ aberto, fechar, modulo = null }: { aberto: boolean; fechar: () => void; modulo?: ModuloId | null }): ReactNode {
  const caixa = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    if (aberto && !el.open) el.showModal();
    if (!aberto && el.open) el.close();
  }, [aberto]);
  const { doModulo, outras } = separarRegras(modulo);
  return (
    <dialog ref={caixa} className="palavras" aria-labelledby="titulo-sobre" onClose={fechar} onClick={(e) => (e.target === caixa.current ? fechar() : undefined)}>
      <div className="palavras-topo">
        <h2 id="titulo-sobre">Sobre a calculadora</h2>
        <form method="dialog">
          <button type="submit" className="botao">
            Fechar
          </button>
        </form>
      </div>
      <div className="palavras-corpo">
        <p>{ABERTURA_SOBRE}</p>
        <h3>{modulo ? `Regras do módulo em uso: ${NOME_MODULO[modulo]}` : "Regras de aplicação"}</h3>
        <ListaRegras regras={doModulo} />
        {outras.length ? (
          <>
            <h3>Regras dos outros módulos</h3>
            <ListaRegras regras={outras} />
          </>
        ) : null}
      </div>
    </dialog>
  );
}
