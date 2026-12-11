/** Casca do aplicativo: cabeçalho, navegação entre passos e gravação local. Só chama o núcleo. */
import { aplicarTriagem, calcularCaso, clonarCaso, importarCaso, precoMinimoDaTabela, problemasDoPasso, VERSAO_ESQUEMA, VERSAO_NOTA } from "@caoma/core";
import type { Calculo, Caso, PassoId } from "@caoma/core";
import { TABELAS } from "@caoma/params";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { gravarCaso, lerCaso, prepararSalvamento } from "./armazenamento";
import { Inicio } from "./inicio";
import { Ligacao } from "./ligacao";
import { Palavras } from "./palavras";
import { assinarRota, irPara, lerRotaBruta, NO_ARTEFATO } from "./rota";
import { PASSO_MARCOS, PASSOS, type DefinicaoPasso, type PropsPasso } from "./passos";
import { Resultado } from "./resultado";

const PASSO_RESULTADO: DefinicaoPasso = {
  id: "resultado",
  curto: "Resultado",
  pergunta: "Resultado",
  explicacao: "Três cenários lado a lado, com as obrigações de fazer, o que é pago em dinheiro e o esforço total.",
  Tela: (p: PropsPasso) => <Resultado {...p} />,
};

const TODOS: DefinicaoPasso[] = [...PASSOS, PASSO_RESULTADO, PASSO_MARCOS];

interface Rota {
  casoId: string | null;
  passo: PassoId;
}

function lerRota(): Rota {
  const bruta = lerRotaBruta();
  if (!bruta.casoId) return { casoId: null, passo: "onde" };
  return { casoId: bruta.casoId, passo: TODOS.find((p) => p.id === bruta.passo)?.id ?? "onde" };
}

function situacao(calculo: Calculo, passo: PassoId): "falta" | "atencao" | "ok" {
  const lista = passo === "resultado" ? calculo.problemas : problemasDoPasso(calculo, passo);
  if (lista.some((p) => p.nivel === "erro")) return "falta";
  if (problemasDoPasso(calculo, passo).some((p) => p.nivel === "aviso")) return "atencao";
  return "ok";
}

const TEXTO_SITUACAO = { falta: "falta preencher", atencao: "há avisos", ok: "sem pendências" } as const;

function TelaCaso({ casoId, passo }: { casoId: string; passo: PassoId }): ReactNode {
  const [caso, setCaso] = useState<Caso | null>(null);
  const [naoAchado, setNaoAchado] = useState(false);
  const [gravado, setGravado] = useState("");
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let vivo = true;
    setCaso(null);
    setNaoAchado(false);
    void lerCaso(casoId).then((r) => {
      if (!vivo) return;
      if (!r) {
        setNaoAchado(true);
        return;
      }
      // Caso guardado por versão anterior do aplicativo: passa pela mesma conversão do arquivo importado.
      let lido = r.caso;
      if (lido.schemaVersion !== VERSAO_ESQUEMA) {
        try {
          lido = importarCaso(lido).caso;
        } catch {
          setNaoAchado(true);
          return;
        }
      }
      setCaso(lido.modo === "triagem" ? aplicarTriagem(lido, TABELAS) : lido);
    });
    return () => {
      vivo = false;
    };
  }, [casoId]);

  // Grava no aparelho pouco depois de cada mudança.
  useEffect(() => {
    if (!caso) return;
    const t = setTimeout(() => {
      void gravarCaso(caso).then(() => setGravado("Alterações guardadas neste aparelho."));
    }, 400);
    return () => clearTimeout(t);
  }, [caso]);

  const aberto = caso !== null;
  useEffect(() => {
    if (!aberto) return;
    titulo.current?.focus();
    // No celular, o trilho rola de lado: traz o passo atual para a vista.
    document.querySelector('.passo-link[aria-current="step"]')?.scrollIntoView({ block: "nearest", inline: "center" });
    window.scrollTo(0, 0);
  }, [passo, aberto]);

  const mudar = useCallback((acao: (c: Caso) => void) => {
    setCaso((anterior) => {
      if (!anterior) return anterior;
      const novo = clonarCaso(anterior);
      acao(novo);
      return novo.modo === "triagem" ? aplicarTriagem(novo, TABELAS) : novo;
    });
  }, []);

  const calculo = useMemo(() => (caso ? calcularCaso(caso, { precoMinimoUSD: precoMinimoDaTabela(TABELAS) }) : null), [caso]);

  if (naoAchado) {
    return (
      <div className="conteudo">
        <h1>Caso não encontrado neste aparelho</h1>
        <p>Ele pode ter sido apagado ou aberto em outro aparelho.</p>
        <Ligacao className="botao" casoId={null}>
          Ver os casos deste aparelho
        </Ligacao>
      </div>
    );
  }
  if (!caso || !calculo) return <p className="conteudo">Abrindo o caso.</p>;

  const indice = TODOS.findIndex((p) => p.id === passo);
  const definicao = TODOS[indice] ?? TODOS[0]!;
  const anterior = TODOS[indice - 1];
  const proximo = TODOS[indice + 1];
  const nome = caso.identificacao.procedimento.trim() || "Caso sem número de procedimento";

  return (
    <div className="caso">
      <nav className="trilho" aria-label="Passos do cálculo">
        <div className="trilho-fixo">
        <p className="trilho-caso">
          {nome}
          <span>{caso.modo === "triagem" ? "Modo de triagem" : "Modo completo"}</span>
        </p>
        <ol>
          {TODOS.map((p, i) => {
            const s = situacao(calculo, p.id);
            return (
              <li key={p.id} className={p.id === "marcos" ? "depois" : undefined}>
                <Ligacao casoId={casoId} passo={p.id} atual={p.id === passo} className={`passo-link ${s}`}>
                  <span className="passo-numero" aria-hidden="true">
                    {p.id === "marcos" ? "+" : i + 1}
                  </span>
                  <span className="passo-nome">{p.curto}</span>
                  <span className="so-leitor">, {TEXTO_SITUACAO[s]}</span>
                  <span className={`marca ${s}`} aria-hidden="true" />
                </Ligacao>
              </li>
            );
          })}
        </ol>
        <p className="trilho-legenda">
          <span className="marca ok" aria-hidden="true" /> sem pendência
          <span className="marca atencao" aria-hidden="true" /> com aviso
          <span className="marca falta" aria-hidden="true" /> falta preencher
        </p>
        </div>
      </nav>

      <main className="conteudo" id="conteudo">
        <p className="posicao">{definicao.id === "marcos" ? "Depois do acordo" : `Passo ${indice + 1} de ${TODOS.length - 1}`}</p>
        <h1 ref={titulo} tabIndex={-1}>
          {definicao.pergunta}
        </h1>
        <p className="explicacao">{definicao.explicacao}</p>
        <definicao.Tela caso={caso} calculo={calculo} mudar={mudar} casoId={casoId} />
        <div className="navegacao">
          {anterior ? (
            <Ligacao className="botao secundario" casoId={casoId} passo={anterior.id}>
              Voltar: {anterior.curto}
            </Ligacao>
          ) : (
            <span />
          )}
          {proximo ? (
            <Ligacao className="botao" casoId={casoId} passo={proximo.id}>
              Seguir: {proximo.curto}
            </Ligacao>
          ) : null}
        </div>
        <p className="estado" role="status" aria-live="polite">
          {gravado}
        </p>
      </main>
    </div>
  );
}

