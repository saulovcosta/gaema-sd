/**
 * Peças comuns das três etapas do incêndio e da mineração (versão 1.5.7): respostas em bloco pelo padrão da faixa 1,
 * passos detalhados agrupados em blocos (faixas 2 e 3) e a proposta com a camada "Para a reunião", a memória na tela
 * recolhida e a ficha interna separada.
 */
import { NOME_FONTE_EM_BLOCO, municipiosVtn, nomeOficialMunicipio, type FonteEmBloco } from "@caoma/core";
import { TABELAS } from "@caoma/params";
import { useState, type ReactNode } from "react";
import { CampoTexto, Selecao } from "./campos";

/** Botão "Responder pelo padrão da faixa 1": só com a fonte escolhida e a evidência escrita. */
export function RespostasEmBlocoModulo({ descricao, aplicar }: { descricao: string; aplicar: (fonte: FonteEmBloco, evidencia: string) => void }): ReactNode {
  const [fonte, setFonte] = useState<FonteEmBloco | "">("");
  const [evidencia, setEvidencia] = useState("");
  const [feito, setFeito] = useState("");
  const pronto = fonte !== "" && evidencia.trim() !== "";
  const motivo = fonte === "" ? "Escolha a fonte da evidência." : evidencia.trim() === "" ? "Escreva a evidência." : "";
  return (
    <section className="em-bloco" aria-labelledby="titulo-em-bloco-modulo">
      <h3 id="titulo-em-bloco-modulo">Responder em bloco</h3>
      <p className="ajuda">{descricao} A evidência vale para cada resposta, e cada uma continua editável.</p>
      <div className="linha-campos">
        <Selecao rotulo="Fonte da evidência" valor={fonte} opcoes={[{ valor: "", rotulo: "Escolha" }, ...(Object.keys(NOME_FONTE_EM_BLOCO) as FonteEmBloco[]).map((k) => ({ valor: k, rotulo: NOME_FONTE_EM_BLOCO[k] }))]} onChange={(v) => setFonte(v as FonteEmBloco | "")} />
        <CampoTexto rotulo="Evidência" valor={evidencia} onChange={setEvidencia} exemplo="número e data da ficha, do auto ou do laudo" />
      </div>
      <button
        type="button"
        className="botao"
        disabled={!pronto}
        aria-describedby={pronto ? undefined : "motivo-em-bloco-modulo"}
        onClick={() => {
          if (fonte === "") return;
          aplicar(fonte, evidencia);
          setFeito(`Respondidas em bloco pelo técnico, com a evidência: ${NOME_FONTE_EM_BLOCO[fonte]}: ${evidencia.trim()}.`);
        }}
      >
        Responder pelo padrão da faixa 1
      </button>
      {pronto ? null : (
        <p className="ajuda" id="motivo-em-bloco-modulo">
          {motivo}
        </p>
      )}
      {feito ? (
        <p className="nota-lateral ok" role="status">
          {feito}
        </p>
      ) : null}
    </section>
  );
}

/** Passos detalhados reunidos em blocos (faixas 2 e 3): os mesmos campos, sem mudar o que é exigido. */
export function BlocosDosPassos({ itens }: { itens: { id: string; titulo: string; falta: boolean; conteudo: ReactNode }[] }): ReactNode {
  return (
    <div className="blocos-passos">
      <p className="ajuda">Nesta faixa, a etapa reúne os campos dos passos do cálculo, em blocos. O bloco com pendência abre sozinho.</p>
      {itens.map((x) => (
        <details key={x.id} className="recolhivel bloco-passo" open={x.falta} data-bloco={x.id}>
          <summary>
            {x.titulo}
            {x.falta ? <span className="marca-falta"> (falta preencher)</span> : null}
          </summary>
          {x.conteudo}
        </details>
      ))}
    </div>
  );
}

/** Município com o nome oficial do IBGE (só identifica o caso nos módulos de incêndio e de mineração). */
export function CampoMunicipio({ valor, onChange, ajuda }: { valor: string | null; onChange: (v: string | null) => void; ajuda: string }): ReactNode {
  return (
    <Selecao
      campo="municipio"
      rotulo="Município"
      valor={nomeOficialMunicipio(TABELAS, valor) ?? ""}
      opcoes={[{ valor: "", rotulo: "Escolha" }, ...municipiosVtn(TABELAS).map((m) => ({ valor: m, rotulo: m }))]}
      onChange={(v) => onChange(v || null)}
      ajuda={ajuda}
    />
  );
}
