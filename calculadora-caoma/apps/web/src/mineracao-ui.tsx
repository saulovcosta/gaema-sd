/**
 * Passos e resultado do módulo de mineração ilegal (NT 028/2026).
 * Só coleta entradas e mostra o que o núcleo devolve.
 */
import {
  aplicarReferenciasMineracao,
  calcularMineracao,
  INDICADORES_MINERACAO,
  quadroSensibilidade,
  VARIAVEIS_MINERACAO,
  CIRCUNSTANCIAS_DM_MINERACAO,
  componenteVazio,
  dataBR,
  exportarQualquer,
  fichaHidricaVazia,
  gerarComunicacaoMineracao,
  gerarMemoriaMineracao,
  gerarQuesitos,
  linhaVazia,
  NOME_COMPONENTE,
  nomeDoArquivo,
  numCurto,
  pagamentoVazio,
  trajetoriaSimples,
  valorFormatado,
  FRASE_CORRECAO_DMC,
} from "@caoma/core";
import type { CalculoMineracao, CasoMineracao, ComponenteLavra, Confianca, FichaHidrica, LinhaPerda, PagamentoFederal, Resposta, TipoComponente } from "@caoma/core";
import { CamposAfastamentoDmc, CampoRecuperacaoEmDinheiro } from "./comum-ui";
import { useCallback, useMemo, type ReactNode } from "react";
import { TABELAS } from "@caoma/params";
import { tabelasDeHoje } from "./tabelas";
import { hojeISO, novoId, lerOrgao } from "./armazenamento";
import { FonteProva, CampoData, CampoNumero, CampoParametro, CampoTexto, Escolha, Grupo, Marcar, Selecao } from "./campos";
import { CamposAtualizacao, BlocoAtribuicao, BlocoCenarios, BlocoDmcNaAcao, BlocoRito, CampoResposta, CamposCompensacaoPortaria, CamposRestauracaoAtiva, CircunstanciasDanoMoral, QuadroSensibilidadeBloco, Documentos, ListaAvisos, ListaParcelas } from "./comum-ui";
import { FiguraTrajetoria } from "./figura";
import { LinhaNumero, Razao } from "./numeros";

export interface PropsMineracao {
  caso: CasoMineracao;
  calc: CalculoMineracao;
  mudar: (f: (c: CasoMineracao) => void) => void;
  casoId: string;
}

export const NOMES_PASSOS_MINERACAO: Record<string, string> = {
  lavra: "Onde e quanto",
  volumes: "Volumes",
  perda: "Quanto se perdeu",
  recuperar: "Recuperar e compensar",
  agua: "Água e contaminação",
  clima: "Clima",
  proveito: "Proveito",
  dano_moral: "Dano moral coletivo",
  rito: "Rito e atribuição",
  resultado: "Resultado",
};

function Avisos({ calc, passo, casoId }: { calc: CalculoMineracao; passo: string; casoId: string }): ReactNode {
  return <ListaAvisos avisos={calc.problemas.filter((p) => p.passo === passo)} casoId={casoId} nomes={NOMES_PASSOS_MINERACAO} />;
}

const TIPOS = (Object.keys(NOME_COMPONENTE) as TipoComponente[]).map((k) => ({ valor: k, rotulo: NOME_COMPONENTE[k] }));
const CONFIANCAS = [
  { valor: "", rotulo: "Escolha" },
  { valor: "alta", rotulo: "Alta" },
  { valor: "media", rotulo: "Média" },
  { valor: "baixa", rotulo: "Baixa" },
];

function Lavra({ caso, calc, mudar, casoId }: PropsMineracao): ReactNode {
  const mudarC = (i: number, f: (x: ComponenteLavra) => void): void => mudar((c) => f(c.componentes[i]!));
  return (
    <>
      <Grupo titulo="Identificação do caso" ajuda="O caso se identifica pelo número do procedimento e pelo polígono. Não informe nome nem documento de pessoas.">
        <CampoTexto campo="identificacao.procedimento" rotulo="Número do procedimento" valor={caso.identificacao.procedimento} onChange={(v) => mudar((c) => void (c.identificacao.procedimento = v))} />
        <CampoTexto campo="identificacao.poligono" rotulo="Polígono" valor={caso.identificacao.poligono} onChange={(v) => mudar((c) => void (c.identificacao.poligono = v))} />
      </Grupo>
      <Grupo titulo="A atividade">
        <CampoTexto campo="atividade.descricao" rotulo="Descrição" valor={caso.atividade.descricao} onChange={(v) => mudar((c) => void (c.atividade.descricao = v))} exemplo="Cascalheira, areal, garimpo em aluvião, pedreira" />
        <Escolha campo="atividade.substancia"
          rotulo="Substância lavrada"
          valor={caso.atividade.substancia}
          onChange={(v) => mudar((c) => void (c.atividade.substancia = v))}
          opcoes={[
            { valor: "agregados", rotulo: "Agregados (areia, cascalho, brita)" },
            { valor: "ouro", rotulo: "Ouro", detalhe: "O resultado é piso: a contaminação fica pendente de perícia (NT 028/2026, seção 3.5)." },
            { valor: "outra", rotulo: "Outra" },
          ]}
        />
        <CampoResposta campo="atividade.licenca" rotulo="Havia licença ambiental?" valor={caso.atividade.licenca} onChange={(v) => mudar((c) => void (c.atividade.licenca = v))} />
        <CampoResposta campo="atividade.tituloMinerario" rotulo="Havia título minerário?" valor={caso.atividade.tituloMinerario} onChange={(v) => mudar((c) => void (c.atividade.tituloMinerario = v))} />
        <CampoTexto campo="atividade.condicaoInfringida" rotulo="Em que a atividade se afastou da licença ou do título" valor={caso.atividade.condicaoInfringida} onChange={(v) => mudar((c) => void (c.atividade.condicaoInfringida = v))} />
      </Grupo>
      <Grupo titulo="Datas" ajuda="t é o tempo da lavra ao acordo; D, do acordo à conclusão da reconformação com a implantação da revegetação.">
        <CampoData campo="datas.inicioLavra" rotulo="Início da lavra" valor={caso.datas.inicioLavra} onChange={(v) => mudar((c) => void (c.datas.inicioLavra = v))} />
        <Escolha campo="datas.tipoT1"
          rotulo="A segunda data é a de quê"
          valor={caso.datas.tipoT1}
          onChange={(v) => mudar((c) => void (c.datas.tipoT1 = v))}
          opcoes={[
            { valor: "acordo", rotulo: "Acordo" },
            { valor: "ajuizamento", rotulo: "Ajuizamento" },
          ]}
        />
        <CampoData campo="datas.acordo" rotulo="Data do acordo ou do ajuizamento" valor={caso.datas.acordo} onChange={(v) => mudar((c) => void (c.datas.acordo = v))} />
        <FonteProva rotulo="Fonte e prova das datas" valor={caso.datas.fonteInicio} onChange={(v) => mudar((c) => void ((c.datas.fonteInicio = v), (c.datas.fonteAcordo = v)))} />
      </Grupo>
      <Grupo titulo="Componentes da lavra" ajuda="Cava, pilhas, acessos, pátios e beneficiamento, com a área e a vegetação efetivamente suprimida em cada um. A supressão para abrir a lavra entra só aqui, uma vez.">
        {caso.componentes.map((k, i) => (
          <fieldset className="parametro" key={k.id}>
            <legend>{k.nome.trim() || NOME_COMPONENTE[k.tipo]}</legend>
            <div className="parametro-grade">
              <Selecao campo="componentes.tipo" rotulo="Tipo" valor={k.tipo} opcoes={TIPOS} onChange={(v) => mudarC(i, (x) => void (x.tipo = v as TipoComponente))} />
              <CampoTexto campo="componentes.nome" rotulo="Nome" valor={k.nome} onChange={(v) => mudarC(i, (x) => void (x.nome = v))} />
              <CampoNumero campo="componentes.areaHa" rotulo="Área do componente" unidade="ha" valor={k.areaHa} onChange={(v) => mudarC(i, (x) => void (x.areaHa = v))} />
              <CampoNumero campo="componentes.vegetacaoSuprimidaHa" rotulo="Vegetação efetivamente suprimida" unidade="ha" valor={k.vegetacaoSuprimidaHa} onChange={(v) => mudarC(i, (x) => void (x.vegetacaoSuprimidaHa = v))} ajuda="Zero se não havia vegetação." />
              <CampoTexto campo="componentes.fonte" rotulo="Fonte" valor={k.fonte} onChange={(v) => mudarC(i, (x) => void (x.fonte = v))} />
            </div>
            {caso.componentes.length > 1 ? (
              <button
                type="button"
                className="botao discreto"
                onClick={() =>
                  mudar((c) => {
                    const id = c.componentes[i]!.id;
                    c.componentes.splice(i, 1);
                    c.linhas = c.linhas.filter((l) => l.componenteId !== id);
                  })
                }
              >
                Remover {k.nome.trim() || NOME_COMPONENTE[k.tipo].toLowerCase()}
              </button>
            ) : null}
          </fieldset>
        ))}
        <button
          type="button"
          className="botao secundario"
          onClick={() =>
            mudar((c) => {
              const id = novoId();
              c.componentes.push(componenteVazio(id, "acesso"));
              c.linhas.push(linhaVazia(novoId(), id, "acesso"));
            })
          }
        >
          Incluir componente
        </button>
      </Grupo>
      <Avisos calc={calc} passo="lavra" casoId={casoId} />
    </>
  );
}

