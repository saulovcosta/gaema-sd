/** Casca do aplicativo: cabeçalho, navegação entre passos e gravação local. Só chama o núcleo. */
import { aplicarTriagem, calcularCaso, clonarCaso, precoMinimoDaTabela, problemasDoPasso, VERSAO_NOTA } from "@caoma/core";
import type { Calculo, Caso, PassoId } from "@caoma/core";
import { TABELAS } from "@caoma/params";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { gravarCaso, lerCaso } from "./armazenamento";
import { Inicio } from "./inicio";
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
  const partes = window.location.hash.replace(/^#\/?/, "").split("/");
  if (partes[0] === "caso" && partes[1]) {
    const passo = TODOS.find((p) => p.id === partes[2])?.id ?? "onde";
    return { casoId: decodeURIComponent(partes[1]), passo };
  }
  return { casoId: null, passo: "onde" };
}

function irPara(casoId: string | null, passo: PassoId = "onde"): void {
  window.location.hash = casoId ? `#/caso/${encodeURIComponent(casoId)}/${passo}` : "#/";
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
      if (r) setCaso(r.caso.modo === "triagem" ? aplicarTriagem(r.caso, TABELAS) : r.caso);
      else setNaoAchado(true);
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
        <a className="botao" href="#/">
          Ver os casos deste aparelho
        </a>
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
                <a href={`#/caso/${encodeURIComponent(casoId)}/${p.id}`} aria-current={p.id === passo ? "step" : undefined} className={`passo-link ${s}`}>
                  <span className="passo-numero" aria-hidden="true">
                    {p.id === "marcos" ? "+" : i + 1}
                  </span>
                  <span className="passo-nome">{p.curto}</span>
                  <span className="so-leitor">, {TEXTO_SITUACAO[s]}</span>
                  <span className={`marca ${s}`} aria-hidden="true" />
                </a>
              </li>
            );
          })}
        </ol>
        </div>
      </nav>

      <main className="conteudo" id="conteudo">
        <p className="posicao">{definicao.id === "marcos" ? "Depois do acordo" : `Passo ${indice + 1} de ${TODOS.length - 1}`}</p>
        <h1 ref={titulo} tabIndex={-1}>
          {definicao.pergunta}
        </h1>
        <p className="explicacao">{definicao.explicacao}</p>
        <definicao.Tela caso={caso} calculo={calculo} mudar={mudar} />
        <div className="navegacao">
          {anterior ? (
            <a className="botao secundario" href={`#/caso/${encodeURIComponent(casoId)}/${anterior.id}`}>
              Voltar: {anterior.curto}
            </a>
          ) : (
            <span />
          )}
          {proximo ? (
            <a className="botao" href={`#/caso/${encodeURIComponent(casoId)}/${proximo.id}`}>
              Seguir: {proximo.curto}
            </a>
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

  useEffect(() => {
    const aoMudar = (): void => setRota(lerRota());
    const rede = (): void => setSemRede(!navigator.onLine);
    window.addEventListener("hashchange", aoMudar);
    window.addEventListener("online", rede);
    window.addEventListener("offline", rede);
    return () => {
      window.removeEventListener("hashchange", aoMudar);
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
      <header className="topo">
        <a className="marca-app" href="#/">
          <img src="favicon.svg" alt="" width="32" height="32" />
          <span>
            <span className="marca-nome">Calculadora CAOMA</span>
            <span className="marca-sub">de Dano Ambiental</span>
          </span>
        </a>
        <p className="topo-info">
          {semRede ? "Sem internet: tudo continua funcionando. " : ""}
          Nota Técnica v{VERSAO_NOTA}. Dados só neste aparelho.
        </p>
        {rota.casoId ? (
          <a className="topo-link" href="#/">
            Meus casos
          </a>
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
    </>
  );
}
