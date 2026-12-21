/** Exibição de números do núcleo: cada um mostra fórmula, conta, entradas, fonte, data-base e versão da tabela. */
import { Ligacao } from "./ligacao";
import { dataBR, valorFormatado } from "@caoma/core";
import type { Numero, Problema } from "@caoma/core";
import type { ReactNode } from "react";

export function Proveniencia({ numero, nome }: { numero: Numero; nome?: string }): ReactNode {
  return (
    <details className="proveniencia">
      <summary>
        De onde vem {nome ?? <span className="so-leitor">{numero.rotulo}</span>}
      </summary>
      <dl>
        <dt>Fórmula</dt>
        <dd>{numero.formula}</dd>
        <dt>Conta</dt>
        <dd>{numero.conta}</dd>
        <dt>Na nota técnica</dt>
        <dd>{numero.secao}</dd>
        {numero.observacao ? (
          <>
            <dt>Observação</dt>
            <dd>{numero.observacao}</dd>
          </>
        ) : null}
      </dl>
      {numero.entradas.length > 0 ? (
        <div className="rolagem" tabIndex={0} role="group" aria-label={`Entradas usadas em ${numero.rotulo}`}>
          <table>
            <caption>Entradas usadas</caption>
            <thead>
              <tr>
                <th scope="col">Entrada</th>
                <th scope="col">Valor</th>
                <th scope="col">Fonte</th>
                <th scope="col">Data-base</th>
                <th scope="col">Tabela e versão</th>
              </tr>
            </thead>
            <tbody>
              {numero.entradas.map((e, i) => (
                <tr key={`${e.nome}-${i}`}>
                  <th scope="row">{e.nome}</th>
                  <td>{e.valor}</td>
                  <td>{e.fonte || "não informada"}</td>
                  <td>{e.dataBase ? dataBR(e.dataBase) : "não se aplica ou não informada"}</td>
                  <td>{e.tabela ?? "valor informado no caso"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </details>
  );
}

/** Linha de razão: rótulo à esquerda, valor à direita, proveniência logo abaixo. */
export function LinhaNumero({ numero, forte, rotulo }: { numero: Numero | null | undefined; forte?: boolean; rotulo?: string }): ReactNode {
  if (!numero) return null;
  return (
    <div className={forte ? "linha-numero forte" : "linha-numero"} data-numero={numero.id}>
      <div className="linha-topo">
        <span className="linha-rotulo">{rotulo ?? numero.rotulo}</span>
        <span className="linha-valor">{valorFormatado(numero)}</span>
      </div>
      <Proveniencia numero={numero} />
    </div>
  );
}

export function Razao(p: { titulo: string; children: ReactNode; vazio?: string }): ReactNode {
  return (
    <section className="razao" aria-label={p.titulo}>
      <h2>{p.titulo}</h2>
      {p.children ?? <p className="ajuda">{p.vazio}</p>}
    </section>
  );
}

const NIVEL: Record<Problema["nivel"], string> = { erro: "Falta", aviso: "Atenção", info: "Lembrete" };

export const NOME_PASSO: Record<Problema["passo"], string> = {
  onde: "Onde e quanto",
  quando: "Desde quando",
  perda: "Quanto se perdeu",
  recuperar: "Como recuperar",
  compensacao: "Restauração adicional",
  clima: "Clima e carbono",
  proveito: "Proveito e dano moral",
  conferencia: "Conferência",
  resultado: "Resultado",
  marcos: "Acompanhar os marcos",
  rito: "Rito e atribuição",
};

/** Com `casoId`, cada item traz o caminho até o passo em que a resposta é dada. */
export function ListaProblemas({ problemas, titulo, casoId }: { problemas: Problema[]; titulo?: string; casoId?: string | undefined }): ReactNode {
  if (problemas.length === 0) return null;
  const ordem = { erro: 0, aviso: 1, info: 2 } as const;
  const lista = [...problemas].sort((a, b) => ordem[a.nivel] - ordem[b.nivel]);
  return (
    <section className="problemas" aria-label={titulo ?? "Pendências e avisos deste passo"}>
      <h2>{titulo ?? "Pendências e avisos deste passo"}</h2>
      <ul>
        {lista.map((p) => (
          <li key={`${p.codigo}-${p.mensagem}`} className={`problema ${p.nivel}`}>
            <span className="etiqueta">{NIVEL[p.nivel]}</span>
            <span>
              {p.mensagem}
              {p.secao ? <span className="secao"> ({p.secao})</span> : null}
              {casoId && p.passo !== "resultado" ? (
                <>
                  {" "}
                  <Ligacao casoId={casoId} passo={p.passo} className="ir-ao-passo">
                    Ir ao passo “{NOME_PASSO[p.passo]}”
                  </Ligacao>
                </>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
