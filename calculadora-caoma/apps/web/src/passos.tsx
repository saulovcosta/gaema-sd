/**
 * Os passos do módulo de desmatamento, na linguagem do Anexo V da NT 026/2026.
 * Esta tela só coleta entradas e mostra o que o núcleo devolve: nenhuma conta é feita aqui.
 */
import { AJUDA_DESMATAMENTO } from "./ajudas";
import { hojeISO } from "./armazenamento";
import { useCelular } from "./celular";
import { tituloComClima, REGRA_FAIXA3_REFERENCIA, aplicarRespostasEmBloco, areaDoEventoPelosRegimes, NOME_FONTE_EM_BLOCO, marcoCoberturaVazio, FRASE_CORRECAO_DMC, aplicarFichaRemota, lerFichaRemota, AJUDA_RESTAURACAO, COMPONENTES_CONDUTA, municipiosVtn, nomeOficialMunicipio, NOME_APTIDAO, marcoCarbonoVazio, nomeRegime, problemasDoPasso, revisaoVazia, num, reais, haAno, hectares, ROTULO_RESTAURACAO } from "@caoma/core";
import type { FonteEmBloco, MudancaFicha, AreaCarbono, Calculo, Caso, ClasseArbitramento, ExtrasDesmatamento, MedicaoArea, PassoId, RegimeProtecao, Tecnica } from "@caoma/core";
import { CampoRecuperacaoEmDinheiro, CamposAfastamentoDmc, CamposReducaoMotivada, CamposOrcamentoFonte, CamposProjetoAprovado, CamposAtualizacao, BlocoAtribuicao, BlocoRito, CampoResposta, CampoUnidadeConservacao, CamposCorrecaoIpca, CamposTecnicas, CamposRestauracaoAtiva, DeducoesOutraEsfera, ListaAvisos } from "./comum-ui";
import { TABELAS } from "@caoma/params";
import { Fragment, useRef, useState, type ReactNode } from "react";
import { novoId } from "./armazenamento";
import { FonteProva, CampoData, CampoNumero, CampoParametro, CampoTexto, Escolha, Grupo, Marcar, Selecao, type Opcao } from "./campos";
import { FiguraDaPerda } from "./figura";
import { LinhaNumero, ListaProblemas, Razao } from "./numeros";

export interface PropsPasso {
  caso: Caso;
  calculo: Calculo;
  extras: ExtrasDesmatamento;
  mudar: (acao: (c: Caso) => void) => void;
  casoId?: string;
}

export interface DefinicaoPasso {
  id: PassoId;
  curto: string;
  pergunta: string;
  explicacao: string;
  Tela: (p: PropsPasso) => ReactNode;
}

const TECNICAS: Opcao<Tecnica>[] = [
  { valor: "conducao", rotulo: "Condução da regeneração natural" },
  { valor: "semeadura", rotulo: "Semeadura direta" },
  { valor: "plantio", rotulo: "Plantio total" },
];

const REGIMES: Opcao<RegimeProtecao>[] = [
  { valor: "reserva_legal", rotulo: "Reserva legal" },
  { valor: "app", rotulo: "Área de preservação permanente" },
  { valor: "app_e_reserva_legal", rotulo: "Área de preservação permanente e reserva legal", detalhe: "Quando a área suprimida e recuperada alcança as duas." },
  { valor: "servidao_averbada", rotulo: "Servidão ambiental averbada na matrícula" },
  { valor: "nenhum", rotulo: "Nenhum", detalhe: "A área pode ser convertida de novo com autorização: não gera crédito de carbono." },
];

const OUTRA = "__outra__";
const TRANSICAO = "__transicao__";
const TEXTO_TRANSICAO = "Floresta de transição Cerrado-Amazônia";

function Onde({ caso, calculo, extras, mudar }: PropsPasso): ReactNode {
  return (
    <>
      <Grupo titulo="Identificação do caso" ajuda="O caso se identifica pelo número do procedimento e pelo polígono. Não informe nome nem documento de pessoas.">
        <CampoTexto campo="identificacao.procedimento" rotulo="Número do procedimento" valor={caso.identificacao.procedimento} onChange={(v) => mudar((c) => void (c.identificacao.procedimento = v))} />
        <CampoTexto campo="identificacao.poligono"
          rotulo="Polígono"
          valor={caso.identificacao.poligono}
          onChange={(v) => mudar((c) => void (c.identificacao.poligono = v))}
          ajuda="Código ou nome do polígono no parecer técnico (arquivo vetorial, sistema de coordenadas e método de delimitação ficam no parecer)."
        />
      </Grupo>
      <Grupo titulo="Como preencher">
        <Escolha campo="modo"
          rotulo="Modo de preenchimento"
          valor={caso.modo}
          onChange={(v) => mudar((c) => void (c.modo = v))}
          opcoes={[
            { valor: "triagem", rotulo: "Simples (padrões das notas)", detalhe: "Usa os fatores e os valores de referência do Anexo III da nota. Só para dano de pequena extensão, fora de área úmida e de preservação permanente. Não dispensa o diagnóstico mínimo." },
            { valor: "completo", rotulo: "Completo", detalhe: "Todos os valores podem ser editados, e cada um pede a fonte." },
          ]}
        />
      </Grupo>
      <Grupo titulo="O que aconteceu e onde">
        <p className="ajuda">Evento: supressão de vegetação nativa. O incêndio florestal autônomo tem módulo próprio (NT 027/2026), e a mineração também (NT 028/2026).</p>
        <CampoNumero campo="area.hectares"
          rotulo="Área atingida"
          unidade="ha"
          valor={caso.area.hectares}
          onChange={(v) => mudar((c) => void (c.area.hectares = v))}
          ajuda="Meça a área sem contar duas vezes o mesmo hectare."
        />
        <FonteProva rotulo="Fonte e prova da área" valor={caso.area.fonte} onChange={(v) => mudar((c) => void (c.area.fonte = v))} ajuda="De onde saiu o número da área: quem mediu e a data da imagem ou da vistoria. Sem o Radar Ambiental, valem fotografias georreferenciadas." />
        <CampoNumero campo="area.jaDegradadaHa" rotulo="Parte da área que já estava degradada antes do evento (se houver)" unidade="ha" valor={caso.area.jaDegradadaHa} onChange={(v) => mudar((c) => void (c.area.jaDegradadaHa = v))} ajuda="Não se valora como intacta: o déficit dessa parte se mede contra a trajetória provável sem o evento (NT 026/2026, seção 5.1)." />
        {caso.area.jaDegradadaHa !== null ? (
          <CampoTexto campo="area.obrigacoesPreexistentes" rotulo="Obrigações preexistentes sobre essa parte" valor={caso.area.obrigacoesPreexistentes} onChange={(v) => mudar((c) => void (c.area.obrigacoesPreexistentes = v))} linhas={2} ajuda="Não se extinguem: ficam registradas em separado." />
        ) : null}
        <GrupoFitofisionomia caso={caso} mudar={mudar} />
      </Grupo>
      <Grupo titulo="Fogo no polígono" ajuda="O fogo usado para limpar a área suprimida integra o mesmo evento: o carbono entra uma só vez. O fogo que escapa do polígono é dano próprio.">
        <CampoResposta campo="rito.fogoLimpeza" rotulo="Houve fogo de limpeza na área suprimida?" valor={caso.rito.fogoLimpeza} onChange={(v) => mudar((c) => void (c.rito.fogoLimpeza = v))} />
        <CampoResposta campo="rito.fogoEscapou" rotulo="O fogo escapou do polígono e atingiu vegetação vizinha?" valor={caso.rito.fogoEscapou} onChange={(v) => mudar((c) => void (c.rito.fogoEscapou = v))} ajuda="Se sim, a área fora do polígono se apura no módulo de incêndio, sem os coeficientes da supressão." />
      </Grupo>
      <ListaProblemas problemas={problemasDoPasso(calculo, "onde")} />
      <ListaAvisos avisos={extras.problemas.filter((x) => x.passo === "onde")} />
    </>
  );
}

function Quando({ caso, calculo, extras, mudar }: PropsPasso): ReactNode {
  return (
    <>
      {extras.posterior2008 === "sim" ? (
        <p className="nota-lateral" data-aviso="2008">
          Supressão posterior a 22/7/2008: a recomposição no próprio local é obrigatória e aparece como obrigação de fazer separada. A compensação de reserva legal do art. 66 da Lei 12.651/2012 não a substitui.
        </p>
      ) : null}
      <GrupoDatas caso={caso} mudar={mudar} />
      {calculo.perda ? (
        <Razao titulo="Tempo decorrido">
          <LinhaNumero numero={calculo.perda.td} />
        </Razao>
      ) : null}
      <ListaProblemas problemas={problemasDoPasso(calculo, "quando")} />
    </>
  );
}

