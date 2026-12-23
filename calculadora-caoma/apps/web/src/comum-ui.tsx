/**
 * Peças de tela comuns aos três módulos: resposta em três estados, faixa do rito, atribuição,
 * parcelas, bloco escuro das formas de cumprir, documentos e conflitos. Só desenham o que o núcleo devolve.
 */
import { AJUDA_PROTECAO } from "./ajudas";
import { AVISO_CONFIRMAR_USO_SUSTENTAVEL, gravarUnidadeConservacao, lerUnidadeConservacao, OPCOES_UNIDADE_CONSERVACAO, dmcNaAcao, FRASE_CORRECAO_DMC, ENDERECOS_FONTES, FONTES_ORCAMENTO, ORCAMENTO_DESMATAMENTO, rotuloFonteOrcamento, avaliarAfastamento, avaliarReducao, CRITERIOS_REDUCAO, HIPOTESES_AFASTAMENTO, dataBR, mesBaseEfetivo, mesCurtoBR, pendenciaPtax, pendenciaSeries, num, numCurto, NOME_TECNICA_CUSTO, temRestauracaoAtiva, NOME_TECNICA_ATIVA, deducaoVazia, TIPOS_DEDUCAO, infoDeducao, haAno, hectares, reais, reaisCentavos, ROTULO_PORTARIA_118, trechosComLigacao, VARIACAO_TESTE_PADRAO, NOME_ESTADO, NOME_FAIXA, rotuloParcela, valorFormatado } from "@caoma/core";
import type { RespostaUc, ContextoOrcamento, BloqueioDasPecas, DmcNasContas, OrcamentoFonte, AfastamentoDmc, ReducaoMotivada, ProjetoAprovado, AtualizacaoClima, Modo, NumerosAtualizacao, Parametro, ParteTecnica, TecnicaCusto, TipoDeducao, RestauracaoAtiva, ResultadoRestauracao, TecnicaAtiva, CorrecaoIpca, DeducaoOutraEsfera, EfeitoSensibilidade, QuadroSensibilidade, CircunstanciaDanoMoral, CompensacaoModulo, TecnicaRef, Aviso, Bloco, Circunstancia, Documento, ModuloId, Numero, Parcela, Resposta, ResultadoAtribuicao, ResultadoRito } from "@caoma/core";
import { useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { EtapaContexto, FonteComumContexto } from "./fonte-comum";
import { TABELAS } from "@caoma/params";
import { tabelasDeHoje } from "./tabelas";
import { baixarArquivo } from "./armazenamento";
import { alineaDoItem } from "./exportar/tabela";
import { CampoData, CampoMes, CampoNumero, CampoParametro, CampoTexto, Escolha, Grupo, Marcar, Selecao, useOpcoesNativas } from "./campos";
import { Ligacao } from "./ligacao";
import { Selo } from "./selos";
import { Proveniencia } from "./numeros";

const NIVEL: Record<Aviso["nivel"], string> = { erro: "Falta", aviso: "Atenção", info: "Lembrete" };

/** Lista de pendências e avisos de qualquer módulo, com o caminho até o passo. */
export function ListaAvisos(p: { avisos: Aviso[]; titulo?: string; casoId?: string; nomes?: Record<string, string> }): ReactNode {
  if (p.avisos.length === 0) return null;
  const ordem = { erro: 0, aviso: 1, info: 2 } as const;
  const lista = [...p.avisos].sort((a, b) => ordem[a.nivel] - ordem[b.nivel]);
  return (
    <section className="problemas" aria-label={p.titulo ?? "Pendências e avisos deste passo"}>
      <h2>{p.titulo ?? "Pendências e avisos deste passo"}</h2>
      <ul>
        {lista.map((x) => (
          <li key={`${x.codigo}-${x.mensagem}`} className={`problema ${x.nivel}`}>
            <span className="etiqueta">{NIVEL[x.nivel]}</span>
            <span>
              {x.mensagem}
              {x.secao ? <span className="secao"> ({x.secao})</span> : null}
              {p.casoId && p.nomes && x.passo !== "resultado" && p.nomes[x.passo] ? (
                <>
                  {" "}
                  <Ligacao casoId={p.casoId} passo={x.passo} className="ir-ao-passo">
                    Ir ao passo “{p.nomes[x.passo]}”
                  </Ligacao>
                </>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const OPCOES: { valor: Resposta; rotulo: string }[] = [
  { valor: "sim", rotulo: "Sim" },
  { valor: "nao", rotulo: "Não" },
  { valor: "nao_apurado", rotulo: "Não apurado" },
];

/** Circunstância em três estados, com o campo de evidência. "Não apurado" nunca vale "não". */
export function CampoResposta(p: { rotulo: string; valor: Circunstancia; onChange: (c: Circunstancia) => void; ajuda?: string; campo?: string }): ReactNode {
  const nome = useId();
  // 1.5.8: sem fonte própria, a resposta sim ou não recebe a fonte comum da etapa; não apurado dispensa fonte.
  const comum = useContext(FonteComumContexto);
  // 1.5.9: quando a fonte comum muda, a resposta sim ou não sem fonte, ou ainda com a fonte comum anterior, passa a
  // trazer a nova. A evidência própria digitada nunca é apagada.
  const anterior = useRef(comum);
  useEffect(() => {
    const antes = anterior.current;
    anterior.current = comum;
    if (!comum || !p.valor.resposta || p.valor.resposta === "nao_apurado") return;
    const e = (p.valor.evidencia || "").trim();
    if ((e === "" || e === antes) && e !== comum) p.onChange({ ...p.valor, evidencia: comum });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comum, p.valor.resposta]);
  const ref = useOpcoesNativas<Resposta>(p.valor.resposta, (r) => p.onChange({ ...p.valor, resposta: r, evidencia: r !== "nao_apurado" && !p.valor.evidencia.trim() && comum ? comum : p.valor.evidencia }));
  const propria = p.valor.evidencia.trim() !== "" && p.valor.evidencia !== comum;
  return (
    <fieldset className="resposta">
      <legend>
        {p.rotulo}
        <Selo campo={p.campo} />
      </legend>
      {p.ajuda ? <p className="ajuda">{p.ajuda}</p> : null}
      <div className="resposta-linha">
        <div className="opcoes-linha" ref={ref}>
          {OPCOES.map((o) => (
            <label key={o.valor} className={p.valor.resposta === o.valor ? "opcao-curta marcada" : "opcao-curta"}>
              <input type="radio" name={nome} value={o.valor} checked={p.valor.resposta === o.valor} onChange={() => undefined} />
              <span>{o.rotulo}</span>
            </label>
          ))}
        </div>
        <details className="fonte-propria">
          <summary>
            {propria ? (
              <span className="fonte-resumo">
                Fonte: <span className="fonte-texto">{p.valor.evidencia}</span>
              </span>
            ) : p.valor.evidencia && p.valor.evidencia === comum ? (
              "Fonte comum da etapa (trocar por fonte própria)"
            ) : (
              "Informar fonte própria"
            )}
          </summary>
          <label className="evidencia">
            <span>Evidência</span>
            <input type="text" value={p.valor.evidencia} placeholder="Imagem, vistoria, documento, parecer" onChange={(e) => p.onChange({ ...p.valor, evidencia: e.target.value })} />
          </label>
        </details>
      </div>
    </fieldset>
  );
}

/**
 * Pergunta única da unidade de conservação, com três respostas (versão 1.5.18; NT 026/2026, seção 5.1; NT 027/2026,
 * seção 5). Grava as duas circunstâncias do rito, com a mesma evidência.
 */
export function CampoUnidadeConservacao(p: { rotulo: string; integral: Circunstancia; sustentavel: Circunstancia; onChange: (x: { integral: Circunstancia; sustentavel: Circunstancia }) => void; campo?: string }): ReactNode {
  const nome = useId();
  const comum = useContext(FonteComumContexto);
  const valor = lerUnidadeConservacao(p.integral, p.sustentavel);
  const evidencia = p.integral.evidencia || p.sustentavel.evidencia || "";
  // A fonte comum vale aqui como nas demais circunstâncias: preenche a resposta sem fonte ou com a fonte comum anterior.
  const anterior = useRef(comum);
  useEffect(() => {
    const antes = anterior.current;
    anterior.current = comum;
    if (!comum || valor === "nao_apurado") return;
    const e = evidencia.trim();
    if ((e === "" || e === antes) && e !== comum) p.onChange(gravarUnidadeConservacao(valor, comum));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comum, valor]);
  const ref = useOpcoesNativas<RespostaUc>(valor, (r) => p.onChange(gravarUnidadeConservacao(r, r !== "nao_apurado" && !evidencia.trim() && comum ? comum : evidencia)));
  const propria = evidencia.trim() !== "" && evidencia !== comum;
  const confirmar = p.integral.resposta === "nao" && p.sustentavel.resposta === "nao_apurado";
  return (
    <fieldset className="resposta" data-campo="unidade-conservacao">
      <legend>
        {p.rotulo}
        <Selo campo={p.campo} />
      </legend>
      {confirmar ? (
        <p className="ajuda" data-aviso="confirmar-uso-sustentavel">
          {AVISO_CONFIRMAR_USO_SUSTENTAVEL}
        </p>
      ) : null}
      <div className="resposta-linha">
        <div className="opcoes-linha" ref={ref}>
          {OPCOES_UNIDADE_CONSERVACAO.map((o) => (
            <label key={o.valor} className={valor === o.valor ? "opcao-curta marcada" : "opcao-curta"}>
              <input type="radio" name={nome} value={o.valor} checked={valor === o.valor} onChange={() => undefined} />
              <span>{o.rotulo}</span>
            </label>
          ))}
        </div>
        <details className="fonte-propria">
          <summary>
            {propria ? (
              <span className="fonte-resumo">
                Fonte: <span className="fonte-texto">{evidencia}</span>
              </span>
            ) : evidencia && evidencia === comum ? (
              "Fonte comum da etapa (trocar por fonte própria)"
            ) : (
              "Informar fonte própria"
            )}
          </summary>
          <label className="evidencia">
            <span>Evidência</span>
            <input type="text" value={evidencia} placeholder="Imagem, vistoria, documento, parecer" onChange={(e) => p.onChange({ integral: { ...p.integral, evidencia: e.target.value }, sustentavel: { ...p.sustentavel, evidencia: e.target.value } })} />
          </label>
        </details>
      </div>
    </fieldset>
  );
}

export function BlocoRito({ rito }: { rito: ResultadoRito }): ReactNode {
  const naEtapa = useContext(EtapaContexto) !== null;
  return (
    <section className="rito" aria-labelledby="titulo-rito" data-faixa={rito.faixa}>
      <h2 id="titulo-rito">Rito técnico (faixa)</h2>
      <p className="faixa-valor">
        <strong>{NOME_FAIXA[rito.faixa]}</strong>
        {rito.definitiva ? null : <span className="provisoria">, sujeita a revisão: há dado não apurado que pode mudá-la</span>}
      </p>
      <p className="ajuda">
        A faixa indica a profundidade do diagnóstico e não altera a medida do dano. Regra aplicada: {rito.regra} Fonte: {rito.fonte}.
      </p>
      {rito.motivos.length ? (
        <ul className="lista-curta">
          {rito.motivos.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      ) : null}
      {rito.pendencias.length && !naEtapa ? (
        <>
          <h3>Dados pendentes e diligências</h3>
          <ul className="lista-curta">
            {rito.pendencias.map((x) => (
              <li key={x.id}>
                {x.pergunta} Pode levar à faixa {x.podeLevarA}. Diligência: {x.diligencia}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}

export function BlocoAtribuicao({ atribuicao }: { atribuicao: ResultadoAtribuicao }): ReactNode {
  return (
    <section className="atribuicao" aria-labelledby="titulo-atribuicao">
      <h2 id="titulo-atribuicao">Atribuição sugerida</h2>
      <p className="ajuda">Separada da faixa: cada sugestão traz a regra aplicada e a fonte ({atribuicao.fonte}).</p>
      <ul className="sugestoes">
        {atribuicao.sugestoes.map((s) => (
          <li key={s.nome} data-orgao={s.orgao} className={s.situacao}>
            <span className="orgao">{s.nome}</span>
            <span className="situacao">{s.situacao === "sugerida" ? "sugerida" : "depende de dado pendente"}</span>
            <span className="regra">
              {s.regra}. Fonte: {s.fonte}.{s.diligencias.length ? ` Diligência: ${s.diligencias.join(" ")}` : ""}
            </span>
          </li>
        ))}
      </ul>
      <details className="observacoes">
        <summary>Observações sobre a atribuição</summary>
        <ul className="lista-curta">
          {atribuicao.observacoes.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ul>
      </details>
    </section>
  );
}

const FORMA: Record<Parcela["natureza"], string> = { fazer: "em espécie (obrigação de fazer)", dinheiro: "em dinheiro", registro: "em separado, com avaliação própria" };

export function ListaParcelas({ parcelas, titulo }: { parcelas: Parcela[]; titulo?: string }): ReactNode {
  return (
    <section className="parcelas" aria-labelledby="titulo-parcelas">
      <h2 id="titulo-parcelas">{titulo ?? "Parcelas"}</h2>
      <p className="ajuda">Nenhuma parcela sai da memória: só muda a forma de cumprir. Parcela sem prova não vale R$ 0; fica com o estado dela.</p>
      <div className="rolagem" tabIndex={0} role="group" aria-label="Parcelas e estados">
        <table>
          <caption>Parcelas, estado e forma de cumprimento</caption>
          <thead>
            <tr>
              <th scope="col">Parcela</th>
              <th scope="col">Estado</th>
              <th scope="col">Valor</th>
              <th scope="col">Forma</th>
              <th scope="col">O que falta</th>
            </tr>
          </thead>
          <tbody>
            {parcelas.map((x) => (
              <tr key={x.id} data-parcela={x.id} data-estado={x.estado}>
                <th scope="row">{x.nome}</th>
                <td>
                  <span className={`estado-parcela ${x.estado}`}>{NOME_ESTADO[x.estado]}</span>
                </td>
                <td>{rotuloParcela(x)}</td>
                <td>{FORMA[x.natureza]}</td>
                <td>{x.diligencia || "nada"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export interface ColunaCenario {
  id: string;
  titulo: string;
  descricao: string;
  linhas: { rotulo: string; numero: Numero | null; classe?: "total" | "soma"; campo?: string; menor?: string; vazio?: string }[];
  notas: string[];
  origem: { numero: Numero; nome: string }[];
}

/** Bloco escuro com três colunas lado a lado. */
export function BlocoCenarios(p: { titulo: string; explica: string; aviso: string; colunas: ColunaCenario[]; parcial?: boolean }): ReactNode {
  return (
    <section className="cenarios" aria-labelledby="titulo-cenarios">
      <h2 id="titulo-cenarios">{p.titulo}</h2>
      <p className="cenarios-explica">{p.explica}</p>
      <p className="aviso-subtotal" data-aviso="subtotal">
        {p.aviso}
      </p>
      {p.parcial ? <p className="cenarios-explica parcial">Memória parcial: há parcela pendente de prova ou de perícia fora destes valores.</p> : null}
      <div className="cenarios-grade">
        {p.colunas.map((c) => (
          <section className="cenario" key={c.id} aria-labelledby={`cen-${c.id}`} data-cenario={c.id}>
            <h3 id={`cen-${c.id}`}>{c.titulo}</h3>
            <p className="cenario-descricao">{c.descricao}</p>
            <dl>
              {c.linhas.map((l) => (
                <div key={l.rotulo} className={l.classe ? `par ${l.classe}` : "par"}>
                  <dt>{l.rotulo}</dt>
                  <dd data-campo={l.campo}>
                    {l.numero ? valorFormatado(l.numero) : (l.vazio ?? "não calculado")}
                    {l.menor ? <span className="menor">{l.menor}</span> : null}
                  </dd>
                </div>
              ))}
            </dl>
            <ul className="notas">
              {c.notas.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
            <div className="cenario-origem">
              {c.origem.map((o) => (
                <Proveniencia key={o.nome} numero={o.numero} nome={o.nome} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}

export function VerBloco({ bloco }: { bloco: Bloco }): ReactNode {
  switch (bloco.tipo) {
    case "titulo":
      return <h4 className={`doc-t${bloco.nivel}`}>{bloco.texto}</h4>;
    case "paragrafo":
      return <p className={bloco.destaque ? "doc-destaque" : undefined}>{trechosComLigacao(bloco.texto, bloco.ligacoes).map((x, n) => (x.url ? <a key={n} href={x.url} target="_blank" rel="noreferrer">{x.texto}</a> : x.texto))}</p>;
    case "lista":
      return (
        <ol className="doc-lista">
          {bloco.itens.map((i, n) => {
            const a = alineaDoItem(i, n);
            return (
              <li key={n}>
                <span className="doc-alinea">{a.letra}</span> {a.texto}
              </li>
            );
          })}
        </ol>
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
                  {l.map((c, k) => (k === 0 && c.trim() ? <th scope="row" key={k}>{c}</th> : <td key={k}>{c}</td>))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

export interface ItemDocumento {
  id: string;
  rotulo: string;
  sufixo: string;
  doc: Documento;
  /** Formatos de download (versão 1.5.4). Vazio = PDF e Word. */
  formatos?: ("pdf" | "docx")[];
  /** Entrada ausente ou incoerente (versão 1.5.11): a peça fica indisponível até a correção. */
  bloqueio?: BloqueioDasPecas | null;
}

/** Mensagem no lugar da peça ou dos valores, com o caminho até cada correção (versão 1.5.11). */
/** No lugar dos valores da memória e da ficha na tela, enquanto há erro de entrada (versão 1.5.16). */
export const TEXTO_A_APURAR = "Cálculo incompleto: as parcelas, os totais e as formas de cumprir ficam a apurar até a correção das pendências indicadas nesta tela.";

export function PecaBloqueada(p: { bloqueio: BloqueioDasPecas; casoId?: string | undefined; nomes?: Record<string, string> | undefined; id?: string; pecas?: string }): ReactNode {
  return (
    <div className="peca-bloqueada" data-bloqueio="entrada" id={p.id} role="note">
      <p>
        {p.pecas ? <strong>{p.pecas}. </strong> : null}
        {p.bloqueio.pendencias.length === 1 ? p.bloqueio.mensagem : "Disponível depois de corrigir:"}
      </p>
      <ul>
        {p.bloqueio.pendencias.map((x) => {
          const nome = p.nomes?.[x.passo];
          const caminho = p.casoId && nome && x.passo !== "resultado" ? (
            <Ligacao casoId={p.casoId} passo={x.passo} className="ir-ao-passo">
              Ir ao passo “{nome}”
            </Ligacao>
          ) : null;
          if (p.bloqueio.pendencias.length === 1) return caminho ? <li key={x.codigo}>{caminho}</li> : null;
          return (
            <li key={`${x.codigo}-${x.mensagem}`}>
              {x.mensagem} {caminho}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Linha da ação civil pública na tela (versão 1.5.4, item B.2): informativa, fora da memória do compromisso. */
export function BlocoDmcNaAcao(p: { dmc: DmcNasContas; juros: Parametro | null; evento: string | null; secao: string }): ReactNode {
  const a = dmcNaAcao(p.dmc, p.juros, p.evento, p.secao);
  return (
    <section className="razao" aria-label="Dano moral coletivo na ação civil pública" data-campo="dmc-acao-ficha">
      <h2>Se não houver acordo: dano moral coletivo na ação civil pública</h2>
      {a ? (
        <>
          <p>
            {a.acao.rotulo}: <strong>{reais(a.acao.valor)}</strong>. No compromisso: {reais(a.valor.valor)}, corrigido desde o arbitramento. Diferença: {reais(a.diferenca.valor)}.
          </p>
          <ol className="passos-conta">
            {a.passos.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
          <p className="ajuda">{FRASE_CORRECAO_DMC} Linha informativa, fora da memória do compromisso.</p>
        </>
      ) : (
        <p className="ajuda">Aparece quando houver o valor do dano moral coletivo, a data do evento e os juros das séries.</p>
      )}
    </section>
  );
}

/** Abas de documentos, download em PDF e DOCX e arquivo do caso. */
export function Documentos(p: { itens: ItemDocumento[]; nomeArquivo: (sufixo: string, ext: string) => string; textoDoCaso: () => string; titulo?: string; idTitulo?: string; casoId?: string | undefined; nomes?: Record<string, string> }): ReactNode {
  const idTitulo = p.idTitulo ?? "titulo-documentos";
  // 1.5.7: com duas seções de documentos na mesma tela, as abas e o painel levam o prefixo da seção.
  const pre = p.idTitulo ? `${p.idTitulo}-` : "";
  const [aberto, setAberto] = useState(p.itens[0]?.id ?? "memoria");
  const [estado, setEstado] = useState("");
  const [texto, setTexto] = useState<string | null>(null);
  const atual = useMemo(() => p.itens.find((i) => i.id === aberto) ?? p.itens[0], [p.itens, aberto]);
  const SEM_SALVAR = "Aqui não é possível salvar arquivos. Abra a calculadora pelo navegador ou pelo aplicativo instalado para baixar o PDF e o Word.";
  if (!atual) return null;
  const doc = atual.doc;

  const baixar = async (tipo: "pdf" | "docx", item: ItemDocumento = atual): Promise<void> => {
    const nome = `${tipo.toUpperCase()} de ${item.rotulo.toLowerCase()}`;
    setEstado(`Preparando o arquivo ${nome}.`);
    try {
      const blob = tipo === "pdf" ? await (await import("./exportar/pdf")).gerarPdf(item.doc) : await (await import("./exportar/docx")).gerarDocx(item.doc);
      const r = await baixarArquivo(blob, p.nomeArquivo(item.sufixo, tipo));
      setEstado(r === "baixado" ? `Arquivo ${nome} baixado.` : r === "navegador" ? `Arquivo ${nome} enviado ao navegador. Se ele não aparecer nos downloads, abra a calculadora pelo navegador ou pelo aplicativo instalado.` : r === "recusado" ? `O arquivo ${nome} não foi salvo.` : SEM_SALVAR);
    } catch (erro) {
      setEstado(`Não foi possível gerar o arquivo ${nome}. ${erro instanceof Error ? erro.message : ""}`);
    }
  };
  const baixarCaso = async (): Promise<void> => {
    const t = p.textoDoCaso();
    try {
      const r = await baixarArquivo(new Blob([t], { type: "application/json" }), p.nomeArquivo("caso", "json"));
      if (r === "indisponivel") {
        setTexto(t);
        setEstado("Aqui não é possível salvar arquivos. O texto do caso está logo abaixo: copie e guarde em um arquivo com final .json.");
      } else if (r === "navegador") {
        setTexto(t);
        setEstado("Arquivo do caso (JSON) enviado ao navegador. Se ele não aparecer nos downloads, o texto do caso está logo abaixo: copie e guarde em um arquivo com final .json.");
      } else setEstado(r === "baixado" ? "Arquivo do caso (JSON) baixado." : "O arquivo do caso não foi salvo.");
    } catch (erro) {
      setEstado(erro instanceof Error ? erro.message : "Não foi possível salvar o arquivo do caso.");
    }
  };
  const copiar = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(texto ?? "");
      setEstado("Texto do caso copiado.");
    } catch {
      setEstado("Não foi possível copiar sozinho. Selecione o texto do caso e copie.");
    }
  };
  const ids = p.itens.map((i) => i.id);
  const bloqueados = p.itens.filter((i) => i.bloqueio);
  const bloqueio = bloqueados[0]?.bloqueio ?? null;
  return (
    <section className="documentos" aria-labelledby={idTitulo}>
      <h2 id={idTitulo}>{p.titulo ?? "Documentos do caso"}</h2>
      <p className="ajuda">A memória de cálculo sai com o resultado: cada número com a fórmula, a conta, as entradas e a fonte, e cada critério com a resposta e a evidência.</p>
      <div className="acoes acoes-documentos">
        {p.itens.map((i) => (
          <div className="linha-documento" key={i.id}>
            <span className="nome-documento">{i.rotulo}</span>
            <div className="grupo-baixar" role="group" aria-label={`Baixar ${i.rotulo.toLowerCase()}`}>
            {(i.formatos ?? ["pdf", "docx"]).map((f) => (
              <button key={f} type="button" className={i.id === p.itens[0]?.id ? "botao" : "botao secundario"} disabled={!!i.bloqueio} aria-describedby={i.bloqueio ? `${pre}pecas-bloqueadas` : undefined} onClick={() => void baixar(f, i)}>
                <span className="so-leitor">{i.rotulo} em </span>
                {f === "pdf" ? "PDF" : "Word"}
              </button>
            ))}
            </div>
          </div>
        ))}
        <div className="linha-documento">
          <span className="nome-documento">
            Dados do caso
            <span className="detalhe-documento">Para continuar depois ou em outro aparelho.</span>
          </span>
          <button type="button" className="botao secundario" onClick={() => void baixarCaso()}>
            Salvar o caso em arquivo
          </button>
        </div>
      </div>
      {bloqueio ? <PecaBloqueada id={`${pre}pecas-bloqueadas`} bloqueio={bloqueio} casoId={p.casoId} nomes={p.nomes} pecas={bloqueados.map((i) => i.rotulo).join(" e ")} /> : null}
      <p className="estado" role="status" aria-live="polite">
        {estado}
      </p>
      {texto !== null ? (
        <div className="texto-caso">
          <label htmlFor="texto-do-caso">Texto do caso (JSON)</label>
          <textarea id="texto-do-caso" readOnly rows={8} value={texto} onFocus={(e) => e.target.select()} />
          <button type="button" className="botao secundario" onClick={() => void copiar()}>
            Copiar o texto do caso
          </button>
        </div>
      ) : null}
      <h3 className="ver-na-tela">Ver na tela</h3>
      <div className="abas" role="tablist" aria-label="Documento a visualizar">
        {p.itens.map((i) => (
          <button
            key={i.id}
            type="button"
            role="tab"
            id={`${pre}aba-${i.id}`}
            aria-selected={atual.id === i.id}
            aria-controls={`${pre}painel-documento`}
            tabIndex={atual.id === i.id ? 0 : -1}
            className={atual.id === i.id ? "aba ativa" : "aba"}
            onClick={() => setAberto(i.id)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              const novo = ids[(ids.indexOf(i.id) + (e.key === "ArrowRight" ? 1 : ids.length - 1)) % ids.length]!;
              setAberto(novo);
              document.getElementById(`${pre}aba-${novo}`)?.focus();
            }}
          >
            {i.rotulo}
          </button>
        ))}
      </div>
      <div className="papel" role="tabpanel" id={`${pre}painel-documento`} aria-labelledby={`${pre}aba-${atual.id}`} tabIndex={0}>
        <h3 className="doc-titulo">{doc.titulo}</h3>
        <p className="doc-subtitulo">{doc.subtitulo}</p>
        <DocumentoNumerado blocos={doc.blocos} />
        <p className="doc-rodape">{doc.rodape}</p>
      </div>
    </section>
  );
}

/** Mostra os quadros numerados, como no arquivo gerado. */
function DocumentoNumerado({ blocos }: { blocos: Bloco[] }): ReactNode {
  let n = 0;
  return (
    <>
      {blocos.map((b, i) => {
        if (b.tipo !== "tabela") return <VerBloco key={i} bloco={b} />;
        n += 1;
        return (
          <div key={i} className="doc-quadro">
            <VerBloco bloco={{ ...b, legenda: `Quadro ${n}. ${b.legenda}` }} />
            <p className="doc-fonte">Fonte: Calculadora CAOMA de Dano Ambiental, com os dados do caso.</p>
          </div>
        );
      })}
    </>
  );
}

/**
 * Técnica, formação e atualização monetária da compensação nos módulos de incêndio e de mineração.
 * Referência: Portaria Ibama nº 118/2022, Tabela 3, Cerrado, sem atualização; o orçamento do caso prevalece.
 */
function custoTabela(id: string): string {
  const v = TABELAS.custos.itens.find((i) => i.id === id)?.valor;
  return v == null ? "sem valor" : `${reaisCentavos(v)}/ha`;
}

const TECNICAS_PORTARIA: { valor: TecnicaRef; rotulo: string; detalhe?: string }[] = [
  { valor: "conducao", rotulo: "Condução da regeneração natural", detalhe: `${custoTabela("conducao.savanica")} (savânica) ou ${custoTabela("conducao.florestal")} (florestal). Só se o diagnóstico demonstrar suficiência.` },
  { valor: "plantio", rotulo: "Plantio total de mudas", detalhe: `${custoTabela("plantio.savanica")} (savânica) ou ${custoTabela("plantio.florestal")} (florestal).` },
  { valor: "semeadura", rotulo: "Semeadura direta", detalhe: `${custoTabela("semeadura.savanica")} (savânica) ou ${custoTabela("semeadura.florestal")} (florestal).` },
  { valor: "outra", rotulo: "Outra técnica, com orçamento do caso" },
];

/**
 * Técnicas por caixas de seleção (versão 1.4.0): uma técnica, ou várias com o percentual da área de cada uma.
 * O custo é a soma de área × percentual × custo unitário (NT 026/2026, seção 5.4). A soma precisa dar 100%.
 */
export function CamposTecnicas<T extends string>(p: {
  rotulo: string;
  tecnica: T | null;
  partes: ParteTecnica[];
  comOutra?: boolean;
  /** Área total da intervenção; com ela, cada trecho mostra os hectares ao lado do percentual. */
  areaHa?: number | null;
  onChange: (tecnica: T | null, partes: ParteTecnica[]) => void;
}): ReactNode {
  const marcadas: TecnicaCusto[] = p.partes.length ? p.partes.map((x) => x.tecnica) : p.tecnica && p.tecnica !== "outra" ? [p.tecnica as unknown as TecnicaCusto] : [];
  const outra = p.tecnica === ("outra" as T) && p.partes.length === 0;
  const opcoes: TecnicaCusto[] = ["conducao", "semeadura", "plantio"];
  const fracao = (t: TecnicaCusto): number | null => (p.partes.length ? (p.partes.find((x) => x.tecnica === t)?.fracao ?? null) : marcadas.includes(t) ? 1 : null);
  const alternar = (t: TecnicaCusto, ligar: boolean): void => {
    const lista = ligar ? [...marcadas.filter((x) => x !== t), t] : marcadas.filter((x) => x !== t);
    if (lista.length === 0) return p.onChange(null, []);
    if (lista.length === 1) return p.onChange(lista[0] as unknown as T, []);
    const antes = new Map(p.partes.map((x) => [x.tecnica, x.fracao]));
    p.onChange(lista[0] as unknown as T, lista.map((x) => ({ tecnica: x, fracao: antes.get(x) ?? null })));
  };
  const soma = p.partes.reduce((a, x) => a + (x.fracao ?? 0), 0);
  return (
    <fieldset className="escolha tecnicas">
      <legend>{p.rotulo}</legend>
      <p className="ajuda">Marque uma técnica ou combine várias, com o percentual da área de cada uma; os percentuais somam 100% e o custo é a soma de área × percentual × custo unitário. Custos de referência: {ROTULO_PORTARIA_118}.</p>
      <div className="opcoes">
        {opcoes.map((t) => (
          <div key={t} className="tecnica-linha">
            <label className="opcao">
              <input type="checkbox" checked={marcadas.includes(t)} onChange={(e) => alternar(t, e.target.checked)} />
              <span>
                <span className="opcao-rotulo">{NOME_TECNICA_CUSTO[t].charAt(0).toUpperCase() + NOME_TECNICA_CUSTO[t].slice(1)}</span>
                <span className="opcao-detalhe">{custoTabela(`${t}.savanica`)} (savânica) ou {custoTabela(`${t}.florestal`)} (florestal)</span>
              </span>
            </label>
            {p.partes.length && marcadas.includes(t) ? (
              <CampoNumero
                rotulo={`Parte da área em ${NOME_TECNICA_CUSTO[t]}`}
                percentual
                valor={fracao(t)}
                onChange={(v) => p.onChange(p.tecnica, p.partes.map((x) => (x.tecnica === t ? { ...x, fracao: v } : x)))}
              />
            ) : null}
            {p.partes.length && marcadas.includes(t) && p.areaHa != null && fracao(t) !== null ? (
              <p className="ajuda" data-campo={`trecho-ha-${t}`}>
                Trecho em {NOME_TECNICA_CUSTO[t]}: {((fracao(t) as number) * p.areaHa).toLocaleString("pt-BR", { maximumFractionDigits: 4 })} ha, de {p.areaHa.toLocaleString("pt-BR", { maximumFractionDigits: 4 })} ha.
              </p>
            ) : null}
          </div>
        ))}
        {p.comOutra ? (
          <label className="opcao">
            <input type="checkbox" checked={outra} onChange={(e) => p.onChange(e.target.checked ? ("outra" as T) : null, [])} />
            <span>
              <span className="opcao-rotulo">Outra técnica, com orçamento do caso</span>
            </span>
          </label>
        ) : null}
      </div>
      {p.partes.length ? (
        <p className={Math.abs(soma - 1) > 1e-6 ? "aviso-campo" : "ajuda"} role="status" aria-live="polite">
          Soma: {(soma * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%{Math.abs(soma - 1) > 1e-6 ? ". A soma precisa dar 100%; enquanto a soma difere de 100%, o custo fica sem cálculo." : "."}
        </p>
      ) : null}
    </fieldset>
  );
}

export function CamposCompensacaoPortaria(p: { valor: CompensacaoModulo; alterar: (f: (c: CompensacaoModulo) => void) => void }): ReactNode {
  const c = p.valor;
  const comTabela = c.tecnica !== null && c.tecnica !== "outra";
  return (
    <>
      <CamposTecnicas<TecnicaRef>
        rotulo="Técnica do projeto"
        tecnica={c.tecnica}
        partes={c.tecnicas ?? []}
        comOutra
        onChange={(t, partes) =>
          p.alterar((x) => {
            x.tecnica = t;
            x.tecnicas = partes;
          })
        }
      />
      {comTabela ? (
        <Escolha
          rotulo="Formação da área de compensação"
          valor={c.formacao}
          onChange={(v) => p.alterar((x) => void (x.formacao = v))}
          opcoes={[
            { valor: "savanica", rotulo: "Savânica" },
            { valor: "florestal", rotulo: "Florestal" },
          ]}
        />
      ) : null}
      <CampoParametro rotulo="Custo por hectare do projeto" unidade="R$/ha" comDataBase modo="completo" parametro={c.custoPorHa} onChange={(n) => p.alterar((x) => void (x.custoPorHa = n))} />
      <details className="saiba-mais" open={c.correcao.mesFinal !== null}>
        <summary>Substituir a data-base dos custos (modo completo)</summary>
        <CamposCorrecaoIpca valor={c.correcao} alterar={(f) => p.alterar((x) => f(x.correcao))} />
      </details>
      <details className="saiba-mais" data-grupo="permanencia" open={c.permanencia === "trinta_anos"}>
        <summary>Proteção da área compensatória: {c.permanencia === "trinta_anos" ? "sem proteção permanente" : "permanente (padrão)"}</summary>
        <Escolha
          campo="compensacao.permanencia"
          ajuda={AJUDA_PROTECAO}
          rotulo="Proteção permanente da área compensatória"
          valor={c.permanencia}
          onChange={(v) => p.alterar((x) => void (x.permanencia = v))}
          opcoes={[
            { valor: "permanente", rotulo: "Sim, por servidão ambiental averbada (padrão)", detalhe: "Perda ponderada a 3% ao ano. Cada hectare de projeto devolve 24,59 hectares-ano." },
            { valor: "trinta_anos", rotulo: "Não haverá proteção permanente", detalhe: "Conta simples. Cada hectare de projeto devolve 20,25 hectares-ano em 30 anos. O dano residual fica sem satisfação." },
          ]}
        />
      </details>
    </>
  );
}

/** Circunstâncias do dano moral coletivo que a nota admite considerar, sem peso numérico. */
export function CircunstanciasDanoMoral(p: { lista: CircunstanciaDanoMoral[]; valor: Record<string, Circunstancia>; fonte: string; onChange: (id: string, c: Circunstancia) => void }): ReactNode {
  return (
    <Grupo titulo="Circunstâncias que podem ser consideradas" ajuda={`Se pertinentes e motivadas, sem redução automática (${p.fonte}). Não têm peso numérico: entram na fundamentação do valor arbitrado e na memória.`}>
      {p.lista.map((x) => (
        <CampoResposta key={x.id} rotulo={`${x.texto.charAt(0).toUpperCase()}${x.texto.slice(1)}?`} valor={p.valor[x.id] ?? { resposta: "nao_apurado", evidencia: "" }} onChange={(c) => p.onChange(x.id, c)} />
      ))}
    </Grupo>
  );
}

function formatar(valor: number, unidade: EfeitoSensibilidade["unidade"]): string {
  if (unidade === "R$") return reais(valor);
  if (unidade === "ha-ano") return haAno(valor, 1);
  if (unidade === "ha") return hectares(valor, 2);
  return `${valor.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ${unidade}`;
}

/** Valor que resultaria na hipótese, com a diferença por extenso: nunca um número negativo solto. */
function hipotese(base: number, diferenca: number | null, unidade: EfeitoSensibilidade["unidade"]): ReactNode {
  if (diferenca === null) return "o cálculo não fecha";
  if (Math.abs(diferenca) < 1e-9)
    return (
      <>
        <span className="sensibilidade-valor">{formatar(base, unidade)}</span>
        <span className="sensibilidade-dif">(sem mudança)</span>
      </>
    );
  return (
    <>
      <span className="sensibilidade-valor">{formatar(base + diferenca, unidade)}</span>
      <span className="sensibilidade-dif">
        ({formatar(Math.abs(diferenca), unidade)} {diferenca > 0 ? "a mais" : "a menos"})
      </span>
    </>
  );
}

/**
 * Quadro "o que move o resultado". O núcleo recalcula; a tela só mostra. A variação de teste é a padrão
 * convenção de exibição (AUTORAL), sem campo na tela, e não muda o caso.
 */
export function QuadroSensibilidadeBloco(p: { calcularQuadro: (variacao: number) => QuadroSensibilidade }): ReactNode {
  const variacao = VARIACAO_TESTE_PADRAO;
  const { calcularQuadro } = p;
  const quadro = useMemo(() => calcularQuadro(variacao), [calcularQuadro, variacao]);
  const rotuloPct = `${(quadro.variacao * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
  return (
    <section className="sensibilidade" aria-labelledby="titulo-sensibilidade">
      <h2 id="titulo-sensibilidade">O que move o resultado</h2>
      <p className="ajuda">{quadro.nota}</p>
      {quadro.linhas.length === 0 ? (
        <p className="ajuda">Ainda não há variável com valor informado para testar.</p>
      ) : (
        <div className="rolagem" tabIndex={0} role="group" aria-label="Efeito de cada variável">
          <table>
            <caption>Valor que resultaria em cada hipótese, da variável que mais move reais para a que menos move</caption>
            <thead>
              <tr>
                <th scope="col">Variável (fonte)</th>
                <th scope="col">Resultado</th>
                <th scope="col">Se cair {rotuloPct}</th>
                <th scope="col">Se subir {rotuloPct}</th>
              </tr>
            </thead>
            <tbody>
              {quadro.linhas.flatMap((l) =>
                l.efeitos.map((e, n) => (
                  <tr key={`${l.variavel}-${e.indicador}`} data-variavel={l.variavel} data-indicador={e.indicador}>
                    {n === 0 ? (
                      <th scope="rowgroup" rowSpan={l.efeitos.length}>
                        {l.rotulo}
                        <span className="sensibilidade-fonte">{l.secao}</span>
                      </th>
                    ) : null}
                    <td>
                      {e.rotulo}
                      <span className="sensibilidade-dif">no caso: {formatar(e.base, e.unidade)}</span>
                    </td>
                    <td>{hipotese(e.base, e.menos, e.unidade)}</td>
                    <td>{hipotese(e.base, e.mais, e.unidade)}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
      )}
      {quadro.semValor.length > 0 ? <p className="ajuda">Sem valor informado, fora do quadro: {quadro.semValor.join("; ")}.</p> : null}
    </section>
  );
}

/** Pagamentos ou execuções pelo mesmo objeto em outra esfera (abatem na extensão demonstrada; multa nunca). */
export function DeducoesOutraEsfera(p: { lista: DeducaoOutraEsfera[]; parcelas: { id: string; nome: string }[]; fonte: string; alterar: (f: (lista: DeducaoOutraEsfera[]) => void) => void; novoId: () => string }): ReactNode {
  // Só a nota e a seção, sem o quadro: "NT 026/2026, seção 7.1 e Quadro 2" vira "NT 026/2026, seção 7.1".
  const secaoDaNota = p.fonte.replace(/ e Quadro .*$/, "");
  return (
    <Grupo titulo="Pagamentos ou execuções em outra esfera" ajuda={`O que já foi pago ou executado pelo mesmo objeto abate-se na extensão demonstrada, até o valor da parcela; o que a outra esfera não alcançou continua exigível; a multa, ainda que convertida em serviços, é sanção e não se abate (${p.fonte}).`}>
      {p.lista.map((d, i) => (
        <fieldset className="parametro" key={d.id}>
          <legend>{d.descricao || `Pagamento ${i + 1}`}</legend>
          <div className="parametro-grade">
            <Selecao
              rotulo="Tipo do pagamento ou da execução"
              valor={d.tipo ?? ""}
              opcoes={[{ valor: "", rotulo: "Escolha" }, ...(Object.keys(TIPOS_DEDUCAO) as TipoDeducao[]).map((k) => ({ valor: k, rotulo: `${TIPOS_DEDUCAO[k].nome} (${infoDeducao(k, secaoDaNota).base})${TIPOS_DEDUCAO[k].bloqueio ? ": sanção, não se abate" : ""}` }))]}
              onChange={(v) =>
                p.alterar((l) => {
                  const t = v === "" ? null : (v as TipoDeducao);
                  l[i]!.tipo = t;
                  if (t) l[i]!.esfera = TIPOS_DEDUCAO[t].esfera;
                  l[i]!.multa = false;
                })
              }
              ajuda={d.tipo ? infoDeducao(d.tipo, secaoDaNota).bloqueio ?? undefined : undefined}
            />
            <Selecao rotulo="Parcela do mesmo objeto" valor={d.parcela} opcoes={[{ valor: "", rotulo: "Escolha" }, ...p.parcelas.map((x) => ({ valor: x.id, rotulo: x.nome }))]} onChange={(v) => p.alterar((l) => void (l[i]!.parcela = v))} />
            <CampoTexto rotulo="Descrição" valor={d.descricao} onChange={(v) => p.alterar((l) => void (l[i]!.descricao = v))} exemplo="Projeto aprovado no órgão ambiental, prestação pecuniária" />
            <CampoNumero rotulo="Valor pago ou executado" unidade="R$" valor={d.valor} onChange={(v) => p.alterar((l) => void (l[i]!.valor = v))} />
            <CampoData rotulo="Data do pagamento (se em dinheiro)" valor={d.dataPagamento ?? null} onChange={(v) => p.alterar((l) => void (l[i]!.dataPagamento = v))} ajuda="Os juros da parcela correm sobre o total até essa data e, depois, só sobre o saldo. Sem a data, os juros até o pagamento ficam a apurar." />
            <CampoTexto rotulo="Prova" valor={d.prova} onChange={(v) => p.alterar((l) => void (l[i]!.prova = v))} exemplo="Comprovante, termo de recebimento, relatório aprovado" />
          </div>
          <button type="button" className="botao discreto" onClick={() => p.alterar((l) => void l.splice(i, 1))}>
            Remover este pagamento
          </button>
        </fieldset>
      ))}
      <button type="button" className="botao secundario" onClick={() => p.alterar((l) => void l.push(deducaoVazia(p.novoId())))}>
        Incluir pagamento ou execução
      </button>
    </Grupo>
  );
}

/** Data-base dos custos da Portaria corrigidos pelo IPCA (vazio = o último mês da série embutida, o da tabela). */
export function CamposCorrecaoIpca(p: { valor: CorrecaoIpca; alterar: (f: (c: CorrecaoIpca) => void) => void }): ReactNode {
  const cr = TABELAS.custos.correcao;
  return (
    <Grupo
      titulo="Data-base dos custos de referência (opcional)"
      ajuda={`Os custos da Portaria Ibama nº 118/2022 já vêm corrigidos pelo IPCA de outubro de 2022 (${cr ? cr.indiceInicial.toLocaleString("pt-BR") : "6.407,93"}) a ${cr ? mesCurtoBR(cr.mesFinal) : "novembro de 2026"} (${cr ? cr.indiceFinal.toLocaleString("pt-BR") : "7.734,33"}), o último IPCA divulgado antes do cálculo. Para outra data, informe o mês e o número-índice do IPCA desse mês. A memória mostra a base, os índices e o fator.`}
    >
      <CampoTexto rotulo="Mês da data-base (AAAA-MM)" valor={p.valor.mesFinal ?? ""} onChange={(v) => p.alterar((x) => void (x.mesFinal = v.trim() === "" ? null : v.trim()))} exemplo="2026-11" />
      <CampoNumero rotulo="Número-índice do IPCA nesse mês" valor={p.valor.indiceFinal} onChange={(v) => p.alterar((x) => void (x.indiceFinal = v))} />
      <BotaoFonte href={LINK_SIDRA} rotulo="IPCA no IBGE (SIDRA, tabela 1737)" instrucao="Copie o número-índice do mês da data-base." />
    </Grupo>
  );
}

/**
 * Restauração ativa (NT 026/2026, seção 5.4; NT 027/2026 e NT 028/2026, seção 3.2): cumpre em espécie a recuperação,
 * a compensação em área receptora adicional e o clima por medição nos marcos. Nunca reduz a medida do dano.
 */
export function CamposRestauracaoAtiva(p: {
  valor: RestauracaoAtiva;
  resultado: ResultadoRestauracao | null | undefined;
  fonte: string;
  incendio?: boolean;
  alterar: (f: (r: RestauracaoAtiva) => void) => void;
}): ReactNode {
  const r = p.valor;
  const opcoes = (Object.keys(NOME_TECNICA_ATIVA) as TecnicaAtiva[]).map((k) => ({ valor: k, rotulo: NOME_TECNICA_ATIVA[k] }));
  return (
    <details className="situacoes-particulares" open={temRestauracaoAtiva(r)}>
      <summary>Restauração ativa (plantio, semeadura, enriquecimento)</summary>
      <p className="nota-lateral">
        O investimento em restauração ativa cumpre em espécie, nesta ordem, a recuperação da área atingida, a compensação feita em área receptora adicional e
        {p.incendio ? " o ganho de CO₂ adicional à rebrota, medido nos marcos" : " o clima, na medida do carbono fixado e verificado nos marcos"} ({p.fonte}). Não reduz a medida do dano: aparece como quitado em espécie, nunca como abatido do dano, e não alcança a perda passada, as sanções nem o dano moral coletivo.
      </p>
      <Grupo titulo="Projeto de restauração ativa">
        <Escolha rotulo="Técnica" valor={r.tecnica} opcoes={opcoes} onChange={(v) => p.alterar((x) => void (x.tecnica = v))} />
        <CampoNumero rotulo="Área restaurada na própria área atingida" unidade="ha" valor={r.areaLesadaHa} onChange={(v) => p.alterar((x) => void (x.areaLesadaHa = v))} />
        <CampoNumero rotulo="Área restaurada em área receptora adicional" unidade="ha" valor={r.areaReceptoraHa} onChange={(v) => p.alterar((x) => void (x.areaReceptoraHa = v))} />
        <CampoParametro
          rotulo="Custo comprovado do projeto"
          unidade="R$"
          comDataBase
          modo="completo"
          parametro={r.custoComprovado}
          onChange={(novo) => p.alterar((x) => void (x.custoComprovado = novo))}
          ajuda="Notas, contratos ou relatório de execução. O custo mostra o investimento e nenhuma parcela o abate."
        />
        <CampoTexto rotulo="Diagnóstico da área receptora" valor={r.diagnosticoReceptora} onChange={(v) => p.alterar((x) => void (x.diagnosticoReceptora = v))} linhas={2} ajuda="Potencial de regeneração do lugar: regenerantes por hectare, espécies, gramíneas exóticas, fogo e gado." />
        <CampoResposta
          rotulo="O diagnóstico da área receptora indica intervenção ativa?"
          valor={r.receptoraPedeIntervencao}
          onChange={(c) => p.alterar((x) => void (x.receptoraPedeIntervencao = c))}
          ajuda="Se indicar, a compensação é orçada pela técnica indicada. Se a regeneração bastaria, o plantio não aumenta os hectares de crédito, salvo parecer com ganho demonstrado."
        />
        <CampoTexto rotulo="Marcos de verificação" valor={r.marcos} onChange={(v) => p.alterar((x) => void (x.marcos = v))} linhas={2} ajuda="Datas e indicadores em que o cumprimento em espécie será conferido." />
        <CampoNumero
          rotulo="Ganho do projeto em relação ao da conta (opcional)"
          valor={r.ganhoRelativo}
          onChange={(v) => p.alterar((x) => void (x.ganhoRelativo = v))}
          ajuda="Só com parecer que demonstre ganho mais rápido ou maior. Exemplo: 1,25 para um ganho 25% maior; a área de projeto exigida é dividida por esse número."
        />
        <CampoTexto rotulo="Parecer que demonstra o ganho" valor={r.parecerGanho} onChange={(v) => p.alterar((x) => void (x.parecerGanho = v))} ajuda="Obrigatório para usar o ganho acima. Sem o parecer, a área exigida não muda." />
      </Grupo>
      {p.resultado && p.resultado.quitacao.length ? (
        <div className="rolagem" tabIndex={0} role="group" aria-label="O que a restauração ativa cumpre em espécie">
        <table>
          <caption>O que a restauração ativa cumpre em espécie</caption>
          <thead>
            <tr>
              <th scope="col">Parcela</th>
              <th scope="col">Situação</th>
              <th scope="col">Detalhe</th>
            </tr>
          </thead>
          <tbody>
            {p.resultado.quitacao.map((q) => (
              <tr key={q.parcela}>
                <th scope="row">{q.parcela}</th>
                <td>{q.situacao}</td>
                <td>{q.detalhe}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      ) : null}
    </details>
  );
}

/**
 * Câmbio da data do evento, data-base e atualização (NT 026/2026, seção 3.5). No fluxo comum, o câmbio, o fator
 * do IPCA e os juros vêm das séries embutidas; no modo completo, podem ser substituídos, com fonte.
 */
const LINK_PTAX = ENDERECOS_FONTES.ptax;
const LINK_SIDRA = ENDERECOS_FONTES.sidraIpca;
const LINK_CALC_CIDADAO = ENDERECOS_FONTES.calculadoraCidadaoIpca;
const LINK_TAXA_LEGAL = ENDERECOS_FONTES.taxaLegal;
const LINK_SELIC = ENDERECOS_FONTES.selic;

/** Número digitado com vírgula decimal e ponto de milhar ("7.734,33"). */
function lerNumero(x: string): number | null {
  const v = Number(x.trim().replace(/\./g, "").replace(",", "."));
  return x.trim() && Number.isFinite(v) ? v : null;
}

/**
 * Câmbio da data do evento, data-base e atualização (NT 026/2026, seção 3.5). No fluxo comum, o câmbio, o fator
 * do IPCA e os juros vêm das séries embutidas; no modo completo, podem ser substituídos, com fonte e caminho.
 * Correção e juros só sobre o que for pago em dinheiro, por forma de cumprir.
 */
/** Botão discreto para a fonte oficial, em nova aba, com a instrução do que copiar (complemento da 1.5.1, parte A). */
function BotaoFonte({ href, rotulo, instrucao }: { href: string; rotulo: string; instrucao: string }): ReactNode {
  return (
    <p className="botao-fonte">
      <a className="botao discreto" href={href} target="_blank" rel="noreferrer">
        {rotulo}
        <span className="so-leitor"> (abre em nova aba)</span>
      </a>
      <span className="ajuda">{instrucao}</span>
    </p>
  );
}

export function CamposAtualizacao(p: {
  cambio: Parametro;
  atualizacao: AtualizacaoClima;
  formas: { titulo: string; atualizacao: NumerosAtualizacao | null }[];
  modo: Modo;
  nomeEvento: string;
  /** Data do evento (do fogo, do início da lavra), para a mensagem da PTAX além do fim da série. */
  dataEvento: string | null;
  hoje: string;
  mudarCambio: (n: Parametro) => void;
  mudar: (f: (a: AtualizacaoClima) => void) => void;
}): ReactNode {
  const s = tabelasDeHoje().series;
  const c = p.cambio;
  const fim = mesBaseEfetivo({ ...p.atualizacao, mesBase: null }, s);
  const faltaPtax = pendenciaPtax(p.atualizacao, c, p.dataEvento);
  const faltaSeries = pendenciaSeries(p.atualizacao);
  const [niBase, setNiBase] = useState("");
  const [niAnterior, setNiAnterior] = useState("");
  const [taxas, setTaxas] = useState("");
  const [selicColada, setSelicColada] = useState("");
  const listaSelic = selicColada.split(/[\n;]+/).map(lerNumero).filter((x): x is number => x !== null);
  const somaSelic = listaSelic.reduce((x, y) => x + y, 0);
  const a = lerNumero(niBase);
  const b = lerNumero(niAnterior);
  const fator = a !== null && b !== null && b > 0 ? a / b : null;
  const lista = taxas.split(/[\n;]+/).map(lerNumero).filter((x): x is number => x !== null);
  const soma = lista.reduce((x, y) => x + Math.max(0, y), 0);
  const consulta = `consulta em ${dataBR(p.hoje)}`;
  const ultimaData = (iso: string) => `${iso.slice(0, 7)}-${String(new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)), 0).getDate()).padStart(2, "0")}`;
  return (
    <Grupo titulo="Câmbio, correção e juros" ajuda={`O dólar é convertido pela cotação de venda (PTAX) do Banco Central na ${p.nomeEvento}. A cotação e os índices vêm das séries oficiais do Banco Central e do IBGE. Se a calculadora não os trouxer para a data do caso, o técnico os informa com a fonte e a data da consulta. A correção pelo IPCA e os juros pela taxa legal incidem só sobre o que for pago em dinheiro (proveito e clima em dinheiro); o que se cumpre em espécie, em hectares e toneladas, não os recebe (NT 026/2026, seção 3.5).`}>
      <p className="origem padrao">
        {c.valor !== null ? (
          <>
            Câmbio: R$ {c.valor.toFixed(4).replace(/0{1,2}$/, "").replace(".", ",")} por dólar{c.tabela ? `; ${c.fonte}` : `; informado à mão: ${c.fonte || "sem fonte"}${c.dataBase ? `, de ${dataBR(c.dataBase)}` : ""}`}.
          </>
        ) : (
          <>{faltaPtax ?? `Informe a ${p.nomeEvento} para a calculadora buscar o câmbio do dia.`}</>
        )}
      </p>
      <CampoMes campo="atualizacao.mesBase"
        rotulo="Data-base (mês)"
        valor={p.atualizacao.mesBase}
        onChange={(v) => p.mudar((x) => void (x.mesBase = v))}
        ajuda={`Vazio = ${mesCurtoBR(fim)}, o mais recente entre o último mês das séries e o último IPCA que o IBGE já pode ter divulgado. Séries atualizadas até: PTAX ${dataBR(s.ptax.atualizadoAte)}; IPCA ${mesCurtoBR(s.ipcaIndice.atualizadoAte)}; taxa legal ${mesCurtoBR(s.taxaLegal.atualizadoAte)} (extraídas em ${dataBR(s.extraidoEm)}).`}
      />
      {faltaSeries ? <p className="nota-lateral" data-aviso="series">{faltaSeries}</p> : null}
      {p.formas.some((f) => f.atualizacao) ? (
        <ul className="origem lista-atualizacao">
          {p.formas.map((f) =>
            f.atualizacao ? (
              <li key={f.titulo} data-forma={f.titulo}>
                {f.titulo}: total na data-base {reais(f.atualizacao.naDataBase)}; desembolso atualizado para a data da proposta {reais(f.atualizacao.atualizada.valor)} (correção {reais(f.atualizacao.correcao.valor)}; juros {reais(f.atualizacao.juros.valor)}, {num(p.atualizacao.jurosPercentual.valor ?? 0, 2)}%). Não se soma de novo aos totais.
              </li>
            ) : null,
          )}
        </ul>
      ) : null}
      {p.modo === "completo" || faltaPtax || faltaSeries ? (
        <details className="saiba-mais" open={Boolean(faltaPtax || faltaSeries) || undefined}>
          <summary>Substituir câmbio, fator do IPCA ou juros</summary>
          <p className="origem padrao">
            Valores automáticos: {c.tabela && c.dataBase ? `PTAX de ${dataBR(c.dataBase)} (Banco Central)` : "câmbio informado no caso, sem PTAX automática"}; Selic, IPCA e taxa legal até {mesCurtoBR(fim)} (séries extraídas em {dataBR(s.extraidoEm)}). Substitua só se tiver valor oficial mais recente ou diferente.
          </p>
          <CampoParametro rotulo="Câmbio" unidade="R$ por US$" comDataBase modo="completo" parametro={c} onChange={p.mudarCambio} ajuda="Cotação de venda (PTAX) do dólar na data do evento, ou no último dia útil anterior. A calculadora preenche o campo com a série do Banco Central. Para data posterior ao fim da série, informe a cotação, a data da cotação e a fonte, com a data da consulta." />
          <BotaoFonte href={LINK_PTAX} rotulo="Cotação do dólar (PTAX) no Banco Central" instrucao="Copie a cotação de venda do dia do evento." />
          <CampoParametro campo="atualizacao.selicPreCorte" rotulo="Selic acumulada até 29/08/2024" unidade="%" comDataBase modo="completo" parametro={p.atualizacao.selicPreCorte} onChange={(n) => p.mudar((x) => void (x.selicPreCorte = n))} ajuda="Só para evento anterior a 30/08/2024: soma simples da Selic acumulada no mês, do evento a 29/08/2024 (o mês do evento pela fração de dias; agosto de 2024 até o dia 29). A Selic já abrange correção e juros: não some o IPCA desse período." />
          <BotaoFonte href={LINK_SELIC} rotulo="Selic mensal no Banco Central (SGS, série 4390)" instrucao="Copie as taxas mensais do evento a agosto de 2024 e cole abaixo." />
          <CampoTexto rotulo="Selic mensal (%), uma por linha" valor={selicColada} onChange={setSelicColada} linhas={3} exemplo={"0,87\n0,83"} />
          {listaSelic.length ? (
            <button type="button" className="botao secundario" onClick={() => p.mudar((x) => void (x.selicPreCorte = { valor: Math.round(somaSelic * 1e6) / 1e6, fonte: `Soma simples de ${listaSelic.length} taxas mensais da Selic = ${somaSelic.toFixed(4).replace(".", ",")}%; informado à mão, ${consulta}; endereço: ${LINK_SELIC}`, dataBase: "2024-08-29", tabela: null }))}>
              Usar a soma de {listaSelic.length} {listaSelic.length === 1 ? "taxa" : "taxas"}: {somaSelic.toFixed(4).replace(".", ",")}%
            </button>
          ) : null}
          <CampoParametro campo="atualizacao.fatorIpca" rotulo="Fator de correção pelo IPCA" unidade="fator" comDataBase modo="completo" parametro={p.atualizacao.fatorIpca} onChange={(n) => p.mudar((x) => void (x.fatorIpca = n))} ajuda="Do mês da moeda do valor (para evento anterior ao corte, setembro de 2024) até o mês da data-base, inclusive o mês inicial." />
          <BotaoFonte href={LINK_CALC_CIDADAO} rotulo="Calculadora do Cidadão (Banco Central)" instrucao="Escolha IPCA, informe a data inicial (setembro de 2024, se o evento for anterior a 30/08/2024; senão, o mês do evento) e a data-base, e copie o índice de correção no período." />
          <BotaoFonte href={LINK_SIDRA} rotulo="IPCA no IBGE (SIDRA, tabela 1737)" instrucao="Copie o número-índice do mês da data-base e o do mês anterior ao inicial; a calculadora divide." />
          <div className="parametro-grade">
            <CampoTexto rotulo="Número-índice do mês da data-base" valor={niBase} onChange={setNiBase} exemplo="7.734,33" />
            <CampoTexto rotulo="Número-índice do mês anterior ao inicial" valor={niAnterior} onChange={setNiAnterior} exemplo="6.966,50" />
          </div>
          {fator !== null ? (
            <button type="button" className="botao secundario" onClick={() => p.mudar((x) => void (x.fatorIpca = { valor: Math.round(fator * 1e6) / 1e6, fonte: `IPCA, IBGE, SIDRA, tabela 1737: ${niBase} ÷ ${niAnterior} = ${fator.toFixed(6).replace(".", ",")}; informado à mão, ${consulta}; endereço: ${LINK_SIDRA}`, dataBase: ultimaData(p.atualizacao.mesBase ?? fim), tabela: null }))}>
              Usar o fator {fator.toFixed(6).replace(".", ",")}
            </button>
          ) : null}
          <CampoParametro campo="atualizacao.jurosPercentual" rotulo="Juros acumulados" unidade="%" comDataBase modo="completo" parametro={p.atualizacao.jurosPercentual} onChange={(n) => p.mudar((x) => void (x.jurosPercentual = n))} ajuda="Taxa legal desde 30/08/2024 (a de agosto de 2024 só nos dias 30 e 31), em juros simples, até a data-base. Se o valor estiver em moeda posterior ao evento e o evento for anterior ao corte, some antes a convenção do CAOMA (Selic menos IPCA do mês, negativo igual a zero; NT 026/2026, seção 3.5)." />
          <BotaoFonte href={LINK_TAXA_LEGAL} rotulo="Taxa legal no Banco Central (Calculadora do Cidadão)" instrucao="Informe a data inicial (30/08/2024 ou o evento, se posterior) e a data-base, e copie o percentual do período; ou copie as taxas mensais e cole abaixo." />
          <p className="ajuda">As taxas mensais também estão no Sistema Gerenciador de Séries Temporais (SGS) do Banco Central, série 29543.</p>
          <CampoTexto rotulo="Taxas mensais (%), uma por linha" valor={taxas} onChange={setTaxas} linhas={3} exemplo={"0,605306\n0,676227"} />
          {lista.length ? (
            <button type="button" className="botao secundario" onClick={() => p.mudar((x) => void (x.jurosPercentual = { valor: Math.round(soma * 1e6) / 1e6, fonte: `Soma simples de ${lista.length} taxas mensais (negativas como zero) = ${soma.toFixed(4).replace(".", ",")}%; informado à mão, ${consulta}; endereço: ${LINK_TAXA_LEGAL}`, dataBase: ultimaData(p.atualizacao.mesBase ?? fim), tabela: null }))}>
              Usar a soma de {lista.length} {lista.length === 1 ? "taxa" : "taxas"}: {soma.toFixed(4).replace(".", ",")}%
            </button>
          ) : null}
          <p className="ajuda">Os botões não substituem as séries embutidas: servem para conferir e para datas além do fim das séries. O valor copiado entra no campo correspondente, e a memória registra a fonte, a data da consulta e o endereço.</p>
        </details>
      ) : null}
    </Grupo>
  );
}

/** A recuperação da área atingida se cumpre em espécie; marcar o dinheiro bloqueia o cálculo com mensagem. */
export function CampoRecuperacaoEmDinheiro(p: { valor: boolean; onChange: (v: boolean) => void }): ReactNode {
  return (
    <Marcar campo="recuperacao.emDinheiro" rotulo="Pagar em dinheiro no lugar de recuperar a área atingida" valor={p.valor} onChange={p.onChange}
      ajuda="A calculadora não converte a recuperação da área atingida em dinheiro. A substituição pecuniária é excepcional e depende de laudo de inviabilidade e de decisão motivada. Se marcar, o cálculo para e mostra o motivo." />
  );
}

/** Projeto de recuperação aprovado (NT 026/2026, seção 2; NT 027/2026, seção 3.2): o orçamento substitui o custo de referência. */
export function CamposProjetoAprovado(p: { valor: ProjetoAprovado; fonte: string; alterar: (f: (x: ProjetoAprovado) => void) => void }): ReactNode {
  const v = p.valor;
  return (
    <Grupo titulo="Projeto de recuperação aprovado" ajuda={`Havendo projeto aprovado pelo órgão ambiental, o compromisso manda cumpri-lo, o orçamento dele substitui o custo de referência da recuperação e os indicadores dele servem de marcos (${p.fonte}). As demais parcelas continuam calculadas.`}>
      <Escolha campo="recuperacao.projetoAprovado.existe"
        rotulo="Já há projeto de recuperação aprovado pelo órgão ambiental?"
        valor={v.existe === "nao_apurado" ? null : v.existe}
        onChange={(r) => p.alterar((x) => void (x.existe = r))}
        opcoes={[
          { valor: "sim", rotulo: "Sim" },
          { valor: "nao", rotulo: "Não" },
        ]}
      />
      {v.existe === "sim" ? (
        <>
          <div className="parametro-grade">
            <CampoTexto campo="recuperacao.projetoAprovado.processo" rotulo="Número do processo" valor={v.processo} onChange={(t) => p.alterar((x) => void (x.processo = t))} />
            <CampoTexto campo="recuperacao.projetoAprovado.orgao" rotulo="Órgão que aprovou" valor={v.orgao} onChange={(t) => p.alterar((x) => void (x.orgao = t))} exemplo="Naturatins" />
          </div>
          <CampoParametro campo="recuperacao.projetoAprovado.orcamento" rotulo="Orçamento total do projeto" unidade="R$" comDataBase modo="completo" parametro={v.orcamento} onChange={(n) => p.alterar((x) => void (x.orcamento = n))} />
          <CampoNumero campo="recuperacao.projetoAprovado.prazoAnos" rotulo="Prazo do projeto" unidade="anos" valor={v.prazoAnos} onChange={(n) => p.alterar((x) => void (x.prazoAnos = n))} />
        </>
      ) : null}
    </Grupo>
  );
}

/**
 * Fonte do orçamento da recuperação ou da compensação (NT 026/2026, seção 5.4; NT 027/2026 e NT 028/2026, seção 3.2). As três primeiras fontes exigem
 * valor, prazo e a confirmação de manutenção e monitoramento. Na compensação em dinheiro vale a execução por terceiro.
 */
export function CamposOrcamentoFonte(p: {
  campo: string;
  titulo: string;
  valor: OrcamentoFonte;
  emDinheiro?: boolean;
  ctx?: ContextoOrcamento;
  /** Nos módulos de incêndio e de mineração o grupo começa recolhido. */
  recolhido?: boolean;
  alterar: (f: (o: OrcamentoFonte) => void) => void;
}): ReactNode {
  const o = p.valor;
  const ctx = p.ctx ?? ORCAMENTO_DESMATAMENTO;
  const artigo = ctx.tabela.startsWith("Quadro") ? "o" : "a";
  const informa = o.fonte === "orcamento_local" || o.fonte === "referencia_regional";
  const ajuda = `Indique de onde vem o preço da execução. Sem escolha, vale ${artigo} ${ctx.tabela}. Projeto aprovado, orçamento local e referência regional exigem prazo e a confirmação de que o preço inclui manutenção e monitoramento (${ctx.secao}).`;
  const corpo = (
    <>
      <Escolha campo={`${p.campo}.fonte`}
        rotulo="Fonte do orçamento"
        valor={o.fonte === "" ? null : o.fonte}
        onChange={(v) => p.alterar((x) => void (x.fonte = v))}
        opcoes={FONTES_ORCAMENTO.map((f) => ({ valor: f, rotulo: rotuloFonteOrcamento(f, ctx) }))}
      />
      {o.fonte !== "" && o.fonte !== "quadro_a7" ? (
        <>
          <CampoNumero campo={`${p.campo}.prazoAnos`} rotulo="Prazo do orçamento" unidade="anos" valor={o.prazoAnos} onChange={(n) => p.alterar((x) => void (x.prazoAnos = n))} />
          <Marcar campo={`${p.campo}.incluiManutencaoMonitoramento`} rotulo="O preço inclui manutenção e monitoramento" valor={o.incluiManutencaoMonitoramento} onChange={(b) => p.alterar((x) => void (x.incluiManutencaoMonitoramento = b))} />
        </>
      ) : null}
      {o.fonte === "orcamento_local" ? (
        <div className="parametro-grade">
          <CampoTexto campo={`${p.campo}.responsavelTecnico`} rotulo="Responsável técnico" valor={o.responsavelTecnico} onChange={(t) => p.alterar((x) => void (x.responsavelTecnico = t))} />
          <CampoTexto campo={`${p.campo}.art`} rotulo="Número da ART" valor={o.art} onChange={(t) => p.alterar((x) => void (x.art = t))} />
        </div>
      ) : null}
      {informa ? <p className="nota-lateral">O valor por hectare entra no campo de custo da etapa.</p> : null}
      {p.emDinheiro ? (
        <>
          <Marcar campo={`${p.campo}.insumosProprios`} rotulo="O orçamento parte de insumos ou mão de obra do próprio responsável" valor={o.insumosProprios} onChange={(b) => p.alterar((x) => void (x.insumosProprios = b))} />
          {o.insumosProprios ? (
            <>
              <CampoParametro campo={`${p.campo}.orcamentoTerceiro`} rotulo="Orçamento de terceiro, por hectare" unidade="R$" comDataBase modo="completo" parametro={o.orcamentoTerceiro} onChange={(n) => p.alterar((x) => void (x.orcamentoTerceiro = n))} />
              <CampoParametro campo={`${p.campo}.referenciaRegional`} rotulo="Referência regional, por hectare (sem orçamento de terceiro)" unidade="R$" comDataBase modo="completo" parametro={o.referenciaRegional} onChange={(n) => p.alterar((x) => void (x.referenciaRegional = n))} />
              <CampoParametro campo={`${p.campo}.quadroA7PorHa`} rotulo={`${ctx.tabela}, por hectare (sem orçamento de terceiro)`} unidade="R$" comDataBase modo="completo" parametro={o.quadroA7PorHa} onChange={(n) => p.alterar((x) => void (x.quadroA7PorHa = n))} />
              <p className="nota-lateral">Quem não executa não paga menos: em dinheiro vale o orçamento de terceiro ou, sem ele, o maior entre a referência regional e {artigo} {ctx.tabela}.</p>
            </>
          ) : null}
        </>
      ) : null}
    </>
  );
  if (p.recolhido)
    return (
      <details className="saiba-mais" data-grupo={p.campo} open={o.fonte !== ""}>
        <summary>{p.titulo}: {o.fonte === "" ? `sem escolha, vale ${artigo} ${ctx.tabela}` : rotuloFonteOrcamento(o.fonte, ctx)}</summary>
        <p className="ajuda">{ajuda}</p>
        {corpo}
      </details>
    );
  return (
    <Grupo titulo={p.titulo} ajuda={ajuda}>
      {corpo}
    </Grupo>
  );
}

/**
 * Afastamento motivado do dano moral coletivo (REsp 2.200.069/MT; NT 026/2026, seção 5.9; NT 027/2026 e NT 028/2026).
 * Nunca vem marcado. Sem hipótese, documento técnico, as três confirmações e a motivação, a calculadora recusa.
 */
export function CamposAfastamentoDmc(p: { valor: AfastamentoDmc; faixa3?: boolean; alterar: (f: (a: AfastamentoDmc) => void) => void }): ReactNode {
  const a = p.valor;
  const r = avaliarAfastamento(a, p.faixa3 ?? false);
  return (
    <Grupo
      titulo="Afastar o dano moral coletivo, com prova técnica"
      ajuda="O compromissário pode provar, por documento técnico juntado ao procedimento, atividade eventual ou de baixo impacto, ou infração de menor lesividade. O órgão de execução decide, com motivação escrita. Supressão para pasto ou lavoura tem fim econômico e, em regra, não se enquadra."
    >
      {p.faixa3 ? (
        <p className="nota-lateral">Na faixa 3, o afastamento do dano moral coletivo não está disponível.</p>
      ) : (
        <>
          <Marcar campo="danoMoral.afastamento.afastar" rotulo="Pedido de afastamento do dano moral coletivo" valor={a.afastar} onChange={(v) => p.alterar((x) => void (x.afastar = v))} />
          {a.afastar ? (
            <>
              <Escolha
                campo="danoMoral.afastamento.hipotese"
                rotulo="Hipótese"
                valor={a.hipotese ?? ""}
                opcoes={HIPOTESES_AFASTAMENTO.map((h) => ({ valor: h.id, rotulo: h.rotulo, detalhe: h.fonte }))}
                onChange={(v) => p.alterar((x) => void (x.hipotese = v as AfastamentoDmc["hipotese"]))}
              />
              <CampoTexto campo="danoMoral.afastamento.documento" rotulo="Documento técnico juntado ao procedimento" valor={a.documento} onChange={(v) => p.alterar((x) => void (x.documento = v))} exemplo="Laudo, número, data e autor" />
              <Marcar campo="danoMoral.afastamento.semFimEconomico" rotulo="A conduta não visou ganho econômico à custa da coletividade" valor={a.semFimEconomico} onChange={(v) => p.alterar((x) => void (x.semFimEconomico = v))} />
              <Marcar campo="danoMoral.afastamento.foraBiomaDoArt225" rotulo="A área não está em bioma do art. 225, § 4º, da Constituição" valor={a.foraBiomaDoArt225} onChange={(v) => p.alterar((x) => void (x.foraBiomaDoArt225 = v))} ajuda="No Tocantins, o bioma do art. 225, § 4º, é a porção amazônica." />
              <Marcar campo="danoMoral.afastamento.naoSoRecomposicao" rotulo="O pedido não se apoia só na possibilidade de recompor a área" valor={a.naoSoRecomposicao} onChange={(v) => p.alterar((x) => void (x.naoSoRecomposicao = v))} />
              <CampoTexto campo="danoMoral.afastamento.motivacao" rotulo="Motivação do órgão de execução" valor={a.motivacao} onChange={(v) => p.alterar((x) => void (x.motivacao = v))} linhas={3} />
              {r.estado === "recusado" ? (
                <ul className="mensagens" role="status">
                  {r.faltas.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              ) : r.estado === "afastado" ? (
                <p className="nota-lateral ok" role="status">Afastado: a parcela sai do total. {r.fundamento}.</p>
              ) : null}
            </>
          ) : null}
        </>
      )}
    </Grupo>
  );
}

/** Redução motivada da referência (NT 026/2026, seção 5.9): até 0,15, com critério e motivação. Não existe na faixa 3. */
export function CamposReducaoMotivada(p: { valor: ReducaoMotivada; alterar: (f: (r: ReducaoMotivada) => void) => void }): ReactNode {
  const v = p.valor;
  const r = avaliarReducao(v, false);
  return (
    <fieldset className="escolha">
      <legend>Redução motivada (até 0,15)</legend>
      <p className="ajuda">Cabe quando os critérios do REsp 2.200.069/MT indicam lesão menor que a da referência. Marque o critério e escreva a motivação. Sem os dois, a redução é recusada. Com os descontos de conduta, r vai a 0,40 no máximo.</p>
      <CampoNumero campo="danoMoral.referencia.reducao.valor" rotulo="Valor da redução" valor={v.valor} onChange={(x) => p.alterar((o) => void (o.valor = x))} ajuda="De 0 a 0,15. Vazio, sem redução." />
      <div className="opcoes">
        {CRITERIOS_REDUCAO.map((k) => (
          <label key={k.id} className="opcao">
            <input
              type="checkbox"
              checked={v.criterios.includes(k.id)}
              onChange={(e) => p.alterar((o) => void (o.criterios = e.target.checked ? [...o.criterios.filter((x) => x !== k.id), k.id] : o.criterios.filter((x) => x !== k.id)))}
            />
            <span>
              <span className="opcao-rotulo">{k.rotulo}</span>
            </span>
          </label>
        ))}
      </div>
      <CampoTexto campo="danoMoral.referencia.reducao.motivacao" rotulo="Motivação da redução" valor={v.motivacao} onChange={(x) => p.alterar((o) => void (o.motivacao = x))} linhas={2} />
      {r.estado === "recusada" ? (
        <ul className="mensagens" role="status">
          {r.faltas.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      ) : null}
    </fieldset>
  );
}
