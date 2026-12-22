/**
 * Passos e resultado do módulo de mineração ilegal (NT 028/2026).
 * Só coleta entradas e mostra o que o núcleo devolve.
 */
import { ORCAMENTO_MINERACAO, bloqueioDasPecas, parcelasAApurar, rotuloDaSoma, textoFaltaApurar } from "@caoma/core";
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
  gerarPropostaMineracao,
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
  maisDmcAArbitrar,
  aplicarRespostasEmBlocoMineracao,
  dadosReuniaoModulo,
  gerarResumoReuniaoModulo,
  gerarFichaModulo,
  fraseFichaModulo,
  ENTRADAS_NT028,
  toxicoEfetivo,
  TOXICO_NAO_SE_APLICA,
  AJUDA_DADOS_MINERACAO,
} from "@caoma/core";
import type { CalculoMineracao, CasoMineracao, ComponenteLavra, Confianca, FichaHidrica, LinhaPerda, PagamentoFederal, Resposta, TipoComponente } from "@caoma/core";
import { CamposAfastamentoDmc, CampoRecuperacaoEmDinheiro } from "./comum-ui";
import { useCallback, useContext, useMemo, type ReactNode } from "react";
import { TABELAS } from "@caoma/params";
import { tabelasDeHoje } from "./tabelas";
import { hojeISO, novoId, lerOrgao } from "./armazenamento";
import { FonteProva, CampoData, CampoNumero, CampoParametro, CampoTexto, Escolha, Grupo, Marcar, Selecao } from "./campos";
import { CamposAtualizacao, BlocoAtribuicao, BlocoCenarios, BlocoDmcNaAcao, BlocoRito, CampoResposta, CamposCompensacaoPortaria, CamposOrcamentoFonte, CamposRestauracaoAtiva, CircunstanciasDanoMoral, DeducoesOutraEsfera, QuadroSensibilidadeBloco, Documentos, ListaAvisos, ListaParcelas } from "./comum-ui";
import { FiguraTrajetoria } from "./figura";
import { BlocosDosPassos, CampoMunicipio } from "./etapas-modulos";
import { EtapaContexto, FaixaTopo, FonteComum, ListaPendenciasEtapa, respostasAlteradas } from "./fonte-comum";
import { ParaReuniaoVista } from "./reuniao-ui";
import { LinhaNumero, Razao } from "./numeros";

export interface PropsMineracao {
  caso: CasoMineracao;
  calc: CalculoMineracao;
  mudar: (f: (c: CasoMineracao) => void) => void;
  casoId: string;
}

import { NOMES_PASSOS_MINERACAO } from "./passos-modulos";
export { NOMES_PASSOS_MINERACAO };