function Volumes({ caso, calc, mudar, casoId }: PropsMineracao): ReactNode {
  const v = caso.volumes;
  return (
    <>
      <Grupo titulo="Volumes" ajuda="Movimentado, aproveitável e vendido são grandezas diferentes, separadas por solo removido, estéril, rejeito, estoque e conversões de massa e volume. A memória diz qual usa em cada parcela.">
        <CampoNumero campo="volumes.movimentadoM3" rotulo="Volume movimentado" unidade="m³" valor={v.movimentadoM3} onChange={(x) => mudar((c) => void (c.volumes.movimentadoM3 = x))} />
        <CampoNumero campo="volumes.aproveitavelM3" rotulo="Volume de minério aproveitável" unidade="m³" valor={v.aproveitavelM3} onChange={(x) => mudar((c) => void (c.volumes.aproveitavelM3 = x))} />
        <CampoNumero campo="volumes.vendidoM3" rotulo="Volume vendido" unidade="m³" valor={v.vendidoM3} onChange={(x) => mudar((c) => void (c.volumes.vendidoM3 = x))} />
        <CampoTexto campo="volumes.metodo" rotulo="Método" valor={v.metodo} onChange={(x) => mudar((c) => void (c.volumes.metodo = x))} exemplo="Topografia da cava, modelos de terreno, notas de venda, CFEM" />
        <CampoTexto campo="volumes.conversoes" rotulo="Conversões" valor={v.conversoes} onChange={(x) => mudar((c) => void (c.volumes.conversoes = x))} exemplo="Densidade, empolamento" />
        <CampoTexto campo="volumes.incerteza" rotulo="Incerteza" valor={v.incerteza} onChange={(x) => mudar((c) => void (c.volumes.incerteza = x))} />
      </Grupo>
      <Avisos calc={calc} passo="volumes" casoId={casoId} />
    </>
  );
}

