/** Passo 9: três cenários lado a lado, separando obrigações de fazer, pecúnia e esforço total; documentos de saída. */
import { useCelular } from "./celular";
import { AJUDA_RESTAURACAO, AVISO_FICHA, avisoDeMargem, dmcNaMemoria, aplicarPadroesDasNotas, calcularCaso, clonarCaso, INDICADORES_DESMATAMENTO, precoMinimoDaTabela, quadroSensibilidade, VARIAVEIS_DESMATAMENTO, exportarCaso, gerarClausulas, gerarFicha, gerarMemoria, hectares, nomeDoArquivo, problemasDoPasso, reais, resumoSimples, ROTULO_RECOMPOSICAO, ROTULO_RESTAURACAO, temErro } from "@caoma/core";
import type { Problema } from "@caoma/core";
import { TABELAS } from "@caoma/params";
import { tabelasDeHoje } from "./tabelas";
import { useCallback, useMemo, type ReactNode } from "react";
import { hojeISO, lerOrgao } from "./armazenamento";
import { BlocoAtribuicao, BlocoCenarios, BlocoRito, Documentos, ListaAvisos, ListaParcelas, QuadroSensibilidadeBloco } from "./comum-ui";
import { FiguraDaPerda } from "./figura";
import { LinhaNumero, ListaProblemas, Razao } from "./numeros";
import type { PropsPasso } from "./passos";

