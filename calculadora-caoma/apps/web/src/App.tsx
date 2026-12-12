/** Casca do aplicativo: cabeçalho, módulos, navegação entre passos e gravação local. Só chama o núcleo. */
import {
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  aplicarPadroesDasNotas,
  carregarQuadroA5,
  calcularCaso,
  calcularExtrasDesmatamento,
  calcularIncendio,
  calcularMineracao,
  clonarCaso,
  importarQualquer,
  MODULOS,
  parametroDaTabela,
  precoMinimoDaTabela,
  VERSAO_ESQUEMA,
  VERSAO_ESQUEMA_INCENDIO,
  VERSAO_ESQUEMA_MINERACAO,
} from "@caoma/core";
import type { Aviso, Calculo, Caso, Parametro, CasoIncendio, CasoMineracao, CasoQualquer, ExtrasDesmatamento, ModuloId } from "@caoma/core";
import { TABELAS } from "@caoma/params";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { gravarCaso, lerCaso, prepararSalvamento } from "./armazenamento";
import { Inicio } from "./inicio";
import { PASSOS_INCENDIO } from "./incendio-ui";
import { Ligacao } from "./ligacao";
import { PASSOS_MINERACAO } from "./mineracao-ui";
import { Palavras } from "./palavras";
import { Sobre } from "./sobre";
import { assinarRota, avancar, irPara, lerRotaBruta, NO_ARTEFATO, podeAvancar, podeVoltar, voltar } from "./rota";
import { PASSO_MARCOS, PASSOS, type DefinicaoPasso } from "./passos";
import { Resultado } from "./resultado";

interface Passo<C, R> {
  id: string;
  curto: string;
  pergunta: string;
  explicacao: string;
  depois?: boolean;
  Tela: (p: { caso: C; calc: R; mudar: (f: (c: C) => void) => void; casoId: string }) => ReactNode;
}

interface Config<C, R> {
  modulo: ModuloId;
  passos: Passo<C, R>[];
  preparar: (c: C) => C;
  calcular: (c: C) => R;
  avisos: (r: R) => Aviso[];
  rotuloModo: (c: C) => string;
  /** Botão "Usar padrões das notas": preenche o que as notas tabelam, sem trocar valor digitado. */
  padroes: (c: C) => C;
}

/** Câmbio de referência divulgado com a calculadora, só onde o campo está vazio. */
function comCambio<C extends { clima: { cambio: Parametro } }>(c: C): C {
  if (c.clima.cambio.valor === null) {
    const ref = parametroDaTabela(TABELAS.preco, "cambio");
    if (ref) c.clima.cambio = ref;
  }
  return c;
}

interface CalcDesmatamento {
  calculo: Calculo;
  extras: ExtrasDesmatamento;
}

function deDesmatamento(d: DefinicaoPasso): Passo<Caso, CalcDesmatamento> {
  return { id: d.id, curto: d.curto, pergunta: d.pergunta, explicacao: d.explicacao, depois: d.id === "marcos", Tela: (p) => <d.Tela caso={p.caso} calculo={p.calc.calculo} extras={p.calc.extras} mudar={p.mudar} casoId={p.casoId} /> };
}

const PASSO_RESULTADO: DefinicaoPasso = {
  id: "resultado",
  curto: "Resultado",
  pergunta: "Resultado",
  explicacao: "Três formas de cumprir lado a lado, as duas moedas (hectares e reais), as parcelas e os documentos.",
  Tela: (p) => <Resultado {...p} />,
};

const CONFIG_DESMATAMENTO: Config<Caso, CalcDesmatamento> = {
  modulo: "desmatamento",
  passos: [...PASSOS, PASSO_RESULTADO, PASSO_MARCOS].map(deDesmatamento),
  preparar: (c) => (c.modo === "triagem" ? aplicarPadroesDasNotas(c, TABELAS) : carregarQuadroA5(c, TABELAS)),
  padroes: (c) => aplicarPadroesDasNotas(c, TABELAS),
  calcular: (c) => {
    const calculo = calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(TABELAS) });
    return { calculo, extras: calcularExtrasDesmatamento(c, calculo) };
  },
  avisos: (r) => [...r.calculo.problemas, ...r.extras.problemas],
  rotuloModo: (c) => (c.modo === "triagem" ? "Modo simples" : "Modo completo"),
};

