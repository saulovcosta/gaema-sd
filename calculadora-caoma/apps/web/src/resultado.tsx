/** Passo 9: três cenários lado a lado, separando obrigações de fazer, pecúnia e esforço total; documentos de saída. */
import { exportarCaso, gerarClausulas, gerarFicha, gerarMemoria, nomeDoArquivo, problemasDoPasso, reais, resumoSimples, temErro, valorFormatado } from "@caoma/core";
import type { Bloco, Cenario, Documento, Problema } from "@caoma/core";
import { useMemo, useState, type ReactNode } from "react";
import { baixarArquivo, hojeISO } from "./armazenamento";
import { FiguraDaPerda } from "./figura";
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
          <dt>Serviço executado pelo responsável (custo estimado)</dt>
          <dd>{fazer}</dd>
        </div>
        <div className="par">
          <dt>Clima, a pagar em dinheiro</dt>
          <dd>
            {valorFormatado(cenario.saldoClimaReais)}
            <span className="menor">{valorFormatado(cenario.saldoClimaTCO2)}</span>
          </dd>
        </div>
        <div className="par total">
          <dt>A pagar em dinheiro (pecúnia)</dt>
          <dd data-campo="pecunia">{valorFormatado(cenario.pecunia)}</dd>
        </div>
        <div className="par soma">
          <dt>Esforço total (executar + pagar)</dt>
          <dd data-campo="esforco">{valorFormatado(cenario.esforcoTotal)}</dd>
        </div>
        <div className="par">
          <dt>Esforço por hectare atingido</dt>
          <dd>{valorFormatado(cenario.esforcoPorHa)}</dd>
        </div>
      </dl>
      <ul className="notas">
        {cenario.notas.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
      <div className="cenario-origem">
        <Proveniencia numero={cenario.pecunia} nome="a pecúnia" />
        <Proveniencia numero={cenario.esforcoTotal} nome="o esforço total" />
      </div>
    </section>
  );
}

type IdDocumento = Documento["id"];

const NOMES_DOC: Record<IdDocumento, { rotulo: string; sufixo: string }> = {
  memoria: { rotulo: "Memória de cálculo", sufixo: "memoria-de-calculo" },
  ficha: { rotulo: "Ficha de negociação", sufixo: "ficha-de-negociacao" },
  clausulas: { rotulo: "Cláusulas", sufixo: "clausulas" },
};

