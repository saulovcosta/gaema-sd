/** Campos de formulário. Rótulo sempre visível, ajuda ligada por aria-describedby. */
import { editarParametro, fracaoDoPercentual, lerNumero, percentualDaFracao, textoDoNumero, dataBR } from "@caoma/core";
import type { Modo, Parametro } from "@caoma/core";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

interface Base {
  rotulo: string;
  ajuda?: ReactNode;
}

export function CampoTexto(p: Base & { valor: string; onChange: (v: string) => void; linhas?: number; exemplo?: string }): ReactNode {
  const id = useId();
  const comum = {
    id,
    value: p.valor,
    placeholder: p.exemplo,
    "aria-describedby": p.ajuda ? `${id}-ajuda` : undefined,
  };
  return (
    <div className="campo">
      <label htmlFor={id}>{p.rotulo}</label>
      {p.linhas ? (
        <textarea {...comum} rows={p.linhas} onChange={(e) => p.onChange(e.target.value)} />
      ) : (
        <input {...comum} type="text" onChange={(e) => p.onChange(e.target.value)} />
      )}
      {p.ajuda ? (
        <p className="ajuda" id={`${id}-ajuda`}>
          {p.ajuda}
        </p>
      ) : null}
    </div>
  );
}

export function CampoNumero(
  p: Base & {
    valor: number | null;
    onChange: (v: number | null) => void;
    unidade?: string;
    percentual?: boolean;
    somenteLeitura?: boolean;
  },
): ReactNode {
  const id = useId();
  const paraTexto = (v: number | null): string => textoDoNumero(p.percentual ? percentualDaFracao(v) : v);
  const [texto, setTexto] = useState(() => paraTexto(p.valor));
  const [invalido, setInvalido] = useState(false);
  const ultimo = useRef(p.valor);
  useEffect(() => {
    if (p.valor !== ultimo.current) {
      ultimo.current = p.valor;
      setTexto(paraTexto(p.valor));
      setInvalido(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.valor]);
  const unidade = p.percentual ? "%" : p.unidade;
  // O ponto pode ser milhar ou decimal: quando ele aparece, a tela repete como o número foi lido.
  const lidoAgora = lerNumero(texto);
  const eco = texto.includes(".") && lidoAgora !== null ? `Lido como ${lidoAgora.toLocaleString("pt-BR", { maximumFractionDigits: 6 })}${unidade ? ` ${unidade}` : ""}. Para decimais, use vírgula.` : null;
  const descricoes = [p.ajuda ? `${id}-ajuda` : "", invalido ? `${id}-erro` : "", eco ? `${id}-eco` : "", unidade ? `${id}-un` : ""].filter(Boolean).join(" ");
  return (
    <div className="campo campo-numero">
      <label htmlFor={id}>{p.rotulo}</label>
      <div className="com-unidade">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={texto}
          readOnly={p.somenteLeitura}
          aria-invalid={invalido || undefined}
          aria-describedby={descricoes || undefined}
          onChange={(e) => {
            const t = e.target.value;
            setTexto(t);
            const lido = lerNumero(t);
            setInvalido(t.trim() !== "" && lido === null);
            const v = p.percentual ? fracaoDoPercentual(lido) : lido;
            ultimo.current = v;
            p.onChange(v);
          }}
        />
        {unidade ? (
          <span className="unidade" id={`${id}-un`}>
            {unidade}
          </span>
        ) : null}
      </div>
      {invalido ? (
        <p className="erro-campo" id={`${id}-erro`}>
          Digite só o número, com vírgula para os decimais.
        </p>
      ) : null}
      {eco ? (
        <p className="eco-numero" id={`${id}-eco`}>
          {eco}
        </p>
      ) : null}
      {p.ajuda ? (
        <p className="ajuda" id={`${id}-ajuda`}>
          {p.ajuda}
        </p>
      ) : null}
    </div>
  );
}

export function CampoData(p: Base & { valor: string | null; onChange: (v: string | null) => void }): ReactNode {
  const id = useId();
  return (
    <div className="campo campo-data">
      <label htmlFor={id}>{p.rotulo}</label>
      <input
        id={id}
        type="date"
        value={p.valor ?? ""}
        aria-describedby={p.ajuda ? `${id}-ajuda` : undefined}
        onChange={(e) => p.onChange(e.target.value === "" ? null : e.target.value)}
      />
      {p.ajuda ? (
        <p className="ajuda" id={`${id}-ajuda`}>
          {p.ajuda}
        </p>
      ) : null}
    </div>
  );
}

export interface Opcao<T extends string> {
  valor: T;
  rotulo: string;
  detalhe?: string;
}

export function Escolha<T extends string>(p: Base & { valor: T | null; opcoes: Opcao<T>[]; onChange: (v: T) => void }): ReactNode {
  const nome = useId();
  return (
    <fieldset className="escolha">
      <legend>{p.rotulo}</legend>
      {p.ajuda ? <p className="ajuda">{p.ajuda}</p> : null}
      <div className="opcoes">
        {p.opcoes.map((o) => (
          <label key={o.valor} className="opcao">
            <input type="radio" name={nome} value={o.valor} checked={p.valor === o.valor} onChange={() => p.onChange(o.valor)} />
            <span>
              <span className="opcao-rotulo">{o.rotulo}</span>
              {o.detalhe ? <span className="opcao-detalhe">{o.detalhe}</span> : null}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Selecao(p: Base & { valor: string; opcoes: { valor: string; rotulo: string }[]; onChange: (v: string) => void }): ReactNode {
  const id = useId();
  return (
    <div className="campo">
      <label htmlFor={id}>{p.rotulo}</label>
      <select id={id} value={p.valor} aria-describedby={p.ajuda ? `${id}-ajuda` : undefined} onChange={(e) => p.onChange(e.target.value)}>
        {p.opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>
      {p.ajuda ? (
        <p className="ajuda" id={`${id}-ajuda`}>
          {p.ajuda}
        </p>
      ) : null}
    </div>
  );
}

export function Marcar(p: Base & { valor: boolean; onChange: (v: boolean) => void }): ReactNode {
  const id = useId();
  return (
    <div className="marcar">
      <input id={id} type="checkbox" checked={p.valor} aria-describedby={p.ajuda ? `${id}-ajuda` : undefined} onChange={(e) => p.onChange(e.target.checked)} />
      <div>
        <label htmlFor={id}>{p.rotulo}</label>
        {p.ajuda ? (
          <p className="ajuda" id={`${id}-ajuda`}>
            {p.ajuda}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Valor com proveniência: número, fonte e data-base. No modo de triagem, o valor que
 * veio da tabela fica travado; no modo completo, tudo se edita e a fonte é obrigatória.
 */
export function CampoParametro(
  p: Base & {
    parametro: Parametro;
    onChange: (novo: Parametro) => void;
    unidade: string;
    modo: Modo;
    comDataBase?: boolean;
    percentual?: boolean;
  },
): ReactNode {
  const daTabela = p.parametro.tabela !== null;
  const travado = p.modo === "triagem" && daTabela;
  return (
    <fieldset className="parametro">
      <legend>{p.rotulo}</legend>
      <div className="parametro-grade">
        <CampoNumero
          rotulo="Valor"
          valor={p.parametro.valor}
          unidade={p.unidade}
          percentual={p.percentual}
          somenteLeitura={travado}
          onChange={(v) => p.onChange(editarParametro(p.parametro, { valor: v }))}
          ajuda={p.ajuda}
        />
        {travado ? null : (
          <CampoTexto
            rotulo="Fonte do valor"
            valor={p.parametro.fonte}
            onChange={(v) => p.onChange(editarParametro(p.parametro, { fonte: v }))}
            exemplo="Documento, laudo ou tabela, com a data"
          />
        )}
        {p.comDataBase && !travado ? (
          <CampoData rotulo="Data-base" valor={p.parametro.dataBase} onChange={(v) => p.onChange(editarParametro(p.parametro, { dataBase: v }))} />
        ) : null}
      </div>
      {daTabela && p.parametro.tabela ? (
        <p className="origem">
          Padrão da tabela {p.parametro.tabela.id}, versão {p.parametro.tabela.versao}. Fonte: {p.parametro.fonte}
          {p.parametro.dataBase ? ` Data-base: ${dataBR(p.parametro.dataBase)}.` : p.comDataBase ? " A fonte não informa a data-base: confirme antes de usar em peça." : ""}
          {travado ? " Para trocar o valor, mude para o modo completo no primeiro passo." : " Se você alterar o valor, informe a nova fonte."}
        </p>
      ) : null}
    </fieldset>
  );
}

export function Grupo(p: { titulo: string; children: ReactNode; ajuda?: ReactNode }): ReactNode {
  return (
    <section className="grupo">
      <h2>{p.titulo}</h2>
      {p.ajuda ? <p className="ajuda">{p.ajuda}</p> : null}
      {p.children}
    </section>
  );
}