function Perda({ caso, calculo, extras, mudar }: PropsPasso): ReactNode {
  return (
    <>
      <Grupo titulo="O tamanho da perda" ajuda="Hectare-ano é a perda de serviços de um hectare durante um ano.">
        <CampoNumero campo="perda.deficitInicial"
          rotulo="Quanto dos serviços da vegetação foi perdido"
          percentual
          valor={caso.perda.deficitInicial}
          onChange={(v) => mudar((c) => void (c.perda.deficitInicial = v))}
          ajuda="De 0% a 100%. Se a vegetação foi toda suprimida, 100%. Na nota, este número é o déficit inicial (d)."
        />
      </Grupo>
      <Grupo titulo="Quanto tempo para recuperar, e o que não volta">
        <CampoNumero campo="perda.esperaAnos"
          rotulo="Espera até a recuperação começar"
          unidade="anos"
          valor={caso.perda.esperaAnos ?? 0}
          onChange={(v) => mudar((c) => void (c.perda.esperaAnos = v ?? 0))}
          ajuda="Tempo entre a data do acordo ou do ajuizamento e o início efetivo da recuperação. Se ela começa logo, deixe zero. Durante a espera, a perda continua inteira."
        />
        <CampoNumero campo="perda.prazoRecuperacaoAnos"
          rotulo="Duração da recuperação"
          unidade="anos"
          valor={caso.perda.prazoRecuperacaoAnos}
          onChange={(v) => mudar((c) => void (c.perda.prazoRecuperacaoAnos = v))}
          ajuda="Do início da recuperação até o seu fim (tR). Dez anos não são regra: o prazo vem do diagnóstico."
        />
        <CampoNumero campo="perda.deficitResidual"
          rotulo="Quanto não volta mesmo depois da recuperação"
          percentual
          valor={caso.perda.deficitResidual}
          onChange={(v) => mudar((c) => void (c.perda.deficitResidual = v))}
          ajuda="De 0% a 100%. Na nota, este número é o déficit residual (r)."
        />
        <CampoTexto campo="perda.fonte" rotulo="Fonte do déficit, do prazo e do resíduo" valor={caso.perda.fonte} onChange={(v) => mudar((c) => void (c.perda.fonte = v))} linhas={2} />
        <Marcar campo="perda.residualIncluiCarbono"
          rotulo="O percentual que não volta, informado acima, já conta o carbono"
          valor={caso.perda.residualIncluiCarbono}
          onChange={(v) => mudar((c) => void (c.perda.residualIncluiCarbono = v))}
          ajuda="Deixe desmarcado se o percentual mede só os outros atributos da vegetação. Se ele contar o carbono, o carbono seria cobrado duas vezes (aqui e no clima): a calculadora para e pede ao técnico o percentual sem o carbono."
        />
      </Grupo>
      <Grupo
        titulo="Perda passada por intervalos (opcional)"
        ajuda="Use só se o déficit variou entre o evento e o acordo (por exemplo, rebrota depois de incêndio). Sem intervalos, a conta usa o déficit inicial durante todo o período."
      >
        {caso.perda.intervalosPassados.map((it, i) => (
          <fieldset className="item-lista" key={i}>
            <legend>Intervalo {i + 1}</legend>
            <div className="parametro-grade">
              <CampoNumero campo="perda.intervalosPassados.anos" rotulo="Duração" unidade="anos" valor={it.anos} onChange={(v) => mudar((c) => void (c.perda.intervalosPassados[i]!.anos = v))} />
              <CampoNumero campo="perda.intervalosPassados.deficitMedio" rotulo="Déficit médio no intervalo" percentual valor={it.deficitMedio} onChange={(v) => mudar((c) => void (c.perda.intervalosPassados[i]!.deficitMedio = v))} />
              <CampoTexto campo="perda.intervalosPassados.fonte" rotulo="Fonte" valor={it.fonte} onChange={(v) => mudar((c) => void (c.perda.intervalosPassados[i]!.fonte = v))} />
            </div>
            <button type="button" className="botao discreto" onClick={() => mudar((c) => void c.perda.intervalosPassados.splice(i, 1))}>
              Remover o intervalo {i + 1}
            </button>
          </fieldset>
        ))}
        <button type="button" className="botao secundario" onClick={() => mudar((c) => void c.perda.intervalosPassados.push({ anos: null, deficitMedio: null, fonte: "" }))}>
          Adicionar intervalo
        </button>
      </Grupo>
      <Grupo
        titulo="Cenário de referência (opcional, só informa)"
        ajuda="Como seria a recuperação sem a antecipação combinada no acordo: quando começaria e quanto duraria, segundo o diagnóstico. A linha aparece na memória de cálculo e não gera cobrança nem abatimento. Na ação civil pública, lance o cenário de referência nos campos acima."
      >
        <CampoNumero campo="perda.referencia"
          rotulo="Espera no cenário de referência"
          unidade="anos"
          valor={caso.perda.referencia?.esperaAnos ?? null}
          onChange={(v) => mudar((c) => void (c.perda.referencia = { ...(c.perda.referencia ?? { duracaoAnos: null, fonte: "" }), esperaAnos: v }))}
        />
        <CampoNumero campo="perda.referencia"
          rotulo="Duração da recuperação no cenário de referência"
          unidade="anos"
          valor={caso.perda.referencia?.duracaoAnos ?? null}
          onChange={(v) => mudar((c) => void (c.perda.referencia = { ...(c.perda.referencia ?? { esperaAnos: null, fonte: "" }), duracaoAnos: v }))}
        />
        <CampoTexto campo="perda.referencia"
          rotulo="Fonte do cenário de referência"
          valor={caso.perda.referencia?.fonte ?? ""}
          onChange={(v) => mudar((c) => void (c.perda.referencia = { ...(c.perda.referencia ?? { esperaAnos: null, duracaoAnos: null }), fonte: v }))}
        />
      </Grupo>
      <Grupo titulo="A recuperação começou antes do acordo?" ajuda="Quando o isolamento da área e o início da recuperação forem comprovados antes da assinatura, a recuperação conta-se dessa data e a perda do intervalo segue a trajetória observada (NT 026/2026, seção 4). Com isso, o prazo de recuperação acima conta-se do início comprovado.">
        <CampoData campo="perda.inicioAntecipado.data" rotulo="Data comprovada do isolamento e do início da recuperação" valor={caso.perda.inicioAntecipado.data} onChange={(v) => mudar((c) => void (c.perda.inicioAntecipado.data = v))} />
        <CampoNumero campo="perda.inicioAntecipado.deficitNoAcordo" rotulo="Déficit observado na data do acordo" percentual valor={caso.perda.inicioAntecipado.deficitNoAcordo} onChange={(v) => mudar((c) => void (c.perda.inicioAntecipado.deficitNoAcordo = v))} />
        <CampoTexto campo="perda.inicioAntecipado.prova" rotulo="Prova do início" valor={caso.perda.inicioAntecipado.prova} onChange={(v) => mudar((c) => void (c.perda.inicioAntecipado.prova = v))} exemplo="Vistoria, relatório técnico, imagem datada" />
      </Grupo>
      <Grupo titulo="O órgão ambiental autorizou a conversão depois do fato?" ajuda="Com autorização válida posterior, na parte coberta a perda passada conta-se até a autorização e a perda futura deixa de correr; o proveito abrange os custos evitados do licenciamento e o ganho da antecipação (NT 026/2026, seção 5.2).">
        <CampoData campo="autorizacaoPosterior.data" rotulo="Data da autorização" valor={caso.autorizacaoPosterior.data} onChange={(v) => mudar((c) => void (c.autorizacaoPosterior.data = v))} />
        <CampoNumero campo="autorizacaoPosterior.areaCobertaHa" rotulo="Área coberta pela autorização" unidade="ha" valor={caso.autorizacaoPosterior.areaCobertaHa} onChange={(v) => mudar((c) => void (c.autorizacaoPosterior.areaCobertaHa = v))} />
        <CampoResposta campo="autorizacaoPosterior.conferida" rotulo="Foram conferidos o polígono, a conversão autorizada, as condições e as compensações cumpridas?" valor={caso.autorizacaoPosterior.conferida} onChange={(v) => mudar((c) => void (c.autorizacaoPosterior.conferida = v))} />
        <CampoTexto campo="autorizacaoPosterior.documento" rotulo="Documento da autorização" valor={caso.autorizacaoPosterior.documento} onChange={(v) => mudar((c) => void (c.autorizacaoPosterior.documento = v))} exemplo="Número, órgão e data" />
      </Grupo>
      <FiguraDaPerda caso={caso} calculo={calculo} />
      {calculo.perda ? (
        <Razao titulo="Perda em hectares-ano">
          <LinhaNumero numero={calculo.perda.passada} />
          <LinhaNumero numero={calculo.perda.futura} />
          <LinhaNumero numero={calculo.perda.total} forte />
          <LinhaNumero numero={calculo.perda.residualHaEquivalente} />
          <LinhaNumero numero={calculo.perda.referencia} />
          <LinhaNumero numero={calculo.perda.diferencaReferencia} />
          <p className="ajuda">Hectare-ano é um hectare sem os serviços da vegetação durante um ano. Mede a perda e não indica hectare de terra a entregar.</p>
        </Razao>
      ) : null}
      <ListaProblemas problemas={problemasDoPasso(calculo, "perda")} />
      <ListaAvisos avisos={extras.problemas.filter((x) => x.passo === "perda")} />
    </>
  );
}

function Recuperar({ caso, calculo, mudar }: PropsPasso): ReactNode {
  return (
    <>
      <CamposProjetoAprovado valor={caso.recuperacao.projetoAprovado} fonte="NT 026/2026, seção 2" alterar={(f) => mudar((c) => f(c.recuperacao.projetoAprovado))} />
      <CampoRecuperacaoEmDinheiro valor={caso.recuperacao.emDinheiro} onChange={(v) => mudar((c) => void (c.recuperacao.emDinheiro = v))} />
      <CamposOrcamentoFonte campo="orcamentos.recuperacao" titulo="Fonte do orçamento da recuperação" valor={caso.orcamentos.recuperacao} alterar={(f) => mudar((c) => f(c.orcamentos.recuperacao))} />
      <Grupo titulo="Recuperação da própria área" ajuda="A recuperação da área atingida é obrigação de fazer. O custo dela não se soma ao que é pago em dinheiro.">
        <CamposTecnicas<Tecnica>
          rotulo="Técnica indicada pelo diagnóstico"
          areaHa={caso.area.hectares}
          tecnica={caso.recuperacao.tecnica}
          partes={caso.recuperacao.tecnicas ?? []}
          onChange={(t, partes) =>
            mudar((c) => {
              c.recuperacao.tecnica = t;
              c.recuperacao.tecnicas = partes;
              if (c.recuperacao.custoPorHa.tabela) c.recuperacao.custoPorHa = { valor: null, fonte: "", dataBase: null, tabela: null };
            })
          }
        />
        <CampoParametro campo="recuperacao.custoPorHa"
          rotulo="Custo da recuperação por hectare"
          unidade="R$/ha"
          comDataBase
          modo={caso.modo}
          parametro={caso.recuperacao.custoPorHa}
          onChange={(novo) => mudar((c) => void (c.recuperacao.custoPorHa = novo))}
          ajuda="Em reais, com data-base. Não use salários mínimos."
        />
        <CampoParametro campo="recuperacao.monitoramento"
          rotulo="Custo do monitoramento da recuperação (se orçado)"
          unidade="R$"
          comDataBase
          modo="completo"
          parametro={caso.recuperacao.monitoramento}
          onChange={(novo) => mudar((c) => void (c.recuperacao.monitoramento = novo))}
          ajuda="O custo do monitoramento integra o orçamento do projeto e cabe ao responsável (NT 026/2026, seção 8.2)."
        />
      </Grupo>
      {caso.modo === "completo" ? <CamposCorrecaoIpca valor={caso.correcaoCustos} alterar={(f) => mudar((c) => f(c.correcaoCustos))} /> : null}
      <CamposRestauracaoAtiva valor={caso.restauracaoAtiva} resultado={calculo.restauracao} fonte="NT 026/2026, seção 5.4" alterar={(f) => mudar((c) => f(c.restauracaoAtiva))} />
      {calculo.cenarios ? (
        <Razao titulo="Obrigação de fazer na área atingida">
          {calculo.cenarios.fazerParcelas.slice(0, 1).map((n) => (
            <LinhaNumero key={n.id} numero={n} />
          ))}
        </Razao>
      ) : null}
      <ListaProblemas problemas={problemasDoPasso(calculo, "recuperar")} />
    </>
  );
}

function Compensacao({ caso, calculo, mudar }: PropsPasso): ReactNode {
  const comp = calculo.compensacao;
  return (
    <>
      <Grupo titulo={ROTULO_RESTAURACAO} ajuda={AJUDA_RESTAURACAO}>
        <Escolha campo="compensacao.forma"
          rotulo="Forma da compensação"
          valor={caso.compensacao.forma}
          onChange={(v) => mudar((c) => void (c.compensacao.forma = v))}
          opcoes={[
            { valor: "especie", rotulo: "Projeto em área equivalente", detalhe: "O responsável executa o projeto de compensação." },
            { valor: "dinheiro", rotulo: "Custo do projeto, em dinheiro", detalhe: "Paga-se a área de compensação multiplicada pelo custo por hectare." },
          ]}
        />
      </Grupo>
      <CamposOrcamentoFonte campo="orcamentos.compensacao" titulo="Fonte do orçamento da compensação" valor={caso.orcamentos.compensacao} emDinheiro={caso.compensacao.forma === "dinheiro"} alterar={(f) => mudar((c) => f(c.orcamentos.compensacao))} />
      <Grupo titulo="O projeto de compensação">
        <CampoNumero campo="compensacao.ganho" rotulo="Até quanto o projeto recupera dos serviços da vegetação" percentual valor={caso.compensacao.ganho} onChange={(v) => mudar((c) => void (c.compensacao.ganho = v))} ajuda="De 0% a 100% da função da vegetação de referência. Na nota, este número é o ganho (g)." />
        <CampoNumero campo="compensacao.prazoAnos" rotulo="Em quantos anos o projeto chega lá" unidade="anos" valor={caso.compensacao.prazoAnos} onChange={(v) => mudar((c) => void (c.compensacao.prazoAnos = v))} ajuda="Na nota, este prazo é o tp." />
        <Escolha campo="compensacao.permanencia"
          rotulo="Proteção permanente da área compensatória"
          valor={caso.compensacao.permanencia}
          onChange={(v) =>
            mudar((c) => {
              c.compensacao.permanencia = v;
              c.compensacao.contabilidade = v === "permanente" ? "desconto" : "simples";
            })
          }
          opcoes={[
            { valor: "permanente", rotulo: "Sim, por servidão ambiental averbada (padrão)", detalhe: "Contabilidade com ponderação temporal de 3% ao ano e projeto permanente (Quadro A5)." },
            { valor: "trinta_anos", rotulo: "Não", detalhe: "Regra simples: 20,25 hectares-ano por hectare de projeto; resíduo ÷ 0,9." },
          ]}
        />
        <CampoNumero campo="compensacao.areaProjetoHa"
          rotulo="Área do projeto"
          unidade="ha"
          valor={caso.compensacao.areaProjetoHa}
          onChange={(v) => mudar((c) => void (c.compensacao.areaProjetoHa = v))}
          ajuda={
            comp
              ? `Deixe em branco para usar a área que a conta pede (${hectares(comp.areaExigida.valor)}); ela muda sozinha quando mudam datas, percentuais e prazos. Se já houver projeto definido, informe a área dele.`
              : "Deixe em branco para usar a área que a conta pede. Se já houver projeto definido, informe a área dele."
          }
        />
        {comp && caso.compensacao.forma === "especie" && caso.compensacao.areaProjetoHa !== null ? (
          <button type="button" className="botao secundario" onClick={() => mudar((c) => void (c.compensacao.areaProjetoHa = null))}>
            Usar a área que a conta pede ({hectares(comp.areaExigida.valor)})
          </button>
        ) : null}
        {caso.recuperacao.tecnica && caso.compensacao.tecnica !== caso.recuperacao.tecnica ? (
          <button type="button" className="botao secundario" onClick={() => mudar((c) => void (c.compensacao.tecnica = c.recuperacao.tecnica))}>
            Usar a mesma técnica da recuperação
          </button>
        ) : null}
        <CamposTecnicas<Tecnica>
          rotulo="Técnica do projeto"
          areaHa={caso.compensacao.areaProjetoHa ?? comp?.areaExigida.valor ?? null}
          tecnica={caso.compensacao.tecnica}
          partes={caso.compensacao.tecnicas ?? []}
          onChange={(t, partes) =>
            mudar((c) => {
              c.compensacao.tecnica = t;
              c.compensacao.tecnicas = partes;
              if (partes.length >= 2 && c.compensacao.custoPorHa.tabela) c.compensacao.custoPorHa = { valor: null, fonte: "", dataBase: null, tabela: null };
            })
          }
        />
        <CampoParametro campo="compensacao.custoPorHa"
          rotulo="Custo do projeto por hectare"
          unidade="R$/ha"
          comDataBase
          modo={caso.modo}
          parametro={caso.compensacao.custoPorHa}
          onChange={(novo) => mudar((c) => void (c.compensacao.custoPorHa = novo))}
        />
        <CampoTexto campo="compensacao.fonte" rotulo="Fonte do ganho e do prazo do projeto" valor={caso.compensacao.fonte} onChange={(v) => mudar((c) => void (c.compensacao.fonte = v))} linhas={2} />
      </Grupo>
      <Grupo titulo="Orçamento completo do projeto (se houver)" ajuda="A comparação entre propostas só se sustenta com o orçamento completo: implantação, manutenção, disponibilidade da área e garantia (NT 026/2026, Anexo III). Em área degradada do próprio imóvel, sob servidão, não há custo de terra.">
        <CampoParametro campo="compensacao.custosAdicionais.terraOuServidao" rotulo="Terra ou servidão ambiental" unidade="R$" comDataBase modo="completo" parametro={caso.compensacao.custosAdicionais.terraOuServidao} onChange={(n) => mudar((c) => void (c.compensacao.custosAdicionais.terraOuServidao = n))} />
        <CampoParametro campo="compensacao.custosAdicionais.garantia" rotulo="Garantia" unidade="R$" comDataBase modo="completo" parametro={caso.compensacao.custosAdicionais.garantia} onChange={(n) => mudar((c) => void (c.compensacao.custosAdicionais.garantia = n))} />
        <CampoParametro campo="compensacao.custosAdicionais.monitoramento" rotulo="Monitoramento" unidade="R$" comDataBase modo="completo" parametro={caso.compensacao.custosAdicionais.monitoramento} onChange={(n) => mudar((c) => void (c.compensacao.custosAdicionais.monitoramento = n))} />
      </Grupo>
      <details className="situacoes-particulares" open={caso.compensacao.snuc.areaCumpridaHa !== null}>
        <summary>Situações particulares: compensação do SNUC já cumprida</summary>
        <p className="nota-lateral">Só em empreendimento licenciado de significativo impacto (Lei nº 9.985/2000, art. 36).</p>
        <Grupo titulo="Compensação do SNUC já cumprida (se houver)" ajuda="O que foi compensado no licenciamento não se cobra duas vezes, mas só na medida da prestação efetivamente cumprida e da perda que ela satisfez; o dano fora da licença segue a reparação integral (NT 026/2026, seção 3.7).">
        <CampoNumero campo="compensacao.snuc.areaCumpridaHa" rotulo="Área de projeto equivalente já cumprida" unidade="ha" valor={caso.compensacao.snuc.areaCumpridaHa} onChange={(v) => mudar((c) => void (c.compensacao.snuc.areaCumpridaHa = v))} />
        <CampoTexto campo="compensacao.snuc.perdaSatisfeita" rotulo="Que perda ela satisfez" valor={caso.compensacao.snuc.perdaSatisfeita} onChange={(v) => mudar((c) => void (c.compensacao.snuc.perdaSatisfeita = v))} linhas={2} />
        <CampoTexto campo="compensacao.snuc.prova" rotulo="Prova do cumprimento" valor={caso.compensacao.snuc.prova} onChange={(v) => mudar((c) => void (c.compensacao.snuc.prova = v))} />
        </Grupo>
      </details>
      {comp ? (
        <>
          <Razao titulo={comp.adotada === "desconto" ? "Fator de compensação adotado (com ponderação temporal)" : "Fator de compensação adotado (simples)"}>
            {(comp.adotada === "desconto" ? comp.desconto : comp.simples).memoria.map((n) => (
              <LinhaNumero key={n.id} numero={n} />
            ))}
            <LinhaNumero numero={(comp.adotada === "desconto" ? comp.desconto : comp.simples).fatorInterina} />
            <LinhaNumero numero={(comp.adotada === "desconto" ? comp.desconto : comp.simples).fatorResiduo} />
            <LinhaNumero numero={(comp.adotada === "desconto" ? comp.desconto : comp.simples).fatorTotal} forte />
            <LinhaNumero numero={comp.areaExigida} forte />
            <LinhaNumero numero={comp.custoProjeto} />
          </Razao>
          <Razao titulo={comp.adotada === "desconto" ? "Para comparar: contabilidade simples" : "Para comparar: com ponderação temporal de 3% ao ano"}>
            <LinhaNumero numero={(comp.adotada === "desconto" ? comp.simples : comp.desconto).fatorTotal} />
            <LinhaNumero numero={(comp.adotada === "desconto" ? comp.simples : comp.desconto).areaTotal} />
          </Razao>
        </>
      ) : null}
      <ListaProblemas problemas={problemasDoPasso(calculo, "compensacao")} />
    </>
  );
}

