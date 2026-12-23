/**
 * Passos e resultado do módulo de incêndio florestal (NT 027/2026).
 * Só coleta entradas e mostra o que o núcleo devolve.
 */
import { AJUDA_INCENDIO } from "./ajudas";
import { CamposAfastamentoDmc } from "./comum-ui";
import { Ligacao } from "./ligacao";
import { ORCAMENTO_INCENDIO, bloqueioDasPecas, bloqueioParaResponsavel, parcelasAApurar, rotuloDaSoma, textoFaltaApurar } from "@caoma/core";
import { coerenciaIncendioSupressao,
  aplicarReferenciasIncendio,
  calcularIncendio,
  INDICADORES_INCENDIO,
  quadroSensibilidade,
  VARIAVEIS_INCENDIO,
  CIRCUNSTANCIAS_DM_INCENDIO,
  dataBR,
  estratoVazio,
  exportarQualquer,
  gerarMemoriaIncendio,
  gerarPropostaIncendio,
  gerarQuesitos,
  hectares,
  itemCombateVazio,
  nomeDoArquivo,
  numCurto,
  reais,
  trajetoriaSimples,
  valorFormatado,
  FRASE_CORRECAO_DMC,
  maisDmcAArbitrar,
  aplicarRespostasEmBlocoIncendio,
  dadosReuniaoModulo,
  gerarResumoReuniaoModulo,
  gerarFichaModulo,
  fraseFichaModulo,
  ENTRADAS_NT027,
  AJUDA_DADOS_INCENDIO,
} from "@caoma/core";
import type { CalculoIncendio, CasoIncendio, Confianca, EstratoIncendio, ItemCombate } from "@caoma/core";
import { useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import { TABELAS } from "@caoma/params";
import { tabelasDeHoje } from "./tabelas";
import { hojeISO, novoId, lerOrgao } from "./armazenamento";
import { FonteProva, CampoData, CampoNumero, CampoParametro, CampoTexto, Escolha, Grupo, Selecao } from "./campos";
import { CampoRecuperacaoEmDinheiro, CamposProjetoAprovado, CamposAtualizacao, BlocoAtribuicao, BlocoCenarios, BlocoDmcNaAcao, BlocoRito, CampoResposta, CampoUnidadeConservacao, CamposCompensacaoPortaria, CamposOrcamentoFonte, CamposRestauracaoAtiva, CircunstanciasDanoMoral, DeducoesOutraEsfera, QuadroSensibilidadeBloco, Documentos, ListaAvisos, ListaParcelas, TEXTO_A_APURAR } from "./comum-ui";
import { FiguraTrajetoria } from "./figura";
import { BlocosDosPassos, CampoMunicipio } from "./etapas-modulos";
import { EtapaContexto, FaixaTopo, FonteComum, ListaPendenciasEtapa, respostasAlteradas } from "./fonte-comum";
import { ParaReuniaoVista } from "./reuniao-ui";
import { LinhaNumero, Razao } from "./numeros";

export interface PropsIncendio {
  caso: CasoIncendio;
  calc: CalculoIncendio;
  mudar: (f: (c: CasoIncendio) => void) => void;
  casoId: string;
}

/** Medidas de recuperação que a NT 027/2026 lista na seção 3.2. */
const TECNICAS_INCENDIO = [
  "proteção contra novo fogo e acompanhamento da regeneração natural, com aceiros, controle de material combustível e monitoramento",
  "controle de gramíneas exóticas",
  "enriquecimento",
  "plantio",
];

import { NOMES_PASSOS_INCENDIO } from "./passos-modulos";
export { NOMES_PASSOS_INCENDIO };

function Avisos({ calc, passo, casoId }: { calc: CalculoIncendio; passo: string; casoId: string }): ReactNode {
  const naEtapa = useContext(EtapaContexto) !== null;
  if (naEtapa) return null;
  return <ListaAvisos avisos={calc.problemas.filter((p) => p.passo === passo)} casoId={casoId} nomes={NOMES_PASSOS_INCENDIO} />;
}


function Evento({ caso, calc, mudar, casoId }: PropsIncendio): ReactNode {
  return (
    <>
      <Grupo titulo="Identificação do caso" ajuda="O caso se identifica pelo número do procedimento e pelo polígono. Não informe nome nem documento de pessoas.">
        <CampoTexto campo="identificacao.procedimento" rotulo="Número do procedimento" valor={caso.identificacao.procedimento} onChange={(v) => mudar((c) => void (c.identificacao.procedimento = v))} />
        <CampoTexto campo="identificacao.poligono" rotulo="Polígono" valor={caso.identificacao.poligono} onChange={(v) => mudar((c) => void (c.identificacao.poligono = v))} ajuda="Código da cicatriz no parecer técnico." />
      </Grupo>
      <Grupo titulo="Quando">
        <CampoData campo="datas.fogo" rotulo="Data do fogo" valor={caso.datas.fogo} onChange={(v) => mudar((c) => void (c.datas.fogo = v))} />
        <Escolha campo="datas.tipoT1"
          rotulo="A segunda data é a de quê"
          valor={caso.datas.tipoT1}
          onChange={(v) => mudar((c) => void (c.datas.tipoT1 = v))}
          opcoes={[
            { valor: "acordo", rotulo: "Acordo" },
            { valor: "ajuizamento", rotulo: "Ajuizamento" },
          ]}
        />
        <CampoData campo="datas.acordo" rotulo="Data do acordo ou do ajuizamento" valor={caso.datas.acordo} onChange={(v) => mudar((c) => void (c.datas.acordo = v))} ajuda="Separa a perda passada, definitiva, da projetada, revisável nos marcos." />
        <FonteProva rotulo="Fonte e prova das datas" valor={caso.datas.fonteFogo} onChange={(v) => mudar((c) => void ((c.datas.fonteFogo = v), (c.datas.fonteAcordo = v)))} />
      </Grupo>
      <Grupo titulo="O que queimou">
        <CampoResposta campo="queimaRestrita"
          rotulo="A queima ficou restrita a pastagem plantada ou a palhada agrícola, sem atingir vegetação nativa?"
          valor={caso.queimaRestrita}
          onChange={(v) => mudar((c) => void (c.queimaRestrita = v))}
          ajuda="Se sim, não há perda interina de vegetação nativa nem emissão a calcular. Seguem os custos de combate, o proveito provado e, se demonstrada poluição atmosférica relevante, o dano moral coletivo."
        />
        <CampoResposta campo="mortandadeFauna" rotulo="Houve mortandade expressiva de fauna silvestre constatada em campo?" valor={caso.mortandadeFauna} onChange={(v) => mudar((c) => void (c.mortandadeFauna = v))} ajuda="Recebe avaliação própria. O cálculo da vegetação não lhe dá quitação." />
        <CampoResposta campo="queimaAutorizada.resposta"
          rotulo="Era queima prescrita ou controlada autorizada?"
          valor={caso.queimaAutorizada.resposta}
          onChange={(v) => mudar((c) => void (c.queimaAutorizada.resposta = v))}
          ajuda="Os efeitos previstos no plano ou na autorização da queima ficam fora do cálculo. Só o dano excedente, não previsto ou causado por falha de execução ou de contenção, entra no cálculo (NT 027/2026, seção 1)."
        />
        {caso.queimaAutorizada.resposta.resposta === "sim" ? (
          <>
            <CampoTexto campo="queimaAutorizada.documento" rotulo="Autorização ou plano de queima" valor={caso.queimaAutorizada.documento} onChange={(v) => mudar((c) => void (c.queimaAutorizada.documento = v))} />
            <CampoTexto campo="queimaAutorizada.excedente" rotulo="Qual foi o dano excedente" valor={caso.queimaAutorizada.excedente} onChange={(v) => mudar((c) => void (c.queimaAutorizada.excedente = v))} linhas={2} ajuda="Os estratos do passo seguinte devem conter só esse excedente." />
          </>
        ) : null}
        <p className="ajuda">O fogo veio de desmatamento? A área sobreposta ao polígono de desmatamento segue a conta da supressão, no módulo de desmatamento desta calculadora, e não gera segunda emissão. Informe essa área em cada estrato, no passo seguinte.</p>
      </Grupo>
      <Avisos calc={calc} passo="evento" casoId={casoId} />
    </>
  );
}

function Nexo({ caso, calc, mudar, casoId }: PropsIncendio): ReactNode {
  const n = caso.nexo;
  return (
    <>
      <Grupo titulo="Origem do fogo" ajuda="A responsabilidade civil é objetiva, mas o nexo não se presume pela condição de proprietário. A memória pode estimar a extensão do dano sem imputá-lo; o documento que atribua responsabilidade só sai com o nexo fundamentado.">
        <Escolha campo="nexo.origem"
          rotulo="Origem da ignição"
          valor={n.origem}
          onChange={(v) => mudar((c) => void (c.nexo.origem = v))}
          opcoes={[
            { valor: "confirmada", rotulo: "Confirmada" },
            { valor: "provavel", rotulo: "Provável" },
            { valor: "indeterminada", rotulo: "Indeterminada", detalhe: "Permite a memória preliminar; bloqueia o documento de imputação." },
          ]}
        />
        <CampoTexto campo="nexo.fundamentacao" rotulo="Fundamentação técnica do nexo" valor={n.fundamentacao} onChange={(v) => mudar((c) => void (c.nexo.fundamentacao = v))} linhas={3} ajuda="Ponto de ignição, ausência de aceiro exigível, fogo em período de proibição, repetição de cicatrizes: diga de onde vem cada elemento." />
        <CampoTexto campo="nexo.propagacao" rotulo="Propagação" valor={n.propagacao} onChange={(v) => mudar((c) => void (c.nexo.propagacao = v))} linhas={2} />
        <CampoTexto campo="nexo.deverDeAgir" rotulo="Dever de agir de quem se omitiu" valor={n.deverDeAgir} onChange={(v) => mudar((c) => void (c.nexo.deverDeAgir = v))} linhas={2} />
        <CampoTexto campo="nexo.provasPrevencao" rotulo="Provas de prevenção apresentadas" valor={n.provasPrevencao} onChange={(v) => mudar((c) => void (c.nexo.provasPrevencao = v))} linhas={2} />
      </Grupo>
      <p className={calc.imputacao.permitida ? "nota-lateral ok" : "nota-lateral"} data-imputacao={calc.imputacao.permitida ? "permitida" : "bloqueada"}>
        {calc.imputacao.permitida ? "Documento de imputação liberado: " : "Documento de imputação bloqueado. "}
        {calc.imputacao.motivo}
      </p>
      <p className="ajuda">Ainda que o fogo tenha partido de terceiro, o titular deve permitir a regeneração da área de preservação permanente e da reserva legal atingidas, sem introduzir gado nem converter o solo queimado.</p>
      <Avisos calc={calc} passo="nexo" casoId={casoId} />
    </>
  );
}

const CONFIANCAS = [
  { valor: "", rotulo: "Escolha" },
  { valor: "alta", rotulo: "Alta" },
  { valor: "media", rotulo: "Média" },
  { valor: "baixa", rotulo: "Baixa" },
];

function CamposEstrato({ e, i, mudarE, remover }: { e: EstratoIncendio; i: number; mudarE: (f: (x: EstratoIncendio) => void) => void; remover?: () => void }): ReactNode {
  return (
    <fieldset className="parametro estrato">
      <legend>{e.nome.trim() || `Estrato ${i + 1}`}</legend>
      <div className="parametro-grade">
        <CampoTexto campo="estratos.nome" rotulo="Nome do estrato" valor={e.nome} onChange={(v) => mudarE((x) => void (x.nome = v))} exemplo="Fitofisionomia e severidade" />
        <CampoTexto campo="estratos.atributo" rotulo="Atributo medido" valor={e.atributo} onChange={(v) => mudarE((x) => void (x.atributo = v))} exemplo="Cobertura, composição, estrato rasteiro" />
        <Escolha campo="estratos.formacao"
          rotulo="Formação atingida"
          valor={e.formacao}
          onChange={(v) => mudarE((x) => void (x.formacao = v))}
          opcoes={[
            { valor: "savanica", rotulo: "Savânica ou campestre", detalhe: "FC 0,73 e FE 1.613 g/kg" },
            { valor: "florestal", rotulo: "Florestal", detalhe: "FC 0,32 e FE 1.580 g/kg" },
          ]}
          ajuda="O nome Cerrado não basta para definir a formação."
        />
        <CampoNumero campo="estratos.areaHa" rotulo="Área queimada (A)" unidade="ha" valor={e.areaHa} onChange={(v) => mudarE((x) => void (x.areaHa = v))} />
        <CampoNumero campo="estratos.sobrepostaHa" rotulo="Parte sobreposta a desmatamento" unidade="ha" valor={e.sobrepostaHa} onChange={(v) => mudarE((x) => void (x.sobrepostaHa = v))} ajuda="Segue a conta da supressão e não gera segunda emissão." />
        <CampoNumero campo="estratos.d" rotulo="Quanto dos serviços se perdeu logo após o fogo (d)" percentual valor={e.d} onChange={(v) => mudarE((x) => void (x.d = v))} ajuda={AJUDA_INCENDIO.d} />
        <CampoNumero campo="estratos.esperaAnos" rotulo="Anos do fogo ao início efetivo da recuperação (D)" unidade="anos" valor={e.esperaAnos} onChange={(v) => mudarE((x) => void (x.esperaAnos = v))} ajuda={AJUDA_INCENDIO.D} />
        <CampoNumero campo="estratos.T" rotulo="Horizonte de regeneração (T)" unidade="anos" valor={e.T} onChange={(v) => mudarE((x) => void (x.T = v))} ajuda={AJUDA_INCENDIO.T} />
        <CampoNumero campo="estratos.r" rotulo="Quanto restará ao fim (r)" percentual valor={e.r} onChange={(v) => mudarE((x) => void (x.r = v))} ajuda={AJUDA_INCENDIO.r} />
        <Selecao campo="estratos.confianca" rotulo="Grau de confiança" valor={e.confianca ?? ""} opcoes={CONFIANCAS} onChange={(v) => mudarE((x) => void (x.confianca = v === "" ? null : (v as Confianca)))} />
        <CampoTexto campo="estratos.fonte" rotulo="Fonte (parecer)" valor={e.fonte} onChange={(v) => mudarE((x) => void (x.fonte = v))} />
      </div>
      <details className="intervalos">
        <summary>Fogos sucessivos ou trajetória não linear: calcular por intervalos ({e.intervalos.length})</summary>
        <p className="ajuda">Trajetória não linear ou fogos sucessivos pedem cálculo por intervalos (NT 027/2026, seção 3.3). Os intervalos cobrem do fogo ao início da recuperação e devem somar D; substituem A × d × D.</p>
        {e.intervalos.map((iv, k) => (
          <div className="parametro-grade" key={k}>
            <CampoNumero campo="estratos.intervalos.anos" rotulo={`Intervalo ${k + 1}: duração`} unidade="anos" valor={iv.anos} onChange={(v) => mudarE((x) => void (x.intervalos[k]!.anos = v))} />
            <CampoNumero campo="estratos.intervalos.deficitMedio" rotulo={`Intervalo ${k + 1}: déficit médio`} percentual valor={iv.deficitMedio} onChange={(v) => mudarE((x) => void (x.intervalos[k]!.deficitMedio = v))} />
            <CampoTexto campo="estratos.intervalos.fonte" rotulo={`Intervalo ${k + 1}: fonte`} valor={iv.fonte} onChange={(v) => mudarE((x) => void (x.intervalos[k]!.fonte = v))} />
            <button type="button" className="botao discreto" onClick={() => mudarE((x) => void x.intervalos.splice(k, 1))}>
              Remover o intervalo {k + 1}
            </button>
          </div>
        ))}
        <button type="button" className="botao secundario" onClick={() => mudarE((x) => void x.intervalos.push({ anos: null, deficitMedio: null, fonte: "" }))}>
          Incluir intervalo
        </button>
      </details>
      {remover ? (
        <button type="button" className="botao discreto" onClick={remover}>
          Remover {e.nome.trim() || `o estrato ${i + 1}`}
        </button>
      ) : null}
    </fieldset>
  );
}

function Estratos({ caso, calc, mudar, casoId }: PropsIncendio): ReactNode {
  const primeiro = calc.estratos.find((x) => x.trajeto);
  const fig =
    primeiro?.trajeto && calc.anosAteAcordo !== null
      ? trajetoriaSimples({
          d: primeiro.trajeto.d,
          r: primeiro.trajeto.r,
          espera: primeiro.trajeto.espera,
          T: primeiro.trajeto.T,
          anoAcordo: calc.anosAteAcordo,
          evento: { nome: "Fogo", detalhe: dataBR(caso.datas.fogo) },
          acordo: { nome: caso.datas.tipoT1 === "acordo" ? "Acordo" : "Ajuizamento", detalhe: dataBR(caso.datas.acordo) },
          fim: { nome: "Fim da regeneração", detalhe: `${numCurto(primeiro.trajeto.espera + primeiro.trajeto.T, 1)} anos depois` },
        })
      : null;
  return (
    <>
      <Grupo titulo="Estratos da área queimada" ajuda="PI = A × d × D + A × (d + r) ÷ 2 × T, por estrato e atributo. Rebrota, retorno da cobertura e recuperação da composição não são sinônimos.">
        {caso.estratos.map((e, i) => (
          <CamposEstrato key={e.id} e={e} i={i} mudarE={(f) => mudar((c) => f(c.estratos[i]!))} remover={caso.estratos.length > 1 ? () => mudar((c) => void c.estratos.splice(i, 1)) : undefined} />
        ))}
        <button type="button" className="botao secundario" onClick={() => mudar((c) => void c.estratos.push(estratoVazio(novoId())))}>
          Incluir estrato
        </button>
      </Grupo>
      <FiguraTrajetoria
        t={fig}
        titulo={primeiro ? `A perda ao longo do tempo: ${primeiro.nome}` : undefined}
        texto={calc.perda ? `: ${valorFormatado(calc.perda.passada)} antes do acordo e ${valorFormatado(calc.perda.futura)} depois.` : "."}
        vazio="O desenho aparece quando houver as datas e d, T e r de um estrato."
      />
      {calc.perda ? (
        <Razao titulo="Perda em hectares-ano">
          {calc.estratos.map((e) => (e.interina ? <LinhaNumero key={e.id} numero={e.interina} /> : null))}
          <LinhaNumero numero={calc.perda.passada} />
          <LinhaNumero numero={calc.perda.futura} />
          <LinhaNumero numero={calc.perda.interina} forte />
          <LinhaNumero numero={calc.perda.residualEquivalente} />
        </Razao>
      ) : null}
      <Avisos calc={calc} passo="estratos" casoId={casoId} />
    </>
  );
}

function Recuperar({ caso, calc, mudar, casoId }: PropsIncendio): ReactNode {
  return (
    <>
      <CamposProjetoAprovado valor={caso.recuperacao.projetoAprovado} fonte="NT 027/2026, seção 3.2" alterar={(f) => mudar((c) => f(c.recuperacao.projetoAprovado))} />
      <CampoRecuperacaoEmDinheiro valor={caso.recuperacao.emDinheiro} onChange={(v) => mudar((c) => void (c.recuperacao.emDinheiro = v))} />
      <Grupo titulo="Recuperação da área queimada" ajuda="Proteger de novo fogo e acompanhar a regeneração, com aceiros e controle do material combustível; intervenção ativa só quando o diagnóstico mostrar regeneração insuficiente, invasão biológica ou vereda e mata de galeria atingidas.">
        <fieldset className="escolha">
          <legend>Técnica indicada pelo diagnóstico</legend>
          <p className="ajuda">Marque o que o diagnóstico indica (NT 027/2026, seção 3.2). Se for outra medida, descreva abaixo.</p>
          <div className="opcoes">
            {TECNICAS_INCENDIO.map((t) => {
              const marcadas = caso.recuperacao.tecnica.split("; ").filter((x) => x);
              return (
                <label key={t} className="opcao">
                  <input
                    type="checkbox"
                    checked={marcadas.includes(t)}
                    onChange={(e) =>
                      mudar((c) => {
                        const atual = c.recuperacao.tecnica.split("; ").filter((x) => x && x !== t);
                        c.recuperacao.tecnica = (e.target.checked ? [...atual, t] : atual).join("; ");
                      })
                    }
                  />
                  <span>
                    <span className="opcao-rotulo">{t.charAt(0).toUpperCase() + t.slice(1)}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <CampoTexto campo="recuperacao.tecnica"
          rotulo="Outra medida (descrever, se houver)"
          valor={caso.recuperacao.tecnica.split("; ").filter((x) => x && !TECNICAS_INCENDIO.includes(x)).join("; ")}
          onChange={(v) =>
            mudar((c) => {
              const fixas = c.recuperacao.tecnica.split("; ").filter((x) => TECNICAS_INCENDIO.includes(x));
              c.recuperacao.tecnica = [...fixas, ...(v.trim() ? [v.trim()] : [])].join("; ");
            })
          }
        />
        <CampoParametro campo="recuperacao.orcamentoTotal" rotulo="Orçamento do caso (prevalece)" unidade="R$" comDataBase modo="completo" parametro={caso.recuperacao.orcamentoTotal} onChange={(n) => mudar((c) => void (c.recuperacao.orcamentoTotal = n))} />
        <CampoNumero campo="recuperacao.areaIntervencaoHa" rotulo="Ou: área que precisa de intervenção" unidade="ha" valor={caso.recuperacao.areaIntervencaoHa} onChange={(v) => mudar((c) => void (c.recuperacao.areaIntervencaoHa = v))} />
        <CampoParametro campo="recuperacao.custoPorHa" rotulo="Custo por hectare da intervenção" unidade="R$/ha" comDataBase modo="completo" parametro={caso.recuperacao.custoPorHa} onChange={(n) => mudar((c) => void (c.recuperacao.custoPorHa = n))} />
        <CamposOrcamentoFonte recolhido campo="orcamentos.recuperacao" titulo="Fonte do orçamento da recuperação" ctx={ORCAMENTO_INCENDIO} valor={caso.orcamentos.recuperacao} alterar={(f) => mudar((c) => f(c.orcamentos.recuperacao))} />
      </Grupo>
      <Grupo titulo="Compensação da perda (restauração adicional)" ajuda="Área nova recuperada em lugar equivalente, na mesma bacia e fitofisionomia, adicional às obrigações legais da área receptora. A perda é trazida à data do acordo a 3% ao ano, e cada hectare de projeto permanente devolve 24,59 hectares-ano (NT 027/2026, seção 3.3).">
        <Escolha campo="compensacao.forma"
          rotulo="Forma"
          valor={caso.compensacao.forma}
          onChange={(v) => mudar((c) => void (c.compensacao.forma = v))}
          opcoes={[
            { valor: "especie", rotulo: "Em espécie", detalhe: "O responsável implanta o projeto." },
            { valor: "dinheiro", rotulo: "Em dinheiro", detalhe: "Paga-se o custo do projeto." },
          ]}
        />
        <CamposCompensacaoPortaria valor={caso.compensacao} alterar={(f) => mudar((c) => f(c.compensacao))} />
        <CamposOrcamentoFonte recolhido campo="orcamentos.compensacao" titulo="Fonte do orçamento da compensação" ctx={ORCAMENTO_INCENDIO} valor={caso.orcamentos.compensacao} emDinheiro={caso.compensacao.forma === "dinheiro"} alterar={(f) => mudar((c) => f(c.orcamentos.compensacao))} />
      </Grupo>
      {calc.compensacao ? (
        <Razao titulo="Compensação">
          <LinhaNumero numero={calc.compensacao.areaPerda} />
          <LinhaNumero numero={calc.compensacao.areaResiduo} />
          <LinhaNumero numero={calc.compensacao.areaTotal} forte />
          <LinhaNumero numero={calc.compensacao.custo} />
        </Razao>
      ) : null}
      <CamposRestauracaoAtiva valor={caso.restauracaoAtiva} resultado={calc.restauracao} fonte="NT 027/2026, seções 3.2 e 3.5" incendio alterar={(f) => mudar((c) => f(c.restauracaoAtiva))} />
      <Avisos calc={calc} passo="recuperar" casoId={casoId} />
    </>
  );
}

function Clima({ caso, calc, mudar, casoId }: PropsIncendio): ReactNode {
  const g = caso.clima.ganhoAdicional;
  return (
    <>
      <Grupo titulo="Material combustível de cada estrato" ajuda="E = A × M × FC × FE ÷ 1.000. M em toneladas de matéria seca por hectare: o carbono é cerca de metade dessa massa, e o erro de unidade dobra o resultado.">
        {caso.estratos.map((e, i) => (
          <fieldset className="parametro" key={e.id}>
            <legend>{e.nome.trim() || `Estrato ${i + 1}`}</legend>
            <CampoParametro campo="estratos.material" rotulo="M (material combustível)" unidade="t de matéria seca/ha" modo="completo" parametro={e.material} onChange={(n) => mudar((c) => void (c.estratos[i]!.material = n))} ajuda={AJUDA_INCENDIO.M} />
            <details className="saiba-mais" open={e.unidadeMaterial === "carbono"}>
              <summary>Unidade do número de M (modo completo)</summary>
              <Escolha campo="estratos.unidadeMaterial"
                rotulo="Unidade em que o número foi obtido"
                valor={e.unidadeMaterial}
                onChange={(v) => mudar((c) => void (c.estratos[i]!.unidadeMaterial = v))}
                opcoes={[
                  { valor: "materia_seca", rotulo: "Matéria seca" },
                  { valor: "carbono", rotulo: "Carbono", detalhe: "Bloqueia: converta em matéria seca, com o fator declarado." },
                ]}
              />
            </details>
            <div className="parametro-grade">
              <CampoParametro campo="estratos.fatorCombustao" rotulo="Fator de combustão (FC)" unidade="fração" modo="completo" parametro={e.fatorCombustao} onChange={(n) => mudar((c) => void (c.estratos[i]!.fatorCombustao = n))} />
              <CampoParametro campo="estratos.fatorEmissao" rotulo="Fator de emissão (FE)" unidade="g de CO₂/kg" modo="completo" parametro={e.fatorEmissao} onChange={(n) => mudar((c) => void (c.estratos[i]!.fatorEmissao = n))} />
            </div>
          </fieldset>
        ))}
      </Grupo>
      <Grupo titulo="Preço" ajuda="Referência do Protocolo do CNJ: US$ 5,00 por tCO₂e, ou outro maior com motivação técnica.">
        <CampoParametro campo="clima.preco" rotulo="Preço por tonelada" unidade="US$/tCO₂e" modo="completo" parametro={caso.clima.preco} onChange={(n) => mudar((c) => void (c.clima.preco = n))} />
      </Grupo>
      <CamposAtualizacao cambio={caso.clima.cambio} atualizacao={caso.atualizacao} formas={(calc.cenarios ?? []).map((x) => ({ titulo: x.titulo, atualizacao: x.atualizacao }))} hoje={hojeISO()} modo="completo" nomeEvento="data do fogo" dataEvento={caso.datas.fogo} mudarCambio={(n) => mudar((c) => void (c.clima.cambio = n))} mudar={(f) => mudar((c) => f(c.atualizacao))} />
      <details className="saiba-mais" open={caso.clima.demaisGasesEmSeparado || !caso.clima.acrescimoDemaisGases}>
      <summary>Demais gases do fogo (padrão: acréscimo de 6% do Protocolo)</summary>
      <Grupo titulo="Demais gases do fogo">
        <Escolha campo="clima.acrescimoDemaisGases"
          rotulo="Como entram os demais gases"
          valor={caso.clima.demaisGasesEmSeparado ? "separado" : caso.clima.acrescimoDemaisGases ? "seis" : "nao"}
          onChange={(v) =>
            mudar((c) => {
              c.clima.demaisGasesEmSeparado = v === "separado";
              c.clima.acrescimoDemaisGases = v === "seis";
            })
          }
          opcoes={[
            { valor: "seis", rotulo: "Acréscimo de 6% do Protocolo", detalhe: "O resultado passa a CO₂ equivalente." },
            { valor: "separado", rotulo: "Estimados em separado pelo parecer", detalhe: "O acréscimo de 6% fica bloqueado." },
            { valor: "nao", rotulo: "Sem os demais gases" },
          ]}
        />
        {caso.clima.demaisGasesEmSeparado ? <CampoParametro campo="clima.demaisGasesTCO2e" rotulo="Demais gases estimados em separado" unidade="tCO₂e" modo="completo" parametro={caso.clima.demaisGasesTCO2e} onChange={(n) => mudar((c) => void (c.clima.demaisGasesTCO2e = n))} /> : null}
      </Grupo>
      </details>
      <Grupo titulo="Remoções e ganho adicional" ajuda="A rebrota espontânea não gera crédito: ocorreria sem o acordo. As remoções ficam registradas à parte, sem abater a emissão.">
        <CampoParametro campo="clima.remocoesTCO2" rotulo="Remoções posteriores medidas (registro)" unidade="tCO₂" modo="completo" parametro={caso.clima.remocoesTCO2} onChange={(n) => mudar((c) => void (c.clima.remocoesTCO2 = n))} />
        <CampoNumero campo="clima.ganhoAdicional.tCO2" rotulo="Ganho de carbono adicional à rebrota, produzido pelo termo (previsto)" unidade="tCO₂" valor={g.tCO2} onChange={(v) => mudar((c) => void (c.clima.ganhoAdicional.tCO2 = v))} ajuda="Só com parecer e com a medida do próprio termo; cumpre parte do CO₂, nunca os demais gases." />
        <CampoTexto campo="clima.ganhoAdicional.medidaDoTermo" rotulo="Medida do termo que produz o ganho" valor={g.medidaDoTermo} onChange={(v) => mudar((c) => void (c.clima.ganhoAdicional.medidaDoTermo = v))} exemplo="Restauração ativa, controle de gramíneas exóticas, enriquecimento" />
        <CampoTexto campo="clima.ganhoAdicional.parecer" rotulo="Parecer técnico que demonstra o ganho adicional" valor={g.parecer} onChange={(v) => mudar((c) => void (c.clima.ganhoAdicional.parecer = v))} linhas={2} />
      </Grupo>
      {calc.clima ? (
        <Razao titulo="Dano climático">
          <LinhaNumero numero={calc.clima.emissaoCO2} />
          <LinhaNumero numero={calc.clima.demaisGases} />
          <LinhaNumero numero={calc.clima.emissaoTotal} />
          <LinhaNumero numero={calc.clima.precoReaisPorT} />
          <LinhaNumero numero={calc.clima.valorIntegral} forte />
          <LinhaNumero numero={calc.clima.creditoAdicional} />
          <LinhaNumero numero={calc.clima.remocoes} />
        </Razao>
      ) : null}
      <Avisos calc={calc} passo="clima" casoId={casoId} />
    </>
  );
}

function Combate({ caso, calc, mudar, casoId }: PropsIncendio): ReactNode {
  const pv = caso.proveito;
  const mudarItem = (i: number, f: (x: ItemCombate) => void): void => mudar((c) => f(c.combate.itens[i]!));
  return (
    <>
      <Grupo titulo="Quem pagou o combate?" ajuda="Custo de combate é o gasto comprovado para debelar o fogo: mobilização, horas de equipe, combustível, equipamentos e aeronaves. O prejuízo de lavoura, cerca ou rebanho de vizinhos fica fora do custo de combate.">
        <CampoResposta campo="combate.houve" rotulo="Houve gasto com o combate suportado por alguém?" valor={caso.combate.houve} onChange={(v) => mudar((c) => void (c.combate.houve = v))} />
        {caso.combate.itens.map((it, i) => (
          <fieldset className="parametro" key={it.id}>
            <legend>{it.item.trim() || `Item ${i + 1}`}</legend>
            <div className="parametro-grade">
              <CampoTexto campo="combate.itens.item" rotulo="Item" valor={it.item} onChange={(v) => mudarItem(i, (x) => void (x.item = v))} exemplo="Horas de brigada, combustível, aeronave" />
              <CampoData campo="combate.itens.data" rotulo="Data" valor={it.data} onChange={(v) => mudarItem(i, (x) => void (x.data = v))} />
              <CampoNumero campo="combate.itens.valor" rotulo="Valor" unidade="R$" valor={it.valor} onChange={(v) => mudarItem(i, (x) => void (x.valor = v))} />
              <CampoTexto campo="combate.itens.quemSuportou" rotulo="Quem suportou" valor={it.quemSuportou} onChange={(v) => mudarItem(i, (x) => void (x.quemSuportou = v))} />
              <CampoNumero campo="combate.itens.jaRessarcido" rotulo="Já ressarcido" unidade="R$" valor={it.jaRessarcido} onChange={(v) => mudarItem(i, (x) => void (x.jaRessarcido = v))} />
              <Escolha campo="combate.itens.natureza"
                rotulo="Natureza do gasto"
                valor={it.natureza}
                onChange={(v) => mudarItem(i, (x) => void (x.natureza = v))}
                opcoes={[
                  { valor: "combate", rotulo: "Gasto para debelar o fogo" },
                  { valor: "prejuizo_terceiro", rotulo: "Prejuízo de vizinho (lavoura, cerca, rebanho)", detalhe: "Recusado como custo de combate." },
                ]}
              />
              <Escolha campo="combate.itens.tipo"
                rotulo="Atribuição do custo"
                valor={it.tipo}
                onChange={(v) => mudarItem(i, (x) => void (x.tipo = v))}
                opcoes={[
                  { valor: "direto", rotulo: "Diretamente atribuído" },
                  { valor: "rateio", rotulo: "Rateio", detalhe: "Exige o método." },
                ]}
              />
              {it.tipo === "rateio" ? <CampoTexto campo="combate.itens.metodoRateio" rotulo="Método do rateio" valor={it.metodoRateio} onChange={(v) => mudarItem(i, (x) => void (x.metodoRateio = v))} /> : null}
              <CampoTexto campo="combate.itens.fonte" rotulo="Comprovação (fonte)" valor={it.fonte} onChange={(v) => mudarItem(i, (x) => void (x.fonte = v))} />
            </div>
            <button type="button" className="botao discreto" onClick={() => mudar((c) => void c.combate.itens.splice(i, 1))}>
              Remover {it.item.trim() || `o item ${i + 1}`}
            </button>
          </fieldset>
        ))}
        <button type="button" className="botao secundario" onClick={() => mudar((c) => void c.combate.itens.push(itemCombateVazio(novoId())))}>
          Incluir item de combate
        </button>
        {calc.combate.recusados.length ? (
          <ul className="lista-curta recusados">
            {calc.combate.recusados.map((r) => (
              <li key={r.item.id}>
                {r.item.item || "Item"}: fora da soma. {r.motivo}
              </li>
            ))}
          </ul>
        ) : null}
        {calc.combate.total ? <LinhaNumero numero={calc.combate.total} forte /> : null}
      </Grupo>
      <Grupo titulo="Houve lucro com o fogo?" ajuda="Proveito é o custo evitado de alternativa lícita, comparável e demonstrada (por exemplo, a limpeza mecânica). Sem prova, a parcela não se presume.">
        <Escolha campo="proveito.estado"
          rotulo="Situação do proveito"
          valor={pv.estado}
          onChange={(v) => mudar((c) => void (c.proveito.estado = v))}
          opcoes={[
            { valor: "comprovado", rotulo: "Comprovado" },
            { valor: "nao_apurado", rotulo: "Não apurado" },
            { valor: "inexistente", rotulo: "Inexistente", detalhe: "Indique a prova." },
          ]}
        />
        {pv.estado === "comprovado" ? <CampoParametro campo="proveito.valor" rotulo="Valor do proveito" unidade="R$" comDataBase modo="completo" parametro={pv.valor} onChange={(n) => mudar((c) => void (c.proveito.valor = n))} /> : null}
        <CampoTexto campo="proveito.medida" rotulo="Medida" valor={pv.medida} onChange={(v) => mudar((c) => void (c.proveito.medida = v))} exemplo="Custo evitado da limpeza mecânica" />
        <CampoTexto campo="proveito.prova" rotulo="Prova" valor={pv.prova} onChange={(v) => mudar((c) => void (c.proveito.prova = v))} linhas={2} />
      </Grupo>
      <Avisos calc={calc} passo="combate" casoId={casoId} />
      <Avisos calc={calc} passo="proveito" casoId={casoId} />
    </>
  );
}

function DanoMoral({ caso, calc, mudar, casoId }: PropsIncendio): ReactNode {
  const dm = caso.danoMoral;
  return (
    <>
      <Grupo titulo="Há dano moral coletivo?" ajuda="Arbitrado com motivação própria, pelos critérios do REsp 2.200.069/MT, sem fração automática das demais parcelas. O valor arbitrado soma-se ao desembolso.">
        {caso.queimaRestrita.resposta === "sim" ? (
          <CampoResposta campo="danoMoral.poluicaoAtmosferica" rotulo="Foi demonstrada poluição atmosférica relevante?" valor={dm.poluicaoAtmosferica} onChange={(v) => mudar((c) => void (c.danoMoral.poluicaoAtmosferica = v))} ajuda="Na queima restrita a pastagem ou palhada, o dano moral coletivo só cabe com essa demonstração. A fumaça exige delimitação." />
        ) : null}
        <CampoTexto campo="danoMoral.contribuicaoCausal" rotulo="Contribuição causal" valor={dm.contribuicaoCausal} onChange={(v) => mudar((c) => void (c.danoMoral.contribuicaoCausal = v))} linhas={2} />
        <CampoTexto campo="danoMoral.situacaoSocioeconomica" rotulo="Situação socioeconômica" valor={dm.situacaoSocioeconomica} onChange={(v) => mudar((c) => void (c.danoMoral.situacaoSocioeconomica = v))} linhas={2} />
        <CampoTexto campo="danoMoral.extensaoPerenidade" rotulo="Extensão e perenidade do dano" valor={dm.extensaoPerenidade} onChange={(v) => mudar((c) => void (c.danoMoral.extensaoPerenidade = v))} linhas={2} />
        <CampoTexto campo="danoMoral.gravidadeCulpa" rotulo="Gravidade da culpa" valor={dm.gravidadeCulpa} onChange={(v) => mudar((c) => void (c.danoMoral.gravidadeCulpa = v))} linhas={2} />
        <CampoTexto campo="danoMoral.proveitoObtido" rotulo="Proveito obtido" valor={dm.proveitoObtido} onChange={(v) => mudar((c) => void (c.danoMoral.proveitoObtido = v))} linhas={2} />
        <CampoNumero campo="danoMoral.valorArbitrado" rotulo="Valor arbitrado" unidade="R$" valor={dm.valorArbitrado} onChange={(v) => mudar((c) => void (c.danoMoral.valorArbitrado = v))} ajuda="Em reais, com data-base. Não use salários mínimos." />
        <CampoData campo="danoMoral.dataBase" rotulo="Data-base do valor arbitrado" valor={dm.dataBase} onChange={(v) => mudar((c) => void (c.danoMoral.dataBase = v))} />
      </Grupo>
      <p className="ajuda">{FRASE_CORRECAO_DMC}</p>
      <CamposAfastamentoDmc valor={dm.afastamento} faixa3={calc.rito.faixa === 3} alterar={(f) => mudar((c) => f(c.danoMoral.afastamento))} />
      <CircunstanciasDanoMoral lista={CIRCUNSTANCIAS_DM_INCENDIO} valor={dm.circunstancias} fonte="NT 027/2026, seção 3.7" onChange={(id, v) => mudar((c) => void (c.danoMoral.circunstancias[id] = v))} />
      <Grupo titulo="Outras esferas">
        <CampoNumero campo="multaInformada" rotulo="Multa administrativa (só registro)" unidade="R$" valor={caso.multaInformada} onChange={(v) => mudar((c) => void (c.multaInformada = v))} ajuda="Sanção: não abate a reparação nem serve de teto ou de piso." />
        <CampoTexto campo="reparacaoOutraEsfera" rotulo="Reparação já paga pelo mesmo objeto em outra esfera (descrição)" valor={caso.reparacaoOutraEsfera} onChange={(v) => mudar((c) => void (c.reparacaoOutraEsfera = v))} linhas={2} ajuda="É conciliada na memória. Para abater valores, use a lista abaixo." />
      </Grupo>
      <DeducoesOutraEsfera lista={caso.deducoes} parcelas={calc.parcelas.map((x) => ({ id: x.id, nome: x.nome }))} fonte="NT 027/2026, seção 2.2" alterar={(f) => mudar((c) => f(c.deducoes))} novoId={novoId} />
      {calc.deducoes.total ? (
        <Razao titulo="Já pago ou executado em outra esfera">
          <LinhaNumero numero={calc.deducoes.total} forte />
        </Razao>
      ) : null}
      <Avisos calc={calc} passo="dano_moral" casoId={casoId} />
    </>
  );
}

function Rito({ caso, calc, mudar, casoId }: PropsIncendio): ReactNode {
  type Chave = Exclude<keyof CasoIncendio["rito"], "areaCumulativaHa" | "fonteAreaCumulativa" | "area2000" | "ucUsoSustentavel" | "ucSustentavelNova">;
  const perguntas: [Chave, string][] = [
    ["savanicaOuCampestre", "A formação atingida é savânica ou campestre?"],
    ["vereda", "O fogo atingiu vereda?"],
    ["mataGaleria", "O fogo atingiu mata de galeria?"],
    ["ucProtecaoIntegral", "O fogo atingiu unidade de conservação?"],
    ["appCursoPrincipal", "O fogo atingiu área de preservação permanente de curso d’água principal da bacia?"],
    ["outraApp", "O fogo atingiu outra área de preservação permanente?"],
    ["reservaLegal", "O fogo atingiu reserva legal?"],
    ["fogoTresAnos", "Houve fogo no mesmo lugar nos três anos anteriores?"],
    ["rebrotaIndicada", "O diagnóstico indica rebrota?"],
    ["imagemDistingue", "A imagem distingue com segurança a formação atingida de vereda e de área úmida?"],
    ["gramineasExoticas", "Há indício de invasão por gramíneas exóticas?"],
    ["sobrepostoDesmatamento", "O fogo é sobreposto ou contíguo a polígono de desmatamento, no mesmo ano da supressão ou no seguinte?"],
  ];
  return (
    <>
      <Grupo titulo="Área para os critérios" ajuda="Vegetação nativa a partir de 2.000 ha, isolada ou cumulativamente na mesma propriedade ou em área contígua, leva à faixa 3 e à Promotoria Regional.">
        <CampoResposta campo="rito.area2000" rotulo="A vegetação nativa queimada, somadas as áreas contíguas e da mesma propriedade, chega a 2.000 ha?" valor={caso.rito.area2000 ?? { resposta: "nao_apurado", evidencia: "" }} onChange={(v) => mudar((c) => void (c.rito.area2000 = v))} ajuda={calc.areaQueimada > 0 ? `A soma dos estratos deste caso, ${hectares(calc.areaQueimada)}, confere a resposta.` : "A soma dos estratos, informada em Dados do caso, confere a resposta."} />
        <details className="recolhivel">
          <summary>Registrar a área somada (opcional)</summary>
          <CampoNumero campo="rito.areaCumulativaHa" rotulo="Vegetação nativa queimada, somadas a mesma propriedade e as áreas contíguas" unidade="ha" valor={caso.rito.areaCumulativaHa} onChange={(v) => mudar((c) => void (c.rito.areaCumulativaHa = v))} />
          <CampoTexto campo="rito.fonteAreaCumulativa" rotulo="Fonte da área" valor={caso.rito.fonteAreaCumulativa} onChange={(v) => mudar((c) => void (c.rito.fonteAreaCumulativa = v))} />
        </details>
      </Grupo>
      <Grupo titulo="Circunstâncias" ajuda="Sim, não ou não apurado. A fonte comum vale para cada resposta, e cada item aceita fonte própria. Não apurado nunca vale não: a faixa fica na mais exigente possível até a diligência.">
        {perguntas.map(([k, rotulo]) =>
          k === "ucProtecaoIntegral" ? (
            <CampoUnidadeConservacao campo="rito.ucProtecaoIntegral" key={k} rotulo={rotulo} integral={caso.rito.ucProtecaoIntegral} sustentavel={caso.rito.ucUsoSustentavel} onChange={(x) => mudar((c) => void ((c.rito.ucProtecaoIntegral = x.integral), (c.rito.ucUsoSustentavel = x.sustentavel)))} />
          ) : (
            <CampoResposta campo="rito[k]" key={k} rotulo={rotulo} valor={caso.rito[k]} onChange={(v) => mudar((c) => void (c.rito[k] = v))} />
          ),
        )}
      </Grupo>
      <div className="rito-atribuicao">
        <BlocoRito rito={calc.rito} />
        <BlocoAtribuicao atribuicao={calc.atribuicao} />
      </div>
      <Avisos calc={calc} passo="rito" casoId={casoId} />
    </>
  );
}

/** Nomes dos passos na lista de pendências dos documentos, com a etapa em que o nexo é respondido. */
const NOMES_DOCUMENTOS: Record<string, string> = { ...NOMES_PASSOS_INCENDIO, enquadrar: "Enquadrar" };

function Resultado({ caso, calc, casoId }: PropsIncendio): ReactNode {
  const meta = useMemo(() => ({ dataEmissao: hojeISO(), versaoAplicativo: __VERSAO_APLICATIVO__, orgao: lerOrgao() }), []);
  const quadroInc = useCallback(
    (v: number) => quadroSensibilidade(aplicarReferenciasIncendio(caso, tabelasDeHoje()), calcularIncendio, (c) => JSON.parse(JSON.stringify(c)) as typeof c, VARIAVEIS_INCENDIO, INDICADORES_INCENDIO, v),
    [caso],
  );
  const coerencia = useMemo(() => coerenciaIncendioSupressao(caso, calc, TABELAS), [caso, calc]);
  const bloqueio = useMemo(() => bloqueioDasPecas(calc.problemas), [calc]);
  // 1.5.17: proposta e resumo também esperam o nexo. A conta na tela segue só os erros de entrada.
  const retida = useMemo(() => bloqueioParaResponsavel(calc), [calc]);
  const itens = useMemo(
    () => [
      { id: "memoria", rotulo: "Memória de cálculo", sufixo: "memoria-de-calculo", doc: gerarMemoriaIncendio(caso, calc, meta, { coerencia }) },
      { id: "quesitos", rotulo: "Quesitos", sufixo: "quesitos", doc: gerarQuesitos("incendio", caso, meta) },
      { id: "proposta", rotulo: "Proposta de compromisso", sufixo: "proposta-de-compromisso", doc: gerarPropostaIncendio(caso, calc, meta), bloqueio: retida },
    ],
    [caso, calc, meta, coerencia, retida],
  );
  const erros = calc.problemas.filter((p) => p.nivel === "erro");
  const faltam = parcelasAApurar(calc.parcelas);
  const semRecuperacao = calc.parcelas.some((x) => x.id === "recuperacao" && !x.valor);
  // 1.5.8, item E.1: na etapa "Proposta", os documentos ficam visíveis fora do bloco recolhido.
  const naEtapa = useContext(EtapaContexto) !== null;
  return (
    <>
      {erros.length ? (
        <section className="bloqueio" role="alert">
          <h2>{erros.length === 1 ? "Falta 1 resposta para fechar a conta" : `Faltam ${erros.length} respostas para fechar a conta`}</h2>
          <p>Cada item da lista abaixo leva ao passo em que a resposta é dada. Até a correção, os valores calculados saem como “a apurar”, e os documentos trazem a lista do que falta.</p>
        </section>
      ) : null}
      <ListaAvisos avisos={erros} titulo="O que falta preencher" casoId={casoId} nomes={NOMES_PASSOS_INCENDIO} />
      {coerencia && !bloqueio ? <p className={coerencia.alerta ? "nota-lateral" : "nota-lateral ok"} data-coerencia={coerencia.alerta ? "alerta" : "ok"}>{coerencia.mensagem}</p> : null}
      {!calc.imputacao.permitida ? <p className="nota-lateral">Memória preliminar: estima a extensão do dano sem imputá-lo. A proposta de compromisso e o resumo para a reunião ficam bloqueados até o nexo ser fundamentado.</p> : null}
      {erros.length ? (
        <p className="cenarios-explica parcial" data-aviso="incompleto">{TEXTO_A_APURAR}</p>
      ) : (
      <BlocoCenarios
        titulo="Três formas de cumprir"
        explica="A recuperação, os custos de combate e o proveito são iguais nos três. Muda a forma de cumprir a compensação e a parcela do clima. A rebrota espontânea não gera crédito."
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
      {!bloqueio && calc.cenarios[0] ? <BlocoDmcNaAcao dmc={calc.cenarios[0].comDmc.dmc} juros={caso.atualizacao?.jurosDmcAcao ?? null} evento={caso.datas.fogo} secao="NT 027/2026, seção 2" /> : null}
      {bloqueio ? null : <ListaParcelas parcelas={calc.parcelas} />}
      <div className="rito-atribuicao">
        <BlocoRito rito={calc.rito} />
        <BlocoAtribuicao atribuicao={calc.atribuicao} />
      </div>
      <ListaAvisos avisos={calc.problemas.filter((p) => p.passo === "resultado")} titulo="Avisos do resultado" />
      {bloqueio ? null : <QuadroSensibilidadeBloco calcularQuadro={quadroInc} />}
      {naEtapa ? null : <Documentos itens={itens} nomeArquivo={(s, e) => nomeDoArquivo(caso, s, e)} textoDoCaso={() => exportarQualquer(caso)} casoId={casoId} nomes={NOMES_DOCUMENTOS} />}
    </>
  );
}


/** Etapa "Enquadrar" (versão 1.5.7): circunstâncias da faixa com respostas em bloco, área somada e nexo causal. */
function Enquadrar(p: PropsIncendio): ReactNode {
  const { caso, calc, mudar, casoId } = p;
  const avisos = calc.problemas.filter((x) => x.passo === "rito" || x.passo === "nexo");
  return (
    <EtapaContexto.Provider value="enquadrar">
      <FaixaTopo rito={calc.rito} respostas={caso.rito} texto={{ 1: ": rito simplificado; o parecer pode basear-se em imagens.", 2: ": rito com diagnóstico.", 3: ": protocolo completo." }} />
      <FonteComum
        casoId={casoId}
        etapa="enquadrar"
        bloco={{
          descricao: "O botão marca sim em formação savânica ou campestre, rebrota indicada e imagem que distingue a formação, e não em vereda, mata de galeria, unidade de conservação, área de preservação permanente, reserva legal, fogo nos três anos anteriores, gramíneas exóticas e 2.000 ha. A soma dos estratos confere a resposta dos 2.000 ha.",
          aplicar: (fonte, evidencia) => mudar((c) => void Object.assign(c, aplicarRespostasEmBlocoIncendio(c, fonte, evidencia))),
          instantaneo: () => JSON.parse(JSON.stringify(caso)) as CasoIncendio,
          restaurar: (antes) => mudar((c) => void Object.assign(c, antes as CasoIncendio)),
          mudancas: (antes) => respostasAlteradas((antes as CasoIncendio).rito, caso.rito, ROTULOS_RITO_INCENDIO),
        }}
      >
        <Rito {...p} />
        <h2 className="subtitulo-etapa">Nexo causal</h2>
        <p className="ajuda">Necessário para imputar responsabilidade. Sem o nexo fundamentado, a memória estima a extensão do dano, sem imputá-lo.</p>
        <Nexo {...p} />
      </FonteComum>
      <ListaPendenciasEtapa rito={calc.rito} avisos={avisos} modulo="incendio" etapa="enquadrar" casoId={casoId} />
    </EtapaContexto.Provider>
  );
}

const ROTULOS_RITO_INCENDIO: Record<string, string> = {
  savanicaOuCampestre: "Formação savânica ou campestre",
  vereda: "Vereda",
  mataGaleria: "Mata de galeria",
  ucProtecaoIntegral: "Unidade de conservação de proteção integral",
  ucUsoSustentavel: "Unidade de conservação de uso sustentável",
  appCursoPrincipal: "Preservação permanente de curso d’água principal",
  outraApp: "Outra área de preservação permanente",
  reservaLegal: "Reserva legal",
  fogoTresAnos: "Fogo nos três anos anteriores",
  rebrotaIndicada: "Rebrota indicada",
  imagemDistingue: "Imagem que distingue a formação",
  gramineasExoticas: "Gramíneas exóticas",
  area2000: "Vegetação nativa queimada chega a 2.000 ha",
  sobrepostoDesmatamento: "Sobreposição a desmatamento",
};

/** Etapa "Dados do caso" (versão 1.5.7): na faixa 1, as seis entradas da NT 027/2026, seção 1; nas demais, os passos em blocos. */
function Dados(p: PropsIncendio): ReactNode {
  const { caso, calc, mudar, casoId } = p;
  // 1.5.8, item B.7: a formação respondida em "Enquadrar" preenche a do estrato, que continua editável.
  const savanica = caso.rito.savanicaOuCampestre.resposta === "sim";
  const semFormacao = caso.estratos.some((e) => e.formacao === null);
  useEffect(() => {
    if (savanica && semFormacao) mudar((c) => void c.estratos.forEach((e) => (e.formacao = e.formacao ?? "savanica")));
  }, [savanica, semFormacao, mudar]);
  if (calc.rito.faixaMinima !== 1) {
    const falta = (id: string) => calc.problemas.some((x) => x.passo === id && x.nivel === "erro");
    return (
      <BlocosDosPassos
        itens={(["evento", "estratos", "recuperar", "clima", "combate", "dano_moral"] as const).map((id) => {
          const T = TELAS[id]!;
          return { id, titulo: NOMES_PASSOS_INCENDIO[id] ?? id, falta: falta(id), conteudo: <T {...p} /> };
        })}
      />
    );
  }
  return (
    <EtapaContexto.Provider value="dados">
    <FonteComum casoId={casoId} etapa="dados">
      <p className="ajuda">{ENTRADAS_NT027} As entradas não dispensam o diagnóstico, a prova e a conferência do enquadramento (NT 027/2026, seção 1). A nota não traz tabela para esses dados: cada um vem do parecer.</p>
      <Grupo titulo="Datas">
        <div className="linha-campos alinhados">
        <CampoData campo="datas.fogo" rotulo="Data do fogo" valor={caso.datas.fogo} onChange={(v) => mudar((c) => void (c.datas.fogo = v))} ajuda={AJUDA_DADOS_INCENDIO} />
        <CampoData campo="datas.acordo" rotulo="Data do acordo ou do ajuizamento" valor={caso.datas.acordo} onChange={(v) => mudar((c) => void (c.datas.acordo = v))} ajuda="Data provável do acordo. Ajuste se for outra." />
        </div>
        <FonteProva rotulo="Fonte e prova das datas" valor={caso.datas.fonteFogo} onChange={(v) => mudar((c) => void ((c.datas.fonteFogo = v), (c.datas.fonteAcordo = v)))} />
      </Grupo>
      {caso.estratos.map((e, i) => (
        <Grupo key={e.id} titulo={caso.estratos.length > 1 ? `Estrato ${i + 1}` : "Área queimada"} ajuda={AJUDA_DADOS_INCENDIO}>
          <CampoNumero campo="estratos.areaHa" rotulo="Área queimada do estrato (A)" unidade="ha" valor={e.areaHa} onChange={(v) => mudar((c) => void (c.estratos[i]!.areaHa = v))} />
          <Escolha campo="estratos.formacao"
            rotulo="Formação atingida"
            valor={e.formacao}
            onChange={(v) => mudar((c) => void (c.estratos[i]!.formacao = v))}
            opcoes={[
              { valor: "savanica", rotulo: "Savânica ou campestre", detalhe: "FC 0,73 e FE 1.613 g/kg" },
              { valor: "florestal", rotulo: "Florestal", detalhe: "FC 0,32 e FE 1.580 g/kg" },
            ]}
            ajuda="Define os fatores da emissão (NT 027/2026, seção 3.5). O nome Cerrado não basta."
          />
        <div className="linha-campos alinhados dois">
          <CampoNumero campo="estratos.d" rotulo="Fração dos serviços perdida logo após o fogo (d)" percentual valor={e.d} onChange={(v) => mudar((c) => void (c.estratos[i]!.d = v))} ajuda={AJUDA_INCENDIO.d} />
          <CampoNumero campo="estratos.T" rotulo="Tempo de regeneração (T)" unidade="anos" valor={e.T} onChange={(v) => mudar((c) => void (c.estratos[i]!.T = v))} ajuda={AJUDA_INCENDIO.T} />
          <CampoNumero campo="estratos.esperaAnos" rotulo="Tempo até o início efetivo da recuperação (D)" unidade="anos" valor={e.esperaAnos} onChange={(v) => mudar((c) => void (c.estratos[i]!.esperaAnos = v))} ajuda={AJUDA_INCENDIO.D} />
          <CampoNumero campo="estratos.r" rotulo="Quanto restará ao fim (r)" percentual valor={e.r} onChange={(v) => mudar((c) => void (c.estratos[i]!.r = v))} ajuda={AJUDA_INCENDIO.r} />
        </div>
          <CampoParametro campo="estratos.material" rotulo="Massa de material combustível (M)" unidade="t de matéria seca/ha" modo="completo" parametro={e.material} onChange={(n) => mudar((c) => void (c.estratos[i]!.material = n))} ajuda={AJUDA_INCENDIO.M} />
          <CampoTexto campo="estratos.fonte" rotulo="Fonte (parecer)" valor={e.fonte} onChange={(v) => mudar((c) => void (c.estratos[i]!.fonte = v))} />
        </Grupo>
      ))}
      <Grupo titulo="Recuperação da área queimada" ajuda="Usado na conta (NT 027/2026, seção 3.2). Com a condução da regeneração natural, o custo de referência é a área queimada vezes o custo da Portaria Ibama nº 118/2022, corrigida pelo IPCA, para a formação atingida. O orçamento do caso prevalece.">
        <Escolha campo="recuperacao.referencia"
          rotulo="Técnica indicada pelo diagnóstico"
          valor={caso.recuperacao.referencia ?? ""}
          onChange={(v) => mudar((c) => {
            c.recuperacao.referencia = v as "conducao" | "";
            if (v === "conducao" && !c.recuperacao.tecnica.trim()) c.recuperacao.tecnica = "Proteção contra novo fogo e condução da regeneração natural, com aceiros e manejo do material combustível";
          })}
          opcoes={[
            { valor: "conducao", rotulo: "Proteção contra novo fogo e condução da regeneração natural", detalhe: "custo de referência da Portaria, que se pode alterar em Ver o cálculo e ajustar" },
            { valor: "", rotulo: "Outra técnica, com orçamento do caso" },
          ]}
        />
        {caso.recuperacao.referencia !== "conducao" ? (
          <CampoParametro campo="recuperacao.orcamentoTotal" rotulo="Orçamento da recuperação" unidade="R$" modo="completo" parametro={caso.recuperacao.orcamentoTotal} onChange={(n) => mudar((c) => void (c.recuperacao.orcamentoTotal = n))} />
        ) : null}
      </Grupo>
      <Grupo titulo="Custo de referência da compensação" ajuda="Usado na conta (NT 027/2026, seções 3.2 e 3.3). Escolha a técnica e a formação do projeto que compensa a perda: o custo vem da Portaria Ibama nº 118/2022, corrigida pelo IPCA, salvo orçamento do caso.">
        <CamposCompensacaoPortaria valor={caso.compensacao} alterar={(f) => mudar((c) => f(c.compensacao))} />
      </Grupo>
      <Grupo titulo="Combate, vantagem econômica e fauna" ajuda="Sem indício, a parcela fica fora da conta, registrada e sem quitação. Não apurado: fica pendente de prova, com a diligência.">
        <CampoResposta campo="combate.houve" rotulo="Houve gasto de combate comprovado?" valor={caso.combate.houve} onChange={(v) => mudar((c) => void (c.combate.houve = v))} />
        {caso.combate.houve.resposta === "sim" ? <details className="recolhivel" open><summary>Itens do combate</summary><Combate {...p} /></details> : null}
        <CampoResposta campo="proveito.estado" rotulo="O fogo trouxe vantagem econômica com indício nos autos?"
          valor={{ resposta: caso.proveito.estado === "comprovado" ? "sim" : caso.proveito.estado === "inexistente" ? "nao" : "nao_apurado", evidencia: caso.proveito.prova }}
          onChange={(v) => mudar((c) => void ((c.proveito.estado = v.resposta === "sim" ? "comprovado" : v.resposta === "nao" ? "inexistente" : "nao_apurado"), (c.proveito.prova = v.evidencia)))} />
        {caso.proveito.estado === "comprovado" ? (
          <CampoParametro campo="proveito.valor" rotulo="Proveito provado" unidade="R$" modo="completo" parametro={caso.proveito.valor} onChange={(n) => mudar((c) => void (c.proveito.valor = n))} />
        ) : null}
        <CampoResposta campo="mortandadeFauna" rotulo="Há mortandade expressiva de fauna constatada?" valor={caso.mortandadeFauna} onChange={(v) => mudar((c) => void (c.mortandadeFauna = v))} ajuda="Com mortandade constatada em campo, a fauna recebe avaliação própria, e o cálculo da vegetação não lhe dá quitação (NT 027/2026, seção 1)." />
      </Grupo>
      <Grupo titulo="Município">
        <CampoMunicipio valor={caso.municipio} onChange={(v) => mudar((c) => void (c.municipio = v))} ajuda="Só identifica o caso." />
      </Grupo>
      <p className="ajuda">O dano moral coletivo é arbitrado pelo órgão de execução, com motivação, em “Ver o cálculo e ajustar”. O que faltar aparece como pendência na proposta.</p>
    </FonteComum>
      <ListaPendenciasEtapa avisos={calc.problemas.filter((x) => ["evento", "estratos", "clima", "recuperar", "combate"].includes(x.passo) && x.nivel === "erro")} modulo="incendio" etapa="dados" casoId={casoId} aberta />
    </EtapaContexto.Provider>
  );
}

/** Etapa "Proposta" (versão 1.5.7): "Para a reunião", a memória na tela recolhida e a ficha interna separada. */
function Proposta(p: PropsIncendio): ReactNode {
  const { caso, calc, mudar } = p;
  const r = useMemo(() => dadosReuniaoModulo(caso, calc), [caso, calc]);
  const meta = useMemo(() => ({ dataEmissao: hojeISO(), versaoAplicativo: __VERSAO_APLICATIVO__, orgao: lerOrgao() }), []);
  const coerencia = useMemo(() => coerenciaIncendioSupressao(caso, calc, TABELAS), [caso, calc]);
  const bloqueio = useMemo(() => bloqueioDasPecas(calc.problemas), [calc]);
  // 1.5.17: proposta e resumo também esperam o nexo. A conta na tela segue só os erros de entrada.
  const retida = useMemo(() => bloqueioParaResponsavel(calc), [calc]);
  const docs = useMemo(
    () => [
      { id: "memoria", rotulo: "Memória de cálculo", sufixo: "memoria-de-calculo", doc: gerarMemoriaIncendio(caso, calc, meta, { coerencia }) },
      { id: "quesitos", rotulo: "Quesitos", sufixo: "quesitos", doc: gerarQuesitos("incendio", caso, meta) },
      { id: "proposta", rotulo: "Proposta de compromisso", sufixo: "proposta-de-compromisso", doc: gerarPropostaIncendio(caso, calc, meta), bloqueio: retida },
      { id: "resumo", rotulo: "Resumo para a reunião", sufixo: "resumo-reuniao", doc: gerarResumoReuniaoModulo(caso, calc, meta), bloqueio: retida, formatos: ["pdf"] as ("pdf" | "docx")[] },
      { id: "ficha", rotulo: "Ficha interna", sufixo: "ficha-interna", doc: gerarFichaModulo(caso, calc, meta), formatos: ["pdf"] as ("pdf" | "docx")[] },
    ],
    [caso, calc, meta, coerencia, retida],
  );
  return (
    <EtapaContexto.Provider value="proposta">
      {calc.imputacao.permitida ? (
        <ParaReuniaoVista r={r} bloqueio={bloqueio} casoId={p.casoId} nomes={NOMES_PASSOS_INCENDIO} />
      ) : (
        <section className="bloqueio" role="alert" data-proposta="bloqueada">
          <h2>Proposta bloqueada: falta o nexo causal</h2>
          <p>{calc.imputacao.motivo}</p>
          <p>Diligência: fundamentar a origem do fogo, a propagação e o dever de agir, com prova técnica, na etapa "Enquadrar". A conta abaixo estima a extensão do dano, sem imputá-lo. <Ligacao casoId={p.casoId} passo="enquadrar" className="ir-ao-passo">Ir ao passo “Enquadrar”</Ligacao></p>
        </section>
      )}
      <details className="recolhivel" id="memoria-na-tela">
        <summary>A conta completa, com as formas de cumprir</summary>
        <Resultado {...p} />
      </details>
      <details className="recolhivel so-promotor" id="ficha-interna">
        <summary>Ficha interna do órgão de execução</summary>
        <p className="ajuda">{fraseFichaModulo(caso)}</p>
        <CampoTexto campo="alternativaEscolhida" rotulo="Alternativa escolhida e motivação" valor={caso.alternativaEscolhida ?? ""} linhas={4} onChange={(v) => mudar((c) => void (c.alternativaEscolhida = v))} exemplo="Qual forma de cumprir foi escolhida e por quê. Vai só para a ficha interna." />
      </details>
      <Documentos itens={docs} nomeArquivo={(s, e) => nomeDoArquivo(caso, s, e)} textoDoCaso={() => exportarQualquer(caso)} casoId={p.casoId} nomes={NOMES_DOCUMENTOS} />
    </EtapaContexto.Provider>
  );
}

export interface PassoIncendio {
  id: string;
  curto: string;
  pergunta: string;
  explicacao: string;
  Tela: (p: PropsIncendio) => ReactNode;
}

const TELAS: Record<string, (p: PropsIncendio) => ReactNode> = { enquadrar: Enquadrar, dados: Dados, proposta: Proposta, evento: Evento, nexo: Nexo, estratos: Estratos, recuperar: Recuperar, clima: Clima, combate: Combate, dano_moral: DanoMoral, rito: Rito, resultado: Resultado };

/** Tela de um passo, carregada sob demanda pelo App (versão 1.5.4, item G.2). */
export default function TelaDoPasso(p: PropsIncendio & { id: string }): ReactNode {
  const T = TELAS[p.id];
  return T ? <T {...p} /> : null;
}

export { reais };
