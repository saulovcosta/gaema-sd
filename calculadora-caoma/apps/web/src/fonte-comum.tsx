/**
 * Primeira tela mais leve (versão 1.5.8, parte B): fonte comum da etapa, respostas em bloco com "Desfazer", faixa do
 * topo sem a lista corrida das perguntas e uma só lista de pendências por tela, com os nomes das três etapas.
 */
import { NOME_FONTE_EM_BLOCO, type Aviso, type FonteEmBloco, type ResultadoRito } from "@caoma/core";
import { createContext, useEffect, useId, useState, type ReactNode } from "react";
import { CampoTexto, Selecao } from "./campos";
import { Ligacao } from "./ligacao";

/** Etapa do rito curto em que a tela está; dentro dela, as listas de pendências dos passos dão lugar à lista única. */
export const EtapaContexto = createContext<string | null>(null);

/** Texto da fonte comum da etapa ("Ficha remota do Radar Ambiental: ficha 123"), ou vazio. */
export const FonteComumContexto = createContext<string>("");

/** Etapa de cada passo do roteiro detalhado, por módulo, e o nome das três etapas. */
export const ETAPA_DO_PASSO: Record<"desmatamento" | "incendio" | "mineracao", Record<string, string>> = {
  desmatamento: { rito: "enquadrar", onde: "seis", quando: "seis", perda: "seis", recuperar: "seis", compensacao: "seis", clima: "seis", proveito: "seis", conferencia: "seis", resultado: "proposta" },
  incendio: { rito: "enquadrar", nexo: "enquadrar", evento: "dados", estratos: "dados", recuperar: "dados", clima: "dados", combate: "dados", dano_moral: "dados", resultado: "proposta" },
  mineracao: { rito: "enquadrar", agua: "enquadrar", lavra: "dados", volumes: "dados", perda: "dados", recuperar: "dados", clima: "dados", proveito: "dados", dano_moral: "dados", resultado: "proposta" },
};
export const NOME_ETAPA: Record<string, string> = { enquadrar: "Enquadrar", seis: "Dados do caso", dados: "Dados do caso", proposta: "Proposta" };

const ORDEM_FONTES: FonteEmBloco[] = ["ficha_remota", "car", "auto_infracao", "vistoria", "declaracao", "laudo", "outra"];

function lerGuardado(chave: string): { tipo: FonteEmBloco | ""; texto: string } {
  try {
    const x = JSON.parse(localStorage.getItem(chave) ?? "null") as { tipo?: string; texto?: string } | null;
    const tipo = ORDEM_FONTES.includes(x?.tipo as FonteEmBloco) ? (x!.tipo as FonteEmBloco) : "";
    return { tipo, texto: typeof x?.texto === "string" ? x.texto : "" };
  } catch {
    return { tipo: "", texto: "" };
  }
}

export interface BlocoPadrao {
  descricao: string;
  aplicar: (fonte: FonteEmBloco, evidencia: string) => void;
  /** Cópia do caso antes do bloco, para o "Desfazer". */
  instantaneo: () => unknown;
  restaurar: (antes: unknown) => void;
  /** Respostas que mudaram entre a cópia e o caso atual. */
  mudancas: (antes: unknown) => string[];
}

/**
 * Fonte comum desta etapa: vale para todas as respostas da etapa; cada pergunta aceita fonte própria; "não apurado"
 * dispensa fonte. Guardada neste aparelho, por caso e etapa. Com `bloco`, o botão "Responder pelo padrão da faixa 1"
 * usa a fonte comum e mostra o que mudou, com "Desfazer".
 */
