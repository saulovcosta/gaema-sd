/** Casca do aplicativo: cabeçalho, módulos, navegação entre passos e gravação local. Só chama o núcleo. */
import {
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  aplicarPadroesDasNotas,
  carregarQuadroA5,
  carregarAtualizacao,
  calcularCaso,
  calcularExtrasDesmatamento,
  calcularIncendio,
  calcularMineracao,
  clonarCaso,
  dadosReuniaoModulo,
  importarQualquer,
  AVISOS_DE_MUDANCA_DE_VALOR,
  MODULOS,
  precoMinimoDaTabela,
  VERSAO_ESQUEMA,
  VERSAO_ESQUEMA_INCENDIO,
  VERSAO_ESQUEMA_MINERACAO,
} from "@caoma/core";
import type { Aviso, Calculo, Caso, CasoIncendio, CasoMineracao, CasoQualquer, ExtrasDesmatamento, ModuloId } from "@caoma/core";
import { TABELAS } from "@caoma/params";
import { avisosDoArquivo, recalculoDoCaso } from "./recalculo";
import { tabelasDeHoje } from "./tabelas";
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { casosSoNaMemoria, gravarCaso, lerCaso, prepararSalvamento, nomeDoCaso } from "./armazenamento";
import { Inicio } from "./inicio";
import { ModuloDoCaso } from "./selos";
import { Ligacao } from "./ligacao";
import { META_INCENDIO, META_MINERACAO } from "./passos-modulos";
import { Palavras } from "./palavras";
import { Sobre } from "./sobre";
import { assinarRota, avancar, irPara, lerRotaBruta, NO_ARTEFATO, podeAvancar, podeVoltar, voltar } from "./rota";
import { PASSO_MARCOS, PASSOS, type DefinicaoPasso } from "./passos";
import { Resultado } from "./resultado";
import { Enquadrar, SeisDados } from "./expresso";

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
  /** Dano moral coletivo ainda a arbitrar: a "Proposta" mostra "com aviso" (versão 1.5.16). */
  aArbitrar: (c: C, r: R) => boolean;
  /** Botão "Usar padrões das notas": preenche o que as notas tabelam, sem trocar valor digitado. */
  padroes: (c: C) => C;
  /**
   * Rito expresso (versão 1.5.4, item C): três etapas visíveis quando o caso pode ser da faixa 1; os passos do cálculo
   * ficam em "Ver o cálculo e ajustar". `agrega` diz de que passos cada etapa herda a situação (pendência ou aviso).
   */
  expresso?: { ativo: (c: C, r: R) => boolean; passos: Passo<C, R>[]; agrega: Record<string, string[]> };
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

const PASSOS_EXPRESSO: Passo<Caso, CalcDesmatamento>[] = [
  {
    id: "enquadrar",
    curto: "Enquadrar",
    pergunta: "Qual a faixa do caso?",
    explicacao: "Informe as áreas por regime de proteção e responda às circunstâncias. Na faixa 1, o caso fecha em três etapas.",
    Tela: (p) => <Enquadrar caso={p.caso} calculo={p.calc.calculo} extras={p.calc.extras} mudar={p.mudar} casoId={p.casoId} />,
  },
  {
    id: "seis",
    curto: "Dados do caso",
    pergunta: "Os dados do caso conferem?",
    explicacao: "Na faixa 1, os seis dados: datas do evento e do isolamento, fitofisionomia, uso atual e município. O Valor da Terra Nua e o fator do Quadro A5 saem deles. Nas faixas 2 e 3, os passos do cálculo em blocos.",
    Tela: (p) => <SeisDados caso={p.caso} calculo={p.calc.calculo} extras={p.calc.extras} mudar={p.mudar} casoId={p.casoId} />,
  },
  {
    id: "proposta",
    curto: "Proposta",
    pergunta: "Proposta",
    explicacao: "O que fazer na área, quanto pagar e quando, o que fica garantido, e os documentos.",
    Tela: (p) => <Resultado caso={p.caso} calculo={p.calc.calculo} extras={p.calc.extras} mudar={p.mudar} casoId={p.casoId} />,
  },
];