function Perda({ caso, calc, mudar, casoId }: PropsMineracao): ReactNode {
  const mudarL = (i: number, f: (x: LinhaPerda) => void): void => mudar((c) => f(c.linhas[i]!));
  const opcoesComp = caso.componentes.map((k) => ({ valor: k.id, rotulo: k.nome.trim() || NOME_COMPONENTE[k.tipo] }));
  const primeira = calc.linhas.find((l) => l.trajeto && l.usada);
  const fig =
    primeira?.trajeto && primeira.t !== null
      ? trajetoriaSimples({
          d: primeira.trajeto.d,
          r: primeira.trajeto.r,
          espera: primeira.trajeto.espera,
          T: primeira.trajeto.T,
          anoAcordo: primeira.t,
          evento: { nome: "Início da lavra", detalhe: dataBR(caso.datas.inicioLavra) },
          acordo: { nome: caso.datas.tipoT1 === "acordo" ? "Acordo" : "Ajuizamento", detalhe: dataBR(caso.datas.acordo) },
          fim: { nome: "Fim da recuperação", detalhe: `${numCurto(primeira.trajeto.espera + primeira.trajeto.T, 1)} anos depois` },
        })
      : null;
  return (
    <>
      <Grupo titulo="Espera até a reconformação">
        <CampoNumero campo="reconformacao.DAnos" rotulo="D: anos do acordo à conclusão da reconformação" unidade="anos" valor={caso.reconformacao.DAnos} onChange={(v) => mudar((c) => void (c.reconformacao.DAnos = v))} ajuda="Zero se a reconformação ocorre logo após o acordo." />
        <CampoTexto campo="reconformacao.fonte" rotulo="Fonte de D" valor={caso.reconformacao.fonte} onChange={(v) => mudar((c) => void (c.reconformacao.fonte = v))} exemplo="Cronograma do plano de recuperação" />
      </Grupo>
      <Grupo titulo="Linhas de perda por componente e atributo" ajuda="PI = A × d × t + A × d × D + A × (d + r) ÷ 2 × T. O valor de d depende do caso. Na cava pode chegar a 1, e acessos, pátios, pilhas e margens pedem valor próprio. Use uma linha por atributo quando os prazos divergirem.">
        {caso.linhas.map((l, i) => (
          <fieldset className="parametro" key={l.id}>
            <legend>{calc.linhas.find((x) => x.id === l.id)?.nome ?? `Linha ${i + 1}`}</legend>
            <div className="parametro-grade">
              <Selecao campo="linhas.componenteId" rotulo="Componente" valor={l.componenteId} opcoes={[{ valor: "", rotulo: "Escolha" }, ...opcoesComp]} onChange={(v) => mudarL(i, (x) => void (x.componenteId = v))} />
              <CampoTexto campo="linhas.atributo" rotulo="Atributo" valor={l.atributo} onChange={(v) => mudarL(i, (x) => void (x.atributo = v))} exemplo="Solo, relevo, vegetação" />
              <CampoNumero campo="linhas.d" rotulo="Quanto dos serviços se perdeu (d)" percentual valor={l.d} onChange={(v) => mudarL(i, (x) => void (x.d = v))} />
              <CampoNumero campo="linhas.T" rotulo="Horizonte de recuperação depois da reconformação (T)" unidade="anos" valor={l.T} onChange={(v) => mudarL(i, (x) => void (x.T = v))} />
              <CampoNumero campo="linhas.r" rotulo="Quanto não voltará (r)" percentual valor={l.r} onChange={(v) => mudarL(i, (x) => void (x.r = v))} />
              <CampoData campo="linhas.inicioLavra" rotulo="Início da lavra neste componente (se por etapa)" valor={l.inicioLavra} onChange={(v) => mudarL(i, (x) => void (x.inicioLavra = v))} />
              {caso.agregacao.regra === "pesos" ? <CampoNumero campo="linhas.peso" rotulo="Peso do atributo no componente" valor={l.peso} onChange={(v) => mudarL(i, (x) => void (x.peso = v))} ajuda="Entre 0 e 1; os pesos do componente somam 1." /> : null}
              <Selecao campo="linhas.confianca" rotulo="Grau de confiança" valor={l.confianca ?? ""} opcoes={CONFIANCAS} onChange={(v) => mudarL(i, (x) => void (x.confianca = v === "" ? null : (v as Confianca)))} />
              <CampoTexto campo="linhas.fonte" rotulo="Fonte (parecer)" valor={l.fonte} onChange={(v) => mudarL(i, (x) => void (x.fonte = v))} />
            </div>
            {caso.linhas.length > 1 ? (
              <button type="button" className="botao discreto" onClick={() => mudar((c) => void c.linhas.splice(i, 1))}>
                Remover a linha {i + 1}
              </button>
            ) : null}
          </fieldset>
        ))}
        <button type="button" className="botao secundario" onClick={() => mudar((c) => void c.linhas.push(linhaVazia(novoId(), c.componentes[0]?.id ?? "")))}>
          Incluir linha (outro atributo)
        </button>
        <details className="saiba-mais" open={caso.agregacao.regra === "pesos"}>
        <summary>Pesos e agregação (modo completo)</summary>
        <Escolha campo="agregacao.regra"
          rotulo="Regra de agregação, quando um componente tem mais de um atributo"
          valor={caso.agregacao.regra}
          onChange={(v) => mudar((c) => void (c.agregacao.regra = v))}
          opcoes={[
            { valor: "maior_por_componente", rotulo: "Entra a linha de maior perda", detalhe: "As demais ficam registradas e não se somam." },
            { valor: "pesos", rotulo: "Agregar com pesos declarados", detalhe: "Os pesos de cada componente devem somar 1; exige justificativa no parecer (NT 028/2026, seção 3.3)." },
          ]}
          ajuda="Na falta de regra própria no parecer, entra em cada componente a linha do atributo de maior perda (NT 028/2026, seção 3.3)."
        />
        {caso.agregacao.regra === "pesos" ? <CampoTexto campo="agregacao.justificativa" rotulo="Justificativa dos pesos" valor={caso.agregacao.justificativa} onChange={(v) => mudar((c) => void (c.agregacao.justificativa = v))} linhas={2} /> : null}
        </details>
      </Grupo>
      <FiguraTrajetoria t={fig} titulo={primeira ? `A perda ao longo do tempo: ${primeira.nome}` : undefined} texto={calc.perda ? `: ${valorFormatado(calc.perda.passada)} até o acordo e ${valorFormatado(calc.perda.futura)} depois.` : "."} vazio="O desenho aparece quando houver as datas, D e uma linha completa." />
      {calc.perda ? (
        <Razao titulo="Perda em hectares-ano">
          <LinhaNumero numero={calc.perda.passada} />
          <LinhaNumero numero={calc.perda.futura} />
          <LinhaNumero numero={calc.perda.interina} forte />
          <LinhaNumero numero={calc.perda.residualEquivalente} />
        </Razao>
      ) : null}
      <Avisos calc={calc} passo="perda" casoId={casoId} />
    </>
  );
}