export function App(): ReactNode {
  const [rota, setRota] = useState<Rota>(lerRota);
  const [semRede, setSemRede] = useState(!navigator.onLine);
  const [palavras, setPalavras] = useState(false);

  useEffect(() => {
    prepararSalvamento();
    const rede = (): void => setSemRede(!navigator.onLine);
    const soltar = assinarRota(() => setRota(lerRota()));
    window.addEventListener("online", rede);
    window.addEventListener("offline", rede);
    return () => {
      soltar();
      window.removeEventListener("online", rede);
      window.removeEventListener("offline", rede);
    };
  }, []);

  useEffect(() => {
    const passo = TODOS.find((p) => p.id === rota.passo);
    document.title = rota.casoId && passo ? `${passo.curto} | Calculadora CAOMA de Dano Ambiental` : "Calculadora CAOMA de Dano Ambiental";
  }, [rota]);

  return (
    <>
      <a className="pular" href="#conteudo">
        Ir para o conteúdo
      </a>
      <aside className="faixa-teste" aria-label="Aviso sobre esta versão">
        <p>Versão de teste, ainda não conferida pelo CAOMA. Não substitui o parecer técnico.</p>
      </aside>
      <header className="topo">
        <Ligacao className="marca-app" casoId={null}>
          <img src="favicon.svg" alt="" width="32" height="32" />
          <span>
            <span className="marca-nome">Calculadora CAOMA</span>
            <span className="marca-sub">de Dano Ambiental</span>
          </span>
        </Ligacao>
        <p className="topo-info">
          {semRede && !NO_ARTEFATO ? "Sem internet: tudo continua funcionando. " : ""}
          Nota Técnica v{VERSAO_NOTA}. {NO_ARTEFATO ? "Nada é enviado a servidor." : "Dados só neste aparelho."}
        </p>
        <button type="button" className="topo-link discreto" onClick={() => setPalavras(true)}>
          Palavras usadas
        </button>
        {rota.casoId ? (
          <Ligacao className="topo-link" casoId={null}>
            Meus casos
          </Ligacao>
        ) : null}
      </header>
      {rota.casoId ? (
        <TelaCaso casoId={rota.casoId} passo={rota.passo} />
      ) : (
        <main id="conteudo" className="conteudo larga">
          <Inicio abrir={(id) => irPara(id)} />
        </main>
      )}
      <footer className="rodape">
        <p>
          Calculadora CAOMA de Dano Ambiental, versão {__VERSAO_APLICATIVO__}. Segue a Nota Técnica CAOMA v{VERSAO_NOTA}. Apoio ao cálculo: o resultado depende da prova de cada número e da declaração da sua fonte, e não substitui o parecer técnico.
        </p>
      </footer>
      <Palavras aberto={palavras} fechar={() => setPalavras(false)} />
    </>
  );
}
