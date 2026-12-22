/** Tela inicial: casos guardados neste aparelho, novo caso, abrir arquivo, exemplos da nota. */
import { casoIncendioVazio, casoMineracaoVazio, casoVazio, dataBR, ErroDeImportacao, exemploIncendioNT027, exemploIncendioResidual, exemploMineracaoComProveito, exemploMineracaoNT028, exemploRevisao92, exemploSupressao91, importarQualquer, LISTA_MODULOS, MODULOS } from "@caoma/core";
import type { CasoQualquer, ModuloId } from "@caoma/core";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { apagarCaso, gravarCaso, hojeISO, gravarOrgao, guardaSoNaMemoria, lerOrgao, listarCasos, nomeDoCaso, novoId, type Registro } from "./armazenamento";
import { InstalarComoAplicativo } from "./instalar";
import { avisosDoArquivo, recalculoDoCaso } from "./recalculo";
import { NO_ARTEFATO } from "./rota";

const EXEMPLOS: { modulo: ModuloId; rotulo: string; detalhe: string; criar: () => CasoQualquer }[] = [
  { modulo: "desmatamento", rotulo: "Supressão de 10 ha de cerrado", detalhe: "NT 026/2026, seção 9.1, com valores hipotéticos.", criar: exemploSupressao91 },
  { modulo: "desmatamento", rotulo: "O mesmo caso, com revisão no marco", detalhe: "NT 026/2026, seção 9.2: medição três anos depois do acordo.", criar: exemploRevisao92 },
  { modulo: "incendio", rotulo: "Incêndio em 10 ha de cerrado", detalhe: "NT 027/2026, seção 6: 9 hectares-ano e 235,5 tCO₂.", criar: exemploIncendioNT027 },
  { modulo: "incendio", rotulo: "O mesmo incêndio, com 20% que não voltam", detalhe: "NT 027/2026, seção 6: 12 hectares-ano e 3,26 ha de compensação no total.", criar: exemploIncendioResidual },
  { modulo: "mineracao", rotulo: "Cascalheira de 2 ha em cerrado", detalhe: "NT 028/2026, seção 6: 30 hectares-ano e 293,6 tCO₂.", criar: exemploMineracaoNT028 },
  { modulo: "mineracao", rotulo: "A mesma cascalheira, com proveito provado", detalhe: "NT 028/2026, seção 6: R$ 120.000 se provados volume vendido, preço e custos.", criar: exemploMineracaoComProveito },
];

const VAZIOS: Record<ModuloId, (id: string) => CasoQualquer> = { desmatamento: casoVazio, incendio: casoIncendioVazio, mineracao: casoMineracaoVazio };

/** Caso novo. No desmatamento, a data do acordo começa com a data de hoje, que o técnico ajusta (versão 1.5.5). */
function novoDoModulo(id: ModuloId): CasoQualquer {
  const c = VAZIOS[id]("");
  if (id === "desmatamento") {
    const d = c as ReturnType<typeof casoVazio>;
    if (d.marcos.t1 === null && d.marcos.tipoT1 === "acordo") d.marcos.t1 = hojeISO();
  } else {
    // 1.5.7: incêndio e mineração também começam com a data de hoje no acordo.
    const m = c as { datas: { acordo: string | null; tipoT1: string } };
    if (m.datas.acordo === null && m.datas.tipoT1 === "acordo") m.datas.acordo = hojeISO();
  }
  return c;
}