function Recuperar({ caso, calc, mudar, casoId }: PropsMineracao): ReactNode {
  return (
    <>
      <Grupo titulo="Plano de recuperação de área degradada" ajuda="Obrigação de fazer: reconformação, estabilização de taludes, drenagem, recomposição do solo e revegetação, com uso final, cronograma e indicadores. O orçamento dimensiona a garantia e não quita as demais parcelas.">
        <CampoTexto campo="recuperacao.plano" rotulo="Plano" valor={caso.recuperacao.plano} onChange={(v) => mudar((c) => void (c.recuperacao.plano = v))} linhas={2} />
        <CampoResposta campo="recuperacao.planoAprovado" rotulo="Há plano aprovado pelo órgão ambiental?" valor={caso.recuperacao.planoAprovado} onChange={(v) => mudar((c) => void (c.recuperacao.planoAprovado = v))} />
        <CampoParametro campo="recuperacao.orcamentoTotal" rotulo="Orçamento total do plano (prevalece)" unidade="R$" comDataBase modo="completo" parametro={caso.recuperacao.orcamentoTotal} onChange={(n) => mudar((c) => void (c.recuperacao.orcamentoTotal = n))} />
        <CampoParametro campo="recuperacao.orcamentoPorHa" rotulo="Ou: orçamento por hectare" unidade="R$/ha" comDataBase modo="completo" parametro={caso.recuperacao.orcamentoPorHa} onChange={(n) => mudar((c) => void (c.recuperacao.orcamentoPorHa = n))} />
        <CampoRecuperacaoEmDinheiro valor={caso.recuperacao.emDinheiro} onChange={(v) => mudar((c) => void (c.recuperacao.emDinheiro = v))} />
      </Grupo>
      {caso.componentes.some((k) => k.tipo === "cava_alagada") ? (
        <Grupo titulo="Cava alagada mantida pelo plano" ajuda="A cava convertida em lago não equivale automaticamente ao ecossistema anterior, e a perda integral e perpétua exige demonstração. Se o plano admitir a permanência, exige-se demonstração técnica destes três pontos, e o déficit residual dos serviços terrestres suprimidos continua apurado (NT 028/2026, seção 3.4).">
          <CampoResposta campo="cavaAlagada.estabilidadeMargens" rotulo="Estabilidade das margens demonstrada?" valor={caso.cavaAlagada.estabilidadeMargens} onChange={(v) => mudar((c) => void (c.cavaAlagada.estabilidadeMargens = v))} />
          <CampoResposta campo="cavaAlagada.seguranca" rotulo="Segurança contra acidentes demonstrada?" valor={caso.cavaAlagada.seguranca} onChange={(v) => mudar((c) => void (c.cavaAlagada.seguranca = v))} />
          <CampoResposta campo="cavaAlagada.semContaminacaoLencol" rotulo="Ausência de contaminação do lençol freático demonstrada?" valor={caso.cavaAlagada.semContaminacaoLencol} onChange={(v) => mudar((c) => void (c.cavaAlagada.semContaminacaoLencol = v))} />
        </Grupo>
      ) : null}
      <Grupo titulo="Compensação da perda (restauração adicional)" ajuda="Um hectare de projeto devolve 20,25 hectares-ano em 30 anos, sem desconto; o resíduo pede área equivalente ÷ 0,9. O projeto de vegetação não basta para provar a reposição de solo, de função hídrica ou de relevo.">
        <Escolha campo="compensacao.forma"
          rotulo="Forma"
          valor={caso.compensacao.forma}
          onChange={(v) => mudar((c) => void (c.compensacao.forma = v))}
          opcoes={[
            { valor: "especie", rotulo: "Em espécie" },
            { valor: "dinheiro", rotulo: "Em dinheiro, pelo custo do projeto" },
          ]}
        />
        <CamposCompensacaoPortaria valor={caso.compensacao} alterar={(f) => mudar((c) => f(c.compensacao))} />
      </Grupo>
      {calc.compensacao || calc.recuperacao ? (
        <Razao titulo="Recuperação e compensação">
          <LinhaNumero numero={calc.recuperacao} />
          <LinhaNumero numero={calc.compensacao?.areaPerda} />
          <LinhaNumero numero={calc.compensacao?.areaResiduo} />
          <LinhaNumero numero={calc.compensacao?.areaTotal} forte />
          <LinhaNumero numero={calc.compensacao?.custo} />
        </Razao>
      ) : null}
      <CamposRestauracaoAtiva valor={caso.restauracaoAtiva} resultado={calc.restauracao} fonte="NT 028/2026, seções 3.2 e 3.6" alterar={(f) => mudar((c) => f(c.restauracaoAtiva))} />
      <Avisos calc={calc} passo="recuperar" casoId={casoId} />
    </>
  );
}

function Agua({ caso, calc, mudar, casoId }: PropsMineracao): ReactNode {
  const mudarF = (i: number, f: (x: FichaHidrica) => void): void => mudar((c) => f(c.agua.fichas[i]!));
  const campos: [keyof FichaHidrica, string][] = [
    ["trecho", "Trecho"],
    ["atributo", "Atributo"],
    ["conexaoJusante", "Conexão a jusante"],
    ["extensao", "Extensão"],
    ["volumeSedimentado", "Volume sedimentado"],
    ["duracao", "Duração"],
    ["receptor", "Receptor afetado"],
    ["evidencia", "Evidência de alteração"],
    ["referencia", "Referência de comparação"],
  ];
  return (
    <>
      <Grupo titulo="Dano aos recursos hídricos" ajuda="Ficha própria por trecho e atributo, sem conversão em hectare-ano. A parcela fica não quantificada.">
        <CampoResposta campo="agua.atingida" rotulo="Houve carreamento de sedimentos, assoreamento ou alteração do leito?" valor={caso.agua.atingida} onChange={(v) => mudar((c) => void (c.agua.atingida = v))} />
        {caso.agua.fichas.map((f, i) => (
          <fieldset className="parametro" key={f.id}>
            <legend>{f.trecho.trim() || `Trecho ${i + 1}`}</legend>
            <div className="parametro-grade">
              {campos.map(([k, rotulo]) => (
                <CampoTexto key={k} campo={`agua.fichas.${String(k)}`} rotulo={rotulo} valor={String(f[k])} onChange={(v) => mudarF(i, (x) => void ((x as unknown as Record<string, string>)[k] = v))} />
              ))}
              <Selecao campo="agua.fichas.fonteCessada"
                rotulo="A fonte de sedimentos cessou?"
                valor={f.fonteCessada}
                opcoes={[
                  { valor: "sim", rotulo: "Sim" },
                  { valor: "nao", rotulo: "Não, persiste" },
                  { valor: "nao_apurado", rotulo: "Não apurado" },
                ]}
                onChange={(v) => mudarF(i, (x) => void (x.fonteCessada = v as Resposta))}
              />
            </div>
            <button type="button" className="botao discreto" onClick={() => mudar((c) => void c.agua.fichas.splice(i, 1))}>
              Remover {f.trecho.trim() || `o trecho ${i + 1}`}
            </button>
          </fieldset>
        ))}
        <button type="button" className="botao secundario" onClick={() => mudar((c) => void c.agua.fichas.push(fichaHidricaVazia(novoId())))}>
          Incluir ficha de trecho
        </button>
      </Grupo>
      <Grupo titulo="Contaminação e rejeitos" ajuda="Indício de mercúrio, cianeto ou outro tóxico, ou estrutura de rejeitos, aciona a perícia: a parcela fica pendente de perícia, nunca zero, e o caso vai à faixa 3.">
        <CampoResposta campo="agua.toxico" rotulo="Há indício de mercúrio, cianeto ou outro produto tóxico?" valor={caso.agua.toxico} onChange={(v) => mudar((c) => void (c.agua.toxico = v))} />
        <CampoResposta campo="agua.rejeitos" rotulo="Há barragem ou bacia de rejeitos?" valor={caso.agua.rejeitos} onChange={(v) => mudar((c) => void (c.agua.rejeitos = v))} />
        <CampoResposta campo="agua.contaminacao" rotulo="Há contaminação de água ou de solo?" valor={caso.agua.contaminacao} onChange={(v) => mudar((c) => void (c.agua.contaminacao = v))} />
      </Grupo>
      <Avisos calc={calc} passo="agua" casoId={casoId} />
    </>
  );
}

