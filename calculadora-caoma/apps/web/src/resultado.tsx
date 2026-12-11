/** Passo 9: três cenários lado a lado, separando obrigações de fazer, pecúnia e esforço total; documentos de saída. */
import { exportarCaso, gerarClausulas, gerarFicha, gerarMemoria, nomeDoArquivo, problemasDoPasso, reais, temErro, valorFormatado } from "@caoma/core";
import type { Bloco, Cenario, Documento, Problema } from "@caoma/core";
import { useMemo, useState, type ReactNode } from "react";
import { baixarArquivo, hojeISO } from "./armazenamento";
import { LinhaNumero, ListaProblemas, Proveniencia, Razao } from "./numeros";
import type { PropsPasso } from "./passos";

function VerBloco({ bloco }: { bloco: Bloco }): ReactNode {
  switch (bloco.tipo) {
    case "titulo":
      return <h4 className={`doc-t${bloco.nivel}`}>{bloco.texto}</h4>;
    case "paragrafo":
      return <p className={bloco.destaque ? "doc-destaque" : undefined}>{bloco.texto}</p>;
    case "lista":
      return (
        <ul>
          {bloco.itens.map((i, n) => (
            <li key={n}>{i}</li>
          ))}
        </ul>
      );
    case "aviso":
      return <p className="doc-aviso">{bloco.texto}</p>;
    case "tabela":
      return (
        <div className="rolagem" tabIndex={0} role="group" aria-label={bloco.legenda}>
          <table>
            <caption>{bloco.legenda}</caption>
            <thead>
              <tr>
                {bloco.cabecalho.map((c) => (
                  <th scope="col" key={c}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bloco.linhas.map((l, n) => (
                <tr key={n}>
                  {l.map((c, k) => (k === 0 ? <th scope="row" key={k}>{c}</th> : <td key={k}>{c}</td>))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

function CartaoCenario({ cenario, fazer }: { cenario: Cenario; fazer: string }): ReactNode {
  return (
    <section className="cenario" aria-labelledby={`cen-${cenario.id}`} data-cenario={cenario.id}>
      <h3 id={`cen-${cenario.id}`}>{cenario.titulo}</h3>
      <p className="cenario-descricao">{cenario.descricao}</p>
      <dl>
        <div className="par">
          <dt>Obrigações de fazer</dt>
          <dd>{fazer}</dd>
        </div>
        <div className="par">
          <dt>Clima a pagar em dinheiro</dt>
          <dd>
            {valorFormatado(cenario.saldoClimaReais)}
            <span className="menor">{valorFormatado(cenario.saldoClimaTCO2)}</span>
          </dd>
        </div>
        <div className="par">
          <dt>Pecúnia</dt>
          <dd data-campo="pecunia">{valorFormatado(cenario.pecunia)}</dd>
        </div>
        <div className="par total">
          <dt>Esforço total</dt>
          <dd data-campo="esforco">{valorFormatado(cenario.esforcoTotal)}</dd>
        </div>
        <div className="par">
          <dt>Esforço por hectare atingido</dt>
          <dd>{valorFormatado(cenario.esforcoPorHa)}</dd>
        </div>
      </dl>
      {cenario.notas.length > 0 ? (
        <ul className="notas">
          {cenario.notas.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      ) : null}
      <Proveniencia numero={cenario.pecunia} nome="a pecúnia" />
      <Proveniencia numero={cenario.esforcoTotal} nome="o esforço total" />
    </section>
  );
}

type IdDocumento = Documento["id"];

const NOMES_DOC: Record<IdDocumento, { rotulo: string; sufixo: string }> = {
  memoria: { rotulo: "Memória de cálculo", sufixo: "memoria-de-calculo" },
  ficha: { rotulo: "Ficha de negociação", sufixo: "ficha-de-negociacao" },
  clausulas: { rotulo: "Cláusulas", sufixo: "clausulas" },
};

export function Resultado({ caso, calculo }: PropsPasso): ReactNode {
  const [aberto, setAberto] = useState<IdDocumento>("memoria");
  const [estado, setEstado] = useState<string>("");
  const meta = useMemo(() => ({ dataEmissao: hojeISO(), versaoAplicativo: __VERSAO_APLICATIVO__ }), []);
  const documentos = useMemo(
    () => ({ memoria: gerarMemoria(caso, calculo, meta), ficha: gerarFicha(caso, calculo, meta), clausulas: gerarClausulas(caso, calculo, meta) }),
    [caso, calculo, meta],
  );
  const doc = documentos[aberto];
  const cen = calculo.cenarios;
  const pendencias: Problema[] = calculo.problemas.filter((p) => p.nivel === "erro");

  const baixar = async (tipo: "pdf" | "docx"): Promise<void> => {
    setEstado(`Preparando o arquivo ${tipo.toUpperCase()} de ${NOMES_DOC[aberto].rotulo.toLowerCase()}.`);
    try {
      const blob = tipo === "pdf" ? await (await import("./exportar/pdf")).gerarPdf(doc) : await (await import("./exportar/docx")).gerarDocx(doc);
      baixarArquivo(blob, nomeDoArquivo(caso, NOMES_DOC[aberto].sufixo, tipo));
      setEstado(`Arquivo ${tipo.toUpperCase()} de ${NOMES_DOC[aberto].rotulo.toLowerCase()} baixado.`);
    } catch (erro) {
      setEstado(`Não foi possível gerar o arquivo ${tipo.toUpperCase()}. ${erro instanceof Error ? erro.message : ""}`);
    }
  };

  return (
    <>
      {temErro(calculo) ? (
        <section className="bloqueio" role="alert">
          <h2>O cálculo ainda não está completo</h2>
          <p>Enquanto houver itens marcados como “Falta”, os totais abaixo podem estar ausentes ou parciais. Os documentos saem com a lista de pendências.</p>
        </section>
      ) : null}

      {cen ? (
        <>
          <Razao titulo="Obrigações de fazer">
            {cen.fazerParcelas.map((n) => (
              <LinhaNumero key={n.id} numero={n} />
            ))}
            <LinhaNumero numero={cen.fazer} forte />
            <p className="ajuda">O custo das obrigações de fazer mostra o esforço do responsável. Ele não é pago ao fundo nem se soma à pecúnia.</p>
          </Razao>

          {cen.pecuniaComum.length > 0 ? (
            <Razao titulo="Pecúnia comum aos três cenários">
              {cen.pecuniaComum.map((n) => (
                <LinhaNumero key={n.id} numero={n} />
              ))}
            </Razao>
          ) : null}

          <section className="cenarios" aria-labelledby="titulo-cenarios">
            <h2 id="titulo-cenarios">Três cenários para a parcela climática</h2>
            <p className="aviso-subtotal" data-aviso="subtotal">
              {cen.aviso}
            </p>
            <div className="cenarios-grade">
              {cen.lista.map((c) => (
                <CartaoCenario key={c.id} cenario={c} fazer={reais(cen.fazer.valor)} />
              ))}
            </div>
          </section>

          <Razao titulo="Fora dos subtotais">
            <LinhaNumero numero={cen.maisOneroso} />
            <p className="ajuda">
              {caso.danoMoral.valorArbitrado !== null
                ? `Dano moral coletivo arbitrado: ${reais(caso.danoMoral.valorArbitrado)}. É parcela própria, motivada, e não entra nos subtotais.`
                : "Dano moral coletivo: sem valor arbitrado neste caso. Se houver, é parcela própria, motivada, e não entra nos subtotais."}
            </p>
          </Razao>
        </>
      ) : null}

      <ListaProblemas problemas={pendencias} titulo="O que falta preencher" />
      <ListaProblemas problemas={problemasDoPasso(calculo, "resultado")} titulo="Avisos do resultado" />

      <section className="documentos" aria-labelledby="titulo-documentos">
        <h2 id="titulo-documentos">Documentos do caso</h2>
        <div className="abas" role="tablist" aria-label="Documento a visualizar">
          {(Object.keys(NOMES_DOC) as IdDocumento[]).map((id) => (
            <button key={id} type="button" role="tab" id={`aba-${id}`} aria-selected={aberto === id} aria-controls="painel-documento" className={aberto === id ? "aba ativa" : "aba"} onClick={() => setAberto(id)}>
              {NOMES_DOC[id].rotulo}
            </button>
          ))}
        </div>
        <div className="acoes">
          <button type="button" className="botao" onClick={() => void baixar("pdf")}>
            Baixar em PDF
          </button>
          <button type="button" className="botao" onClick={() => void baixar("docx")}>
            Baixar em Word (DOCX)
          </button>
          <button type="button" className="botao secundario" onClick={() => baixarArquivo(new Blob([exportarCaso(caso)], { type: "application/json" }), nomeDoArquivo(caso, "caso", "json"))}>
            Baixar o caso (JSON)
          </button>
        </div>
        <p className="estado" role="status" aria-live="polite">
          {estado}
        </p>
        <div className="papel" role="tabpanel" id="painel-documento" aria-labelledby={`aba-${aberto}`} tabIndex={0}>
          <h3 className="doc-titulo">{doc.titulo}</h3>
          <p className="doc-subtitulo">{doc.subtitulo}</p>
          {doc.blocos.map((b, i) => (
            <VerBloco key={i} bloco={b} />
          ))}
          <p className="doc-rodape">{doc.rodape}</p>
        </div>
      </section>
    </>
  );
}