function Avisos({ calc, passo, casoId }: { calc: CalculoMineracao; passo: string; casoId: string }): ReactNode {
  if (useContext(EtapaContexto) !== null) return null;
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
        <CamposOrcamentoFonte recolhido campo="orcamentos.recuperacao" titulo="Fonte do orçamento da recuperação" ctx={ORCAMENTO_MINERACAO} valor={caso.orcamentos.recuperacao} alterar={(f) => mudar((c) => f(c.orcamentos.recuperacao))} />
        <CampoRecuperacaoEmDinheiro valor={caso.recuperacao.emDinheiro} onChange={(v) => mudar((c) => void (c.recuperacao.emDinheiro = v))} />
      </Grupo>
      {caso.componentes.some((k) => k.tipo === "cava_alagada") ? (
        <Grupo titulo="Cava alagada mantida pelo plano" ajuda="A cava convertida em lago não equivale automaticamente ao ecossistema anterior, e a perda integral e perpétua exige demonstração. Se o plano admitir a permanência, exige-se demonstração técnica destes três pontos, e o déficit residual dos serviços terrestres suprimidos continua apurado (NT 028/2026, seção 3.4).">
          <CampoResposta campo="cavaAlagada.estabilidadeMargens" rotulo="Estabilidade das margens demonstrada?" valor={caso.cavaAlagada.estabilidadeMargens} onChange={(v) => mudar((c) => void (c.cavaAlagada.estabilidadeMargens = v))} />
          <CampoResposta campo="cavaAlagada.seguranca" rotulo="Segurança contra acidentes demonstrada?" valor={caso.cavaAlagada.seguranca} onChange={(v) => mudar((c) => void (c.cavaAlagada.seguranca = v))} />
          <CampoResposta campo="cavaAlagada.semContaminacaoLencol" rotulo="Ausência de contaminação do lençol freático demonstrada?" valor={caso.cavaAlagada.semContaminacaoLencol} onChange={(v) => mudar((c) => void (c.cavaAlagada.semContaminacaoLencol = v))} />
        </Grupo>
      ) : null}
      <Grupo titulo="Compensação da perda (restauração adicional)" ajuda="A perda é trazida à data do acordo a 3% ao ano, e cada hectare de projeto permanente devolve 24,59 hectares-ano (NT 028/2026, seção 3.3). O projeto de vegetação não basta para provar a reposição de solo, de função hídrica ou de relevo.">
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
        <CamposOrcamentoFonte recolhido campo="orcamentos.compensacao" titulo="Fonte do orçamento da compensação" ctx={ORCAMENTO_MINERACAO} valor={caso.orcamentos.compensacao} emDinheiro={caso.compensacao.forma === "dinheiro"} alterar={(f) => mudar((c) => f(c.orcamentos.compensacao))} />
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
        <CampoResposta campo="agua.atingida" rotulo="Houve carreamento de sedimentos, assoreamento ou alteração do leito?" valor={caso.agua.atingida} onChange={(v) => mudar((c) => void (c.agua.atingida = v))} />
        {toxicoEfetivo(caso).naoSeAplica ? (
          <p className="ajuda">Mercúrio, cianeto ou outro produto tóxico: {TOXICO_NAO_SE_APLICA}. Se houver indício, marque garimpo ou responda em “Ver o cálculo e ajustar”.</p>
        ) : (
          <CampoResposta campo="agua.toxico" rotulo="Há indício de mercúrio, cianeto ou outro produto tóxico?" valor={caso.agua.toxico} onChange={(v) => mudar((c) => void (c.agua.toxico = v))} ajuda={caso.rito.garimpo.resposta === "sim" ? "No garimpo, não apurado fica pendente de perícia e impede a faixa 1." : undefined} />
        )}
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
              <Escolha campo="proveito.pagamentosFederais.situacao"
                rotulo="Situação"
                valor={pg.situacao}
                onChange={(v) => mudarP(i, (x) => void (x.situacao = v))}
                opcoes={[
                  { valor: "recolhido", rotulo: "Recolhido, com comprovante" },
                  { valor: "titulo_nao_cumprido", rotulo: "Título ou acordo ainda não cumprido", detalhe: "Registra-se na memória, sem abatimento (NT 028/2026, seção 3.7)." },
                ]}
              />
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
      <CamposAfastamentoDmc valor={dm.afastamento} faixa3={calc.rito.faixa === 3} alterar={(f) => mudar((c) => f(c.danoMoral.afastamento))} />
      <CircunstanciasDanoMoral lista={CIRCUNSTANCIAS_DM_MINERACAO} valor={dm.circunstancias} fonte="NT 028/2026, seção 3.8" onChange={(id, v) => mudar((c) => void (c.danoMoral.circunstancias[id] = v))} />
      <Grupo titulo="Outras esferas">
        <CampoNumero campo="multaInformada" rotulo="Multa administrativa (só registro)" unidade="R$" valor={caso.multaInformada} onChange={(v) => mudar((c) => void (c.multaInformada = v))} />
      </Grupo>
      <DeducoesOutraEsfera lista={caso.deducoes} parcelas={calc.parcelas.map((x) => ({ id: x.id, nome: x.nome }))} fonte="NT 028/2026, seção 3.9" alterar={(f) => mudar((c) => f(c.deducoes))} novoId={novoId} />
      {calc.deducoes.total ? (
        <Razao titulo="Já pago ou executado em outra esfera">
          <LinhaNumero numero={calc.deducoes.total} forte />
        </Razao>
      ) : null}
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
      <Grupo titulo="Circunstâncias do rito" ajuda="Sim, não ou não apurado. A fonte comum vale para cada resposta, e cada item aceita fonte própria. O rito simplificado só se adota quando o diagnóstico documentar os requisitos da faixa 1. Os dados de contaminação vêm do passo da água.">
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
  const bloqueio = useMemo(() => bloqueioDasPecas(calc.problemas), [calc]);
  const itens = useMemo(
    () => [
      { id: "memoria", rotulo: "Memória de cálculo", sufixo: "memoria-de-calculo", doc: gerarMemoriaMineracao(caso, calc, meta) },
      { id: "quesitos", rotulo: "Quesitos", sufixo: "quesitos", doc: gerarQuesitos("mineracao", caso, meta) },
      { id: "proposta", rotulo: "Proposta de compromisso", sufixo: "proposta-de-compromisso", doc: gerarPropostaMineracao(caso, calc, meta), bloqueio },
      { id: "comunicacao", rotulo: "Comunicação à ANM e ao MPF", sufixo: "comunicacao-anm-mpf", doc: gerarComunicacaoMineracao(caso, calc, meta) },
    ],
    [caso, calc, meta, bloqueio],
  );
  const erros = calc.problemas.filter((p) => p.nivel === "erro");
  const faltam = parcelasAApurar(calc.parcelas);
  const semRecuperacao = calc.parcelas.some((x) => x.id === "recuperacao" && !x.valor);
  const naEtapa = useContext(EtapaContexto) !== null;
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
            { rotulo: "Serviço executado pelo responsável (custo estimado)", numero: semRecuperacao && c.fazer.valor <= 0 ? null : c.fazer, ...(semRecuperacao ? (c.fazer.valor > 0 ? { menor: "sem a recuperação, a apurar" } : { vazio: "a apurar" }) : {}) },
            { rotulo: "Clima, a pagar em dinheiro", numero: c.climaDinheiro },
            { rotulo: "A pagar em dinheiro, antes do dano moral coletivo", numero: c.dinheiro, campo: "dinheiro" },
            { rotulo: "Subtotal antes do dano moral coletivo", numero: c.esforco, campo: "esforco" },
            { rotulo: `Desembolso em dinheiro ${c.comDmc.dmc.com}`, numero: c.comDmc.dinheiroComDmc, classe: "total" as const, campo: "dinheiro-dmc", vazio: maisDmcAArbitrar(c.dinheiro.valor) },
            { rotulo: `${rotuloDaSoma(faltam)} ${c.comDmc.dmc.com}`, numero: c.comDmc.esforcoComDmc, classe: "soma" as const, campo: "esforco-dmc", vazio: maisDmcAArbitrar(c.esforco.valor) },
            { rotulo: "Subtotal por hectare, antes do dano moral coletivo", numero: c.esforcoPorHa },
          ],
          notas: c.notas,
          origem: c.climaDinheiro ? [{ numero: c.climaDinheiro, nome: "o clima em dinheiro" }] : [],
        }))}
      />
      )}
      {faltam.length && !erros.length ? <p className="ajuda">{textoFaltaApurar(faltam)}</p> : null}
      {calc.cenarios[0] ? <BlocoDmcNaAcao dmc={calc.cenarios[0].comDmc.dmc} juros={caso.atualizacao?.jurosDmcAcao ?? null} evento={caso.datas.inicioLavra} secao="NT 028/2026, seção 2" /> : null}
      <ListaParcelas parcelas={calc.parcelas} />
      <div className="rito-atribuicao">
        <BlocoRito rito={calc.rito} />
        <BlocoAtribuicao atribuicao={calc.atribuicao} />
      </div>
      <ListaAvisos avisos={calc.problemas.filter((p) => p.passo === "resultado")} titulo="Avisos do resultado" />
      <QuadroSensibilidadeBloco calcularQuadro={quadroMin} />
      {naEtapa ? null : <Documentos itens={itens} nomeArquivo={(s, e) => nomeDoArquivo(caso, s, e)} textoDoCaso={() => exportarQualquer(caso)} casoId={casoId} nomes={NOMES_PASSOS_MINERACAO} />}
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