const CONFIG_DESMATAMENTO: Config<Caso, CalcDesmatamento> = {
  modulo: "desmatamento",
  expresso: {
    // 1.5.7: as três etapas valem em todas as faixas; nas faixas 2 e 3, "Dados do caso" reúne os passos em blocos.
    ativo: () => true,
    passos: PASSOS_EXPRESSO,
    agrega: { enquadrar: ["rito"], seis: ["onde", "quando", "perda", "recuperar", "compensacao", "clima", "proveito", "conferencia"], proposta: ["resultado"] },
  },
  passos: [...PASSOS, PASSO_RESULTADO, PASSO_MARCOS].map(deDesmatamento),
  preparar: (c) => { const T = tabelasDeHoje(); return c.modo === "triagem" ? aplicarPadroesDasNotas(c, T) : carregarAtualizacao(carregarQuadroA5(c, T), c.marcos.t0, T.series, c.proveito.rendaPorHaAno.dataBase, undefined, c.proveito.dataRealizacao); },
  padroes: (c) => aplicarPadroesDasNotas(c, tabelasDeHoje()),
  calcular: (c) => {
    const calculo = calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(TABELAS) });
    return { calculo, extras: calcularExtrasDesmatamento(c, calculo) };
  },
  avisos: (r) => [...r.calculo.problemas, ...r.extras.problemas],
  aArbitrar: (_c, r) => dmcAArbitrar(r.extras.pacote.dmc.contas),
  rotuloModo: (c) => (c.modo === "triagem" ? "Modo simples" : "Modo completo"),
};

// 1.5.4, item G.2: as telas de incêndio e de mineração carregam só quando um caso desses módulos é aberto.
const TelaIncendio = lazy(() => import("./incendio-ui"));
const TelaMineracao = lazy(() => import("./mineracao-ui"));
const CARREGANDO = <p className="ajuda">Carregando o passo.</p>;
const PASSOS_INCENDIO: Passo<CasoIncendio, ReturnType<typeof calcularIncendio>>[] = META_INCENDIO.map((m) => ({
  ...m,
  Tela: (p) => (
    <Suspense fallback={CARREGANDO}>
      <TelaIncendio id={m.id} caso={p.caso} calc={p.calc} mudar={p.mudar} casoId={p.casoId} />
    </Suspense>
  ),
}));
const PASSOS_MINERACAO: Passo<CasoMineracao, ReturnType<typeof calcularMineracao>>[] = META_MINERACAO.map((m) => ({
  ...m,
  Tela: (p) => (
    <Suspense fallback={CARREGANDO}>
      <TelaMineracao id={m.id} caso={p.caso} calc={p.calc} mudar={p.mudar} casoId={p.casoId} />
    </Suspense>
  ),
}));

/** 1.5.7: as mesmas três etapas no incêndio e na mineração, com o cálculo detalhado em "Ver o cálculo e ajustar". */
function etapasDoModulo<C, R>(Tela: typeof TelaIncendio | typeof TelaMineracao, nota: string, dados: string): Passo<C, R>[] {
  const tela = (id: string) => (p: { caso: C; calc: R; mudar: (f: (c: C) => void) => void; casoId: string }) => (
    <Suspense fallback={CARREGANDO}>
      <Tela id={id} caso={p.caso as never} calc={p.calc as never} mudar={p.mudar as never} casoId={p.casoId} />
    </Suspense>
  );
  return [
    { id: "enquadrar", curto: "Enquadrar", pergunta: "Qual a faixa do caso?", explicacao: `Responda às circunstâncias da faixa (${nota}, seção 5). Na faixa 1, o caso fecha em três etapas.`, Tela: tela("enquadrar") },
    { id: "dados", curto: "Dados do caso", pergunta: "Os dados do caso conferem?", explicacao: dados, Tela: tela("dados") },
    { id: "proposta", curto: "Proposta", pergunta: "Proposta", explicacao: "O que fazer na área, quanto pagar e quando, o que fica pendente, e os documentos.", Tela: tela("proposta") },
  ];
}