function AreaDaConta(p: {
  titulo: string;
  /** Caminho da área no caso, para os selos (1.5.1, parte G). */
  prefixo: string;
  area: AreaCarbono;
  mudarArea: (acao: (a: AreaCarbono) => void) => void;
  children?: ReactNode;
}): ReactNode {
  return (
    <fieldset className="item-lista">
      <legend>{p.titulo}</legend>
      <Escolha campo={`${p.prefixo}.regimeProtecao`} rotulo="Regime de proteção da área" valor={p.area.regimeProtecao} opcoes={REGIMES} onChange={(v) => p.mudarArea((a) => void (a.regimeProtecao = v))} />
      <CampoTexto campo={`${p.prefixo}.usoNaDataDoAcordo`}
        rotulo="Uso da área na data do acordo (linha de base)"
        valor={p.area.usoNaDataDoAcordo}
        onChange={(v) => p.mudarArea((a) => void (a.usoNaDataDoAcordo = v))}
        exemplo="Pastagem, lavoura, vegetação em regeneração"
      />
      <CampoNumero campo={`${p.prefixo}.linhaDeBaseTCO2`}
        rotulo="Carbono que já existia na área na data do acordo"
        unidade="tCO₂"
        valor={p.area.linhaDeBaseTCO2}
        onChange={(v) => p.mudarArea((a) => void (a.linhaDeBaseTCO2 = v))}
        ajuda="Total da área. Só conta como crédito o que for fixado além disso. Este número é descontado do que for medido nos marcos; não muda a previsão desta tela."
      />
      {p.children}
      <Marcar campo={`${p.prefixo}.declaracaoNaoComercializacao`}
        rotulo="Declaração: as toneladas desta área não serão vendidas como crédito de carbono nem usadas em outro compromisso"
        valor={p.area.declaracaoNaoComercializacao}
        onChange={(v) => p.mudarArea((a) => void (a.declaracaoNaoComercializacao = v))}
        ajuda="Sem esta declaração, a área não gera crédito algum."
      />
    </fieldset>
  );
}

function Clima({ caso, calculo, mudar }: PropsPasso): ReactNode {
  const conta = calculo.contaCarbono;
  const clima = calculo.clima;
  const inc = caso.clima.incendio;
  return (
    <>
      <Grupo titulo="Preço de referência" ajuda="O dano climático é a emissão do evento multiplicada pelo preço. Recuperar a área não apaga essa conta.">
        <CampoParametro campo="clima.preco" rotulo="Preço por tonelada" unidade="US$/tCO₂" comDataBase modo={caso.modo} parametro={caso.clima.preco} onChange={(novo) => mudar((c) => void (c.clima.preco = novo))} />
      </Grupo>
      <CamposAtualizacao cambio={caso.clima.cambio} atualizacao={caso.atualizacao} formas={(calculo.cenarios?.lista ?? []).map((x) => ({ titulo: tituloComClima(x), atualizacao: x.atualizacao }))} hoje={hojeISO()} modo={caso.modo} nomeEvento="data do evento (tE)" dataEvento={caso.marcos.t0} mudarCambio={(n) => mudar((c) => void (c.clima.cambio = n))} mudar={(f) => mudar((c) => f(c.atualizacao))} />
      {caso.evento === "supressao" ? (
        <Grupo titulo="Carbono que havia na vegetação">
          <CampoParametro campo="clima.supressao.estoqueCarbono"
            rotulo="Estoque de carbono"
            unidade="tC/ha"
            modo={caso.modo}
            parametro={caso.clima.supressao.estoqueCarbono}
            onChange={(novo) => mudar((c) => void (c.clima.supressao.estoqueCarbono = novo))}
            ajuda="Toneladas de carbono por hectare. Padrão: Quadro A7 da NT 026/2026, pela fitofisionomia. Se houver o resultado da calculadora de carbono do IPAM aplicada ao polígono da ficha remota, informe-o aqui, com a fonte (NT 026/2026, seção 5.1)."
          />
        </Grupo>
      ) : (
        <Grupo titulo="O que o fogo queimou">
          <CampoParametro campo="clima.incendio.materialCombustivel"
            rotulo="Material combustível (M)"
            unidade="t de matéria seca/ha"
            modo={caso.modo}
            parametro={inc.materialCombustivel}
            onChange={(novo) => mudar((c) => void (c.clima.incendio.materialCombustivel = novo))}
            ajuda="Em toneladas de matéria seca por hectare. Não lance toneladas de carbono neste campo."
          />
          <Escolha campo="clima.incendio.unidadeMaterial"
            rotulo="O número acima está em"
            valor={inc.unidadeMaterial}
            onChange={(v) => mudar((c) => void (c.clima.incendio.unidadeMaterial = v))}
            opcoes={[
              { valor: "materia_seca", rotulo: "Matéria seca", detalhe: "É a unidade que a fórmula pede." },
              { valor: "carbono", rotulo: "Carbono", detalhe: "A calculadora bloqueia a conta: converta para matéria seca antes." },
            ]}
          />
          <CampoParametro campo="clima.incendio.fatorCombustao" rotulo="Fator de combustão (FC)" unidade="fração" modo={caso.modo} parametro={inc.fatorCombustao} onChange={(novo) => mudar((c) => void (c.clima.incendio.fatorCombustao = novo))} />
          <CampoParametro campo="clima.incendio.fatorEmissao" rotulo="Fator de emissão (FE)" unidade="g de CO₂/kg" modo={caso.modo} parametro={inc.fatorEmissao} onChange={(novo) => mudar((c) => void (c.clima.incendio.fatorEmissao = novo))} />
          <Marcar campo="clima.incendio.acrescimoDemaisGases"
            rotulo="Acrescentar 6% pelos demais gases"
            valor={inc.acrescimoDemaisGases}
            onChange={(v) => mudar((c) => void (c.clima.incendio.acrescimoDemaisGases = v))}
            ajuda="O acréscimo é sempre pago em dinheiro: não pode ser abatido por rebrota."
          />
        </Grupo>
      )}
      {clima ? (
        <Razao titulo="Dano climático">
          <LinhaNumero numero={clima.emissaoCO2} />
          {clima.demaisGases ? <LinhaNumero numero={clima.demaisGases} /> : null}
          {clima.demaisGases ? <LinhaNumero numero={clima.emissaoTotal} /> : null}
          <LinhaNumero numero={clima.precoReaisPorT} />
          <LinhaNumero numero={clima.valorIntegral} forte />
          <LinhaNumero numero={clima.projetoAdicionalHa} />
        </Razao>
      ) : null}

      <Grupo
        titulo="Conta de carbono"
        ajuda="A parcela climática pode ser paga em dinheiro ou cumprida em espécie. Contam-se, nos marcos, as toneladas medidas que voltaram ao projeto de compensação e à área recuperada, e só o que faltar é pago. Previsão não conta como cumprimento."
      >
        <AreaDaConta titulo="Projeto de compensação" prefixo="contaCarbono.projeto" area={caso.contaCarbono.projeto} mudarArea={(acao) => mudar((c) => acao(c.contaCarbono.projeto))}>
          <CampoParametro campo="contaCarbono.projeto.fixacaoPrevistaTCO2PorHa"
            rotulo="Fixação prevista no projeto"
            unidade="tCO₂/ha"
            modo={caso.modo}
            parametro={caso.contaCarbono.projeto.fixacaoPrevistaTCO2PorHa}
            onChange={(novo) => mudar((c) => void (c.contaCarbono.projeto.fixacaoPrevistaTCO2PorHa = novo))}
            ajuda="Toneladas por hectare de projeto até o marco de resultado. O crédito do projeto exige que ele seja permanente."
          />
        </AreaDaConta>
        <AreaDaConta titulo="Área recuperada" prefixo="contaCarbono.areaRecuperada" area={caso.contaCarbono.areaRecuperada} mudarArea={(acao) => mudar((c) => acao(c.contaCarbono.areaRecuperada))}>
          <CampoParametro campo="contaCarbono.areaRecuperada.fracaoEstoqueRecomposta"
            rotulo="Parte do estoque original que a área deve recompor"
            unidade="%"
            percentual
            modo={caso.modo}
            parametro={caso.contaCarbono.areaRecuperada.fracaoEstoqueRecomposta}
            onChange={(novo) => mudar((c) => void (c.contaCarbono.areaRecuperada.fracaoEstoqueRecomposta = novo))}
            ajuda="Previsão até o marco de resultado. Sem proteção permanente da área, o crédito é zero."
          />
        </AreaDaConta>
        {caso.evento === "incendio" ? (
          <Marcar campo="contaCarbono.medidasPrevencaoManejo"
            rotulo="O termo traz medidas de prevenção e manejo do fogo (aceiros, controle de combustível, monitoramento)"
            valor={caso.contaCarbono.medidasPrevencaoManejo}
            onChange={(v) => mudar((c) => void (c.contaCarbono.medidasPrevencaoManejo = v))}
            ajuda="No incêndio, a rebrota só gera crédito com essas medidas."
          />
        ) : null}
      </Grupo>
      {conta ? (
        <Razao titulo="Conta de carbono prevista">
          <LinhaNumero numero={conta.debito} />
          <LinhaNumero numero={conta.projeto.previsto} />
          <LinhaNumero numero={conta.projeto.aceitoPrevisto} />
          <Motivos titulo="Por que o crédito do projeto fica de fora" motivos={conta.projeto.motivos} />
          <LinhaNumero numero={conta.areaRecuperada.previsto} />
          <LinhaNumero numero={conta.areaRecuperada.aceitoPrevisto} />
          <Motivos titulo="Por que o crédito da área recuperada fica de fora" motivos={conta.areaRecuperada.motivos} />
          <LinhaNumero numero={conta.saldoPrevistoDuasAreas} forte />
          <LinhaNumero numero={conta.excedentePrevistoDuasAreas} />
          <LinhaNumero numero={conta.saldoPrevistoSoProjeto} />
          <LinhaNumero numero={conta.emissaoNaoCreditada} />
          {conta.simulacao ? (
            <div className="simulacao">
              <h3>Simulação: toneladas-ano de defasagem</h3>
              <p>
                Indicador opcional, só para apoiar a negociação. Antes do acordo: {num(conta.simulacao.antesDoAcordo, 0)} toneladas-ano. Durante a recuperação: {num(conta.simulacao.duranteRecuperacao, 0)} toneladas-ano.
                {conta.simulacao.anosParaIgualar !== null
                  ? ` Excedente previsto de ${num(conta.simulacao.excedente, 0)} tCO₂: levaria cerca de ${num(conta.simulacao.anosParaIgualar, 1)} anos para igualar a defasagem.`
                  : " Não há excedente previsto para compensar a defasagem."}
              </p>
            </div>
          ) : null}
        </Razao>
      ) : null}
      <ListaProblemas problemas={problemasDoPasso(calculo, "clima")} />
    </>
  );
}