function Clima({ caso, calc, mudar, casoId }: PropsMineracao): ReactNode {
  const cc = caso.clima.contaCarbono;
  return (
    <>
      <Grupo titulo="Emissão da vegetação suprimida" ajuda={`DC = A_suprimida × C × 3,67 × P. A área é só a da vegetação efetivamente suprimida (soma dos componentes: ${calc.areaSuprimida === null ? "falta informar" : `${numCurto(calc.areaSuprimida, 4)} ha`}). O carbono do solo fica fora.`}>
        <CampoParametro campo="clima.estoqueC" rotulo="C: estoque de carbono" unidade="tC/ha" modo="completo" parametro={caso.clima.estoqueC} onChange={(n) => mudar((c) => void (c.clima.estoqueC = n))} ajuda="De preferência pela calculadora de carbono do IPAM, como orienta o Protocolo do CNJ." />
        <CampoParametro campo="clima.preco" rotulo="Preço por tonelada" unidade="US$/tCO₂e" modo="completo" parametro={caso.clima.preco} onChange={(n) => mudar((c) => void (c.clima.preco = n))} ajuda="Mínimo de referência do Protocolo do CNJ: US$ 5,00." />
      </Grupo>
      <CamposAtualizacao cambio={caso.clima.cambio} atualizacao={caso.atualizacao} formas={(calc.cenarios ?? []).map((x) => ({ titulo: x.titulo, atualizacao: x.atualizacao }))} hoje={hojeISO()} modo="completo" nomeEvento="data do início da lavra" dataEvento={caso.datas.inicioLavra} mudarCambio={(n) => mudar((c) => void (c.clima.cambio = n))} mudar={(f) => mudar((c) => f(c.atualizacao))} />
      <Grupo titulo="Conta de carbono (cumprimento em espécie)" ajuda="A recuperação não reduz a parcela. O carbono que a vegetação voltar a fixar, sob proteção permanente, só cumpre a parcela por medição nos marcos, com garantia do saldo desde a assinatura.">
        <CampoNumero campo="clima.contaCarbono.fixacaoPrevistaTCO2" rotulo="Fixação prevista (projeção)" unidade="tCO₂" valor={cc.fixacaoPrevistaTCO2} onChange={(v) => mudar((c) => void (c.clima.contaCarbono.fixacaoPrevistaTCO2 = v))} />
        <CampoResposta campo="clima.contaCarbono.protecaoPermanente" rotulo="As áreas terão proteção permanente?" valor={cc.protecaoPermanente} onChange={(v) => mudar((c) => void (c.clima.contaCarbono.protecaoPermanente = v))} />
        <Marcar campo="clima.contaCarbono.declaracaoNaoDuplaImputacao" rotulo="As mesmas toneladas não serão imputadas a outra parcela nem a outro acordo" valor={cc.declaracaoNaoDuplaImputacao} onChange={(v) => mudar((c) => void (c.clima.contaCarbono.declaracaoNaoDuplaImputacao = v))} />
        <CampoTexto campo="clima.contaCarbono.metodo" rotulo="Método de medição nos marcos" valor={cc.metodo} onChange={(v) => mudar((c) => void (c.clima.contaCarbono.metodo = v))} />
      </Grupo>
      {calc.clima ? (
        <Razao titulo="Dano climático">
          <LinhaNumero numero={calc.clima.emissao} />
          <LinhaNumero numero={calc.clima.precoReaisPorT} />
          <LinhaNumero numero={calc.clima.valorIntegral} forte />
          <LinhaNumero numero={calc.clima.creditoPrevisto} />
        </Razao>
      ) : null}
      <Avisos calc={calc} passo="clima" casoId={casoId} />
    </>
  );
}

function Proveito({ caso, calc, mudar, casoId }: PropsMineracao): ReactNode {
  const pv = caso.proveito;
  const mudarP = (i: number, f: (x: PagamentoFederal) => void): void => mudar((c) => f(c.proveito.pagamentosFederais[i]!));
  return (
    <>
      <Grupo titulo="O responsável lucrou?" ajuda="Uma medida só: lucro com a venda (volume vendido × (preço − custo), provados) ou custos evitados de licenciamento e controle. O custo do plano de recuperação não volta como custo evitado.">
        <Escolha campo="proveito.estado"
          rotulo="Situação do proveito"
          valor={pv.estado}
          onChange={(v) => mudar((c) => void (c.proveito.estado = v))}
          opcoes={[
            { valor: "comprovado", rotulo: "Comprovado" },
            { valor: "nao_apurado", rotulo: "Não apurado", detalhe: "Fica não quantificado; não se presume." },
            { valor: "inexistente", rotulo: "Inexistente", detalhe: "Indique a prova." },
          ]}
        />
        {pv.estado === "comprovado" ? (
          <>
            <Escolha campo="proveito.medida"
              rotulo="Medida"
              valor={pv.medida}
              onChange={(v) => mudar((c) => void (c.proveito.medida = v))}
              opcoes={[
                { valor: "lucro_venda", rotulo: "Lucro com a venda do minério" },
                { valor: "custos_evitados", rotulo: "Custos evitados de licenciamento e de controle ambiental" },
              ]}
            />
            {pv.medida === "lucro_venda" ? (
              <>
                <CampoResposta campo="proveito.volumeVendidoProvado" rotulo="O volume vendido está demonstrado?" valor={pv.volumeVendidoProvado} onChange={(v) => mudar((c) => void (c.proveito.volumeVendidoProvado = v))} ajuda="Notas fiscais, contratos, registros de transporte, declarações à ANM." />
                <Escolha campo="proveito.origemPreco"
                  rotulo="Origem do preço"
                  valor={pv.origemPreco}
                  onChange={(v) => mudar((c) => void (c.proveito.origemPreco = v))}
                  opcoes={[
                    { valor: "nota_venda", rotulo: "Nota de venda" },
                    { valor: "preco_oficial", rotulo: "Preço oficial de referência", detalhe: "Só supre a nota com volume vendido provado." },
                  ]}
                />
                <CampoParametro campo="proveito.precoPorM3" rotulo="Preço por metro cúbico" unidade="R$/m³" comDataBase modo="completo" parametro={pv.precoPorM3} onChange={(n) => mudar((c) => void (c.proveito.precoPorM3 = n))} />
                <CampoParametro campo="proveito.custoPorM3" rotulo="Custo operacional comprovado por metro cúbico" unidade="R$/m³" comDataBase modo="completo" parametro={pv.custoPorM3} onChange={(n) => mudar((c) => void (c.proveito.custoPorM3 = n))} />
              </>
            ) : null}
            {pv.medida === "custos_evitados" ? <CampoParametro campo="proveito.custosEvitados" rotulo="Custos evitados" unidade="R$" comDataBase modo="completo" parametro={pv.custosEvitados} onChange={(n) => mudar((c) => void (c.proveito.custosEvitados = n))} /> : null}
          </>
        ) : null}
        <CampoTexto campo="proveito.prova" rotulo="Prova" valor={pv.prova} onChange={(v) => mudar((c) => void (c.proveito.prova = v))} linhas={2} />
      </Grupo>
      <Grupo titulo="Pagamentos na esfera federal" ajuda="Abate-se só o que a União recuperou pelo mesmo objeto, com documento e decisão de identidade, até o limite do proveito, nunca negativo. A CFEM nunca se deduz. Os valores ficam guardados à parte.">
        {pv.pagamentosFederais.map((pg, i) => (
          <fieldset className="parametro" key={pg.id}>
            <legend>{pg.objeto.trim() || `Pagamento ${i + 1}`}</legend>
            <div className="parametro-grade">
              <Escolha campo="proveito.pagamentosFederais.tipo"
                rotulo="Tipo"
                valor={pg.tipo}
                onChange={(v) => mudarP(i, (x) => void (x.tipo = v))}
                opcoes={[
                  { valor: "restituicao", rotulo: "Restituição à União pelo mesmo objeto" },
                  { valor: "cfem", rotulo: "CFEM", detalhe: "Não se abate." },
                ]}
              />
              <CampoTexto campo="proveito.pagamentosFederais.objeto" rotulo="Objeto" valor={pg.objeto} onChange={(v) => mudarP(i, (x) => void (x.objeto = v))} />
              <CampoTexto campo="proveito.pagamentosFederais.periodo" rotulo="Período" valor={pg.periodo} onChange={(v) => mudarP(i, (x) => void (x.periodo = v))} />
              <CampoTexto campo="proveito.pagamentosFederais.quantidade" rotulo="Quantidade" valor={pg.quantidade} onChange={(v) => mudarP(i, (x) => void (x.quantidade = v))} />
              <CampoNumero campo="proveito.pagamentosFederais.valor" rotulo="Valor efetivamente satisfeito" unidade="R$" valor={pg.valor} onChange={(v) => mudarP(i, (x) => void (x.valor = v))} />
              <CampoTexto campo="proveito.pagamentosFederais.documento" rotulo="Documento (recolhimento, título ou acordo)" valor={pg.documento} onChange={(v) => mudarP(i, (x) => void (x.documento = v))} />
              <Marcar campo="proveito.pagamentosFederais.identidadeReconhecida" rotulo="Há decisão que reconhece a identidade do objeto" valor={pg.identidadeReconhecida} onChange={(v) => mudarP(i, (x) => void (x.identidadeReconhecida = v))} />
              <CampoTexto campo="proveito.pagamentosFederais.decisao" rotulo="Decisão" valor={pg.decisao} onChange={(v) => mudarP(i, (x) => void (x.decisao = v))} />
            </div>
            <button type="button" className="botao discreto" onClick={() => mudar((c) => void c.proveito.pagamentosFederais.splice(i, 1))}>
              Remover {pg.objeto.trim() || `o pagamento ${i + 1}`}
            </button>
          </fieldset>
        ))}
        <button type="button" className="botao secundario" onClick={() => mudar((c) => void c.proveito.pagamentosFederais.push(pagamentoVazio(novoId())))}>
          Incluir pagamento federal
        </button>
      </Grupo>
      {calc.proveito.bruto ? (
        <Razao titulo="Proveito">
          <LinhaNumero numero={calc.proveito.bruto} />
          <LinhaNumero numero={calc.proveito.deducao} />
          <LinhaNumero numero={calc.proveito.exigivel} forte />
        </Razao>
      ) : null}
      {calc.proveito.naoAbatidos.length ? (
        <ul className="lista-curta recusados">
          {calc.proveito.naoAbatidos.map((x) => (
            <li key={x.pagamento.id}>
              {x.pagamento.objeto || "Pagamento"}: não abatido. {x.motivo}
            </li>
          ))}
        </ul>
      ) : null}
      <Avisos calc={calc} passo="proveito" casoId={casoId} />
    </>
  );
}