export function Resultado({ caso, calculo, casoId }: PropsPasso): ReactNode {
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

  const [textoDoCaso, setTextoDoCaso] = useState<string | null>(null);
  const resumo = useMemo(() => resumoSimples(caso, calculo), [caso, calculo]);
  const SEM_SALVAR = "Aqui não é possível salvar arquivos. Abra a calculadora pelo navegador ou pelo aplicativo instalado para baixar o PDF e o Word.";

  const baixar = async (tipo: "pdf" | "docx"): Promise<void> => {
    const nome = `${tipo.toUpperCase()} de ${NOMES_DOC[aberto].rotulo.toLowerCase()}`;
    setEstado(`Preparando o arquivo ${nome}.`);
    try {
      const blob = tipo === "pdf" ? await (await import("./exportar/pdf")).gerarPdf(doc) : await (await import("./exportar/docx")).gerarDocx(doc);
      const r = await baixarArquivo(blob, nomeDoArquivo(caso, NOMES_DOC[aberto].sufixo, tipo));
      setEstado(r === "baixado" ? `Arquivo ${nome} baixado.` : r === "recusado" ? `O arquivo ${nome} não foi salvo.` : SEM_SALVAR);
    } catch (erro) {
      setEstado(`Não foi possível gerar o arquivo ${nome}. ${erro instanceof Error ? erro.message : ""}`);
    }
  };

  const baixarCaso = async (): Promise<void> => {
    const texto = exportarCaso(caso);
    try {
      const r = await baixarArquivo(new Blob([texto], { type: "application/json" }), nomeDoArquivo(caso, "caso", "json"));
      if (r === "indisponivel") {
        setTextoDoCaso(texto);
        setEstado("Aqui não é possível salvar arquivos. O texto do caso está logo abaixo: copie e guarde em um arquivo com final .json.");
      } else setEstado(r === "baixado" ? "Arquivo do caso (JSON) baixado." : "O arquivo do caso não foi salvo.");
    } catch (erro) {
      setEstado(erro instanceof Error ? erro.message : "Não foi possível salvar o arquivo do caso.");
    }
  };

  const copiarCaso = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(textoDoCaso ?? "");
      setEstado("Texto do caso copiado.");
    } catch {
      setEstado("Não foi possível copiar sozinho. Selecione o texto do caso e copie.");
    }
  };

  return (
    <>
      {temErro(calculo) ? (
        <section className="bloqueio" role="alert">
          <h2>{pendencias.length === 1 ? "Falta 1 resposta para fechar a conta" : `Faltam ${pendencias.length} respostas para fechar a conta`}</h2>
          <p>Cada item da lista abaixo leva ao passo em que a resposta é dada. Enquanto houver pendência, os totais podem estar ausentes ou parciais, e os documentos saem com a lista do que falta.</p>
        </section>
      ) : null}
      <ListaProblemas problemas={pendencias} titulo="O que falta preencher" casoId={casoId} />

      {resumo.length > 0 ? (
        <section className="resumo" aria-labelledby="titulo-resumo">
          <h2 id="titulo-resumo">Em poucas palavras</h2>
          <dl>
            {resumo.map((i) => (
              <div key={i.id} data-resumo={i.id}>
                <dt>{i.titulo}</dt>
                <dd>{i.texto}</dd>
              </div>
            ))}
          </dl>
          <p className="ajuda">Resumo para leitura rápida. Valem os números e as fontes da memória de cálculo.</p>
        </section>
      ) : null}

      {cen ? <FiguraDaPerda caso={caso} calculo={calculo} /> : null}

      {cen ? (
        <>
          <section className="cenarios" aria-labelledby="titulo-cenarios">
            <h2 id="titulo-cenarios">Três formas de cumprir a parcela do clima</h2>
            <p className="cenarios-explica">A recuperação da área e o proveito são iguais nos três. Muda só o quanto da parcela do clima é cumprido em espécie, pela conta de carbono, e o quanto é pago em dinheiro.</p>
            <p className="aviso-subtotal" data-aviso="subtotal">
              {cen.aviso}
            </p>
            <p className="cenarios-explica">Os valores ainda não incluem o custo de monitorar nem a garantia, que são definidos no termo.</p>
            <div className="cenarios-grade">
              {cen.lista.map((c) => (
                <CartaoCenario key={c.id} cenario={c} fazer={reais(cen.fazer.valor)} />
              ))}
            </div>
          </section>

          <h2 className="titulo-secao">As contas por trás</h2>
          <Razao titulo="Obrigações de fazer">
            {cen.fazerParcelas.map((n) => (
              <LinhaNumero key={n.id} numero={n} />
            ))}
            <LinhaNumero numero={cen.fazer} forte />
            <p className="ajuda">O custo das obrigações de fazer mostra o esforço do responsável. Ele não é pagamento em dinheiro e não se soma à pecúnia.</p>
          </Razao>

          {cen.pecuniaComum.length > 0 ? (
            <Razao titulo="Pecúnia comum aos três cenários">
              {cen.pecuniaComum.map((n) => (
                <LinhaNumero key={n.id} numero={n} />
              ))}
            </Razao>
          ) : null}

          <Razao titulo="Só para comparar (fora dos subtotais)">
            <LinhaNumero numero={cen.maisOneroso} />
            <p className="ajuda">
              {caso.danoMoral.valorArbitrado !== null
                ? `Dano moral coletivo arbitrado: ${reais(caso.danoMoral.valorArbitrado)}. É parcela própria, motivada, e não entra nos subtotais.`
                : "Dano moral coletivo: sem valor arbitrado neste caso. Se houver, é parcela própria, motivada, e não entra nos subtotais."}
            </p>
          </Razao>
        </>
      ) : null}

      <ListaProblemas problemas={problemasDoPasso(calculo, "resultado")} titulo="Avisos do resultado" />

      <section className="documentos" aria-labelledby="titulo-documentos">
        <h2 id="titulo-documentos">Documentos do caso</h2>
        <div className="abas" role="tablist" aria-label="Documento a visualizar">
          {(Object.keys(NOMES_DOC) as IdDocumento[]).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`aba-${id}`}
              aria-selected={aberto === id}
              aria-controls="painel-documento"
              tabIndex={aberto === id ? 0 : -1}
              className={aberto === id ? "aba ativa" : "aba"}
              onClick={() => setAberto(id)}
              onKeyDown={(e) => {
                if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                const ids = Object.keys(NOMES_DOC) as IdDocumento[];
                const novo = ids[(ids.indexOf(id) + (e.key === "ArrowRight" ? 1 : ids.length - 1)) % ids.length]!;
                setAberto(novo);
                document.getElementById(`aba-${novo}`)?.focus();
              }}
            >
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
          <button type="button" className="botao secundario" onClick={() => void baixarCaso()}>
            Salvar o caso em arquivo
          </button>
        </div>
        <p className="estado" role="status" aria-live="polite">
          {estado}
        </p>
        {textoDoCaso !== null ? (
          <div className="texto-caso">
            <label htmlFor="texto-do-caso">Texto do caso (JSON)</label>
            <textarea id="texto-do-caso" readOnly rows={8} value={textoDoCaso} onFocus={(e) => e.target.select()} />
            <button type="button" className="botao secundario" onClick={() => void copiarCaso()}>
              Copiar o texto do caso
            </button>
          </div>
        ) : null}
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