const CONFIG_INCENDIO: Config<CasoIncendio, ReturnType<typeof calcularIncendio>> = {
  modulo: "incendio",
  passos: PASSOS_INCENDIO,
  preparar: (c) => aplicarReferenciasIncendio(c, TABELAS),
  padroes: (c) => comCambio(aplicarReferenciasIncendio(c, TABELAS)),
  calcular: calcularIncendio,
  avisos: (r) => r.problemas,
  rotuloModo: () => "Incêndio florestal",
};

const CONFIG_MINERACAO: Config<CasoMineracao, ReturnType<typeof calcularMineracao>> = {
  modulo: "mineracao",
  passos: PASSOS_MINERACAO,
  preparar: (c) => aplicarReferenciasMineracao(c, TABELAS),
  padroes: (c) => comCambio(aplicarReferenciasMineracao(c, TABELAS)),
  calcular: calcularMineracao,
  avisos: (r) => r.problemas,
  rotuloModo: () => "Mineração ilegal",
};

function situacao(avisos: Aviso[], passo: string): "falta" | "atencao" | "ok" {
  const doPasso = avisos.filter((p) => p.passo === passo);
  const erros = passo === "resultado" ? avisos.filter((p) => p.nivel === "erro") : doPasso.filter((p) => p.nivel === "erro");
  if (erros.length) return "falta";
  if (doPasso.some((p) => p.nivel === "aviso")) return "atencao";
  return "ok";
}

const TEXTO_SITUACAO = { falta: "falta preencher", atencao: "há avisos", ok: "sem pendências" } as const;