function DanoMoral({ caso, calc, mudar, casoId }: PropsMineracao): ReactNode {
  const dm = caso.danoMoral;
  return (
    <>
      <Grupo titulo="Há dano moral coletivo?" ajuda="Arbitrado com motivação própria, pelos critérios do REsp 2.200.069/MT. O valor arbitrado soma-se ao desembolso.">
        <CampoTexto campo="danoMoral.contribuicaoCausal" rotulo="Contribuição causal" valor={dm.contribuicaoCausal} onChange={(v) => mudar((c) => void (c.danoMoral.contribuicaoCausal = v))} linhas={2} />
        <CampoTexto campo="danoMoral.situacaoSocioeconomica" rotulo="Situação socioeconômica" valor={dm.situacaoSocioeconomica} onChange={(v) => mudar((c) => void (c.danoMoral.situacaoSocioeconomica = v))} linhas={2} />
        <CampoTexto campo="danoMoral.extensaoPerenidade" rotulo="Extensão e perenidade do dano" valor={dm.extensaoPerenidade} onChange={(v) => mudar((c) => void (c.danoMoral.extensaoPerenidade = v))} linhas={2} />
        <CampoTexto campo="danoMoral.gravidadeCulpa" rotulo="Gravidade da culpa" valor={dm.gravidadeCulpa} onChange={(v) => mudar((c) => void (c.danoMoral.gravidadeCulpa = v))} linhas={2} />
        <CampoTexto campo="danoMoral.proveitoObtido" rotulo="Proveito obtido" valor={dm.proveitoObtido} onChange={(v) => mudar((c) => void (c.danoMoral.proveitoObtido = v))} linhas={2} />
        <CampoNumero campo="danoMoral.valorArbitrado" rotulo="Valor arbitrado" unidade="R$" valor={dm.valorArbitrado} onChange={(v) => mudar((c) => void (c.danoMoral.valorArbitrado = v))} />
        <CampoData campo="danoMoral.dataBase" rotulo="Data-base do valor arbitrado" valor={dm.dataBase} onChange={(v) => mudar((c) => void (c.danoMoral.dataBase = v))} />
      </Grupo>
      <p className="ajuda">{FRASE_CORRECAO_DMC}</p>
      <CamposAfastamentoDmc valor={dm.afastamento} alterar={(f) => mudar((c) => f(c.danoMoral.afastamento))} />
      <CircunstanciasDanoMoral lista={CIRCUNSTANCIAS_DM_MINERACAO} valor={dm.circunstancias} fonte="NT 028/2026, seção 3.8" onChange={(id, v) => mudar((c) => void (c.danoMoral.circunstancias[id] = v))} />
      <Grupo titulo="Outras esferas">
        <CampoNumero campo="multaInformada" rotulo="Multa administrativa (só registro)" unidade="R$" valor={caso.multaInformada} onChange={(v) => mudar((c) => void (c.multaInformada = v))} />
      </Grupo>
      <Avisos calc={calc} passo="dano_moral" casoId={casoId} />
    </>
  );
}

