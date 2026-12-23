/**
 * Resultado do desmatamento em três camadas (versão 1.5.4, item E): "Para a reunião" em uma tela; a memória de cálculo
 * para os autos; a ficha interna, recolhida e em documento separado. Nada se esconde: cada parte abre em um clique.
 */
import { bloqueioDoDesmatamento, num, faltasDoDesmatamento, textoClimaAApurar, valorOuAApurar, rotuloDaSoma, textoFaltaApurar, AJUDA_RESTAURACAO, AVISO_FICHA, avisoDeMargem, dmcNaMemoria, aplicarPadroesDasNotas, calcularCaso, clonarCaso, FRASE_FICHA_AUTOS, INDICADORES_DESMATAMENTO, maisDmcAArbitrar, precoMinimoDaTabela, quadroSensibilidade, VARIAVEIS_DESMATAMENTO, exportarCaso, gerarClausulas, gerarFicha, gerarMemoria, gerarResumoReuniao, hectares, nomeDoArquivo, problemasDoPasso, reais, resumoSimples, ROTULO_RECOMPOSICAO, ROTULO_RESTAURACAO } from "@caoma/core";
import type { Numero, Problema } from "@caoma/core";
import { TABELAS } from "@caoma/params";
import { tabelasDeHoje } from "./tabelas";
import { useCallback, useMemo, type ReactNode } from "react";
import { hojeISO, lerOrgao } from "./armazenamento";
import { BlocoAtribuicao, BlocoCenarios, BlocoDmcNaAcao, BlocoRito, Documentos, ListaAvisos, ListaParcelas, QuadroSensibilidadeBloco, TEXTO_A_APURAR } from "./comum-ui";
import { FiguraDaPerda } from "./figura";
import { CampoTexto } from "./campos";
import { LinhaNumero, ListaProblemas, NOME_PASSO, Razao } from "./numeros";
import type { PropsPasso } from "./passos";
import { ParaReuniao } from "./reuniao-ui";