export function Inicio({ abrir }: { abrir: (id: string) => void }): ReactNode {
  const [casos, setCasos] = useState<Registro[] | null>(null);
  const [mensagens, setMensagens] = useState<string[]>([]);
  const [aApagar, setAApagar] = useState<string | null>(null);
  const arquivo = useRef<HTMLInputElement>(null);
  // 1.5.16: ao apagar, o foco vai à confirmação e volta à lista, com o aviso do que foi apagado.
  const [apagado, setApagado] = useState("");
  const tituloCasos = useRef<HTMLHeadingElement>(null);
  const manter = useRef<HTMLButtonElement>(null);
  const voltarPara = useRef<string | null>(null);
  useEffect(() => {
    if (aApagar) manter.current?.focus();
    else if (voltarPara.current) {
      document.querySelector<HTMLElement>(`[data-apagar="${voltarPara.current}"]`)?.focus();
      voltarPara.current = null;
    }
  }, [aApagar]);
  const [orgao, setOrgao] = useState(lerOrgao);

  const recarregar = (): void => void listarCasos().then(setCasos);
  useEffect(recarregar, []);

  const criar = async (caso: CasoQualquer): Promise<void> => {
    caso.id = novoId();
    await gravarCaso(caso);
    abrir(caso.id);
  };

  const importar = async (arq: File): Promise<void> => {
    try {
      const { caso, avisos: conversao, versaoOrigem } = importarQualquer(await arq.text());
      const avisos = [...conversao, ...recalculoDoCaso(caso, versaoOrigem)];
      caso.id = novoId();
      await gravarCaso(caso);
      if (avisos.length) avisosDoArquivo.set(caso.id, avisos);
      abrir(caso.id);
    } catch (erro) {
      setMensagens([erro instanceof ErroDeImportacao ? erro.message : "Não foi possível ler o arquivo."]);
    }
  };

  return (
    <div className="inicio">
      <section className="abertura">
        <h1>Quanto custa reparar o dano?</h1>
        <p>
          A calculadora segue três notas técnicas do CAOMA, uma por tipo de dano. Ela faz as contas e mostra de onde vem cada número. As respostas vêm do parecer técnico e seguem os critérios técnicos de cada nota.
        </p>
        <h2 className="titulo-modulos">Começar um caso novo</h2>
        <ul className="modulos">
          {LISTA_MODULOS.map((m) => (
            <li key={m.id}>
              <button type="button" className="modulo-abrir" data-modulo={m.id} onClick={() => void criar(novoDoModulo(m.id))}>
                <span className="modulo-nota">{m.nota}</span>
                <span className="modulo-titulo">{m.titulo}</span>
                <span className="modulo-resumo">{m.resumo}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="acoes">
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
        <h2 id="titulo-casos" ref={tituloCasos} tabIndex={-1}>Casos neste aparelho</h2>
        <p className="ajuda">
          {NO_ARTEFATO
            ? "Os casos ficam guardados só neste navegador e podem se perder. Antes de sair, use ‘Salvar o caso em arquivo’. Nada é enviado a servidor."
            : "Os casos ficam guardados só neste aparelho. Nada é enviado pela internet. Para levar um caso a outro aparelho, use “Salvar o caso em arquivo”, no último passo."}
          {guardaSoNaMemoria() ? " Atenção: este navegador não permitiu guardar dados; os casos somem ao fechar a página. Salve o caso em arquivo antes de sair." : ""}
        </p>
        <p className="estado" role="status" aria-live="polite" data-estado="apagado">
          {apagado}
        </p>
        {casos === null ? (
          <p>Carregando.</p>
        ) : casos.length === 0 ? (
          <p className="vazio">Nenhum caso guardado. Comece um caso novo ou abra um dos exemplos da nota.</p>
        ) : (
          <ul className="lista-casos">
            {casos.map((r) => {
              const nome = nomeDoCaso(r);
              return (
                <li key={r.id}>
                  <button type="button" className="caso-abrir" onClick={() => abrir(r.id)}>
                    <span className="caso-nome">{nome}</span>
                    <span className="caso-detalhe">
                      {r.caso.identificacao.poligono.trim() ? `Polígono ${r.caso.identificacao.poligono}. ` : ""}
                      {MODULOS[(r.caso as { modulo?: ModuloId }).modulo ?? "desmatamento"].titulo} ({MODULOS[(r.caso as { modulo?: ModuloId }).modulo ?? "desmatamento"].nota}). Alterado em {dataBR(r.atualizadoEm.slice(0, 10))}.
                    </span>
                  </button>
                  {aApagar === r.id ? (
                    <span className="confirmar" role="group" aria-label={`Apagar ${nome} deste aparelho?`}>
                      Apagar deste aparelho?
                      <button
                        type="button"
                        className="botao perigo"
                        onClick={() => {
                          setAApagar(null);
                          void apagarCaso(r.id).then(() => {
                            recarregar();
                            setApagado(`Caso apagado: ${nome}.`);
                            tituloCasos.current?.focus();
                          });
                        }}
                      >
                        Apagar {nome}
                      </button>
                      <button ref={manter} type="button" className="botao discreto" onClick={() => { voltarPara.current = r.id; setAApagar(null); }}>
                        Manter
                      </button>
                    </span>
                  ) : (
                    <button type="button" className="botao discreto" data-apagar={r.id} onClick={() => { setApagado(""); setAApagar(r.id); }} aria-label={`Apagar ${nome}`}>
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
        <h2 id="titulo-exemplos">Exemplos das notas técnicas</h2>
        <p className="ajuda">Abrem uma cópia do exemplo, já preenchida, para ver como a conta funciona. Os valores são hipotéticos.</p>
        <ul className="lista-exemplos">
          {EXEMPLOS.map((e) => (
            <li key={e.rotulo}>
              <button type="button" className="caso-abrir" onClick={() => void criar(e.criar())}>
                <span className="caso-modulo">{MODULOS[e.modulo].titulo}</span>
                <span className="caso-nome">{e.rotulo}</span>
                <span className="caso-detalhe">{e.detalhe}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="titulo-orgao" className="orgao">
        <h2 id="titulo-orgao">Órgão de execução e endereço</h2>
        <label className="campo">
          <span className="rotulo">Nome do órgão, endereço e contato</span>
          <textarea
            data-campo="orgao"
            aria-describedby="ajuda-orgao"
            rows={3}
            value={orgao}
            placeholder={"Promotoria de Justiça de exemplo\nRua de exemplo, 100, Centro, Cidade/UF"}
            onChange={(e) => {
              setOrgao(e.target.value);
              gravarOrgao(e.target.value);
            }}
          />
        </label>
        <p className="ajuda" id="ajuda-orgao">Vai ao cabeçalho e ao rodapé da memória e da ficha. Uma linha por item, de preferência até três linhas. Sem preenchimento, o rodapé leva só o nome da calculadora e a versão. Fica guardado neste aparelho.</p>
      </section>

      <InstalarComoAplicativo />
    </div>
  );
}