/** Etapa "Enquadrar" (versão 1.5.7): circunstâncias da faixa com respostas em bloco e as perguntas da água que mudam a faixa. */
function Enquadrar(p: PropsMineracao): ReactNode {
  const { caso, calc, mudar, casoId } = p;
  const rt = calc.rito;
  const avisos = calc.problemas.filter((x) => x.passo === "rito" || x.passo === "agua");
  return (
    <EtapaContexto.Provider value="enquadrar">
      <FaixaTopo
        rito={rt}
        respostas={{ rito: caso.rito, agua: { atingida: caso.agua.atingida, toxico: caso.agua.toxico, rejeitos: caso.agua.rejeitos, contaminacao: caso.agua.contaminacao } }}
        texto={{ 1: ": rito simplificado; o parecer pode basear-se em imagens e em vistoria simples.", 2: ": rito com diagnóstico.", 3: ": protocolo completo." }}
        extra={!rt.definitiva && rt.pendencias.some((x) => x.id === "area2") ? " A área de cada componente entra em “Dados do caso”, a etapa seguinte." : null}
      />
      <FonteComum
        casoId={casoId}
        etapa="enquadrar"
        bloco={{
          descricao: "O botão marca sim em extração a céu aberto de agregados em terra firme, e não em garimpo, área de preservação permanente, reserva legal, leito, explosivo, produto químico, afloramento do lençol, talude instável ou erosão ativa, efeito fora do polígono, unidade de conservação, território tradicional, estudo de impacto, carreamento ou alteração do leito, mercúrio ou outro tóxico, barragem ou bacia de rejeitos e contaminação. A área de até 2 ha sai dos componentes, na etapa seguinte.",
          aplicar: (fonte, evidencia) => mudar((c) => void Object.assign(c, aplicarRespostasEmBlocoMineracao(c, fonte, evidencia))),
          instantaneo: () => JSON.parse(JSON.stringify(caso)) as CasoMineracao,
          restaurar: (antes) => mudar((c) => void Object.assign(c, antes as CasoMineracao)),
          mudancas: (antes) => respostasAlteradas({ rito: (antes as CasoMineracao).rito, agua: (antes as CasoMineracao).agua }, { rito: caso.rito, agua: caso.agua }, ROTULOS_MINERACAO),
        }}
      >
      <Grupo titulo="Água, tóxicos e rejeitos" ajuda="Com indício de mercúrio, cianeto ou outro tóxico, a contaminação fica pendente de perícia (NT 028/2026, seção 3.5). Na extração de agregados em terra firme, sem garimpo, a pergunta do mercúrio não se aplica. No garimpo, não apurado fica pendente de perícia. A parcela nunca vale R$ 0.">
        <CampoResposta campo="agua.toxico" rotulo="Há indício de mercúrio, cianeto ou outro produto tóxico?" valor={caso.agua.toxico} onChange={(v) => mudar((c) => void (c.agua.toxico = v))} />
        <CampoResposta campo="agua.rejeitos" rotulo="Há barragem ou bacia de rejeitos?" valor={caso.agua.rejeitos} onChange={(v) => mudar((c) => void (c.agua.rejeitos = v))} />
        <CampoResposta campo="agua.contaminacao" rotulo="Há contaminação de água ou de solo?" valor={caso.agua.contaminacao} onChange={(v) => mudar((c) => void (c.agua.contaminacao = v))} />
      </Grupo>
      <Rito {...p} />
      </FonteComum>
      <ListaPendenciasEtapa rito={rt} avisos={avisos} modulo="mineracao" etapa="enquadrar" casoId={casoId} />
    </EtapaContexto.Provider>
  );
}