export function Resultado(props: PropsPasso): ReactNode {
  const { caso, calculo, extras, casoId, mudar } = props;
  const meta = useMemo(() => ({ dataEmissao: hojeISO(), versaoAplicativo: __VERSAO_APLICATIVO__, orgao: lerOrgao() }), []);
  const quadro = useCallback(
    (v: number) =>
      quadroSensibilidade(caso.modo === "triagem" ? aplicarPadroesDasNotas(caso, tabelasDeHoje()) : caso, (c) => calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(TABELAS) }), clonarCaso, VARIAVEIS_DESMATAMENTO, INDICADORES_DESMATAMENTO, v),
    [caso],
  );
  const bloqueio = useMemo(() => bloqueioDoDesmatamento(calculo, extras), [calculo, extras]);
  const faltam = faltasDoDesmatamento(extras);
  const itens = useMemo(
    () => [
      { id: "memoria", rotulo: "Memória de cálculo", sufixo: "memoria-de-calculo", doc: gerarMemoria(caso, calculo, meta), formatos: ["pdf", "docx"] as ("pdf" | "docx")[] },
      { id: "resumo", rotulo: "Resumo para a reunião", sufixo: "resumo-para-a-reuniao", doc: gerarResumoReuniao(caso, calculo, meta), bloqueio, formatos: ["pdf"] as ("pdf" | "docx")[] },
      { id: "ficha", rotulo: "Ficha interna", sufixo: "ficha-interna", doc: gerarFicha(caso, calculo, meta, { sensibilidade: true }), formatos: ["pdf"] as ("pdf" | "docx")[] },
      { id: "clausulas", rotulo: "Cláusulas", sufixo: "clausulas", doc: gerarClausulas(caso, calculo, meta), bloqueio, formatos: ["pdf", "docx"] as ("pdf" | "docx")[] },
    ],
    [caso, calculo, meta, bloqueio],
  );
  // 1.5.17: a tela usa a mesma decisão das peças, que inclui a recusa da redução ou do afastamento do dano moral coletivo.
  const incompleto = bloqueio !== null;
  const cen = incompleto ? null : calculo.cenarios;
  const pendencias = [...calculo.problemas, ...(extras.problemas as Problema[])].filter((p, i, l) => p.nivel === "erro" && l.findIndex((y) => y.codigo === p.codigo && y.mensagem === p.mensagem) === i);
  const resumo = useMemo(() => resumoSimples(caso, calculo), [caso, calculo]);
  const hf = extras.hectaresFazer;
  const pk = extras.pacote;
  const d = pk.dmc.contas;
  const comDmc = (id: string) => pk.cenariosComDmc.find((x) => x.id === id);
  const razoes: Numero[] = [pk.r1, pk.r2, pk.r1ClimaDinheiro, pk.r2ClimaDinheiro].filter((x): x is Numero => x !== null);

  return (
    <>
      {incompleto ? (
        <section className="bloqueio" role="alert">
          <h2>{pendencias.length === 1 ? "Falta 1 resposta para fechar a conta" : `Faltam ${pendencias.length} respostas para fechar a conta`}</h2>
          <p>Cada item da lista abaixo leva ao passo em que a resposta é dada. Até a correção, os valores calculados saem como “a apurar”, e os documentos trazem a lista do que falta.</p>
        </section>
      ) : null}
      <ListaProblemas problemas={pendencias} titulo="O que falta preencher" casoId={casoId} />

      <ParaReuniao {...props} />

      <details className="recolhivel" id="memoria-na-tela">
        <summary>
          <h2 className="titulo-secao" id="titulo-autos">Memória de cálculo, para os autos</h2>
        </summary>
        {!bloqueio && resumo.length > 0 ? (
          <section className="resumo" aria-labelledby="titulo-resumo">
            <h2 id="titulo-resumo">Em poucas palavras</h2>
            <dl>
              {resumo.map((i) => (
                <div key={i.id} data-resumo={i.id}>
                  <dt>{i.titulo}</dt>
                  <dd>{i.texto}</dd>
                </div>
              ))}
            </dl>
            <p className="ajuda">Resumo para leitura rápida. Valem os números e as fontes da memória de cálculo.</p>
          </section>
        ) : null}
        {cen ? <FiguraDaPerda caso={caso} calculo={calculo} /> : null}

        {incompleto ? <p className="cenarios-explica parcial" data-aviso="incompleto">{TEXTO_A_APURAR}</p> : null}
        {cen ? (
          <BlocoCenarios
            titulo="Três formas de cumprir a parcela do clima"
            explica={`A recomposição no local, a restauração adicional e o proveito são iguais nos três. Muda só o quanto da parcela do clima é cumprido em espécie, pela conta de carbono medida nos marcos, e o quanto é pago em dinheiro. ${d.nome}: ${d.valor ? reais(d.valor.valor) : "falta arbitrar"}.`}
            aviso={cen.aviso}
            colunas={cen.lista.map((c) => ({
              id: c.id,
              titulo: c.titulo,
              descricao: c.descricao,
              linhas: [
                { rotulo: "Serviço executado pelo responsável (custo estimado)", numero: cen.fazer },
                c.pendente
                  ? { rotulo: "Clima, a pagar em dinheiro", numero: null, vazio: `a apurar, com ${reais(calculo.clima?.valorIntegral.valor ?? 0)} pela emissão integral` }
                  : { rotulo: c.id === "clima_dinheiro" ? "Clima, a pagar em dinheiro" : "Clima previsto a pagar em dinheiro", numero: c.saldoClimaReais, menor: `${Math.round(c.saldoClimaTCO2.valor).toLocaleString("pt-BR")} ${c.saldoClimaTCO2.unidade === "tCO2e" ? "tCO₂e" : "tCO₂"}` },
                ...(c.pendenteMedicao ? [{ rotulo: "Pendente até a medição nos marcos", numero: c.pendenteMedicao, menor: `${c.pendenteMedicao.conta.split(" × ")[0]} tCO₂ ainda não creditados` }] : []),
                { rotulo: "A pagar em dinheiro, antes do dano moral coletivo", numero: c.pendente ? null : c.pecunia, campo: "pecunia", vazio: "a apurar" },
                { rotulo: "Subtotal antes do dano moral coletivo", numero: c.pendente ? null : c.esforcoTotal, campo: "esforco", vazio: "a apurar" },
                { rotulo: `Desembolso em dinheiro ${d.com}`, numero: comDmc(c.id)?.desembolso ?? null, classe: "total" as const, campo: "desembolso-dmc", vazio: c.pendente ? "a apurar" : maisDmcAArbitrar(c.pecunia.valor) },
                { rotulo: `${rotuloDaSoma(faltam)} ${d.com}`, numero: comDmc(c.id)?.esforco ?? null, classe: "soma" as const, campo: "esforco-dmc", vazio: c.pendente ? "a apurar" : maisDmcAArbitrar(c.esforcoTotal.valor) },
                { rotulo: "Subtotal por hectare, antes do dano moral coletivo", numero: c.pendente ? null : c.esforcoPorHa, vazio: "a apurar" },
              ],
              notas: c.notas,
              origem: c.pendente
                ? []
                : [
                    { numero: c.pecunia, nome: "a pecúnia" },
                    { numero: c.esforcoTotal, nome: "o subtotal" },
                  ],
            }))}
          />
        ) : null}
        {cen ? <p className="cenarios-explica fora">Os valores ainda não incluem o custo de monitorar nem a garantia, que são definidos no termo.</p> : null}

        {bloqueio ? null : (
          <>
        <section className="duas-moedas" aria-labelledby="titulo-moedas">
          <h2 id="titulo-moedas">Duas moedas: hectares de obrigação de fazer e reais de desembolso</h2>
          <div className="moedas">
            <div className="moeda" data-moeda="hectares">
              <h3>Hectares a recuperar e restaurar</h3>
              <dl>
                <div className="par">
                  <dt>{ROTULO_RECOMPOSICAO}</dt>
                  <dd>{hf.recomposicao === null ? "não informado" : hectares(hf.recomposicao)}</dd>
                </div>
                <div className="par">
                  <dt>
                    {ROTULO_RESTAURACAO}
                  </dt>
                  <dd>{hf.restauracao === null ? "não calculado" : caso.compensacao.forma === "dinheiro" ? "convertida em dinheiro" : hectares(hf.restauracao)}</dd>
                </div>
                <div className="par total">
                  <dt>Total de hectares em obrigação de fazer</dt>
                  <dd data-campo="hectares">{hf.total === null ? "não calculado" : hectares(hf.total)}</dd>
                </div>
              </dl>
              <p className="ajuda">{AJUDA_RESTAURACAO}</p>
            </div>
            <div className="moeda" data-moeda="reais">
              <h3>Reais de desembolso, {d.com}</h3>
              <dl>
                <div className="par total">
                  <dt>{pk.clima.aApurar ? "Desembolso, clima a apurar" : pk.clima.emEspecie ? "Desembolso, clima em espécie" : "Desembolso, clima em dinheiro"}</dt>
                  <dd data-campo="desembolso">{pk.desembolso ? valorOuAApurar(pk.desembolso.valor, faltam) : "não calculado"}</dd>
                </div>
                {pk.desembolsoClimaDinheiro && pk.clima.emEspecie ? (
                  <div className="par">
                    <dt>Desembolso, clima em dinheiro</dt>
                    <dd>{reais(pk.desembolsoClimaDinheiro.valor)}</dd>
                  </div>
                ) : null}
                <div className="par soma">
                  <dt>{rotuloDaSoma(faltam)} (executar + pagar)</dt>
                  <dd data-campo="esforco-pacote">{pk.esforco ? reais(pk.esforco.valor) : "não calculado"}</dd>
                </div>
                <div className="par">
                  <dt>Subtotal antes do dano moral coletivo</dt>
                  <dd data-campo="desembolso-antes">{valorOuAApurar(pk.antesDmc.desembolso.valor, faltam)} de desembolso{pk.antesDmc.esforco ? `, ${reais(pk.antesDmc.esforco.valor)} de esforço` : ""}</dd>
                </div>
              </dl>
              {faltam.length ? <p className="ajuda">{textoFaltaApurar(faltam)}</p> : null}
            </div>
          </div>
        </section>

        <section className="pacote" aria-labelledby="titulo-pacote">
          <h2 id="titulo-pacote">{pk.tabelado ? "Pacote da faixa 1" : `Faixa ${pk.faixa}: negociação`}</h2>
          <p className="ajuda">{pk.convencao}</p>
          <Razao titulo="Compensação e saldo">
            <LinhaNumero numero={pk.fator} />
            <LinhaNumero numero={pk.compensacaoHa} forte />
            <LinhaNumero numero={pk.compensacaoReais} />
            {pk.saldoGarantido ? (
              <>
                <LinhaNumero numero={pk.saldoGarantido.minimoHa} />
                <LinhaNumero numero={pk.saldoGarantido.saldoHa} forte />
                <LinhaNumero numero={pk.saldoGarantido.saldoReais} />
                <p className="ajuda">{pk.saldoGarantido.leitura}</p>
              </>
            ) : null}
          </Razao>
          <Razao titulo="Clima e dois desembolsos">
            <LinhaNumero numero={pk.clima.debito} />
            <LinhaNumero numero={pk.clima.creditaveis} />
            {pk.clima.aApurar ? <p className="ajuda">{textoClimaAApurar(pk.clima.aApurar.valor)}</p> : null}
            {pk.clima.pendente ? <p className="ajuda">{pk.clima.pendente.rotulo}.</p> : null}
            {pk.doisDesembolsos ? (
              <>
                <LinhaNumero numero={pk.doisDesembolsos.dinheiro} />
                <LinhaNumero numero={pk.doisDesembolsos.especie} forte />
              </>
            ) : null}
            <p className="ajuda" data-campo="dmc-memoria">
              Dano moral coletivo na memória: {dmcNaMemoria(caso.danoMoral, d.origem === "afastado" ? d.fundamentoAfastamento : undefined)}.
            </p>
          </Razao>
        </section>

        <ListaParcelas parcelas={extras.parcelas} />
          </>
        )}

        {cen ? (
          <>
            <h2 className="titulo-secao">As contas por trás</h2>
            <Razao titulo="Obrigações de fazer">
              {cen.fazerParcelas.map((n) => (
                <LinhaNumero key={n.id} numero={n} />
              ))}
              {cen.abatidos.filter((x) => x.onde === "fazer").map((x) => (
                <LinhaNumero key={x.parcela} numero={x.numero} />
              ))}
              <LinhaNumero numero={cen.fazer} forte />
              <p className="ajuda">O custo das obrigações de fazer mostra o esforço do responsável. Ele fica fora do pagamento em dinheiro e da pecúnia.</p>
            </Razao>
            {cen.pecuniaComum.length > 0 ? (
              <Razao titulo="Pecúnia comum aos três cenários">
                {cen.pecuniaComum.map((n) => (
                  <LinhaNumero key={n.id} numero={n} />
                ))}
                {cen.abatidos.filter((x) => x.onde === "dinheiro").map((x) => (
                  <LinhaNumero key={x.parcela} numero={x.numero} />
                ))}
              </Razao>
            ) : null}
          </>
        ) : null}

        <div className="rito-atribuicao">
          <BlocoRito rito={extras.rito} />
          <BlocoAtribuicao atribuicao={extras.atribuicao} />
        </div>

        <ListaProblemas problemas={problemasDoPasso(calculo, "resultado")} titulo="Avisos do resultado" />
        <ListaAvisos avisos={extras.problemas.filter((x) => x.passo === "resultado" && !avisoDeMargem(x.codigo))} titulo="Avisos do resultado" />
      </details>

      <details className="recolhivel so-promotor" id="ficha-interna">
        <summary>
          <h2 className="titulo-secao" id="titulo-ficha">Ficha interna, só para o promotor</h2>
        </summary>
        <p className="aviso-confidencial" role="note">
          {AVISO_FICHA}
        </p>
        {bloqueio ? <p className="cenarios-explica parcial" data-aviso="incompleto">{TEXTO_A_APURAR}</p> : (
          <>
        <Razao titulo="Dano moral coletivo: referência de arbitramento (seção 5.9)">
          <LinhaNumero numero={pk.dmc.origem === "referencia" ? pk.dmc.valor : null} />
          {pk.dmc.origem !== "referencia" ? <p className="ajuda">{caso.danoMoral.valorArbitrado !== null ? `Valor arbitrado: ${reais(caso.danoMoral.valorArbitrado)}.` : d.origem === "afastado" ? "Afastado com decisão motivada." : "Referência não calculada: falta o Valor da Terra Nua ou as classes de área."}</p> : null}
          {pk.dmc.provisorios.map((x) => (
            <p className="ajuda" key={x.rotulo}>
              {x.rotulo}: {reais(x.diferenca)}.
            </p>
          ))}
        </Razao>
        <BlocoDmcNaAcao dmc={d} juros={caso.atualizacao?.jurosDmcAcao ?? null} evento={caso.marcos.t0} secao="NT 026/2026, seção 5.9" />
        <Razao titulo="Limite de viabilidade, R1 e R2 (seção 7.2)">
          <LinhaNumero numero={pk.valorTerraArea} />
          {pk.limite && pk.limite !== pk.valorTerraArea ? <LinhaNumero numero={pk.limite} /> : pk.limite ? <p className="ajuda">O limite de viabilidade é o próprio Valor da Terra Nua da área.</p> : null}
          {razoes.map((n, i) => (
            <LinhaNumero key={n.id} numero={n} forte={i === 0} />
          ))}
          <p className="ajuda">{pk.excedente ? `Excedente convertido em hectares: ${pk.excedente.conta}.` : "Sem excedente."} O valor da terra serve de referência para avaliar o desembolso em dinheiro e não limita a reparação.</p>
        </Razao>
        {pk.quadroA12.length ? (
          <div className="rolagem" tabIndex={0} role="group" aria-label="Quadro A12 do caso">
            <table className="numeros-tabela">
              <caption>Quadro A12 do caso: compensação por tempo até o isolamento e recuperação pactuada</caption>
              <thead>
                <tr>
                  <th scope="col">Tempo até o isolamento</th>
                  <th scope="col">10 anos</th>
                  <th scope="col">15 anos</th>
                  <th scope="col">25 anos</th>
                </tr>
              </thead>
              <tbody>
                {[1, 3, 5, 10].map((l) => (
                  <tr key={l} aria-current={pk.linha === l ? "true" : undefined}>
                    <th scope="row">{l === 1 ? "1 ano" : `${l} anos`}</th>
                    {pk.quadroA12
                      .filter((x) => x.linha === l)
                      .map((x) => (
                        <td key={x.coluna} className={pk.linha === l && pk.coluna === x.coluna ? "celula-atual" : undefined}>
                          {hectares(x.hectares)}
                          {x.reais !== null ? <span className="menor">{reais(x.reais)}</span> : null}
                          {pk.levado && pk.compensacaoHa && pk.linha === l && pk.coluna === x.coluna ? <span className="menor">no caso, levado ao acordo: {hectares(pk.compensacaoHa.valor)}</span> : null}
                        </td>
                      ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {pk.quadroA12.length && pk.levado ? (
          <p className="ajuda" data-campo="quadro-a12-levado">
            O quadro mostra os fatores com o acordo na data do isolamento. {pk.levado.frase} A compensação do caso multiplica o fator por {num(pk.levado.multiplicador, 4)}.
          </p>
        ) : null}
        {pk.comparacaoAcp ? (
          <Razao titulo="Acordo e ação civil pública, em horizonte comum">
            <LinhaNumero numero={pk.comparacaoAcp.diferencaHaAno} />
            <LinhaNumero numero={pk.comparacaoAcp.diferencaReais} />
          </Razao>
        ) : null}
        <details className="situacoes-particulares">
          <summary>Comparar com outras referências (Quadros A8 e A9)</summary>
          <div className="rolagem" tabIndex={0} role="group" aria-label="Outras referências">
            <table className="numeros-tabela">
              <caption>Leitura ao lado de outras referências: base e composição diferentes, nada se soma</caption>
              <thead>
                <tr>
                  <th scope="col">Ferramenta ou método</th>
                  <th scope="col">Valor por hectare</th>
                  <th scope="col">Quadro</th>
                </tr>
              </thead>
              <tbody>
                <tr className="destaque">
                  <th scope="row">Este caso: {rotuloDaSoma(faltam).toLocaleLowerCase("pt-BR")} por hectare, {d.com}</th>
                  <td>{pk.esforco && caso.area.hectares ? `${reais(pk.esforco.valor / caso.area.hectares)}/ha` : "não calculado"}</td>
                  <td>seção 9.1</td>
                </tr>
                {pk.outrasReferencias.map((x) => (
                  <tr key={x.ferramenta}>
                    <th scope="row">{x.ferramenta}</th>
                    <td>{x.porHa}</td>
                    <td>{x.quadro}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
        {cen?.maisOneroso ? (
          <Razao titulo="Configuração mais onerosa (só para comparar)">
            <LinhaNumero numero={cen.maisOneroso} />
          </Razao>
        ) : null}
        <ListaAvisos avisos={extras.problemas.filter((x) => avisoDeMargem(x.codigo))} titulo="Avisos da ficha" />
        <QuadroSensibilidadeBloco calcularQuadro={quadro} />
          </>
        )}
        <CampoTexto
          campo="pacote.alternativaEscolhida"
          rotulo="Alternativa escolhida e motivação"
          valor={caso.pacote.alternativaEscolhida ?? ""}
          linhas={4}
          onChange={(v) => mudar((c) => void (c.pacote.alternativaEscolhida = v))}
          exemplo="Qual forma de cumprir foi escolhida e por quê. Vai só para a ficha interna."
        />
        <p className="ajuda">{FRASE_FICHA_AUTOS}</p>
      </details>
      <Documentos itens={itens} nomeArquivo={(s, e) => nomeDoArquivo(caso, s, e)} textoDoCaso={() => exportarCaso(caso)} casoId={casoId} nomes={NOME_PASSO} />
    </>
  );
}