const CONFIG_INCENDIO: Config<CasoIncendio, ReturnType<typeof calcularIncendio>> = {
  modulo: "incendio",
  expresso: {
    ativo: () => true,
    passos: etapasDoModulo(TelaIncendio, "NT 027/2026", "Na faixa 1, as seis entradas da seção 1 da nota, que vêm do parecer. Nas faixas 2 e 3, os passos do cálculo em blocos."),
    agrega: { enquadrar: ["rito", "nexo"], dados: ["evento", "estratos", "recuperar", "clima", "combate", "dano_moral"], proposta: ["resultado"] },
  },
  passos: PASSOS_INCENDIO,
  preparar: (c) => aplicarReferenciasIncendio(c, tabelasDeHoje()),
  padroes: (c) => aplicarReferenciasIncendio(c, tabelasDeHoje()),
  calcular: calcularIncendio,
  avisos: (r) => r.problemas,
  aArbitrar: (c, r) => dmcAArbitrar(dadosReuniaoModulo(c, r).dmc),
  rotuloModo: () => "Incêndio florestal e queimada ilegal",
};

const CONFIG_MINERACAO: Config<CasoMineracao, ReturnType<typeof calcularMineracao>> = {
  modulo: "mineracao",
  expresso: {
    ativo: () => true,
    passos: etapasDoModulo(TelaMineracao, "NT 028/2026", "Na faixa 1, as entradas da seção 1 da nota, que vêm do parecer. Nas faixas 2 e 3, os passos do cálculo em blocos."),
    agrega: { enquadrar: ["rito", "agua"], dados: ["lavra", "volumes", "perda", "recuperar", "agua", "clima", "proveito", "dano_moral"], proposta: ["resultado"] },
  },
  passos: PASSOS_MINERACAO,
  preparar: (c) => aplicarReferenciasMineracao(c, tabelasDeHoje()),
  padroes: (c) => aplicarReferenciasMineracao(c, tabelasDeHoje()),
  calcular: calcularMineracao,
  avisos: (r) => r.problemas,
  aArbitrar: (c, r) => dmcAArbitrar(dadosReuniaoModulo(c, r).dmc),
  rotuloModo: () => "Mineração ilegal",
};

function situacao(avisos: Aviso[], passo: string): "falta" | "atencao" | "ok" {
  const doPasso = avisos.filter((p) => p.passo === passo);
  const erros = passo === "resultado" ? avisos.filter((p) => p.nivel === "erro") : doPasso.filter((p) => p.nivel === "erro");
  if (erros.length) return "falta";
  if (doPasso.some((p) => p.nivel === "aviso")) return "atencao";
  return "ok";
}

/** Dano moral coletivo sem arbitramento: a mesma condição do aviso "Falta" da proposta. */
const dmcAArbitrar = (d: { origem: string }): boolean => d.origem === "referencia" || d.origem === "pendente";

const TEXTO_SITUACAO = { falta: "falta preencher", atencao: "há avisos", ok: "nenhum campo obrigatório em aberto" } as const;