const ROTULOS_MINERACAO: Record<string, string> = {
  "rito.agregadosCeuAberto": "Extração de agregados a céu aberto em terra firme",
  "rito.garimpo": "Garimpo",
  "rito.beneficiamentoDocumentado": "Beneficiamento documentado",
  "rito.app": "Área de preservação permanente",
  "rito.reservaLegal": "Reserva legal",
  "rito.leito": "Leito de curso d’água",
  "rito.explosivo": "Explosivo",
  "rito.quimico": "Produto químico",
  "rito.lencol": "Afloramento do lençol",
  "rito.taludeErosao": "Talude instável ou erosão ativa",
  "rito.efeitoExterno": "Efeito fora do polígono",
  "rito.uc": "Unidade de conservação",
  "rito.territorioTradicional": "Território tradicional",
  "rito.eia": "Estudo de impacto ambiental",
  "agua.atingida": "Carreamento ou alteração do leito",
  "agua.toxico": "Mercúrio ou outro tóxico",
  "agua.rejeitos": "Barragem ou bacia de rejeitos",
  "agua.contaminacao": "Contaminação de água ou de solo",
};

/** Etapa "Dados do caso" (versão 1.5.7): na faixa 1, as entradas da NT 028/2026, seção 1; nas demais, os passos em blocos. */
function Dados(p: PropsMineracao): ReactNode {
  const { caso, calc, mudar, casoId } = p;
  if (calc.rito.faixaMinima !== 1) {
    const falta = (id: string) => calc.problemas.some((x) => x.passo === id && x.nivel === "erro");
    return (
      <BlocosDosPassos
        itens={(["lavra", "volumes", "perda", "recuperar", "agua", "clima", "proveito", "dano_moral"] as const).map((id) => {
          const T = TELAS[id]!;
          return { id, titulo: NOMES_PASSOS_MINERACAO[id] ?? id, falta: falta(id), conteudo: <T {...p} /> };
        })}
      />
    );
  }
  const mudarC = (i: number, f: (x: ComponenteLavra) => void): void => mudar((c) => f(c.componentes[i]!));
  const mudarL = (i: number, f: (x: LinhaPerda) => void): void => mudar((c) => f(c.linhas[i]!));
  return (
    <EtapaContexto.Provider value="dados">
    <FonteComum casoId={casoId} etapa="dados">
      <p className="ajuda">{ENTRADAS_NT028.replace(/\.$/, "")} (NT 028/2026, seção 1). A nota não traz tabela para esses dados: cada um vem do parecer.</p>
      <Grupo titulo="Datas" ajuda={AJUDA_DADOS_MINERACAO}>
        <div className="linha-campos alinhados">
        <CampoData campo="datas.inicioLavra" rotulo="Início da lavra" valor={caso.datas.inicioLavra} onChange={(v) => mudar((c) => void (c.datas.inicioLavra = v))} />
        <CampoData campo="datas.acordo" rotulo="Data do acordo ou do ajuizamento" valor={caso.datas.acordo} onChange={(v) => mudar((c) => void (c.datas.acordo = v))} ajuda="Data provável do acordo. Ajuste se for outra." />
        <CampoData campo="reconformacao.dataConclusao" rotulo="Data prevista de conclusão da reconformação do terreno" valor={caso.reconformacao.dataConclusao ?? null} onChange={(v) => mudar((c) => void (c.reconformacao.dataConclusao = v))} ajuda="Se a reconformação ocorre logo após o acordo, use a data do acordo. A calculadora conta D, em anos, do acordo até esta data." />
        </div>
        <FonteProva rotulo="Fonte e prova das datas" valor={caso.datas.fonteInicio} onChange={(v) => mudar((c) => void ((c.datas.fonteInicio = v), (c.datas.fonteAcordo = v), (c.reconformacao.fonte = v)))} />
      </Grupo>
      {caso.componentes.map((k, i) => (
        <Grupo key={k.id} titulo={k.nome.trim() || NOME_COMPONENTE[k.tipo]} ajuda={AJUDA_DADOS_MINERACAO}>
        <div className="linha-campos alinhados">
          <Selecao campo="componentes.tipo" rotulo="Tipo" valor={k.tipo} opcoes={TIPOS} onChange={(v) => mudarC(i, (x) => void (x.tipo = v as TipoComponente))} />
          <CampoNumero campo="componentes.areaHa" rotulo="Área do componente" unidade="ha" valor={k.areaHa} onChange={(v) => mudarC(i, (x) => void (x.areaHa = v))} />
          <CampoNumero campo="componentes.vegetacaoSuprimidaHa" rotulo="Vegetação que havia: área suprimida" unidade="ha" valor={k.vegetacaoSuprimidaHa} onChange={(v) => mudarC(i, (x) => void (x.vegetacaoSuprimidaHa = v))} ajuda="Zero se não havia vegetação." />
        </div>
          {caso.linhas.map((l, j) =>
            l.componenteId === k.id ? (
              <div className="linha-campos alinhados" key={l.id}>
                <CampoNumero campo="linhas.T" rotulo="Tempo de recuperação depois da reconformação (T)" unidade="anos" valor={l.T} onChange={(v) => mudarL(j, (x) => void (x.T = v))} />
                <CampoNumero campo="linhas.d" rotulo="Quanto dos serviços se perdeu (d)" percentual valor={l.d} onChange={(v) => mudarL(j, (x) => void (x.d = v))} ajuda="Usado na conta (NT 028/2026, seções 3.3 e 3.4)." />
                <CampoNumero campo="linhas.r" rotulo="Quanto não voltará (r)" percentual valor={l.r} onChange={(v) => mudarL(j, (x) => void (x.r = v))} ajuda="Usado na conta (NT 028/2026, seções 3.3 e 3.4)." />
              </div>
            ) : null,
          )}
          <CampoTexto campo="componentes.fonte" rotulo="Fonte (parecer)" valor={k.fonte} onChange={(v) => mudarC(i, (x) => void (x.fonte = v))} />
        </Grupo>
      ))}
      <Grupo titulo="Volume extraído e vegetação" ajuda={AJUDA_DADOS_MINERACAO}>
        <CampoNumero campo="volumes.movimentadoM3" rotulo="Volume extraído (movimentado)" unidade="m³" valor={caso.volumes.movimentadoM3} onChange={(x) => mudar((c) => void (c.volumes.movimentadoM3 = x))} />
        <CampoTexto campo="volumes.metodo" rotulo="Método do volume" valor={caso.volumes.metodo} onChange={(x) => mudar((c) => void (c.volumes.metodo = x))} exemplo="Topografia da cava, imagens, notas de venda" />
        <CampoParametro campo="clima.estoqueC" rotulo="Carbono da vegetação que havia (C)" unidade="tC/ha" modo="completo" parametro={caso.clima.estoqueC} onChange={(n) => mudar((c) => void (c.clima.estoqueC = n))} ajuda="Usado na conta (NT 028/2026, seção 3.6), de preferência pela calculadora de carbono do IPAM." />
      </Grupo>
      <Grupo titulo="Orçamento do plano e custo de referência da compensação" ajuda="Usado na conta: orçamento do plano de recuperação (NT 028/2026, seção 3.2) e custo do projeto que compensa a perda (seção 3.3), com a técnica e a formação. O custo vem da Portaria Ibama nº 118/2022, corrigida pelo IPCA, salvo orçamento do caso.">
        <CampoParametro campo="recuperacao.orcamentoPorHa" rotulo="Orçamento do plano por hectare" unidade="R$/ha" comDataBase modo="completo" parametro={caso.recuperacao.orcamentoPorHa} onChange={(n) => mudar((c) => void (c.recuperacao.orcamentoPorHa = n))} />
        <CamposCompensacaoPortaria valor={caso.compensacao} alterar={(f) => mudar((c) => f(c.compensacao))} />
      </Grupo>
      <Grupo titulo="Município">
        <CampoMunicipio valor={caso.municipio} onChange={(v) => mudar((c) => void (c.municipio = v))} ajuda="Só identifica o caso." />
      </Grupo>
      <Grupo titulo="Vantagem econômica" ajuda="Sem indício, a parcela fica fora da conta, registrada e sem quitação. Não apurado: fica pendente de prova, com a diligência.">
        <CampoResposta campo="proveito.estado" rotulo="A lavra trouxe vantagem econômica com indício nos autos?"
          valor={{ resposta: caso.proveito.estado === "comprovado" ? "sim" : caso.proveito.estado === "inexistente" ? "nao" : "nao_apurado", evidencia: caso.proveito.prova }}
          onChange={(v) => mudar((c) => {
            c.proveito.estado = v.resposta === "sim" ? "comprovado" : v.resposta === "nao" ? "inexistente" : "nao_apurado";
            c.proveito.prova = v.evidencia;
            if (v.resposta === "sim" && !c.proveito.medida) c.proveito.medida = "lucro_venda";
            if (v.resposta === "sim" && !c.proveito.origemPreco) c.proveito.origemPreco = "nota_venda";
          })} />
        {caso.proveito.estado === "comprovado" && caso.proveito.medida === "lucro_venda" ? (
          <>
            <CampoNumero campo="volumes.vendidoM3" rotulo="Volume vendido" unidade="m³" valor={caso.volumes.vendidoM3} onChange={(x) => mudar((c) => void (c.volumes.vendidoM3 = x))} />
            <CampoResposta campo="proveito.volumeVendidoProvado" rotulo="O volume vendido está demonstrado?" valor={caso.proveito.volumeVendidoProvado} onChange={(v) => mudar((c) => void (c.proveito.volumeVendidoProvado = v))} />
            <CampoParametro campo="proveito.precoPorM3" rotulo="Preço por metro cúbico" unidade="R$/m³" comDataBase modo="completo" parametro={caso.proveito.precoPorM3} onChange={(n) => mudar((c) => void (c.proveito.precoPorM3 = n))} />
            <CampoParametro campo="proveito.custoPorM3" rotulo="Custo operacional comprovado por metro cúbico" unidade="R$/m³" comDataBase modo="completo" parametro={caso.proveito.custoPorM3} onChange={(n) => mudar((c) => void (c.proveito.custoPorM3 = n))} />
            <p className="ajuda">Medida: lucro com a venda do minério. Para os custos evitados, use “Ver o cálculo e ajustar”.</p>
          </>
        ) : caso.proveito.estado === "comprovado" ? <details className="recolhivel" open><summary>Proveito</summary><Proveito {...p} /></details> : null}
      </Grupo>
      <p className="ajuda">Pagamentos à União, dano hídrico e dano moral coletivo ficam em “Ver o cálculo e ajustar”. O dano moral coletivo é arbitrado pelo órgão de execução, com motivação. O que faltar aparece como pendência na proposta.</p>
    </FonteComum>
      <ListaPendenciasEtapa avisos={calc.problemas.filter((x) => x.nivel === "erro" && ["lavra", "volumes", "perda", "clima", "recuperar", "proveito"].includes(x.passo))} modulo="mineracao" etapa="dados" casoId={casoId} aberta />
    </EtapaContexto.Provider>
  );
}