function Motivos({ titulo, motivos }: { titulo: string; motivos: string[] }): ReactNode {
  if (motivos.length === 0) return null;
  return (
    <div className="motivos">
      <p>{titulo}:</p>
      <ul>
        {motivos.map((m) => (
          <li key={m}>{m}</li>
        ))}
      </ul>
    </div>
  );
}

function Proveito({ caso, calculo, extras, mudar }: PropsPasso): ReactNode {
  const dm = caso.danoMoral;
  const ref = dm.referencia;
  const mudarClasse = (i: number, f: (k: ClasseArbitramento) => void): void => mudar((c) => f(c.danoMoral.referencia.classes[i]!));
  return (
    <>
      <Grupo titulo="O responsável lucrou?" ajuda="Soma-se só o ganho provado. Sem prova, a parcela fica pendente, e não vale R$ 0.">
        <Escolha campo="proveito.estado"
          rotulo="Situação do proveito"
          valor={caso.proveito.estado}
          onChange={(v) => mudar((c) => void (c.proveito.estado = v))}
          opcoes={[
            { valor: "comprovado", rotulo: "Comprovado", detalhe: "Há prova da vantagem e de sua relação com a supressão." },
            { valor: "nao_apurado", rotulo: "Não apurado", detalhe: "Fica pendente de prova." },
            { valor: "inexistente", rotulo: "Inexistente", detalhe: "Indique a prova da inexistência." },
          ]}
        />
        <CampoParametro campo="proveito.rendaPorHaAno"
          rotulo="Ganho provado por hectare e por ano"
          unidade="R$/ha/ano"
          comDataBase
          modo={caso.modo}
          parametro={caso.proveito.rendaPorHaAno}
          onChange={(novo) => mudar((c) => void (c.proveito.rendaPorHaAno = novo))}
        />
        <CampoNumero campo="proveito.anos" rotulo="Por quantos anos" unidade="anos" valor={caso.proveito.anos} onChange={(v) => mudar((c) => void (c.proveito.anos = v))} />
        <CampoTexto campo="proveito.medida" rotulo="O que foi medido" valor={caso.proveito.medida} onChange={(v) => mudar((c) => void (c.proveito.medida = v))} exemplo="Renda líquida da pastagem, venda de madeira" />
        <CampoTexto campo="proveito.prova" rotulo="Prova do ganho" valor={caso.proveito.prova} onChange={(v) => mudar((c) => void (c.proveito.prova = v))} linhas={2} />
      </Grupo>
      {calculo.proveito ? (
        <Razao titulo="Proveito econômico">
          <LinhaNumero numero={calculo.proveito} forte />
        </Razao>
      ) : (
        <Grupo titulo="Só para a ficha: vantagem estimada pelo arrendamento" ajuda="Sem prova do proveito, a ficha compara o esforço total do acordo com o arrendamento regional no período (NT 026/2026, seção 5.8). A estimativa fica fora das parcelas, não se soma, não se abate e não vai à memória.">
          <CampoParametro campo="dissuasao.arrendamentoPorHaAno" rotulo="Arrendamento regional por hectare e por ano" unidade="R$/ha/ano" comDataBase modo="completo" parametro={caso.dissuasao.arrendamentoPorHaAno} onChange={(novo) => mudar((c) => void (c.dissuasao.arrendamentoPorHaAno = novo))} />
          <CampoNumero campo="dissuasao.anos" rotulo="Anos de uso da área" unidade="anos" valor={caso.dissuasao.anos} onChange={(v) => mudar((c) => void (c.dissuasao.anos = v))} />
        </Grupo>
      )}
      <Grupo
        titulo="Há dano moral coletivo?"
        ajuda="O valor é arbitrado com motivação, pelos critérios do voto no REsp 2.200.069/MT. Não há fórmula: explique cada critério. O valor arbitrado entra no desembolso e no R1."
      >
        <CampoTexto campo="danoMoral.contribuicaoCausal" rotulo="Contribuição causal do responsável" valor={dm.contribuicaoCausal} onChange={(v) => mudar((c) => void (c.danoMoral.contribuicaoCausal = v))} linhas={2} />
        <CampoTexto campo="danoMoral.situacaoSocioeconomica" rotulo="Situação socioeconômica do responsável" valor={dm.situacaoSocioeconomica} onChange={(v) => mudar((c) => void (c.danoMoral.situacaoSocioeconomica = v))} linhas={2} />
        <CampoTexto campo="danoMoral.extensaoPerenidade" rotulo="Extensão e perenidade do dano" valor={dm.extensaoPerenidade} onChange={(v) => mudar((c) => void (c.danoMoral.extensaoPerenidade = v))} linhas={2} />
        <CampoTexto campo="danoMoral.gravidadeCulpa" rotulo="Gravidade da culpa" valor={dm.gravidadeCulpa} onChange={(v) => mudar((c) => void (c.danoMoral.gravidadeCulpa = v))} linhas={2} />
        <CampoTexto campo="danoMoral.proveitoObtido" rotulo="Proveito obtido com a conduta" valor={dm.proveitoObtido} onChange={(v) => mudar((c) => void (c.danoMoral.proveitoObtido = v))} linhas={2} />
        <CampoNumero campo="danoMoral.valorArbitrado" rotulo="Valor arbitrado" unidade="R$" valor={dm.valorArbitrado} onChange={(v) => mudar((c) => void (c.danoMoral.valorArbitrado = v))} ajuda="Em reais, com data-base. Não use salários mínimos." />
        <CampoData campo="danoMoral.dataBase" rotulo="Data-base do valor arbitrado" valor={dm.dataBase} onChange={(v) => mudar((c) => void (c.danoMoral.dataBase = v))} />
      </Grupo>
      <Grupo
        titulo="Só para a ficha: referência de arbitramento"
        ajuda="NT 026/2026, seção 5.9: Σ A × VTN × p × mín(Fg × Ff; 2) × Fv × máx(Fi × (1 − r); 0,50). O produto não fica abaixo de metade da referência. Não vai à memória. Orienta o arbitramento e não o substitui. Vale só aqui, no dano moral coletivo: nenhum fator ou ajuste toca parcela material. O Valor da Terra Nua vem do passo da conferência."
      >
        {ref.classes.map((k, i) => (
          <fieldset className="parametro" key={k.id}>
            <legend>Classe {i + 1}</legend>
            <div className="parametro-grade">
              <CampoNumero campo="danoMoral.referencia.classes.areaHa" rotulo="Área da classe" unidade="ha" valor={k.areaHa} onChange={(v) => mudarClasse(i, (x) => void (x.areaHa = v))} />
              <Selecao campo="danoMoral.referencia.classes.regime"
                rotulo="Regime de proteção (p)"
                valor={k.regime}
                opcoes={[
                  { valor: "fora", rotulo: "Fora de área protegida (15%)" },
                  { valor: "reserva_legal", rotulo: "Reserva legal (22,5%)" },
                  { valor: "app", rotulo: "Área de preservação permanente (26,25%)" },
                ]}
                onChange={(v) => mudarClasse(i, (x) => void (x.regime = v as ClasseArbitramento["regime"]))}
              />
              <Selecao campo="danoMoral.referencia.classes.fg"
                rotulo="Grau de alteração (Fg)"
                valor={k.fg === null ? "" : String(k.fg)}
                opcoes={[
                  { valor: "", rotulo: "Escolha" },
                  { valor: "0.4", rotulo: "0,4: corte raso" },
                  { valor: "0.6", rotulo: "0,6: com destoca" },
                  { valor: "0.8", rotulo: "0,8: com revolvimento do solo" },
                  { valor: "1", rotulo: "1,0: cultura ou pastagem implantada" },
                  { valor: "1.2", rotulo: "1,2: com uso de fogo" },
                ]}
                onChange={(v) => mudarClasse(i, (x) => void (x.fg = v === "" ? null : Number(v)))}
              />
              <Selecao campo="danoMoral.referencia.classes.ff"
                rotulo="Fitofisionomia (Ff)"
                valor={k.ff === null ? "" : String(k.ff)}
                opcoes={[
                  { valor: "", rotulo: "Escolha" },
                  { valor: "1", rotulo: "1,0: savânica e campestre" },
                  { valor: "1.5", rotulo: "1,5: florestal" },
                  { valor: "2", rotulo: "2,0: vereda, várzea e entorno de nascente" },
                ]}
                onChange={(v) => mudarClasse(i, (x) => void (x.ff = v === "" ? null : Number(v)))}
              />
            </div>
            <button type="button" className="botao discreto" onClick={() => mudar((c) => void c.danoMoral.referencia.classes.splice(i, 1))}>
              Remover a classe {i + 1}
            </button>
          </fieldset>
        ))}
        <button type="button" className="botao secundario" onClick={() => mudar((c) => void c.danoMoral.referencia.classes.push({ id: novoId(), areaHa: c.area.hectares, regime: "fora", fg: null, ff: null }))}>
          Incluir classe de área
        </button>
        <Selecao campo="danoMoral.referencia.fv"
          rotulo="Vulnerabilidade socioeconômica (Fv)"
          valor={ref.fv === null ? "" : String(ref.fv)}
          opcoes={[
            { valor: "", rotulo: "Escolha" },
            { valor: "0.3", rotulo: "0,3" },
            { valor: "0.5", rotulo: "0,5" },
            { valor: "1", rotulo: "1,0" },
          ]}
          onChange={(v) => mudar((c) => void (c.danoMoral.referencia.fv = v === "" ? null : Number(v)))}
        />
        <Selecao campo="danoMoral.referencia.fi"
          rotulo="Integridade do imóvel na data da adesão (Fi)"
          valor={ref.fi === null ? "" : [0.85, 1, 1.25].includes(ref.fi) ? String(ref.fi) : "outro"}
          opcoes={[
            { valor: "", rotulo: "Escolha" },
            { valor: "0.85", rotulo: "0,85: imóvel íntegro" },
            { valor: "1", rotulo: "1,0: fator neutro (exemplo da seção 9.1)" },
            { valor: "1.25", rotulo: "1,25: alto risco" },
            { valor: "outro", rotulo: "Outro valor entre 0,85 e 1,25" },
          ]}
          onChange={(v) => mudar((c) => void (c.danoMoral.referencia.fi = v === "" ? null : v === "outro" ? (c.danoMoral.referencia.fi ?? 1) : Number(v)))}
          ajuda="A nota fixa os extremos: 0,85 para imóvel íntegro e 1,25 para alto risco (NT 026/2026, seção 5.9). Na faixa 3, o Fi abaixo de 1 fica fora da referência, e o Fi acima de 1 se aplica."
        />
        {ref.fi !== null && ![0.85, 1, 1.25].includes(ref.fi) ? <CampoNumero campo="danoMoral.referencia.fi" rotulo="Fi (de 0,85 a 1,25)" valor={ref.fi} onChange={(v) => mudar((c) => void (c.danoMoral.referencia.fi = v))} /> : null}
        <fieldset className="escolha">
          <legend>Componentes de conduta (r)</legend>
          <p className="ajuda">Marque os que se aplicam. A soma não passa de 0,25. Os provisórios tornam-se exigíveis no marco se não confirmados (NT 026/2026, seção 5.9). Na faixa 3, não se aplicam.</p>
          <div className="opcoes">
            {COMPONENTES_CONDUTA.map((k) => (
              <label key={k.id} className="opcao">
                <input type="checkbox" checked={ref.conduta?.[k.id] ?? false} onChange={(e) => mudar((c) => void (c.danoMoral.referencia.conduta[k.id] = e.target.checked))} />
                <span>
                  <span className="opcao-rotulo">{k.rotulo}</span>
                  <span className="opcao-detalhe">{num(k.peso, 2)}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {extras.rito.faixaMinima === 3 ? <p className="nota-lateral">{REGRA_FAIXA3_REFERENCIA}</p> : <CamposReducaoMotivada valor={ref.reducao} alterar={(f) => mudar((c) => f(c.danoMoral.referencia.reducao))} />}
        <CampoParametro campo="danoMoral.referencia.pisoReais"
          rotulo="Piso em reais (um salário mínimo convertido em valor fixo na data-base)"
          unidade="R$"
          comDataBase
          modo="completo"
          parametro={ref.pisoReais}
          onChange={(novo) => mudar((c) => void (c.danoMoral.referencia.pisoReais = novo))}
          ajuda="Valor fixo em reais na data-base, corrigido depois por índice de preços, sem vínculo com o salário mínimo. Vale o maior entre este piso e o piso de metade da referência."
        />
        {extras.referenciaDmc ? (
          <Razao titulo="Referência de arbitramento">
            <LinhaNumero numero={extras.referenciaDmc.valor} forte />
          </Razao>
        ) : null}
        <p className="ajuda">{FRASE_CORRECAO_DMC}</p>
      </Grupo>
      <CamposAfastamentoDmc valor={dm.afastamento} faixa3={extras.rito.faixa === 3} alterar={(f) => mudar((c) => f(c.danoMoral.afastamento))} />
      <ListaAvisos avisos={extras.problemas.filter((x) => x.passo === "proveito")} />
      <ListaProblemas problemas={problemasDoPasso(calculo, "proveito")} />
    </>
  );
}

const TRAVAS_FIXAS = [
  "O custo da recuperação executada pelo responsável não se soma ao que é pago em dinheiro.",
  "O valor anual dos serviços exclui a emissão do evento, que é cobrada na parcela climática.",
  "Quando a emissão é cobrada, o carbono fica fora do dano residual.",
  "A mesma tonelada não entra em duas parcelas nem em dois acordos.",
  "A multa administrativa não abate a reparação nem serve de teto.",
  "Os valores ficam em reais, com data-base, nunca em salários mínimos.",
  "A comparação com o valor da terra só indica se as premissas devem ser revistas e não limita valor.",
];

function Conferencia({ caso, calculo, extras, mudar }: PropsPasso): ReactNode {
  const vb = extras.viabilidade;
  const conf = calculo.conferencia;
  return (
    <>
      <DeducoesOutraEsfera
        lista={caso.deducoes}
        parcelas={extras.parcelas.map((x) => ({ id: x.id, nome: x.nome }))}
        fonte="NT 026/2026, seção 7.1 e Quadro 2"
        alterar={(f) => mudar((c) => f(c.deducoes))}
        novoId={novoId}
      />
      {extras.deducoes.total ? (
        <Razao titulo="Já pago ou executado em outra esfera">
          <LinhaNumero numero={extras.deducoes.total} forte />
        </Razao>
      ) : null}
      <Grupo titulo="Algo foi contado duas vezes?" ajuda="A calculadora confere sete dos vinte pares da matriz de não duplicidade (Quadro 2 da nota). Os demais dependem de conferência nos autos e estão listados na memória de cálculo.">
        <ul className="travas">
          {TRAVAS_FIXAS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <CampoNumero campo="conferencia.multaInformada"
          rotulo="Multa administrativa aplicada (só registro)"
          unidade="R$"
          valor={caso.conferencia.multaInformada}
          onChange={(v) => mudar((c) => void (c.conferencia.multaInformada = v))}
          ajuda="Fica anotada na memória. Não entra em nenhuma conta."
        />
      </Grupo>
      <Grupo titulo="Valor dos serviços (conferência)" ajuda="A nota trata o valor dos serviços como via subsidiária e de conferência. Aqui ele serve só para conferir a ordem de grandeza e não entra nos totais.">
        <CampoParametro campo="conferencia.valorServicos"
          rotulo="Valor anual dos serviços (v)"
          unidade="R$/ha/ano"
          comDataBase
          modo={caso.modo}
          parametro={caso.conferencia.valorServicos}
          onChange={(novo) => mudar((c) => void (c.conferencia.valorServicos = novo))}
        />
        <Marcar campo="conferencia.vExcluiEmissao"
          rotulo="O valor dos serviços informado exclui a emissão do evento"
          valor={caso.conferencia.vExcluiEmissao}
          onChange={(v) => mudar((c) => void (c.conferencia.vExcluiEmissao = v))}
          ajuda="Se o valor incluir carbono, a emissão seria cobrada duas vezes."
        />
      </Grupo>
      <Grupo titulo="O resultado é plausível?" ajuda="A comparação com o Valor da Terra Nua usa só o desembolso em dinheiro e serve para revisar as premissas e não limita valor.">
        <CampoParametro campo="conferencia.valorTerra"
          rotulo="Valor da Terra Nua (VTN) por hectare"
          unidade="R$/ha"
          comDataBase
          modo={caso.modo}
          parametro={caso.conferencia.valorTerra}
          onChange={(novo) => mudar((c) => void (c.conferencia.valorTerra = novo))}
        />
        <CampoParametro campo="conferencia.custoPlantioPorHa"
          rotulo="Custo do plantio total por hectare (para a configuração mais onerosa)"
          unidade="R$/ha"
          comDataBase
          modo={caso.modo}
          parametro={caso.conferencia.custoPlantioPorHa}
          onChange={(novo) => mudar((c) => void (c.conferencia.custoPlantioPorHa = novo))}
          ajuda="Informativo: mostra até onde o caso poderia chegar se a recuperação exigisse plantio total e a perda fosse paga pelo valor dos serviços."
        />
      </Grupo>
      {conf?.valorServicos ? (
        <Razao titulo="Conferência">
          <LinhaNumero numero={conf.valorServicos} />
          <LinhaNumero numero={calculo.cenarios?.maisOneroso} />
        </Razao>
      ) : null}
      <Grupo
        titulo="Só para a ficha: limite de viabilidade"
        ajuda="Não vai à memória. Referência padrão: o menor entre o Valor da Terra Nua da área afetada e o caixa documentado do compromissário no período do parcelamento. O que passar do limite vira hectares adicionais de restauração, pelo mesmo custo unitário, sem reduzir o dano."
      >
        <CampoParametro campo="viabilidade.caixaDocumentado"
          rotulo="Caixa documentado no período do parcelamento"
          unidade="R$"
          comDataBase
          modo="completo"
          parametro={caso.viabilidade.caixaDocumentado}
          onChange={(novo) => mudar((c) => void (c.viabilidade.caixaDocumentado = novo))}
        />
        <p className="ajuda" data-limite-padrao>
          Referência padrão: {vb.limitePadrao ? reais(vb.limitePadrao.valor) : "aparece quando houver o VTN ou o caixa documentado"}.
        </p>
        {caso.modo === "completo" ? (
          <details className="saiba-mais" open={caso.viabilidade.limiteAlterado !== null}>
            <summary>Alterar o limite</summary>
            <CampoNumero campo="viabilidade.limiteAlterado"
              rotulo="Limite adotado, se diferente da referência"
              unidade="R$"
              valor={caso.viabilidade.limiteAlterado}
              onChange={(v) => mudar((c) => void (c.viabilidade.limiteAlterado = v))}
              ajuda={`Deixe em branco para usar a referência padrão${vb.limitePadrao ? ` (${reais(vb.limitePadrao.valor)})` : ""}. Se alterar, a justificativa é obrigatória e vai para a ficha, ao lado do valor original.`}
            />
            {caso.viabilidade.limiteAlterado !== null ? (
              <CampoTexto campo="viabilidade.justificativa" rotulo="Justificativa da alteração do limite" valor={caso.viabilidade.justificativa} onChange={(v) => mudar((c) => void (c.viabilidade.justificativa = v))} linhas={2} />
            ) : null}
          </details>
        ) : null}
        {caso.modo === "completo" && vb.porCenario.some((x) => x.excedente > 0) ? (
          <Grupo titulo="Conversão do excedente em hectares" ajuda="A conversão exige decisão. Marque cada parcela que será convertida e escreva a motivação da decisão. Começa pelo dano moral coletivo. O proveito provado não se converte. Descumprida a obrigação no marco, o valor volta a ser exigível em dinheiro (NT 026/2026, seção 7.2).">
            {([["dano_moral", "Dano moral coletivo"], ["compensacao", "Compensação em dinheiro"], ["clima", "Parcela climática em dinheiro"]] as const).map(([k, nome]) => (
              <div key={k}>
                <Marcar campo={`viabilidade.conversao.${k}.converter`} rotulo={`Converter em hectares: ${nome}`} valor={caso.viabilidade.conversao[k].converter} onChange={(v) => mudar((c) => void (c.viabilidade.conversao[k].converter = v))} />
                {caso.viabilidade.conversao[k].converter ? (
                  <CampoTexto campo={`viabilidade.conversao.${k}.motivacao`} rotulo={`Motivação da conversão: ${nome}`} valor={caso.viabilidade.conversao[k].motivacao} onChange={(v) => mudar((c) => void (c.viabilidade.conversao[k].motivacao = v))} linhas={3} />
                ) : null}
              </div>
            ))}
          </Grupo>
        ) : null}
        {vb.porCenario.length ? (
          <div className="rolagem" tabIndex={0} role="group" aria-label="Desembolso e limite de viabilidade">
            <table>
              <caption>Desembolso, comparação com o VTN (R1) e conversão do excedente</caption>
              <thead>
                <tr>
                  <th scope="col">Forma de cumprir</th>
                  <th scope="col">Desembolso</th>
                  <th scope="col">R1</th>
                  <th scope="col">Excedente</th>
                  <th scope="col">Hectares adicionais</th>
                </tr>
              </thead>
              <tbody>
                {vb.porCenario.map((x) => (
                  <tr key={x.cenarioId}>
                    <th scope="row">{x.titulo}</th>
                    <td>{reais(x.desembolso)}</td>
                    <td>{x.r1 === null ? "sem VTN" : num(x.r1, 2)}</td>
                    <td>{reais(x.excedente)}</td>
                    <td>{x.hectaresAdicionais === null ? "sem custo unitário" : hectares(x.hectaresAdicionais)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </Grupo>
      <ListaAvisos avisos={extras.problemas.filter((x) => x.passo === "conferencia")} />
      <ListaProblemas problemas={problemasDoPasso(calculo, "conferencia")} />
    </>
  );
}

function CamposMedicao(p: { titulo: string; medicao: MedicaoArea; mudarMedicao: (acao: (m: MedicaoArea) => void) => void }): ReactNode {
  return (
    <fieldset className="item-lista interno">
      <legend>{p.titulo}</legend>
      <div className="parametro-grade">
        <CampoNumero rotulo="Previsto até o marco" unidade="tCO₂" valor={p.medicao.previstoTCO2} onChange={(v) => p.mudarMedicao((m) => void (m.previstoTCO2 = v))} ajuda="Além da linha de base. É projeção." />
        <CampoNumero rotulo="Estoque medido no marco" unidade="tCO₂" valor={p.medicao.estoqueMedidoTCO2} onChange={(v) => p.mudarMedicao((m) => void (m.estoqueMedidoTCO2 = v))} ajuda="Total medido na área. Deixe em branco se ainda não houve medição." />
        <CampoTexto rotulo="Método e parecer técnico" valor={p.medicao.metodo} onChange={(v) => p.mudarMedicao((m) => void (m.metodo = v))} />
      </div>
    </fieldset>
  );
}

function Marcos({ caso, calculo, extras, mudar }: PropsPasso): ReactNode {
  const conta = calculo.contaCarbono;
  const cob = caso.pacote.marcosCobertura;
  return (
    <>
      {extras.pacote.tabelado ? (
        <Grupo titulo="Marcos de cobertura do saldo garantido" ajuda="Como na cláusula de referência da nota: indicador, limiar, método de aferição e responsável técnico habilitado. Se o indicador for atingido no prazo, o saldo garantido se extingue (NT 026/2026, seção 8.2, e Anexo IV).">
          <p className="nota-lateral" data-aviso="vistoria-amostral">
            Na faixa 1, o monitoramento é remoto, com as fotografias georreferenciadas que o responsável apresenta em cada marco. A vistoria de campo é amostral, ou motivada por impugnação ou por marco não atingido, e corre à custa do responsável (NT 026/2026, seção 8.2).
          </p>
          {cob.map((m, i) => (
            <fieldset className="item-lista" key={m.id}>
              <legend>Marco de cobertura {i + 1}</legend>
              <div className="parametro-grade">
                <CampoData campo="pacote.marcosCobertura.data" rotulo="Data do marco" valor={m.data} onChange={(v) => mudar((c) => void (c.pacote.marcosCobertura[i]!.data = v))} />
                <CampoTexto campo="pacote.marcosCobertura.indicador" rotulo="Indicador" valor={m.indicador} onChange={(v) => mudar((c) => void (c.pacote.marcosCobertura[i]!.indicador = v))} exemplo="cobertura do solo por vegetação nativa sem dominância de gramíneas exóticas" />
                <CampoTexto campo="pacote.marcosCobertura.limiar" rotulo="Limiar" valor={m.limiar} onChange={(v) => mudar((c) => void (c.pacote.marcosCobertura[i]!.limiar = v))} exemplo="o fixado no termo, com a fonte" />
                <CampoTexto campo="pacote.marcosCobertura.metodo" rotulo="Método de aferição" valor={m.metodo} onChange={(v) => mudar((c) => void (c.pacote.marcosCobertura[i]!.metodo = v))} exemplo="imagem de satélite e fotografias georreferenciadas" />
                <CampoTexto campo="pacote.marcosCobertura.responsavelTecnico" rotulo="Responsável técnico habilitado" valor={m.responsavelTecnico} onChange={(v) => mudar((c) => void (c.pacote.marcosCobertura[i]!.responsavelTecnico = v))} exemplo="profissional e registro no conselho" />
              </div>
              {cob.length > 1 ? (
                <button type="button" className="botao secundario" onClick={() => mudar((c) => void c.pacote.marcosCobertura.splice(i, 1))}>
                  Retirar este marco de cobertura
                </button>
              ) : null}
            </fieldset>
          ))}
          <button type="button" className="botao secundario" onClick={() => mudar((c) => void c.pacote.marcosCobertura.push(marcoCoberturaVazio(`cobertura-${Date.now()}`)))}>
            Acrescentar marco de cobertura
          </button>
        </Grupo>
      ) : null}
      <Grupo titulo="Marcos da conta de carbono" ajuda="Em cada marco, registre o previsto e o medido. Só o medido, além da linha de base e com as condições atendidas, é aceito como crédito.">
        {caso.contaCarbono.marcos.map((m, i) => {
          const r = conta?.marcos.find((x) => x.id === m.id);
          return (
            <fieldset className="item-lista" key={m.id}>
              <legend>Marco {i + 1}{m.rotulo ? `: ${m.rotulo}` : ""}</legend>
              <div className="parametro-grade">
                <CampoTexto campo="contaCarbono.marcos.rotulo" rotulo="Nome do marco" valor={m.rotulo} onChange={(v) => mudar((c) => void (c.contaCarbono.marcos[i]!.rotulo = v))} exemplo="M5, M10, resultado" />
                <CampoData campo="contaCarbono.marcos.data" rotulo="Data do marco" valor={m.data} onChange={(v) => mudar((c) => void (c.contaCarbono.marcos[i]!.data = v))} />
              </div>
              <Escolha campo="contaCarbono.marcos.tipo"
                rotulo="Tipo de marco"
                valor={m.tipo}
                onChange={(v) => mudar((c) => void (c.contaCarbono.marcos[i]!.tipo = v))}
                opcoes={[
                  { valor: "trajetoria", rotulo: "Intermediário (trajetória)" },
                  { valor: "resultado", rotulo: "De resultado" },
                ]}
              />
              <CamposMedicao titulo="Projeto de compensação" medicao={m.projeto} mudarMedicao={(acao) => mudar((c) => acao(c.contaCarbono.marcos[i]!.projeto))} />
              <CamposMedicao titulo="Área recuperada" medicao={m.areaRecuperada} mudarMedicao={(acao) => mudar((c) => acao(c.contaCarbono.marcos[i]!.areaRecuperada))} />
              <div className="parametro-grade">
                <CampoNumero campo="contaCarbono.marcos.precoProtocoloUSD" rotulo="Preço do Protocolo do CNJ na data do marco" unidade="US$/tCO₂" valor={m.precoProtocoloUSD} onChange={(v) => mudar((c) => void (c.contaCarbono.marcos[i]!.precoProtocoloUSD = v))} />
                <CampoNumero campo="contaCarbono.marcos.cambioNaData" rotulo="Câmbio na data do marco" unidade="R$ por US$" valor={m.cambioNaData} onChange={(v) => mudar((c) => void (c.contaCarbono.marcos[i]!.cambioNaData = v))} />
                <CampoNumero campo="contaCarbono.marcos.fatorAtualizacao"
                  rotulo="Índice acumulado desde o acordo"
                  unidade="fator"
                  valor={m.fatorAtualizacao}
                  onChange={(v) => mudar((c) => void (c.contaCarbono.marcos[i]!.fatorAtualizacao = v))}
                  ajuda="Fator do índice pactuado (1 = sem variação; 1,12 = 12% de variação)."
                />
                <CampoTexto campo="contaCarbono.marcos.fonte" rotulo="Fonte do preço, do câmbio e do índice" valor={m.fonte} onChange={(v) => mudar((c) => void (c.contaCarbono.marcos[i]!.fonte = v))} />
              </div>
              {r ? (
                <div className="rolagem" tabIndex={0} role="group" aria-label={`Registro do marco ${i + 1}`}>
                  <table className="tabela-marco">
                    <caption>Registro do marco</caption>
                    <thead>
                      <tr>
                        <th scope="col">Previsto</th>
                        <th scope="col">Medido</th>
                        <th scope="col">Aceito</th>
                        <th scope="col">Saldo</th>
                        <th scope="col">Saldo em dinheiro</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>{num(r.previsto, 0)} tCO₂</td>
                        <td>{r.medido === null ? "ainda não medido" : `${num(r.medido, 0)} tCO₂`}</td>
                        <td>{num(r.aceito, 0)} tCO₂</td>
                        <td>{num(r.saldoTCO2, 0)} tCO₂</td>
                        <td>{reais(r.saldoReais)}</td>
                      </tr>
                    </tbody>
                  </table>
                  <p className="ajuda">
                    Preço usado: {num(r.precoReaisPorT, 2)} reais por tonelada ({r.criterioPreco}). Diferença entre o previsto e o aceito: {num(r.diferencaPrevistoAceito, 0)} tCO₂.
                    {r.excedenteTCO2 > 0 ? ` Excedente: ${num(r.excedenteTCO2, 0)} tCO₂.` : ""}
                  </p>
                  {r.notas.length > 0 ? (
                    <ul className="notas">
                      {r.notas.map((n) => (
                        <li key={n}>{n}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : null}
              <button type="button" className="botao discreto" onClick={() => mudar((c) => void c.contaCarbono.marcos.splice(i, 1))}>
                Remover o marco {i + 1}
              </button>
            </fieldset>
          );
        })}
        <button type="button" className="botao secundario" onClick={() => mudar((c) => void c.contaCarbono.marcos.push(marcoCarbonoVazio(novoId())))}>
          Adicionar marco da conta de carbono
        </button>
      </Grupo>

      <Grupo
        titulo="Revisão da perda nos marcos de trajetória"
        ajuda="No marco, revê-se só a parte futura da perda, para mais ou para menos. A perda anterior ao acordo é definitiva e não muda, salvo erro material de área, data ou unidade."
      >
        {caso.revisoes.map((rv, i) => {
          const r = calculo.revisoes.find((x) => x.id === rv.id);
          return (
            <fieldset className="item-lista" key={rv.id}>
              <legend>Revisão {i + 1}{rv.rotulo ? `: ${rv.rotulo}` : ""}</legend>
              <div className="parametro-grade">
                <CampoTexto campo="revisoes.rotulo" rotulo="Nome do marco" valor={rv.rotulo} onChange={(v) => mudar((c) => void (c.revisoes[i]!.rotulo = v))} />
                <CampoData campo="revisoes.data" rotulo="Data do marco" valor={rv.data} onChange={(v) => mudar((c) => void (c.revisoes[i]!.data = v))} />
                <CampoNumero campo="revisoes.deficitMedioObservado" rotulo="Déficit médio observado desde o acordo" percentual valor={rv.deficitMedioObservado} onChange={(v) => mudar((c) => void (c.revisoes[i]!.deficitMedioObservado = v))} />
                <CampoNumero campo="revisoes.deficitNoMarco" rotulo="Déficit medido no marco" percentual valor={rv.deficitNoMarco} onChange={(v) => mudar((c) => void (c.revisoes[i]!.deficitNoMarco = v))} />
                <CampoNumero campo="revisoes.deficitResidualProjetado" rotulo="Déficit residual projetado" percentual valor={rv.deficitResidualProjetado} onChange={(v) => mudar((c) => void (c.revisoes[i]!.deficitResidualProjetado = v))} />
                <CampoNumero campo="revisoes.prazoRestanteAnos" rotulo="Prazo restante de recuperação" unidade="anos" valor={rv.prazoRestanteAnos} onChange={(v) => mudar((c) => void (c.revisoes[i]!.prazoRestanteAnos = v))} />
                <CampoNumero campo="revisoes.compensacaoSatisfeitaHaAno" rotulo="Compensação já satisfeita pelo mesmo objeto" unidade="ha-ano" valor={rv.compensacaoSatisfeitaHaAno} onChange={(v) => mudar((c) => void (c.revisoes[i]!.compensacaoSatisfeitaHaAno = v))} />
                <CampoTexto campo="revisoes.fonte" rotulo="Fonte da medição" valor={rv.fonte} onChange={(v) => mudar((c) => void (c.revisoes[i]!.fonte = v))} />
                <Selecao campo="revisoes.trocaTecnica.nova"
                  rotulo="Passagem a outra técnica (se a regeneração conduzida não atingiu os indicadores)"
                  valor={rv.trocaTecnica.nova ?? ""}
                  opcoes={[{ valor: "", rotulo: "Sem troca" }, ...TECNICAS.map((t) => ({ valor: t.valor, rotulo: t.rotulo }))]}
                  onChange={(v) => mudar((c) => void (c.revisoes[i]!.trocaTecnica.nova = v === "" ? null : (v as Tecnica)))}
                />
                {rv.trocaTecnica.nova ? (
                  <>
                    <CampoNumero campo="revisoes.trocaTecnica.custoPorHa" rotulo="Custo por hectare da nova técnica" unidade="R$/ha" valor={rv.trocaTecnica.custoPorHa} onChange={(v) => mudar((c) => void (c.revisoes[i]!.trocaTecnica.custoPorHa = v))} />
                    <CampoTexto campo="revisoes.trocaTecnica.motivo" rotulo="Indicadores não atingidos" valor={rv.trocaTecnica.motivo} onChange={(v) => mudar((c) => void (c.revisoes[i]!.trocaTecnica.motivo = v))} />
                  </>
                ) : null}
              </div>
              {r ? (
                <div className="resultado-revisao">
                  <dl className="pares">
                    <dt>Perda observada desde o acordo</dt>
                    <dd>{haAno(r.perdaObservada)}</dd>
                    <dt>Perda projetada para o período restante</dt>
                    <dd>{haAno(r.perdaProjetada)}</dd>
                    <dt>Perda futura revista</dt>
                    <dd>{haAno(r.perdaRevista)}</dd>
                    <dt>Perda futura estimada no acordo</dt>
                    <dd>{haAno(r.perdaFuturaEstimada)}</dd>
                    <dt>{r.variacao >= 0 ? "Acréscimo" : "Redução"}</dt>
                    <dd>{haAno(r.variacao >= 0 ? r.variacao : -r.variacao)}</dd>
                    <dt>Compensação já satisfeita</dt>
                    <dd>{haAno(r.compensacaoSatisfeita)}</dd>
                    <dt>Saldo</dt>
                    <dd>{haAno(r.saldo)}</dd>
                    {r.variacaoEmAreaHa !== null ? (
                      <>
                        <dt>Variação convertida em área de projeto (pela regra simples, como na seção 9.2)</dt>
                        <dd>{hectares(r.variacaoEmAreaHa)}</dd>
                      </>
                    ) : null}
                  </dl>
                  {r.notas.length > 0 ? (
                    <ul className="notas">
                      {r.notas.map((n) => (
                        <li key={n}>{n}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : null}
              <button type="button" className="botao discreto" onClick={() => mudar((c) => void c.revisoes.splice(i, 1))}>
                Remover a revisão {i + 1}
              </button>
            </fieldset>
          );
        })}
        <button type="button" className="botao secundario" onClick={() => mudar((c) => void c.revisoes.push(revisaoVazia(novoId())))}>
          Adicionar revisão de marco
        </button>
      </Grupo>
      <p className="ajuda">Regime informado para a área recuperada: {nomeRegime(caso.contaCarbono.areaRecuperada.regimeProtecao)}.</p>
      <ListaProblemas problemas={problemasDoPasso(calculo, "marcos")} />
    </>
  );
}


/** Vegetação que havia e tipo de formação (passo "Onde e quanto" e rito expresso). */
export function GrupoFitofisionomia({ caso, mudar }: { caso: Caso; mudar: PropsPasso["mudar"] }): ReactNode {
  const opcoesFito = [
    { valor: "", rotulo: "Escolha" },
    ...TABELAS.estoques.itens.map((i) => ({ valor: i.id, rotulo: i.rotulo })),
    { valor: TRANSICAO, rotulo: `${TEXTO_TRANSICAO} (sem estoque de referência)` },
    { valor: OUTRA, rotulo: "Outra (descrever)" },
  ];
  const [outra, setOutra] = useState(caso.fitofisionomia.id === null && caso.fitofisionomia.descricao.trim() !== "");
  const ehTransicao = caso.fitofisionomia.id === null && caso.fitofisionomia.descricao.trim() === TEXTO_TRANSICAO;
  const fitoAtual = caso.fitofisionomia.id ?? (ehTransicao ? TRANSICAO : outra ? OUTRA : "");
  return (
    <>
        <Selecao campo="fitofisionomia.id"
          rotulo="Vegetação que havia (fitofisionomia)"
          valor={fitoAtual}
          opcoes={opcoesFito}
          onChange={(v) => {
            setOutra(v === OUTRA);
            mudar((c) => {
              if (v === TRANSICAO) {
                c.fitofisionomia.id = null;
                c.fitofisionomia.descricao = TEXTO_TRANSICAO;
                return;
              }
              if (v === "" || v === OUTRA) {
                if (c.fitofisionomia.id === null && c.fitofisionomia.descricao === TEXTO_TRANSICAO) c.fitofisionomia.descricao = "";
                if (c.fitofisionomia.id !== null) c.fitofisionomia.descricao = "";
                c.fitofisionomia.id = null;
                return;
              }
              const item = TABELAS.estoques.itens.find((i) => i.id === v);
              c.fitofisionomia.id = v;
              c.fitofisionomia.descricao = item?.rotulo ?? v;
              if (item?.formacaoSugerida) c.fitofisionomia.formacao = item.formacaoSugerida;
            });
          }}
          ajuda={`Lista da tabela ${TABELAS.estoques.id}, versão ${TABELAS.estoques.versao}.`}
        />
        {fitoAtual === TRANSICAO ? (
          <p className="ajuda">A NT 026/2026 traz estoques só para as fitofisionomias do Cerrado listadas acima. Para a floresta de transição, a calculadora não sugere estoque de carbono nem formação: informe o estoque do parecer, com a fonte, no modo completo, e escolha a formação abaixo.</p>
        ) : null}
        {fitoAtual === OUTRA ? (
          <CampoTexto campo="fitofisionomia.descricao" rotulo="Descrição da vegetação" valor={caso.fitofisionomia.descricao} onChange={(v) => mudar((c) => void (c.fitofisionomia.descricao = v))} />
        ) : null}
        <Escolha campo="fitofisionomia.formacao"
          rotulo="Tipo de formação"
          valor={caso.fitofisionomia.formacao}
          onChange={(v) => mudar((c) => void (c.fitofisionomia.formacao = v))}
          opcoes={[
            { valor: "savanica", rotulo: "Savânica", detalhe: "Cerrado denso, típico, ralo e campos." },
            { valor: "florestal", rotulo: "Florestal", detalhe: "Cerradão, mata ciliar e de galeria." },
          ]}
          ajuda="Define a linha da tabela de custos e os fatores do fogo. Ao escolher a vegetação, a calculadora sugere a formação; confira com o parecer."
        />
    </>
  );
}

/** Datas do evento, do acordo ou do ajuizamento e do isolamento (passo "Desde quando" e rito expresso). */
export function GrupoDatas({ caso, mudar }: { caso: Caso; mudar: PropsPasso["mudar"] }): ReactNode {
  return (
    <>
      <Grupo titulo="Data do evento">
        <CampoData campo="marcos.t0" rotulo="Data do evento (tE)" valor={caso.marcos.t0} onChange={(v) => mudar((c) => void (c.marcos.t0 = v))} />
      </Grupo>
      <Grupo titulo="Data do acordo ou do ajuizamento">
        <Escolha campo="marcos.tipoT1"
          rotulo="A segunda data é a de quê"
          valor={caso.marcos.tipoT1}
          onChange={(v) => mudar((c) => void (c.marcos.tipoT1 = v))}
          opcoes={[
            { valor: "acordo", rotulo: "Acordo" },
            { valor: "ajuizamento", rotulo: "Ajuizamento" },
          ]}
        />
        <CampoData campo="marcos.t1" rotulo="Data do acordo ou do ajuizamento (tA)" valor={caso.marcos.t1} onChange={(v) => mudar((c) => void (c.marcos.t1 = v))} ajuda={`${caso.marcos.tipoT1 === "acordo" ? "Data provável do acordo. Ajuste se for outra. " : ""}A perda é contada até esta data como perda passada e, depois dela, como perda futura estimada. A perda passada é definitiva.`} />
      </Grupo>
      <FonteProva rotulo="Fonte e prova das datas" valor={caso.marcos.fonteT0} onChange={(v) => mudar((c) => void ((c.marcos.fonteT0 = v), (c.marcos.fonteT1 = v)))} />
      <Grupo titulo="Isolamento da área" ajuda="A linha do Quadro A5 sai do tempo entre o evento e o início da recuperação: o isolamento, se houver prova do início da recuperação depois dele, ou o acordo (NT 026/2026, seção 5.3, e fonte do Quadro A5). Área não isolada: conta-se até a data do acordo ou do ajuizamento.">
        <Marcar campo="pacote.isolamento.naoIsolada" rotulo="A área não foi isolada" valor={caso.pacote.isolamento.naoIsolada} onChange={(v) => mudar((c) => void (c.pacote.isolamento.naoIsolada = v))} />
        {!caso.pacote.isolamento.naoIsolada ? (
          <>
            <CampoData campo="pacote.isolamento.data" rotulo="Data do isolamento comprovado" valor={caso.pacote.isolamento.data} onChange={(v) => mudar((c) => void (c.pacote.isolamento.data = v))} ajuda={AJUDA_DESMATAMENTO.isolamento} />
            <CampoTexto campo="pacote.isolamento.prova" rotulo="Prova do isolamento" valor={caso.pacote.isolamento.prova} onChange={(v) => mudar((c) => void (c.pacote.isolamento.prova = v))} exemplo="Fotografias georreferenciadas, vistoria ou imagem…" />
            <CampoResposta
              campo="pacote.isolamento.inicioRecuperacao"
              rotulo="Há regenerantes ou outro sinal de início da recuperação depois do isolamento?"
              valor={caso.pacote.isolamento.inicioRecuperacao}
              onChange={(v) => mudar((c) => void (c.pacote.isolamento.inicioRecuperacao = v))}
            />
          </>
        ) : null}
      </Grupo>
    </>
  );
}

/** Áreas por regime de proteção (passo da faixa e rito expresso). A área do evento acompanha a soma. */
export function GrupoAreas({ caso, mudar }: { caso: Caso; mudar: PropsPasso["mudar"] }): ReactNode {
  const r = caso.rito;
  const mudarArea = (f: (c: Caso) => void): void => mudar((c) => {
    f(c);
    Object.assign(c, areaDoEventoPelosRegimes(c, caso));
  });
  return (
      <Grupo titulo="Onde foi a supressão" ajuda="Informe cada área uma vez só. Sem supressão num regime, escreva 0: campo em branco vale não apurado. Para os limites de 20 e 100 ha conta toda a supressão irregular do evento (área de preservação permanente, reserva legal e fora delas); o limite próprio da área de preservação permanente é hipótese a mais. A faixa não define a atribuição (NT 026/2026, seção 8.7).">
        <div className="linha-campos alinhados">
        <CampoNumero campo="rito.areaAppHa" rotulo="Área suprimida em área de preservação permanente" unidade="ha" valor={r.areaAppHa} onChange={(v) => mudarArea((c) => void (c.rito.areaAppHa = v))} />
        <CampoNumero campo="rito.areaReservaLegalHa" rotulo="Área suprimida em reserva legal" unidade="ha" valor={r.areaReservaLegalHa} onChange={(v) => mudarArea((c) => void (c.rito.areaReservaLegalHa = v))} />
        <CampoNumero campo="rito.areaSemAutorizacaoHa" rotulo="Área suprimida sem autorização, fora dessas áreas" unidade="ha" valor={r.areaSemAutorizacaoHa} onChange={(v) => mudarArea((c) => void (c.rito.areaSemAutorizacaoHa = v))} />
        </div>
        <Escolha campo="rito.outrasNoImovel.resposta"
          rotulo="Há outras supressões irregulares no imóvel?"
          valor={r.outrasNoImovel.resposta}
          onChange={(v) => mudar((c) => void (c.rito.outrasNoImovel.resposta = v))}
          opcoes={[
            { valor: "nao", rotulo: "Não" },
            { valor: "sim", rotulo: "Sim" },
            { valor: "nao_apurado", rotulo: "Não apurado" },
          ]}
          ajuda="O Gaema mede o limite de 100 ha pelo que o imóvel contém (Portaria GAEMA nº 001/2026, art. 4º, caput). A calculadora soma: área de preservação permanente + reserva legal + fora delas + outras supressões, cada hectare uma vez."
        />
        {r.outrasNoImovel.resposta === "sim" ? <CampoNumero campo="rito.outrasNoImovel.areaHa" rotulo="Área das outras supressões irregulares" unidade="ha" valor={r.outrasNoImovel.areaHa} onChange={(v) => mudar((c) => void (c.rito.outrasNoImovel.areaHa = v))} /> : null}
        <FonteProva rotulo="Fonte e prova das áreas" valor={r.fonteAreas} onChange={(v) => mudar((c) => void (c.rito.fonteAreas = v))} />
      </Grupo>
  );
}

/** Uso atual, município e aptidão do Valor da Terra Nua (passo da faixa e rito expresso). */
export function GrupoUsoLugar({ caso, mudar }: { caso: Caso; mudar: PropsPasso["mudar"] }): ReactNode {
  return (
      <Grupo titulo="Uso atual e lugar" ajuda="O uso atual entra na faixa (lavoura leva à faixa 2) e no grau de alteração do dano moral coletivo; o município busca o Valor da Terra Nua na tabela de 2026 da Receita Federal.">
        <Escolha campo="pacote.usoAtual"
          rotulo="Uso atual da área"
          valor={caso.pacote.usoAtual}
          onChange={(v) => mudar((c) => void (c.pacote.usoAtual = v))}
          opcoes={[
            { valor: "pastagem", rotulo: "Pastagem" },
            { valor: "lavoura", rotulo: "Lavoura", detalhe: "Leva à faixa 2: a técnica sai do parecer." },
            { valor: "abandono", rotulo: "Abandono" },
            { valor: "outro", rotulo: "Outro" },
          ]}
        />
        <Selecao campo="pacote.municipio"
          rotulo="Município"
          valor={nomeOficialMunicipio(TABELAS, caso.pacote.municipio) ?? ""}
          opcoes={[{ valor: "", rotulo: "Escolha" }, ...municipiosVtn(TABELAS).map((m) => ({ valor: m, rotulo: m }))]}
          onChange={(v) => mudar((c) => void (c.pacote.municipio = v || null))}
          ajuda={`${TABELAS.vtn.linhas.length} municípios do Tocantins na tabela de 2026 da Receita Federal. Fora dela, vale a média estadual citada na NT 026/2026, seção 7.2.`}
        />
        <Escolha campo="pacote.aptidao"
          rotulo="Aptidão do Valor da Terra Nua"
          valor={caso.pacote.aptidao}
          onChange={(v) => mudar((c) => void (c.pacote.aptidao = v))}
          opcoes={(Object.keys(NOME_APTIDAO) as (typeof caso.pacote.aptidao)[]).map((k) => ({ valor: k, rotulo: NOME_APTIDAO[k]!.charAt(0).toUpperCase() + NOME_APTIDAO[k]!.slice(1), ...(k === "pastagem_plantada" ? { detalhe: "Padrão." } : {}) }))}
        />
      </Grupo>
  );
}

/** Circunstâncias do rito, com o botão de respostas em bloco (versão 1.5.4, item C.2). */
export function GrupoCircunstancias({ caso, mudar, aposPrimeira, semBloco }: { caso: Caso; mudar: PropsPasso["mudar"]; aposPrimeira?: ReactNode; semBloco?: boolean }): ReactNode {
  const r = caso.rito;
  type ChaveC = "appEmNascente" | "veredaAreaUmida" | "ucProtecaoIntegral" | "reincidencia" | "fraudeDocumental" | "quebraEmbargo" | "potencialRegeneracao" | "lavouraSemRegenerantes" | "imovelAcima1000ha" | "maisDeUmaComarca" | "fogoAssociado";
  const perguntas: [ChaveC, string][] = [
    ...(((r.areaAppHa ?? 0) > 0 ? [["appEmNascente", "A área de preservação permanente suprimida é nascente ou fica no seu entorno?"]] : []) as [ChaveC, string][]),
    ["veredaAreaUmida", "A supressão atingiu vereda ou área úmida?"],
    ["ucProtecaoIntegral", "A supressão atingiu unidade de conservação?"],
    ["reincidencia", "Há reincidência, com evento anterior no imóvel?"],
    ["fraudeDocumental", "Há fraude documental?"],
    ["quebraEmbargo", "Houve quebra de embargo ou de compromisso?"],
    ["potencialRegeneracao", "O diagnóstico mínimo indica potencial de regeneração?"],
    ["lavouraSemRegenerantes", "A área foi convertida em lavoura ou está sem regenerantes?"],
    ["imovelAcima1000ha", "O imóvel tem mais de 1.000 ha?"],
    ["maisDeUmaComarca", "A supressão alcança mais de uma comarca?"],
    ["fogoAssociado", "Há fogo associado ao desmatamento nas mesmas poligonais?"],
  ];
  return (
    <>
      <Grupo titulo="Circunstâncias" ajuda="Responda sim, não ou não apurado. A fonte comum vale para cada resposta, e cada item aceita fonte própria. Não apurado nunca vale não: a faixa fica na mais exigente possível, e a diligência aparece abaixo.">
        {semBloco ? null : <RespostasEmBloco caso={caso} mudar={mudar} />}
        {perguntas.map(([k, rotulo], i) => (
          <Fragment key={k}>
            {k === "ucProtecaoIntegral" ? (
              <CampoUnidadeConservacao campo="rito.ucProtecaoIntegral" rotulo={rotulo} integral={r.ucProtecaoIntegral} sustentavel={r.ucUsoSustentavel} onChange={(x) => mudar((c) => void ((c.rito.ucProtecaoIntegral = x.integral), (c.rito.ucUsoSustentavel = x.sustentavel)))} />
            ) : (
              <CampoResposta campo={`rito.${k}`} rotulo={rotulo} valor={r[k]} onChange={(v) => mudar((c) => void (c.rito[k] = v))} />
            )}
            {i === 0 ? aposPrimeira : null}
          </Fragment>
        ))}
      </Grupo>
    </>
  );
}

/** Botão "Responder pelo padrão da faixa 1": só com a fonte escolhida e a evidência escrita (item C.2). */
function RespostasEmBloco({ caso, mudar }: { caso: Caso; mudar: PropsPasso["mudar"] }): ReactNode {
  const [fonte, setFonte] = useState<FonteEmBloco | "">(caso.rito.emBloco?.fonte ?? "");
  const [evidencia, setEvidencia] = useState(caso.rito.emBloco?.evidencia ?? "");
  const pronto = fonte !== "" && evidencia.trim() !== "";
  const motivo = fonte === "" ? "Escolha a fonte da evidência." : evidencia.trim() === "" ? "Escreva a evidência." : "";
  return (
    <section className="em-bloco" aria-labelledby="titulo-em-bloco">
      <h3 id="titulo-em-bloco">Responder em bloco</h3>
      <p className="ajuda">Marca não em vereda ou área úmida, unidade de conservação, reincidência, fraude documental, quebra de embargo ou de compromisso, conversão em lavoura ou ausência de regenerantes, imóvel acima de 1.000 ha, mais de uma comarca e fogo associado, e sim em potencial de regeneração. A evidência vale para cada resposta, e cada uma continua editável.</p>
      <div className="linha-campos">
        <Selecao rotulo="Fonte da evidência" valor={fonte} opcoes={[{ valor: "", rotulo: "Escolha" }, ...(Object.keys(NOME_FONTE_EM_BLOCO) as FonteEmBloco[]).map((k) => ({ valor: k, rotulo: NOME_FONTE_EM_BLOCO[k] }))]} onChange={(v) => setFonte(v as FonteEmBloco | "")} />
        <CampoTexto rotulo="Evidência" valor={evidencia} onChange={setEvidencia} exemplo="número e data da ficha, do auto ou do laudo" />
      </div>
      <button type="button" className="botao" disabled={!pronto} aria-describedby={pronto ? undefined : "motivo-em-bloco"} onClick={() => mudar((c) => void Object.assign(c, aplicarRespostasEmBloco(c, fonte, evidencia)))}>
        Responder pelo padrão da faixa 1
      </button>
      {pronto ? null : (
        <p className="ajuda" id="motivo-em-bloco">
          {motivo}
        </p>
      )}
      {caso.rito.emBloco?.aplicado ? (
        <p className="nota-lateral ok" role="status">
          Respondidas em bloco pelo técnico, com a evidência: {caso.rito.emBloco.fonte ? NOME_FONTE_EM_BLOCO[caso.rito.emBloco.fonte] : ""}: {caso.rito.emBloco.evidencia}.
        </p>
      ) : null}
    </section>
  );
}

const SUBPASSOS_RITO = ["Áreas e lugar", "Circunstâncias", "Pacote e atribuição"] as const;

/** 1.5.1, parte H: importa a ficha remota (formato da calculadora, docs/FICHA_REMOTA.md) e mostra o que mudou. */
export function ImportarFichaRemota({ caso, mudar, aoImportar }: { caso: Caso; mudar: PropsPasso["mudar"]; aoImportar?: () => void }): ReactNode {
  const arquivo = useRef<HTMLInputElement>(null);
  const [lista, setLista] = useState<MudancaFicha[] | null>(null);
  const [erros, setErros] = useState<string[]>([]);
  const ler = async (arq: File): Promise<void> => {
    try {
      const { ficha, erros: e } = lerFichaRemota(await arq.text(), TABELAS);
      const r = aplicarFichaRemota(caso, ficha, TABELAS);
      setErros(e);
      setLista(r.mudancas);
      mudar((c) => void Object.assign(c, JSON.parse(JSON.stringify(r.caso)) as Caso));
      aoImportar?.();
    } catch (erro) {
      setLista(null);
      setErros([erro instanceof Error ? erro.message : "Não foi possível ler a ficha."]);
    }
  };
  return (
    <Grupo titulo="Ficha remota" ajuda="Na faixa 1, os seis dados (área por regime de proteção, data do evento, data do isolamento, fitofisionomia, uso atual e município) podem vir da ficha remota preparada com o Radar Ambiental (NT 026/2026, seção 5.1), transcrita para o formato da calculadora (JSON ou CSV). O arquivo é lido só neste aparelho.">
      <button type="button" className="botao secundario" onClick={() => arquivo.current?.click()}>
        Importar ficha remota (JSON ou CSV)
      </button>
      <input
        ref={arquivo}
        type="file"
        accept="application/json,.json,text/csv,.csv"
        className="so-leitor"
        aria-label="Arquivo da ficha remota"
        tabIndex={-1}
        onChange={(e) => {
          const arq = e.target.files?.[0];
          if (arq) void ler(arq);
          e.target.value = "";
        }}
      />
      <div role="status" aria-live="polite">
        {lista ? (
          lista.length ? (
            <>
              <p className="ajuda">Dados que vieram da ficha. Confira e corrija nos campos abaixo, se preciso; a fonte registrada é a da ficha.</p>
              <table className="tabela-ficha">
                <thead>
                  <tr>
                    <th scope="col">Dado</th>
                    <th scope="col">Antes</th>
                    <th scope="col">Da ficha</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((m) => (
                    <tr key={m.campo}>
                      <th scope="row">{m.rotulo}</th>
                      <td>{m.antes}</td>
                      <td>{m.depois}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <p className="ajuda">A ficha não trouxe dado novo para este caso.</p>
          )
        ) : null}
        {erros.length ? (
          <ul className="mensagens">
            {erros.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </Grupo>
  );
}

function Rito({ caso, extras, mudar }: PropsPasso): ReactNode {
  const r = caso.rito;
  const celular = useCelular();
  const [sub, setSub] = useState(0);
  const ver = (n: number): boolean => !celular || sub === n;
  const rt = extras.rito;
  return (
    <>
      <p className={`nota-lateral faixa-topo${rt.faixa === 1 ? " ok" : ""}`} role="status" aria-live="polite" data-faixa={rt.faixa}>
        <strong>
          Faixa {rt.faixa}
          {rt.definitiva ? "" : " (provisória)"}
        </strong>
        {rt.faixa === 1 ? ": rito simplificado, pacote fechado pelos Quadros A5 e A7." : rt.faixa === 2 ? ": rito tabelado com diagnóstico; o parecer define a técnica e o horizonte." : ": protocolo completo, com modelagem por atributo e perícia quando necessária."}{" "}
        {rt.motivos.length ? `Motivo: ${rt.motivos.join(" ")}` : rt.definitiva ? "" : `Pendências que podem mudar a faixa: ${rt.pendencias.map((x) => x.pergunta).join(" ")}`}
      </p>
      {celular ? (
        <p className="subpasso-indice" aria-live="polite">
          Parte {sub + 1} de {SUBPASSOS_RITO.length}: {SUBPASSOS_RITO[sub]}
        </p>
      ) : null}
      {ver(0) ? (
      <>
      <ImportarFichaRemota caso={caso} mudar={mudar} />
      <GrupoAreas caso={caso} mudar={mudar} />
      <GrupoUsoLugar caso={caso} mudar={mudar} />
      </>
      ) : null}
      {ver(1) ? (
      <GrupoCircunstancias caso={caso} mudar={mudar} />
      ) : null}
      {ver(2) ? (
      <>
      <Grupo titulo={extras.pacote.faixa === 1 ? "Pacote da faixa 1" : "Pacote (faixa 2, se o termo pré-precificar a trajetória)"} ajuda="Na faixa 1 o cálculo é um pacote fechado: fator do Quadro A5, compensação mínima implantada desde logo e saldo garantido até a recuperação pactuada (NT 026/2026, seções 5.1 e 8.2).">
        {extras.pacote.faixa === 2 ? <Marcar campo="pacote.prePrecificar" rotulo="Pré-precificar a trajetória (faixa 2)" valor={caso.pacote.prePrecificar} onChange={(v) => mudar((c) => void (c.pacote.prePrecificar = v))} /> : null}
        <Escolha campo="pacote.recuperacaoPactuada"
          ajuda={AJUDA_DESMATAMENTO.pactuada}
          rotulo="Recuperação pactuada"
          valor={String(caso.pacote.recuperacaoPactuada) as "10" | "15" | "25"}
          onChange={(v) => mudar((c) => void (c.pacote.recuperacaoPactuada = Number(v) as 10 | 15 | 25))}
          opcoes={[
            { valor: "10", rotulo: "10 anos" },
            { valor: "15", rotulo: "15 anos", detalhe: "Padrão (Quadro A5)." },
            { valor: "25", rotulo: "25 anos" },
          ]}
        />
        <Escolha campo="pacote.marcoCobertura"
          rotulo="Resultado do marco de cobertura"
          valor={caso.pacote.marcoCobertura}
          onChange={(v) => mudar((c) => void (c.pacote.marcoCobertura = v))}
          opcoes={[
            { valor: "nao_verificado", rotulo: "Ainda não verificado" },
            { valor: "atingido", rotulo: "Indicador atingido no prazo", detalhe: "O saldo garantido se extingue." },
            { valor: "nao_atingido", rotulo: "Não atingido", detalhe: "Implanta-se a diferença." },
            { valor: "lenta", rotulo: "Trajetória lenta", detalhe: "Implanta-se a diferença até a coluna de 25 anos." },
          ]}
        />
        <Marcar campo="pacote.alegaIncapacidade" rotulo="O responsável alega incapacidade de pagamento (só para a ficha)" valor={caso.pacote.alegaIncapacidade} onChange={(v) => mudar((c) => void (c.pacote.alegaIncapacidade = v))} ajuda="O limite passa a ser o caixa documentado no período do parcelamento, quando menor que o Valor da Terra Nua da área (seção 7.2)." />
        {extras.pacote.faixa === 1 ? <Marcar campo="pacote.climaEmDinheiro" rotulo="Pagar a parcela climática em dinheiro" valor={caso.pacote.climaEmDinheiro} onChange={(v) => mudar((c) => void (c.pacote.climaEmDinheiro = v))} ajuda="Padrão da faixa 1: em espécie, pela conta de carbono medida nos marcos." /> : null}
      </Grupo>
      <div className="rito-atribuicao">
        <BlocoRito rito={extras.rito} />
        <BlocoAtribuicao atribuicao={extras.atribuicao} />
      </div>
      </>
      ) : null}
      {celular ? (
        <div className="subpasso-navegacao">
          {sub > 0 ? (
            <button type="button" className="botao secundario" onClick={() => setSub(sub - 1)}>
              Parte anterior
            </button>
          ) : (
            <span />
          )}
          {sub < SUBPASSOS_RITO.length - 1 ? (
            <button type="button" className="botao" onClick={() => setSub(sub + 1)}>
              Continuar: {SUBPASSOS_RITO[sub + 1]}
            </button>
          ) : null}
        </div>
      ) : null}
      <ListaAvisos avisos={extras.problemas.filter((x) => x.passo === "rito")} />
    </>
  );
}

/** Passos 1 a 8. O passo 9 (resultado) e a página de marcos são montados em App.tsx. */
export const PASSOS: DefinicaoPasso[] = [
  { id: "rito", curto: "Faixa e atribuição", pergunta: "Qual a faixa do caso e quem atua?", explicacao: "Informe as áreas por regime e responda às circunstâncias por clique. A faixa e o motivo aparecem logo abaixo; as perguntas seguintes dependem dela.", Tela: Rito },
  { id: "onde", curto: "Onde e quanto", pergunta: "Onde e quanto?", explicacao: "Meça a área atingida e diga que vegetação havia.", Tela: Onde },
  { id: "quando", curto: "Desde quando", pergunta: "Desde quando?", explicacao: "Fixe a data do evento e a data do acordo ou do ajuizamento.", Tela: Quando },
  { id: "perda", curto: "Quanto se perdeu", pergunta: "Quanto se perdeu?", explicacao: "Diga, de 0% a 100%, quanto dos serviços da vegetação foi perdido, quanto tempo leva para recuperar e o que não volta.", Tela: Perda },
  { id: "recuperar", curto: "Como recuperar", pergunta: "Como recuperar?", explicacao: "Indique a técnica que o diagnóstico recomenda para a própria área e o custo por hectare.", Tela: Recuperar },
  { id: "compensacao", curto: "Restauração adicional", pergunta: "Como compensar esse tempo de perda?", explicacao: "Com área nova, recuperada em lugar equivalente. Se a compensação for paga em dinheiro, paga-se o custo do projeto.", Tela: Compensacao },
  { id: "clima", curto: "Clima e carbono", pergunta: "E o clima?", explicacao: "Informe o preço e o carbono que havia; o dólar vem da data do evento, com correção e juros até a data-base. A forma de cumprir (dinheiro ou conta de carbono) aparece no Resultado, em três cenários.", Tela: Clima },
  { id: "proveito", curto: "Proveito e dano moral", pergunta: "O responsável lucrou? Há dano moral coletivo?", explicacao: "Some o ganho provado e, se for o caso, motive o dano moral coletivo.", Tela: Proveito },
  { id: "conferencia", curto: "Conferência", pergunta: "Algo foi contado duas vezes? O resultado é plausível?", explicacao: "Passe a soma pela matriz de não duplicidade e compare com o valor da terra.", Tela: Conferencia },
];

export const PASSO_MARCOS: DefinicaoPasso = {
  id: "marcos",
  curto: "Acompanhar os marcos",
  pergunta: "Como acompanhar?",
  explicacao: "Fixe marcos de verificação. Neles, registre o carbono medido e reveja, para mais ou para menos, só a parte futura da perda.",
  Tela: Marcos,
};