function TelaModulo<C extends CasoQualquer, R>({ config, inicial, casoId, passo }: { config: Config<C, R>; inicial: C; casoId: string; passo: string | null }): ReactNode {
  const [caso, setCaso] = useState<C>(() => config.preparar(inicial));
  const [gravado, setGravado] = useState("");
  const titulo = useRef<HTMLHeadingElement>(null);
  const passos = config.passos;
  const definicao = passos.find((p) => p.id === passo) ?? passos[0]!;

  useEffect(() => {
    const t = setTimeout(() => void gravarCaso(caso).then(() => setGravado("Alterações guardadas neste aparelho.")), 400);
    return () => clearTimeout(t);
  }, [caso]);

  useEffect(() => {
    titulo.current?.focus();
    document.querySelector('.passo-link[aria-current="step"]')?.scrollIntoView({ block: "nearest", inline: "center" });
    window.scrollTo(0, 0);
  }, [definicao.id]);

  const mudar = useCallback(
    (acao: (c: C) => void) => {
      setCaso((anterior) => {
        const novo = JSON.parse(JSON.stringify(anterior)) as C;
        acao(novo);
        return config.preparar(novo);
      });
    },
    [config],
  );

  const calc = useMemo(() => config.calcular(caso), [caso, config]);
  const avisos = config.avisos(calc);
  const principais = passos.filter((p) => !p.depois);
  const indice = passos.indexOf(definicao);
  const anterior = passos[indice - 1];
  const proximo = passos[indice + 1];
  const nome = caso.identificacao.procedimento.trim() || "Caso sem número de procedimento";

  return (
    <div className="caso" data-modulo={config.modulo}>
      <nav className="trilho" aria-label="Passos do cálculo">
        <div className="trilho-fixo">
          <p className="trilho-caso">
            {nome}
            <span>
              {MODULOS[config.modulo].nota}. {config.rotuloModo(caso)}
            </span>
          </p>
          <button
            type="button"
            className="botao secundario padroes"
            onClick={() => {
              setCaso((anterior) => config.preparar(config.padroes(JSON.parse(JSON.stringify(anterior)) as C)));
              setGravado("Padrões das notas aplicados onde o campo estava vazio. Valores digitados foram mantidos.");
            }}
          >
            Usar padrões das notas
          </button>
          <ol>
            {passos.map((p, i) => {
              const s = situacao(avisos, p.id);
              return (
                <li key={p.id} className={p.depois ? "depois" : undefined}>
                  <Ligacao casoId={casoId} passo={p.id} atual={p.id === definicao.id} className={`passo-link ${s}`}>
                    <span className="passo-numero" aria-hidden="true">
                      {p.depois ? "+" : i + 1}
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
        <p className="posicao">{definicao.depois ? "Depois do acordo" : `Passo ${principais.indexOf(definicao) + 1} de ${principais.length}`}</p>
        <h1 ref={titulo} tabIndex={-1}>
          {definicao.pergunta}
        </h1>
        <p className="explicacao">{definicao.explicacao}</p>
        <definicao.Tela caso={caso} calc={calc} mudar={mudar} casoId={casoId} />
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

function atual(c: CasoQualquer): boolean {
  if (c.modulo === "incendio") return c.schemaVersion === VERSAO_ESQUEMA_INCENDIO;
  if (c.modulo === "mineracao") return c.schemaVersion === VERSAO_ESQUEMA_MINERACAO;
  return c.modulo === "desmatamento" && c.schemaVersion === VERSAO_ESQUEMA;
}

function TelaCaso({ casoId, passo }: { casoId: string; passo: string | null }): ReactNode {
  const [caso, setCaso] = useState<CasoQualquer | null>(null);
  const [naoAchado, setNaoAchado] = useState(false);

  useEffect(() => {
    let vivo = true;
    setCaso(null);
    setNaoAchado(false);
    void lerCaso(casoId).then((r) => {
      if (!vivo) return;
      if (!r) return setNaoAchado(true);
      let lido = r.caso as CasoQualquer;
      if (!atual(lido)) {
        // Caso guardado por versão anterior: passa pela mesma conversão do arquivo importado.
        try {
          lido = importarQualquer(lido).caso;
          lido.id = casoId;
        } catch {
          return setNaoAchado(true);
        }
      }
      setCaso(lido);
    });
    return () => {
      vivo = false;
    };
  }, [casoId]);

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
  if (!caso) return <p className="conteudo">Abrindo o caso.</p>;
  if (caso.modulo === "incendio") return <TelaModulo key={casoId} config={CONFIG_INCENDIO} inicial={caso} casoId={casoId} passo={passo} />;
  if (caso.modulo === "mineracao") return <TelaModulo key={casoId} config={CONFIG_MINERACAO} inicial={caso} casoId={casoId} passo={passo} />;
  return <TelaModulo key={casoId} config={CONFIG_DESMATAMENTO} inicial={clonarCaso(caso)} casoId={casoId} passo={passo} />;
}

export function App(): ReactNode {
  const [rota, setRota] = useState(lerRotaBruta);
  const [semRede, setSemRede] = useState(!navigator.onLine);
  const [palavras, setPalavras] = useState(false);
  const [sobre, setSobre] = useState(false);

  useEffect(() => {
    prepararSalvamento();
    const rede = (): void => setSemRede(!navigator.onLine);
    const soltar = assinarRota(() => setRota(lerRotaBruta()));
    window.addEventListener("online", rede);
    window.addEventListener("offline", rede);
    return () => {
      soltar();
      window.removeEventListener("online", rede);
      window.removeEventListener("offline", rede);
    };
  }, []);

  useEffect(() => {
    document.title = rota.casoId ? "Caso | Calculadora CAOMA de Dano Ambiental" : "Calculadora CAOMA de Dano Ambiental";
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
          NT 026, 027 e 028/2026. {NO_ARTEFATO ? "Nada é enviado a servidor." : "Dados só neste aparelho."}
        </p>
        <nav className="topo-historico" aria-label="Histórico de telas">
          <button type="button" className="topo-link" onClick={voltar} disabled={!podeVoltar()} title={podeVoltar() ? "Volta à tela anterior" : "Não há tela anterior nesta visita"}>
            Voltar
          </button>
          <button type="button" className="topo-link" onClick={avancar} disabled={!podeAvancar()} title={podeAvancar() ? "Vai à tela seguinte do histórico" : "Não há tela seguinte no histórico"}>
            Avançar
          </button>
        </nav>
        <button type="button" className="topo-link discreto" onClick={() => setPalavras(true)}>
          Palavras usadas
        </button>
        <button type="button" className="topo-link discreto" onClick={() => setSobre(true)}>
          Sobre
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
          <Inicio abrir={(id) => irPara(id, "")} />
        </main>
      )}
      <footer className="rodape">
        <p>
          Calculadora CAOMA de Dano Ambiental, versão {__VERSAO_APLICATIVO__}. Segue as NT 026/2026 (desmatamento ilegal), NT 027/2026 (incêndio florestal) e NT 028/2026 (mineração ilegal). Apoio ao cálculo: o resultado depende da prova de cada número e da declaração da sua fonte, e não substitui o parecer técnico.
        </p>
      </footer>
      <Palavras aberto={palavras} fechar={() => setPalavras(false)} />
      <Sobre aberto={sobre} fechar={() => setSobre(false)} />
    </>
  );
}
