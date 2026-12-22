/** Campos de formulário. Rótulo sempre visível, ajuda ligada por aria-describedby. */
import { useCelular } from "./celular";
import { Selo } from "./selos";
import { editarParametro, fracaoDoPercentual, lerNumero, percentualDaFracao, textoDoNumero, dataBR } from "@caoma/core";
import type { Modo, Parametro } from "@caoma/core";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type React from "react";

interface Base {
  rotulo: string;
  ajuda?: ReactNode;
  /** Caminho do dado no caso (por exemplo, "area.hectares"), para o selo de efeito (1.5.1, parte G). */
  campo?: string;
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
      <div className="rotulo-linha">
        <label htmlFor={id}>{p.rotulo}</label>
        <Selo campo={p.campo} />
      </div>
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
      <div className="rotulo-linha">
        <label htmlFor={id}>{p.rotulo}</label>
        <Selo campo={p.campo} />
      </div>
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
        <p className="erro-campo" id={`${id}-erro`} role="alert">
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
      <div className="rotulo-linha">
        <label htmlFor={id}>{p.rotulo}</label>
        <Selo campo={p.campo} />
      </div>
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

/** Mês e ano ("AAAA-MM"). */
export function CampoMes(p: Base & { valor: string | null; onChange: (v: string | null) => void }): ReactNode {
  const id = useId();
  return (
    <div className="campo campo-data">
      <div className="rotulo-linha">
        <label htmlFor={id}>{p.rotulo}</label>
        <Selo campo={p.campo} />
      </div>
      <input
        id={id}
        type="month"
        min="2008-01"
        value={p.valor ?? ""}
        aria-describedby={p.ajuda ? `${id}-ajuda` : undefined}
        onChange={(e) => p.onChange(/^\d{4}-\d{2}$/.test(e.target.value) ? e.target.value : null)}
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

/**
 * Opções que respondem a qualquer forma de marcar (versão 1.5.4, item D): clique do mouse, toque, teclado e marcação
 * feita por script que dispare só "click", só "input" ou só "change". O estado vem do próprio elemento no evento
 * nativo, e não do registro interno do React, que ignora quem muda `checked` por fora e não dispara o evento que ele
 * escuta (preenchimento automático, navegadores embutidos, ferramentas de acessibilidade).
 */
export function useOpcoesNativas<T extends string>(valor: T | null, onChange: (v: T) => void): React.RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement | null>(null);
  const atual = useRef({ valor, onChange });
  atual.current = { valor, onChange };
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const tratar = (e: Event): void => {
      const t = e.target;
      if (!(t instanceof HTMLInputElement) || t.type !== "radio" || !t.checked) return;
      const v = t.value as T;
      if (v !== atual.current.valor) {
        atual.current.valor = v;
        atual.current.onChange(v);
      }
    };
    const eventos = ["click", "input", "change"] as const;
    for (const ev of eventos) el.addEventListener(ev, tratar);
    return () => {
      for (const ev of eventos) el.removeEventListener(ev, tratar);
    };
  }, []);
  return ref;
}