export function Resultado({ caso, calculo, extras, casoId }: PropsPasso): ReactNode {
  const meta = useMemo(() => ({ dataEmissao: hojeISO(), versaoAplicativo: __VERSAO_APLICATIVO__, orgao: lerOrgao() }), []);
  const quadro = useCallback(
    (v: number) =>
      quadroSensibilidade(caso.modo === "triagem" ? aplicarPadroesDasNotas(caso, tabelasDeHoje()) : caso, (c) => calcularCaso(c, { precoMinimoUSD: precoMinimoDaTabela(TABELAS) }), clonarCaso, VARIAVEIS_DESMATAMENTO, INDICADORES_DESMATAMENTO, v),
    [caso],
  );
  const itens = useMemo(
    () => [
      { id: "memoria", rotulo: "Memória de cálculo", sufixo: "memoria-de-calculo", doc: gerarMemoria(caso, calculo, meta) },
      { id: "ficha", rotulo: "Ficha de negociação", sufixo: "ficha-de-negociacao", doc: gerarFicha(caso, calculo, meta, { sensibilidade: true }) },
      { id: "clausulas", rotulo: "Cláusulas", sufixo: "clausulas", doc: gerarClausulas(caso, calculo, meta) },
    ],
    [caso, calculo, meta],
  );
  const incompleto = calculo.problemas.some((x) => x.nivel === "erro");
  const cen = incompleto ? null : calculo.cenarios;
  const pendencias: Problema[] = calculo.problemas.filter((p) => p.nivel === "erro");
  const resumo = useMemo(() => resumoSimples(caso, calculo), [caso, calculo]);
  const hf = extras.hectaresFazer;
  const pk = extras.pacote;
  const celular = useCelular();

  return (
    <>
      {temErro(calculo) ? (
        <section className="bloqueio" role="alert">
          <h2>{pendencias.length === 1 ? "Falta 1 resposta para fechar a conta" : `Faltam ${pendencias.length} respostas para fechar a conta`}</h2>
          <p>Cada item da lista abaixo leva ao passo em que a resposta é dada. Enquanto houver pendência, os totais podem estar ausentes ou parciais, e os documentos saem com a lista do que falta.</p>
        </section>
      ) : null}
      <ListaProblemas problemas={pendencias} titulo="O que falta preencher" casoId={casoId} />

      {resumo.length > 0 ? (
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
      {pk.desembolso ? (
        <section className="totais" aria-labelledby="titulo-totais">
          <h2 id="titulo-totais">Totais</h2>
          <dl>
            <div className="par total">
              <dt>Desembolso em dinheiro, sem o dano moral coletivo</dt>
              <dd data-campo="desembolso-sem">{reais(pk.semDmc.desembolso.valor)}</dd>
            </div>
            <div className="par">
              <dt>{caso.danoMoral.valorArbitrado !== null ? "Desembolso com o dano moral coletivo arbitrado" : "Desembolso com o dano moral coletivo (referência da ficha)"}</dt>
              <dd data-campo="desembolso-com">{reais(pk.desembolso.valor)}</dd>
            </div>
            {pk.esforco && pk.semDmc.esforco ? (
              <>
                <div className="par total">
                  <dt>Esforço total (executar + pagar), sem o dano moral coletivo</dt>
                  <dd data-campo="esforco-sem">{reais(pk.semDmc.esforco.valor)}</dd>
                </div>
                <div className="par">
                  <dt>{caso.danoMoral.valorArbitrado !== null ? "Esforço total com o dano moral coletivo arbitrado" : "Esforço total com o dano moral coletivo (referência da ficha)"}</dt>
                  <dd data-campo="esforco-com">{reais(pk.esforco.valor)}</dd>
                </div>
              </>
            ) : null}
          </dl>
          <p className="ajuda">A memória traz só os totais sem o dano moral coletivo, e o valor arbitrado, se houver. A referência de arbitramento fica na ficha.</p>
        </section>
      ) : null}

      <details className="recolhivel" open={!celular}>
      <summary>
        <h2 className="titulo-secao" id="titulo-autos">Para os autos (memória de cálculo)</h2>
      </summary>
      {cen ? <FiguraDaPerda caso={caso} calculo={calculo} /> : null}

      {incompleto ? <p className="cenarios-explica parcial" data-aviso="incompleto">Cálculo incompleto: as formas de cumprir aparecem quando as pendências indicadas nesta tela forem resolvidas.</p> : null}
      {cen ? (
        <BlocoCenarios
          titulo="Três formas de cumprir a parcela do clima"
          explica="A recomposição no local, a restauração adicional e o proveito são iguais nos três. Muda só o quanto da parcela do clima é cumprido em espécie, pela conta de carbono medida nos marcos, e o quanto é pago em dinheiro."
          aviso={cen.aviso}
          colunas={cen.lista.map((c) => ({
            id: c.id,
            titulo: c.titulo,
            descricao: c.descricao,
            linhas: [
              { rotulo: "Serviço executado pelo responsável (custo estimado)", numero: cen.fazer },
              { rotulo: "Clima, a pagar em dinheiro", numero: c.saldoClimaReais, menor: `${Math.round(c.saldoClimaTCO2.valor).toLocaleString("pt-BR")} ${c.saldoClimaTCO2.unidade === "tCO2e" ? "tCO₂e" : "tCO₂"}` },
              { rotulo: "A pagar em dinheiro (pecúnia)", numero: c.pecunia, classe: "total" as const, campo: "pecunia" },
              { rotulo: "Esforço total (executar + pagar)", numero: c.esforcoTotal, classe: "soma" as const, campo: "esforco" },
              { rotulo: "Esforço por hectare atingido", numero: c.esforcoPorHa },
            ],
            notas: c.notas,
            origem: [
              { numero: c.pecunia, nome: "a pecúnia" },
              { numero: c.esforcoTotal, nome: "o esforço total" },
            ],
          }))}
        />
      ) : null}
      {cen ? <p className="cenarios-explica fora">Os valores ainda não incluem o custo de monitorar nem a garantia, que são definidos no termo.</p> : null}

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
                  {ROTULO_RESTAURACAO} <span className="dica" title={AJUDA_RESTAURACAO}>?</span>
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
            <h3>Reais de desembolso, sem o dano moral coletivo</h3>
            <dl>
              <div className="par total">
                <dt>{pk.clima.emEspecie ? "Desembolso (clima em espécie)" : "Desembolso (clima em dinheiro)"}</dt>
                <dd data-campo="desembolso">{pk.desembolso ? reais(pk.semDmc.desembolso.valor) : "não calculado"}</dd>
              </div>
              {pk.desembolsoClimaDinheiro && pk.clima.emEspecie ? (
                <div className="par">
                  <dt>Com o clima em dinheiro</dt>
                  <dd>{pk.semDmc.desembolsoClimaDinheiro ? reais(pk.semDmc.desembolsoClimaDinheiro.valor) : "não calculado"}</dd>
                </div>
              ) : null}
              <div className="par soma">
                <dt>Esforço total (executar + pagar)</dt>
                <dd data-campo="esforco-pacote">{pk.semDmc.esforco ? reais(pk.semDmc.esforco.valor) : "não calculado"}</dd>
              </div>
            </dl>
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
        <Razao titulo="Clima e dois desembolsos, sem o dano moral coletivo">
          <LinhaNumero numero={pk.clima.debito} />
          <LinhaNumero numero={pk.clima.creditaveis} />
          {pk.clima.pendente ? <p className="ajuda" data-campo="clima-pendente">{pk.clima.pendente.rotulo}.</p> : null}
          {pk.semDmc.doisDesembolsos ? (
            <>
              <LinhaNumero numero={pk.semDmc.doisDesembolsos.dinheiro} />
              <LinhaNumero numero={pk.semDmc.doisDesembolsos.especie} forte />
            </>
          ) : null}
          <p className="ajuda" data-campo="dmc-memoria">Dano moral coletivo: {dmcNaMemoria(caso.danoMoral)}.</p>
        </Razao>
      </section>

      <ListaParcelas parcelas={extras.parcelas} />

      {cen ? (
        <>
          <h2 className="titulo-secao">As contas por trás</h2>
          <Razao titulo="Obrigações de fazer">
            {cen.fazerParcelas.map((n) => (
              <LinhaNumero key={n.id} numero={n} />
            ))}
            <LinhaNumero numero={cen.fazer} forte />
            <p className="ajuda">O custo das obrigações de fazer mostra o esforço do responsável. Ele fica fora do pagamento em dinheiro e da pecúnia.</p>
          </Razao>
          {cen.pecuniaComum.length > 0 ? (
            <Razao titulo="Pecúnia comum aos três cenários">
              {cen.pecuniaComum.map((n) => (
                <LinhaNumero key={n.id} numero={n} />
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

      <details className="recolhivel so-promotor" open={!celular}>
        <summary>
          <h2 className="titulo-secao" id="titulo-ficha">Só para o promotor (ficha de negociação)</h2>
        </summary>
        <p className="aviso-confidencial" role="note">{AVISO_FICHA}</p>
        <Razao titulo="Dano moral coletivo: referência de arbitramento (seção 5.9)">
          <LinhaNumero numero={pk.dmc.origem === "referencia" ? pk.dmc.valor : null} />
          {pk.dmc.origem !== "referencia" ? <p className="ajuda">{caso.danoMoral.valorArbitrado !== null ? `Valor arbitrado: ${reais(caso.danoMoral.valorArbitrado)}.` : "Referência não calculada: falta o Valor da Terra Nua ou as classes de área."}</p> : null}
          {pk.dmc.provisorios.map((x) => (
            <p className="ajuda" key={x.rotulo}>
              {x.rotulo}: {reais(x.diferenca)}.
            </p>
          ))}
        </Razao>
        <Razao titulo="Limite de viabilidade, R1 e R2 (seção 7.2)">
          <LinhaNumero numero={pk.valorTerraArea} />
          <LinhaNumero numero={pk.limite} />
          <LinhaNumero numero={pk.r1} forte />
          <LinhaNumero numero={pk.r1ClimaDinheiro} />
          <p className="ajuda">
            {pk.esforco && pk.valorTerraArea ? `R2 (esforço total com o dano moral coletivo ÷ VTN da área, informativo): ${(pk.esforco.valor / pk.valorTerraArea.valor).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}. ` : ""}
            {pk.excedente ? `Excedente convertido em hectares: ${pk.excedente.conta}.` : "Sem excedente."}
          </p>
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
                        </td>
                      ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
                  <th scope="row">Este caso: esforço total por hectare</th>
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
      </details>
      <Documentos itens={itens} nomeArquivo={(s, e) => nomeDoArquivo(caso, s, e)} textoDoCaso={() => exportarCaso(caso)} />
    </>
  );
}