function Rito({ caso, calc, mudar, casoId }: PropsMineracao): ReactNode {
  type Chave = keyof CasoMineracao["rito"];
  const perguntas: [Chave, string][] = [
    ["agregadosCeuAberto", "É extração a céu aberto de areia, cascalho, argila, saibro ou pedra para a construção civil, em terra firme?"],
    ["garimpo", "É garimpo?"],
    ["beneficiamentoDocumentado", "Se garimpo: o método de beneficiamento está documentado, sem produto tóxico?"],
    ["app", "A lavra atingiu área de preservação permanente?"],
    ["reservaLegal", "A lavra atingiu reserva legal?"],
    ["leito", "A lavra atingiu leito de curso d’água?"],
    ["explosivo", "Houve uso de explosivo?"],
    ["quimico", "Houve uso de produto químico?"],
    ["lencol", "Houve afloramento do lençol freático?"],
    ["taludeErosao", "Há talude instável ou erosão ativa?"],
    ["efeitoExterno", "Há efeito fora do polígono?"],
    ["uc", "A lavra está em unidade de conservação?"],
    ["territorioTradicional", "A lavra está em território tradicional?"],
    ["eia", "O empreendimento é sujeito a estudo de impacto ambiental?"],
  ];
  const a = caso.atribuicao;
  return (
    <>
      <Grupo titulo="Circunstâncias do rito" ajuda="Sim, não ou não apurado, com a evidência. O rito simplificado só se adota quando o diagnóstico documentar os requisitos da faixa 1. Os dados de contaminação vêm do passo da água.">
        {perguntas.map(([k, rotulo]) => (
          <CampoResposta campo="rito[k]" key={k} rotulo={rotulo} valor={caso.rito[k]} onChange={(v) => mudar((c) => void (c.rito[k] = v))} />
        ))}
      </Grupo>
      <Grupo titulo="Dados da atribuição" ajuda="O critério da supressão prevalece: a lavra cuja supressão atinja o limite regional segue esse critério. A necessidade de perícia não encaminha o caso à Regional nem ao Gaema.">
        <CampoResposta campo="atribuicao.grandePorte" rotulo="Empreendimento de grande porte sujeito a EIA ou a licenciamento estadual que não seja simplificado nem por adesão?" valor={a.grandePorte} onChange={(v) => mudar((c) => void (c.atribuicao.grandePorte = v))} />
        <CampoNumero campo="atribuicao.supressaoAppHa" rotulo="Supressão ilegal para a lavra em área de preservação permanente" unidade="ha" valor={a.supressaoAppHa} onChange={(v) => mudar((c) => void (c.atribuicao.supressaoAppHa = v))} />
        <CampoNumero campo="atribuicao.supressaoSemAutorizacaoHa" rotulo="Supressão sem autorização para a lavra" unidade="ha" valor={a.supressaoSemAutorizacaoHa} onChange={(v) => mudar((c) => void (c.atribuicao.supressaoSemAutorizacaoHa = v))} />
        <CampoResposta campo="atribuicao.grandeEscala" rotulo="Degradação de solos por atividade minerária de grande escala?" valor={a.grandeEscala} onChange={(v) => mudar((c) => void (c.atribuicao.grandeEscala = v))} ajuda="Gaema, frente de solos degradados: sem critério automático de área, por encaminhamento com anuência do promotor natural." />
        {a.grandeEscala.resposta === "sim" ? (
          <>
            <CampoResposta campo="atribuicao.anuenciaPromotorNatural" rotulo="Há anuência do promotor natural?" valor={a.anuenciaPromotorNatural} onChange={(v) => mudar((c) => void (c.atribuicao.anuenciaPromotorNatural = v))} />
            <CampoTexto campo="atribuicao.descricao.extensaoDireta" rotulo="Extensão direta" valor={a.descricao.extensaoDireta} onChange={(v) => mudar((c) => void (c.atribuicao.descricao.extensaoDireta = v))} />
            <CampoTexto campo="atribuicao.descricao.extensaoIndireta" rotulo="Extensão indireta" valor={a.descricao.extensaoIndireta} onChange={(v) => mudar((c) => void (c.atribuicao.descricao.extensaoIndireta = v))} />
            <CampoTexto campo="atribuicao.descricao.volume" rotulo="Volume" valor={a.descricao.volume} onChange={(v) => mudar((c) => void (c.atribuicao.descricao.volume = v))} />
            <CampoTexto campo="atribuicao.descricao.frentes" rotulo="Número de frentes" valor={a.descricao.frentes} onChange={(v) => mudar((c) => void (c.atribuicao.descricao.frentes = v))} />
            <CampoTexto campo="atribuicao.descricao.magnitude" rotulo="Magnitude da degradação" valor={a.descricao.magnitude} onChange={(v) => mudar((c) => void (c.atribuicao.descricao.magnitude = v))} />
          </>
        ) : null}
      </Grupo>
      <Grupo titulo="Bens da União diversos do minério" ajuda="Rio que banhe mais de um Estado (CF, art. 20, III), terra indígena (art. 20, XI) ou unidade de conservação federal: examinar a atuação conjunta com o Ministério Público Federal.">
        <CampoResposta campo="uniao.rioFederal" rotulo="A lavra ou a dragagem atingiu rio que banhe mais de um Estado?" valor={caso.uniao.rioFederal} onChange={(v) => mudar((c) => void (c.uniao.rioFederal = v))} />
        <CampoResposta campo="uniao.terraIndigena" rotulo="Atingiu terra tradicionalmente ocupada por indígenas?" valor={caso.uniao.terraIndigena} onChange={(v) => mudar((c) => void (c.uniao.terraIndigena = v))} />
        <CampoResposta campo="uniao.ucFederal" rotulo="Atingiu unidade de conservação federal?" valor={caso.uniao.ucFederal} onChange={(v) => mudar((c) => void (c.uniao.ucFederal = v))} />
      </Grupo>
      {calc.alertaUniao.map((x) => (
        <p className="nota-lateral" key={x} data-alerta="uniao">
          {x}
        </p>
      ))}
      <div className="rito-atribuicao">
        <BlocoRito rito={calc.rito} />
        <BlocoAtribuicao atribuicao={calc.atribuicao} />
      </div>
      <Avisos calc={calc} passo="rito" casoId={casoId} />
    </>
  );
}