/** Etapa "Proposta" (versão 1.5.7): "Para a reunião", a memória na tela recolhida e a ficha interna separada. */
function Proposta(p: PropsMineracao): ReactNode {
  const { caso, calc, mudar } = p;
  const r = useMemo(() => dadosReuniaoModulo(caso, calc), [caso, calc]);
  const meta = useMemo(() => ({ dataEmissao: hojeISO(), versaoAplicativo: __VERSAO_APLICATIVO__, orgao: lerOrgao() }), []);
  const bloqueio = useMemo(() => bloqueioDasPecas(calc.problemas), [calc]);
  const docs = useMemo(
    () => [
      { id: "memoria", rotulo: "Memória de cálculo", sufixo: "memoria-de-calculo", doc: gerarMemoriaMineracao(caso, calc, meta) },
      { id: "quesitos", rotulo: "Quesitos", sufixo: "quesitos", doc: gerarQuesitos("mineracao", caso, meta) },
      { id: "proposta", rotulo: "Proposta de compromisso", sufixo: "proposta-de-compromisso", doc: gerarPropostaMineracao(caso, calc, meta), bloqueio },
      { id: "resumo", rotulo: "Resumo para a reunião", sufixo: "resumo-reuniao", doc: gerarResumoReuniaoModulo(caso, calc, meta), bloqueio, formatos: ["pdf"] as ("pdf" | "docx")[] },
      { id: "ficha", rotulo: "Ficha interna", sufixo: "ficha-interna", doc: gerarFichaModulo(caso, calc, meta), formatos: ["pdf"] as ("pdf" | "docx")[] },
      { id: "comunicacao", rotulo: "Comunicação à ANM e ao MPF", sufixo: "comunicacao-anm-mpf", doc: gerarComunicacaoMineracao(caso, calc, meta) },
    ],
    [caso, calc, meta, bloqueio],
  );
  return (
    <EtapaContexto.Provider value="proposta">
      <ParaReuniaoVista r={r} bloqueio={bloqueio} casoId={p.casoId} nomes={NOMES_PASSOS_MINERACAO} />
      <details className="recolhivel" id="memoria-na-tela">
        <summary>A conta completa, com as formas de cumprir</summary>
        <Resultado {...p} />
      </details>
      <details className="recolhivel so-promotor" id="ficha-interna">
        <summary>Ficha interna do órgão de execução</summary>
        <p className="ajuda">{fraseFichaModulo(caso)}</p>
        <CampoTexto campo="alternativaEscolhida" rotulo="Alternativa escolhida e motivação" valor={caso.alternativaEscolhida ?? ""} linhas={4} onChange={(v) => mudar((c) => void (c.alternativaEscolhida = v))} exemplo="Qual forma de cumprir foi escolhida e por quê. Vai só para a ficha interna." />
      </details>
      <Documentos itens={docs} nomeArquivo={(s, e) => nomeDoArquivo(caso, s, e)} textoDoCaso={() => exportarQualquer(caso)} casoId={p.casoId} nomes={NOMES_PASSOS_MINERACAO} />
    </EtapaContexto.Provider>
  );
}

const TELAS: Record<string, (p: PropsMineracao) => ReactNode> = { enquadrar: Enquadrar, dados: Dados, proposta: Proposta, lavra: Lavra, volumes: Volumes, perda: Perda, recuperar: Recuperar, agua: Agua, clima: Clima, proveito: Proveito, dano_moral: DanoMoral, rito: Rito, resultado: Resultado };

/** Tela de um passo, carregada sob demanda pelo App (versão 1.5.4, item G.2). */
export default function TelaDoPasso(p: PropsMineracao & { id: string }): ReactNode {
  const T = TELAS[p.id];
  return T ? <T {...p} /> : null;
}
