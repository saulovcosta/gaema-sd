/** Tela inicial: casos guardados neste aparelho, novo caso, abrir arquivo, exemplos da nota. */
import { casoVazio, dataBR, ErroDeImportacao, exemploIncendio93, exemploRevisao92, exemploSupressao91, importarCaso, VERSAO_NOTA } from "@caoma/core";
import type { Caso } from "@caoma/core";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { apagarCaso, gravarCaso, guardaSoNaMemoria, listarCasos, novoId, type Registro } from "./armazenamento";
import { InstalarComoAplicativo } from "./instalar";
import { NO_ARTEFATO } from "./rota";

const EXEMPLOS: { rotulo: string; detalhe: string; criar: () => Caso }[] = [
  { rotulo: "Supressão de 10 ha de cerrado", detalhe: "Exemplo da seção 9.1 da nota, com valores hipotéticos.", criar: exemploSupressao91 },
  { rotulo: "O mesmo caso, com revisão no marco", detalhe: "Exemplo da seção 9.2: medição três anos depois do acordo.", criar: exemploRevisao92 },
  { rotulo: "Incêndio em 10 ha de cerrado", detalhe: "Exemplo da seção 9.3, com valores hipotéticos.", criar: exemploIncendio93 },
];

export function Inicio({ abrir }: { abrir: (id: string) => void }): ReactNode {
  const [casos, setCasos] = useState<Registro[] | null>(null);
  const [mensagens, setMensagens] = useState<string[]>([]);
  const [aApagar, setAApagar] = useState<string | null>(null);
  const arquivo = useRef<HTMLInputElement>(null);

  const recarregar = (): void => void listarCasos().then(setCasos);
  useEffect(recarregar, []);

  const criar = async (caso: Caso): Promise<void> => {
    caso.id = novoId();
    await gravarCaso(caso);
    abrir(caso.id);
  };

  const importar = async (arq: File): Promise<void> => {
    try {
      const { caso, avisos, versaoOrigem } = importarCaso(await arq.text());
      caso.id = novoId();
      await gravarCaso(caso);
      setMensagens([`Arquivo aberto (esquema ${versaoOrigem}).`, ...avisos]);
      recarregar();
      if (avisos.length === 0) abrir(caso.id);
    } catch (erro) {
      setMensagens([erro instanceof ErroDeImportacao ? erro.message : "Não foi possível ler o arquivo."]);
    }
  };

  return (
    <div className="inicio">
      <section className="abertura">
        <h1>Quanto custa reparar o dano?</h1>
        <p>
          A calculadora segue a Nota Técnica CAOMA sobre quantificação do dano ambiental, versão {VERSAO_NOTA}. Ela faz as contas e mostra de onde vem cada número. As respostas vêm do parecer técnico, salvo as que dependem de escolha jurídica do órgão de execução.
        </p>
        <div className="acoes">
          <button type="button" className="botao" onClick={() => void criar(casoVazio(""))}>
            Começar um caso novo
          </button>
          <button type="button" className="botao secundario" onClick={() => arquivo.current?.click()}>
            Abrir um caso salvo em arquivo
          </button>
          <input
            ref={arquivo}
            type="file"
            accept="application/json,.json"
            className="so-leitor"
            aria-label="Arquivo de caso em JSON"
            tabIndex={-1}
            onChange={(e) => {
              const arq = e.target.files?.[0];
              if (arq) void importar(arq);
              e.target.value = "";
            }}
          />
        </div>
        <div role="status" aria-live="polite">
          {mensagens.length > 0 ? (
            <ul className="mensagens">
              {mensagens.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>

      <section aria-labelledby="titulo-casos">
        <h2 id="titulo-casos">Casos neste aparelho</h2>
        <p className="ajuda">
          {NO_ARTEFATO
            ? "Nesta página do Claude, os casos ficam no navegador deste aparelho e podem não ser guardados de uma visita para a outra. Nada é enviado a servidor. Antes de sair, use “Salvar o caso em arquivo”, no último passo."
            : "Os casos ficam guardados só neste aparelho. Nada é enviado pela internet. Para levar um caso a outro aparelho, use “Salvar o caso em arquivo”, no último passo."}
          {guardaSoNaMemoria() ? " Atenção: este navegador não permitiu guardar dados; os casos somem ao fechar a página. Salve o caso em arquivo antes de sair." : ""}
        </p>
        {casos === null ? (
          <p>Carregando.</p>
        ) : casos.length === 0 ? (
          <p className="vazio">Nenhum caso guardado. Comece um caso novo ou abra um dos exemplos da nota.</p>
        ) : (
          <ul className="lista-casos">
            {casos.map((r) => {
              const nome = r.caso.identificacao.procedimento.trim() || "Caso sem número de procedimento";
              return (
                <li key={r.id}>
                  <button type="button" className="caso-abrir" onClick={() => abrir(r.id)}>
                    <span className="caso-nome">{nome}</span>
                    <span className="caso-detalhe">
                      {r.caso.identificacao.poligono.trim() ? `Polígono ${r.caso.identificacao.poligono}. ` : ""}
                      {r.caso.evento === "incendio" ? "Incêndio" : "Supressão"}. Alterado em {dataBR(r.atualizadoEm.slice(0, 10))}.
                    </span>
                  </button>
                  {aApagar === r.id ? (
                    <span className="confirmar">
                      Apagar deste aparelho?
                      <button
                        type="button"
                        className="botao perigo"
                        onClick={() => {
                          setAApagar(null);
                          void apagarCaso(r.id).then(recarregar);
                        }}
                      >
                        Apagar {nome}
                      </button>
                      <button type="button" className="botao discreto" onClick={() => setAApagar(null)}>
                        Manter
                      </button>
                    </span>
                  ) : (
                    <button type="button" className="botao discreto" onClick={() => setAApagar(r.id)} aria-label={`Apagar ${nome}`}>
                      Apagar
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="titulo-exemplos">
        <h2 id="titulo-exemplos">Exemplos da nota técnica</h2>
        <p className="ajuda">Abrem uma cópia do exemplo, já preenchida, para ver como a conta funciona. Os valores são hipotéticos.</p>
        <ul className="lista-exemplos">
          {EXEMPLOS.map((e) => (
            <li key={e.rotulo}>
              <button type="button" className="caso-abrir" onClick={() => void criar(e.criar())}>
                <span className="caso-nome">{e.rotulo}</span>
                <span className="caso-detalhe">{e.detalhe}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <InstalarComoAplicativo />
    </div>
  );
}