function Resultado({ caso, calc, casoId }: PropsMineracao): ReactNode {
  const meta = useMemo(() => ({ dataEmissao: hojeISO(), versaoAplicativo: __VERSAO_APLICATIVO__, orgao: lerOrgao() }), []);
  const quadroMin = useCallback(
    (v: number) => quadroSensibilidade(aplicarReferenciasMineracao(caso, tabelasDeHoje()), calcularMineracao, (c) => JSON.parse(JSON.stringify(c)) as typeof c, VARIAVEIS_MINERACAO, INDICADORES_MINERACAO, v),
    [caso],
  );
  const itens = useMemo(
    () => [
      { id: "memoria", rotulo: "Memória de cálculo", sufixo: "memoria-de-calculo", doc: gerarMemoriaMineracao(caso, calc, meta) },
      { id: "quesitos", rotulo: "Quesitos", sufixo: "quesitos", doc: gerarQuesitos("mineracao", caso, meta) },
      { id: "comunicacao", rotulo: "Comunicação à ANM e ao MPF", sufixo: "comunicacao-anm-mpf", doc: gerarComunicacaoMineracao(caso, calc, meta) },
    ],
    [caso, calc, meta],
  );
  const erros = calc.problemas.filter((p) => p.nivel === "erro");
  return (
    <>
      {erros.length ? (
        <section className="bloqueio" role="alert">
          <h2>{erros.length === 1 ? "Falta 1 resposta para fechar a conta" : `Faltam ${erros.length} respostas para fechar a conta`}</h2>
          <p>A memória sai parcial, com o rótulo de cada parcela em aberto. Cada item leva ao passo em que a resposta é dada.</p>
        </section>
      ) : null}
      <ListaAvisos avisos={erros} titulo="O que falta preencher" casoId={casoId} nomes={NOMES_PASSOS_MINERACAO} />
      {calc.alertaUniao.map((x) => (
        <p className="nota-lateral" key={x}>
          {x}
        </p>
      ))}
      {calc.piso ? (
        <p className="nota-lateral" data-aviso="piso">
          {calc.piso}
        </p>
      ) : null}
      {erros.length ? (
        <p className="cenarios-explica parcial" data-aviso="incompleto">Cálculo incompleto: as formas de cumprir aparecem quando as pendências acima forem resolvidas.</p>
      ) : (
      <BlocoCenarios
        titulo="Três formas de cumprir"
        explica="O plano de recuperação e o proveito são iguais nos três. Muda a forma de cumprir a compensação e a parcela do clima."
        aviso="Subtotal antes de monitoramento e garantia."
        parcial={calc.cenarios.some((c) => c.parcial)}
        colunas={calc.cenarios.map((c) => ({
          id: c.id,
          titulo: c.titulo,
          descricao: c.descricao,
          linhas: [
            { rotulo: "Serviço executado pelo responsável (custo estimado)", numero: c.fazer },
            { rotulo: "Clima, a pagar em dinheiro", numero: c.climaDinheiro },
            { rotulo: "A pagar em dinheiro, antes do dano moral coletivo", numero: c.dinheiro, campo: "dinheiro" },
            { rotulo: "Subtotal antes do dano moral coletivo", numero: c.esforco, campo: "esforco" },
            { rotulo: `Desembolso em dinheiro ${c.comDmc.dmc.com}`, numero: c.comDmc.dinheiroComDmc, classe: "total" as const, campo: "dinheiro-dmc", vazio: "falta arbitrar o dano moral coletivo" },
            { rotulo: `Esforço total ${c.comDmc.dmc.com}`, numero: c.comDmc.esforcoComDmc, classe: "soma" as const, campo: "esforco-dmc", vazio: "falta arbitrar o dano moral coletivo" },
            { rotulo: "Subtotal por hectare, antes do dano moral coletivo", numero: c.esforcoPorHa },
          ],
          notas: c.notas,
          origem: c.climaDinheiro ? [{ numero: c.climaDinheiro, nome: "o clima em dinheiro" }] : [],
        }))}
      />
      )}
      {calc.cenarios[0] ? <BlocoDmcNaAcao dmc={calc.cenarios[0].comDmc.dmc} juros={caso.atualizacao?.jurosDmcAcao ?? null} evento={caso.datas.inicioLavra} secao="NT 028/2026, seção 2" /> : null}
      <ListaParcelas parcelas={calc.parcelas} />
      <div className="rito-atribuicao">
        <BlocoRito rito={calc.rito} />
        <BlocoAtribuicao atribuicao={calc.atribuicao} />
      </div>
      <ListaAvisos avisos={calc.problemas.filter((p) => p.passo === "resultado")} titulo="Avisos do resultado" />
      <QuadroSensibilidadeBloco calcularQuadro={quadroMin} />
      <Documentos itens={itens} nomeArquivo={(s, e) => nomeDoArquivo(caso, s, e)} textoDoCaso={() => exportarQualquer(caso)} />
    </>
  );
}

export interface PassoMineracao {
  id: string;
  curto: string;
  pergunta: string;
  explicacao: string;
  Tela: (p: PropsMineracao) => ReactNode;
}

export const PASSOS_MINERACAO: PassoMineracao[] = [
  { id: "lavra", curto: NOMES_PASSOS_MINERACAO.lavra!, pergunta: "Onde e quanto?", explicacao: "Meça a cava, as pilhas e os acessos e diga que vegetação havia.", Tela: Lavra },
  { id: "volumes", curto: NOMES_PASSOS_MINERACAO.volumes!, pergunta: "Quanto foi extraído?", explicacao: "Separe o volume movimentado, o aproveitável e o vendido, com o método.", Tela: Volumes },
  { id: "perda", curto: NOMES_PASSOS_MINERACAO.perda!, pergunta: "Quanto se perdeu até o acordo e quanto se perderá até a recuperação?", explicacao: "Informe d, T e r por componente e atributo, e o prazo D até a reconformação.", Tela: Perda },
  { id: "recuperar", curto: NOMES_PASSOS_MINERACAO.recuperar!, pergunta: "Como recuperar? Como compensar?", explicacao: "Exija o plano de recuperação, com orçamento, e dimensione o projeto que compensa a perda.", Tela: Recuperar },
  { id: "agua", curto: NOMES_PASSOS_MINERACAO.agua!, pergunta: "A lavra atingiu rio ou área de preservação permanente? Há indício de produto tóxico ou estrutura de rejeitos?", explicacao: "Registre a ficha por trecho e o que pede perícia.", Tela: Agua },
  { id: "clima", curto: NOMES_PASSOS_MINERACAO.clima!, pergunta: "E o clima?", explicacao: "Área suprimida, vezes o carbono por hectare, vezes 3,67, vezes o preço.", Tela: Clima },
  { id: "proveito", curto: NOMES_PASSOS_MINERACAO.proveito!, pergunta: "O responsável lucrou?", explicacao: "Só o que estiver provado; desconta-se só o que a União já recuperou pela mesma vantagem.", Tela: Proveito },
  { id: "dano_moral", curto: NOMES_PASSOS_MINERACAO.dano_moral!, pergunta: "Há dano moral coletivo?", explicacao: "Arbitre com os critérios do STJ, explicando cada um.", Tela: DanoMoral },
  { id: "rito", curto: NOMES_PASSOS_MINERACAO.rito!, pergunta: "Qual o rito e quem atua?", explicacao: "A faixa do rito e a atribuição sugerida aparecem separadas, cada uma com a regra e a fonte.", Tela: Rito },
  { id: "resultado", curto: "Resultado", pergunta: "Resultado", explicacao: "Formas de cumprir lado a lado, parcelas com estado e documentos.", Tela: Resultado },
];