/** Lista dos passos com a situação de cada um: no trilho da tela larga e no menu "Ver todos os passos" do celular. */
function ListaPassos({ passos, avisos, casoId, atual, situacao: sit, className }: { passos: { id: string; curto: string; depois?: boolean }[]; avisos: Aviso[]; casoId: string; atual: string; situacao: typeof situacao; className?: string }): ReactNode {
  return (
    <ol className={className}>
      {passos.map((p, i) => {
        const s = sit(avisos, p.id);
        return (
          <li key={p.id} className={p.depois ? "depois" : undefined}>
            <Ligacao casoId={casoId} passo={p.id} atual={p.id === atual} className={`passo-link ${s}`}>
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
  );
}

function TelaModulo<C extends CasoQualquer, R>({ config, inicial, casoId, passo }: { config: Config<C, R>; inicial: C; casoId: string; passo: string | null }): ReactNode {
  const [caso, setCaso] = useState<C>(() => config.preparar(inicial));
  const [gravado, setGravado] = useState("");
  // 1.5.13: a resposta do botão "Usar padrões das notas" aparece junto dele, e não no fim da página.
  const [padroesFeitos, setPadroesFeitos] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);
  const todos = config.passos;
  const calcInicial = useMemo(() => config.calcular(caso), [caso, config]);
  const expresso = config.expresso && config.expresso.ativo(caso, calcInicial) ? config.expresso : null;
  const passoExpresso = config.expresso?.passos.find((p) => p.id === passo) ?? null;
  // Sem passo na rota, vale a primeira etapa do rito expresso se o caso abriu nele (não muda com a resposta seguinte).
  const abriuNoExpresso = useRef<boolean | null>(null);
  if (abriuNoExpresso.current === null) abriuNoExpresso.current = expresso !== null;
  const definicao = passoExpresso ?? todos.find((p) => p.id === passo) ?? (abriuNoExpresso.current && config.expresso ? config.expresso.passos[0]! : todos[0]!);
  // Quem está numa etapa do rito expresso fica nela mesmo que uma resposta tire o caso da faixa 1: só o menu muda.
  const noExpresso = passoExpresso !== null || (expresso !== null && expresso.passos.includes(definicao));
  const passos = noExpresso && config.expresso ? config.expresso.passos : todos;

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

  const calc = calcInicial;
  const menu = (chave: string): ReactNode =>
    expresso ? (
      <>
        <ListaPassos passos={expresso.passos} avisos={avisos} casoId={casoId} atual={definicao.id} situacao={(av, id) => situacaoDe(av, id)} />
        <details className="ajustar" open={!noExpresso} key={`ajustar-${chave}-${noExpresso ? "e" : "d"}`}>
          <summary>Ver o cálculo e ajustar</summary>
          <ListaPassos passos={todos} avisos={avisos} casoId={casoId} atual={definicao.id} situacao={situacao} />
        </details>
      </>
    ) : (
      <ListaPassos passos={todos} avisos={avisos} casoId={casoId} atual={definicao.id} situacao={situacao} />
    );
  const avisos = config.avisos(calc);
  const agrega = config.expresso?.agrega ?? {};
  const aArbitrar = config.aArbitrar(caso, calc);
  const ordemSit = { falta: 2, atencao: 1, ok: 0 } as const;
  const situacaoDe = (av: Aviso[], id: string): "falta" | "atencao" | "ok" => {
    const ids = agrega[id];
    if (!ids) return situacao(av, id);
    if (id === "proposta" && aArbitrar && situacao(av, "resultado") === "ok") return "atencao";
    return ids.map((x) => situacao(av, x)).reduce((a, b) => (ordemSit[b] > ordemSit[a] ? b : a), "ok" as "falta" | "atencao" | "ok");
  };
  const principais = passos.filter((p) => !p.depois);
  const indice = passos.indexOf(definicao);
  const anterior = passos[indice - 1];
  const proximo = passos[indice + 1];
  const nome = nomeDoCaso({ caso, atualizadoEm: "" });

  return (
    <ModuloDoCaso.Provider value={config.modulo}>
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
              setPadroesFeitos(true);
            }}
          >
            Usar padrões das notas
          </button>
          <p className="padroes-feitos" role="status" aria-live="polite">
            {padroesFeitos ? "Padrões aplicados aos campos vazios. Valores digitados foram mantidos." : ""}
          </p>
          <div className="trilho-celular">
            <p className="trilho-progresso">
              <strong>{definicao.depois ? "Depois do acordo" : `Passo ${principais.indexOf(definicao) + 1} de ${principais.length}`}</strong>: {definicao.curto}
            </p>
            {definicao.depois ? null : (
              <progress className="trilho-barra" max={principais.length} value={principais.indexOf(definicao) + 1} aria-label={`Passo ${principais.indexOf(definicao) + 1} de ${principais.length}`} />
            )}
            <details className="trilho-menu" key={definicao.id}>
              <summary>Ver todos os passos</summary>
              {menu("")}
              <p className="trilho-legenda">
                <span><span className="marca ok" aria-hidden="true" /> nenhum campo obrigatório em aberto</span>
            <span><span className="marca atencao" aria-hidden="true" /> com aviso</span>
            <span><span className="marca falta" aria-hidden="true" /> falta preencher</span>
              </p>
            </details>
          </div>
          <div className="trilho-largo">{menu("largo")}</div>
          <p className="trilho-legenda trilho-largo">
            <span><span className="marca ok" aria-hidden="true" /> nenhum campo obrigatório em aberto</span>
            <span><span className="marca atencao" aria-hidden="true" /> com aviso</span>
            <span><span className="marca falta" aria-hidden="true" /> falta preencher</span>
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
              Voltar<span className="passo-nome">: {anterior.curto}</span>
            </Ligacao>
          ) : (
            <span />
          )}
          {definicao.id === "resultado" || definicao.id === "proposta" ? (
            <a className="botao" href="#titulo-documentos" onClick={(e) => {
              e.preventDefault();
              const alvo = document.getElementById("titulo-documentos");
              alvo?.scrollIntoView({ block: "start" });
              alvo?.closest("details")?.setAttribute("open", "");
            }}>
              Ir para os documentos
            </a>
          ) : proximo ? (
            <Ligacao className="botao" casoId={casoId} passo={proximo.id}>
              Avançar<span className="passo-nome">: {proximo.curto}</span>
            </Ligacao>
          ) : null}
        </div>
        <p className="estado" role="status" aria-live="polite">
          {gravado}
        </p>
      </main>
    </div>
    </ModuloDoCaso.Provider>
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
  const [recalculo, setRecalculo] = useState<string[]>([]);

  useEffect(() => {
    let vivo = true;
    setRecalculo(avisosDoArquivo.get(casoId) ?? []);
    setCaso(null);
    setNaoAchado(false);
    void lerCaso(casoId).then((r) => {
      if (!vivo) return;
      if (!r) return setNaoAchado(true);
      let lido = r.caso as CasoQualquer;
      if (!atual(lido)) {
        // Caso guardado por versão anterior: passa pela mesma conversão do arquivo importado.
        try {
          const r = importarQualquer(lido);
          lido = r.caso;
          lido.id = casoId;
          setRecalculo([...r.avisos.filter((x) => AVISOS_DE_MUDANCA_DE_VALOR.includes(x)), ...recalculoDoCaso(lido, r.versaoOrigem)]);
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
  return (
    <>
      {recalculo.length ? (
        <section className="nota-lateral recalculo" role="status" data-aviso="recalculo">
          {recalculo.map((x) => (
            <p key={x}>{x}</p>
          ))}
          <button type="button" className="botao secundario" onClick={() => {
              avisosDoArquivo.delete(casoId);
              setRecalculo([]);
            }}
          >
            Entendi
          </button>
        </section>
      ) : null}
      {caso.modulo === "incendio" ? (
        <TelaModulo key={casoId} config={CONFIG_INCENDIO} inicial={caso} casoId={casoId} passo={passo} />
      ) : caso.modulo === "mineracao" ? (
        <TelaModulo key={casoId} config={CONFIG_MINERACAO} inicial={caso} casoId={casoId} passo={passo} />
      ) : (
        <TelaModulo key={casoId} config={CONFIG_DESMATAMENTO} inicial={clonarCaso(caso)} casoId={casoId} passo={passo} />
      )}
    </>
  );
}

export function App(): ReactNode {
  const [rota, setRota] = useState(lerRotaBruta);
  const [semRede, setSemRede] = useState(!navigator.onLine);
  const [palavras, setPalavras] = useState(false);
  const [sobre, setSobre] = useState(false);
  const [moduloSobre, setModuloSobre] = useState<ModuloId | null>(null);

  // Menus recolhidos (Mais, no topo; Ver todos os passos): fecham ao tocar fora ou com Esc.
  useEffect(() => {
    const fechar = (alvo: EventTarget | null): void => {
      for (const d of document.querySelectorAll<HTMLDetailsElement>("details.menu-topo[open], details.trilho-menu[open]")) {
        if (!(alvo instanceof Node) || !d.contains(alvo)) d.removeAttribute("open");
      }
    };
    const clique = (e: PointerEvent): void => fechar(e.target);
    const tecla = (e: KeyboardEvent): void => {
      if (e.key !== "Escape") return;
      const aberto = document.querySelector<HTMLDetailsElement>("details.menu-topo[open], details.trilho-menu[open]");
      if (!aberto) return;
      aberto.removeAttribute("open");
      aberto.querySelector("summary")?.focus();
    };
    document.addEventListener("pointerdown", clique);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", clique);
      document.removeEventListener("keydown", tecla);
    };
  }, []);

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

  // 1.5.16: sem guarda no navegador, fechar a página perde os casos, e o navegador pede confirmação.
  useEffect(() => {
    const aoFechar = (e: BeforeUnloadEvent): void => {
      if (casosSoNaMemoria()) e.preventDefault();
    };
    window.addEventListener("beforeunload", aoFechar);
    return () => window.removeEventListener("beforeunload", aoFechar);
  }, []);

  useEffect(() => {
    document.title = rota.casoId ? "Caso | Calculadora CAOMA de Dano Ambiental" : "Calculadora CAOMA de Dano Ambiental";
  }, [rota]);

  return (
    <>
      <a className="pular" href="#conteudo">
        Ir para o conteúdo
      </a>
      <aside className="faixa-teste" aria-label="Aviso sobre os números">
        <p>Os números dependem dos dados do caso e não substituem o parecer técnico.</p>
      </aside>
      <header className="topo">
        <Ligacao className="marca-app" casoId={null}>
          <img src="favicon.svg" alt="" width="32" height="32" />
          <span>
            <span className="marca-nome">Calculadora CAOMA</span>
            <span className="marca-sub">de Dano Ambiental</span>
          </span>
        </Ligacao>
        <p className={semRede && !NO_ARTEFATO ? "topo-info sem-rede" : "topo-info"}>
          {semRede && !NO_ARTEFATO ? "Sem internet: tudo continua funcionando. " : ""}
          NT 026, 027 e 028/2026. {NO_ARTEFATO ? "Nada é enviado a servidor." : "Dados só neste aparelho."}
        </p>
        <nav className="topo-historico" aria-label="Histórico de telas">
          <button type="button" className="topo-link" onClick={voltar} disabled={!podeVoltar()} title={podeVoltar() ? undefined : "Não há tela anterior nesta visita"}>
            Tela anterior
          </button>
          <button type="button" className="topo-link" onClick={avancar} disabled={!podeAvancar()} title={podeAvancar() ? undefined : "Não há tela seguinte no histórico"}>
            Tela seguinte
          </button>
        </nav>
        <button type="button" className="topo-link discreto topo-largo" onClick={() => setPalavras(true)}>
          Palavras usadas
        </button>
        <button type="button" className="topo-link discreto topo-largo" onClick={() => setSobre(true)}>
          Sobre
        </button>
        <details className="menu-topo">
          <summary className="topo-link discreto">Mais</summary>
          <div className="menu-topo-itens">
            <button type="button" className="topo-link" onClick={(e) => { e.currentTarget.closest("details")?.removeAttribute("open"); setPalavras(true); }}>
              Palavras usadas
            </button>
            <button type="button" className="topo-link" onClick={(e) => { e.currentTarget.closest("details")?.removeAttribute("open"); setModuloSobre((document.querySelector<HTMLElement>(".caso")?.dataset.modulo as ModuloId | undefined) ?? null); setSobre(true); }}>
              Sobre
            </button>
          </div>
        </details>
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
          Calculadora CAOMA de Dano Ambiental, versão {__VERSAO_APLICATIVO__}. Segue as NT 026/2026 (desmatamento ilegal), NT 027/2026 (incêndio florestal e queimada ilegal) e NT 028/2026 (mineração ilegal). Apoio ao cálculo: o resultado depende da prova de cada número e da declaração da sua fonte, e não substitui o parecer técnico.
        </p>
      </footer>
      <Palavras aberto={palavras} fechar={() => setPalavras(false)} />
      <Sobre aberto={sobre} fechar={() => setSobre(false)} modulo={moduloSobre} />
    </>
  );
}