export function FonteComum(p: { casoId: string; etapa: string; inicial?: { tipo: FonteEmBloco | ""; texto: string }; bloco?: BlocoPadrao; children: ReactNode }): ReactNode {
  const chave = `caoma.fonteComum.${p.casoId}.${p.etapa}`;
  const [f, setF] = useState(() => {
    const g = lerGuardado(chave);
    return g.tipo || g.texto ? g : (p.inicial ?? { tipo: "" as const, texto: "" });
  });
  useEffect(() => {
    try {
      localStorage.setItem(chave, JSON.stringify(f));
    } catch {
      /* sem armazenamento: a fonte vale só nesta sessão */
    }
  }, [chave, f]);
  const [antes, setAntes] = useState<unknown>(null);
  const id = useId();
  const texto = f.tipo && f.texto.trim() ? `${NOME_FONTE_EM_BLOCO[f.tipo]}: ${f.texto.trim()}` : "";
  const motivo = f.tipo === "" ? "Escolha a fonte comum." : f.texto.trim() === "" ? "Identifique a fonte comum." : "";
  const lista = antes !== null && p.bloco ? p.bloco.mudancas(antes) : [];
  return (
    <FonteComumContexto.Provider value={texto}>
      <section className="fonte-comum" aria-labelledby={`${id}-titulo`}>
        <h2 id={`${id}-titulo`}>Fonte comum desta etapa</h2>
        <p className="ajuda">Vale para todas as respostas desta etapa. Cada pergunta aceita fonte própria. Não apurado dispensa fonte.</p>
        <div className="linha-campos">
          <Selecao rotulo="Fonte comum" valor={f.tipo} opcoes={[{ valor: "", rotulo: "Escolha" }, ...ORDEM_FONTES.map((k) => ({ valor: k, rotulo: NOME_FONTE_EM_BLOCO[k] }))]} onChange={(v) => setF({ ...f, tipo: v as FonteEmBloco | "" })} />
          <CampoTexto rotulo="Identificação da fonte" valor={f.texto} onChange={(v) => setF({ ...f, texto: v })} exemplo="número e data da ficha, do auto ou do laudo" />
        </div>
        {p.bloco ? (
          <div className="em-bloco">
            <p className="ajuda">{p.bloco.descricao} A fonte comum não confirma o que ela não mostra: confira cada resposta, que continua editável.</p>
            <button
              type="button"
              className="botao"
              disabled={motivo !== ""}
              aria-describedby={motivo ? `${id}-motivo` : undefined}
              onClick={() => {
                if (!f.tipo) return;
                setAntes(p.bloco!.instantaneo());
                p.bloco!.aplicar(f.tipo, f.texto.trim());
              }}
            >
              Responder pelo padrão da faixa 1
            </button>
            {motivo ? (
              <p className="ajuda" id={`${id}-motivo`}>
                {motivo}
              </p>
            ) : null}
            {antes !== null ? (
              <div className="nota-lateral ok" role="status" data-bloco="feito">
                <p>
                  {lista.length === 0 ? "Nenhuma resposta mudou." : `Respostas alteradas pelo bloco (${lista.length}), com a fonte comum:`}
                </p>
                {lista.length ? (
                  <ul className="lista-curta">
                    {lista.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                ) : null}
                <button
                  type="button"
                  className="botao secundario"
                  onClick={() => {
                    p.bloco!.restaurar(antes);
                    setAntes(null);
                  }}
                >
                  Desfazer
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>
      {p.children}
    </FonteComumContexto.Provider>
  );
}

const NOME_RESPOSTA: Record<string, string> = { sim: "sim", nao: "não", nao_apurado: "não apurado" };

/** Respostas em três estados que mudaram entre dois casos, com o rótulo de cada pergunta. */
export function respostasAlteradas(antes: unknown, depois: unknown, rotulos: Record<string, string>): string[] {
  const out: string[] = [];
  const andar = (a: unknown, d: unknown, caminho: string): void => {
    if (!d || typeof d !== "object" || Array.isArray(d)) return;
    const dd = d as Record<string, unknown>;
    const aa = (a && typeof a === "object" ? a : {}) as Record<string, unknown>;
    if ("resposta" in dd && "evidencia" in dd) {
      if (aa.resposta !== dd.resposta) out.push(`${rotulos[caminho] ?? caminho}: de ${NOME_RESPOSTA[String(aa.resposta)] ?? "sem resposta"} para ${NOME_RESPOSTA[String(dd.resposta)] ?? String(dd.resposta)}`);
      return;
    }
    for (const k of Object.keys(dd)) andar(aa[k], dd[k], caminho ? `${caminho}.${k}` : k);
  };
  andar(antes, depois, "");
  return out;
}

/**
 * Faixa no topo da etapa "Enquadrar": antes da primeira resposta, "Enquadramento pendente: faixa 3 ainda não
 * descartada", sem a lista das perguntas; depois, a faixa e o motivo, como antes.
 */
export function FaixaTopo(p: { rito: ResultadoRito; texto: Record<1 | 2 | 3, string>; extra?: ReactNode; respostas: unknown }): ReactNode {
  const rt = p.rito;
  const semResposta = !algumaResposta(p.respostas);
  if (semResposta)
    return (
      <p className="nota-lateral faixa-topo" role="status" aria-live="polite" data-faixa="pendente">
        <strong>Enquadramento pendente:</strong> faixa 3 ainda não descartada.
      </p>
    );
  return (
    <p className={`nota-lateral faixa-topo${rt.faixa === 1 ? " ok" : ""}`} role="status" aria-live="polite" data-faixa={rt.faixa}>
      <strong>
        Faixa {rt.faixa}
        {rt.definitiva ? "" : " (provisória)"}
      </strong>
      {p.texto[rt.faixa]} {rt.motivos.length ? `Motivo: ${rt.motivos.join(" ")}` : rt.definitiva ? "" : "A lista de diligências abaixo diz o que falta apurar."}
      {p.extra}
    </p>
  );
}

/** Alguma resposta dada pelo técnico: circunstância diferente de "não apurado" ou número informado. */
export function algumaResposta(x: unknown): boolean {
  if (x === null || x === undefined) return false;
  if (typeof x === "number") return true;
  if (typeof x !== "object") return false;
  if (Array.isArray(x)) return x.some(algumaResposta);
  const o = x as Record<string, unknown>;
  if ("resposta" in o && "evidencia" in o) return o.resposta !== "nao_apurado";
  return Object.entries(o).some(([k, v]) => k !== "emBloco" && algumaResposta(v));
}

/**
 * Uma só lista de pendências e diligências por tela (versão 1.5.8, item B.2), recolhida com a contagem. Pendência de
 * outra etapa leva a ela pelo nome das três etapas; a da mesma tela não leva link.
 */
export function ListaPendenciasEtapa(p: { rito?: ResultadoRito; avisos: Aviso[]; modulo: "desmatamento" | "incendio" | "mineracao"; etapa: string; casoId?: string; aberta?: boolean }): ReactNode {
  const pend = p.rito?.pendencias ?? [];
  const avisos = p.avisos.filter((x) => x.nivel !== "info");
  const n = pend.length + avisos.length;
  if (n === 0) return null;
  const etapaDe = (passo: string) => ETAPA_DO_PASSO[p.modulo][passo] ?? null;
  return (
    <details className="pendencias-etapa recolhivel" open={p.aberta} data-pendencias={n}>
      <summary>Diligências para itens não apurados ({n})</summary>
      <ul>
        {pend.map((x) => (
          <li key={`r-${x.id}`} className="problema aviso">
            {x.pergunta} Pode levar à faixa {x.podeLevarA}. Diligência: {x.diligencia}
          </li>
        ))}
        {avisos.map((x) => {
          const outra = etapaDe(x.passo);
          return (
            <li key={`${x.codigo}-${x.mensagem}`} className={`problema ${x.nivel}`}>
              {x.mensagem}
              {x.secao ? <span className="secao"> ({x.secao})</span> : null}
              {p.casoId && outra && outra !== p.etapa ? (
                <>
                  {" "}
                  <Ligacao casoId={p.casoId} passo={outra} className="ir-ao-passo">
                    Ir a {NOME_ETAPA[outra]}
                  </Ligacao>
                </>
              ) : null}
            </li>
          );
        })}
      </ul>
    </details>
  );
}