export function Escolha<T extends string>(p: Base & { valor: T | null; opcoes: Opcao<T>[]; onChange: (v: T) => void }): ReactNode {
  const nome = useId();
  const ref = useOpcoesNativas(p.valor, p.onChange);
  return (
    <fieldset className="escolha">
      <legend>
        {p.rotulo}
        <Selo campo={p.campo} />
      </legend>
      {p.ajuda ? <p className="ajuda">{p.ajuda}</p> : null}
      <div className="opcoes" ref={ref}>
        {p.opcoes.map((o) => (
          <label key={o.valor} className={p.valor === o.valor ? "opcao marcada" : "opcao"}>
            <input type="radio" name={nome} value={o.valor} checked={p.valor === o.valor} onChange={() => undefined} />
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
      <div className="rotulo-linha">
        <label htmlFor={id}>{p.rotulo}</label>
        <Selo campo={p.campo} />
      </div>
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
        <div className="rotulo-linha">
        <label htmlFor={id}>{p.rotulo}</label>
        <Selo campo={p.campo} />
      </div>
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
  // Padrão das notas: aparece marcado, com a fonte em letra pequena. Trocar o valor abre o campo de fonte;
  // quem não troca não precisa informar fonte (versão 1.4.0).
  const daTabela = p.parametro.tabela !== null;
  return (
    <fieldset className="parametro">
      <legend>
        {p.rotulo}
        <Selo campo={p.campo} />
      </legend>
      <div className="parametro-grade">
        <CampoNumero
          rotulo="Valor"
          valor={p.parametro.valor}
          unidade={p.unidade}
          percentual={p.percentual}
          onChange={(v) => p.onChange(editarParametro(p.parametro, { valor: v }))}
          ajuda={p.ajuda}
        />
        {daTabela ? null : (
          <CampoTexto
            rotulo="Fonte do valor"
            valor={p.parametro.fonte}
            onChange={(v) => p.onChange(editarParametro(p.parametro, { fonte: v }))}
            exemplo="Documento, laudo ou tabela, com a data…"
          />
        )}
        {p.comDataBase && !daTabela ? (
          <CampoData rotulo="Data-base" valor={p.parametro.dataBase} onChange={(v) => p.onChange(editarParametro(p.parametro, { dataBase: v }))} />
        ) : null}
      </div>
      {daTabela && p.parametro.tabela ? (
        <p className="origem padrao">
          Padrão das notas: {p.parametro.fonte}
          {p.parametro.dataBase ? `; data-base ${dataBR(p.parametro.dataBase)}` : ""} (tabela {p.parametro.tabela.id}, versão {p.parametro.tabela.versao}). Para trocar, digite outro valor e informe a fonte.
        </p>
      ) : null}
    </fieldset>
  );
}

export function Grupo(p: { titulo: string; children: ReactNode; ajuda?: ReactNode }): ReactNode {
  const celular = useCelular();
  return (
    <section className="grupo">
      <h2>{p.titulo}</h2>
      {p.ajuda ? (
        celular ? (
          <details className="saiba-mais">
            <summary>Saiba mais</summary>
            <p className="ajuda">{p.ajuda}</p>
          </details>
        ) : (
          <p className="ajuda">{p.ajuda}</p>
        )
      ) : null}
      {p.children}
    </section>
  );
}

/** Tipos de prova do campo "Fonte e prova" (um por passo). */
export const TIPOS_DE_PROVA = ["Ficha remota do Radar Ambiental", "Auto de infração", "Laudo", "Declaração do responsável", "Fotografias georreferenciadas", "Outro"] as const;

function lerFonte(v: string): { tipo: string; detalhe: string } {
  const t = v.trim();
  if (!t) return { tipo: "", detalhe: "" };
  for (const k of TIPOS_DE_PROVA) {
    if (t === k) return { tipo: k, detalhe: "" };
    if (t.startsWith(`${k}: `)) return { tipo: k, detalhe: t.slice(k.length + 2) };
  }
  return { tipo: "Outro", detalhe: t };
}

/** "Fonte e prova" de um passo: lista com o tipo de prova e texto livre opcional; grava o mesmo texto em todos os campos de fonte do passo. */
export function FonteProva(p: { rotulo?: string; valor: string; onChange: (v: string) => void; ajuda?: string }): ReactNode {
  const atual = lerFonte(p.valor);
  const juntar = (tipo: string, detalhe: string): string => (tipo === "" ? detalhe.trim() : detalhe.trim() ? `${tipo}: ${detalhe.trim()}` : tipo);
  return (
    <fieldset className="parametro fonte-prova">
      <legend>{p.rotulo ?? "Fonte e prova"}</legend>
      <div className="parametro-grade">
        <Selecao rotulo="Tipo de prova" valor={atual.tipo} opcoes={[{ valor: "", rotulo: "Escolha" }, ...TIPOS_DE_PROVA.map((k) => ({ valor: k, rotulo: k }))]} onChange={(v) => p.onChange(juntar(v, atual.detalhe))} />
        <CampoTexto rotulo="Detalhe (opcional)" valor={atual.detalhe} onChange={(v) => p.onChange(juntar(atual.tipo, v))} exemplo="Número, data, quem mediu" ajuda={p.ajuda} />
      </div>
    </fieldset>
  );
}
