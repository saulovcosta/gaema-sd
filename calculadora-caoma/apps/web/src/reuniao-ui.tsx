/** "Para a reunião" (versão 1.5.4, item E.1): o que fazer, quanto pagar e quando, o que fica garantido, e sem acordo. */
import { bloqueioDasPecas, climaFaltaApurar, dadosReuniao, rotuloDaSoma, textoCampo, textoCustoExecucao, textoClimaAApurar, textoFaltaApurar, dataBR, hectares, NOME_PERIODICIDADE, PENDENCIA_ARBITRAR, reais, reaisCentavos, type BloqueioDasPecas, type DadosReuniao, type Periodicidade } from "@caoma/core";
import type { ReactNode } from "react";
import { PecaBloqueada } from "./comum-ui";
import { NOME_PASSO } from "./numeros";
import { CampoData, CampoNumero, Selecao } from "./campos";
import type { PropsPasso } from "./passos";

export function ParaReuniao({ caso, calculo, extras, mudar, casoId }: PropsPasso): ReactNode {
  const r = dadosReuniao(caso, calculo, extras, false);
  const pc = caso.pacote.parcelamento;
  return (
    <ParaReuniaoVista
      r={r}
      bloqueio={bloqueioDasPecas(calculo.problemas, extras.problemas)}
      casoId={casoId}
      nomes={NOME_PASSO}
      marcosAjuda='A fixar no termo. Informe as datas em “Acompanhar os marcos”.'
      calendario={
          <details className="parcelamento" open={pc.parcelas !== null}>
                <summary>Calendário de pagamento</summary>
                <div className="linha-campos">
                  <CampoNumero campo="pacote.parcelamento.parcelas" rotulo="Número de parcelas" valor={pc.parcelas} onChange={(v) => mudar((c) => void (c.pacote.parcelamento.parcelas = v === null ? null : Math.max(1, Math.round(v))))} />
                  <CampoData campo="pacote.parcelamento.primeiroVencimento" rotulo="Primeiro vencimento" valor={pc.primeiroVencimento} onChange={(v) => mudar((c) => void (c.pacote.parcelamento.primeiroVencimento = v))} />
                  <Selecao
                    campo="pacote.parcelamento.periodicidade"
                    rotulo="Periodicidade"
                    valor={pc.periodicidade}
                    opcoes={(Object.keys(NOME_PERIODICIDADE) as Periodicidade[]).map((k) => ({ valor: k, rotulo: NOME_PERIODICIDADE[k] }))}
                    onChange={(v) => mudar((c) => void (c.pacote.parcelamento.periodicidade = v as Periodicidade))}
                  />
                </div>
                {r.pagar.calendario ? (
                  <div className="rolagem" tabIndex={0} role="group" aria-label="Calendário de pagamento">
                    <table className="numeros-tabela" data-campo="calendario">
                      <caption>Parcelas iguais, {r.pagar.periodicidade}{r.pagar.antesDmc ? `, ${r.pagar.com}` : ""}. A mora só corre sobre parcela vencida e não paga.</caption>
                      <thead>
                        <tr>
                          <th scope="col">Parcela</th>
                          <th scope="col">Vencimento</th>
                          <th scope="col">Valor</th>
                        </tr>
                      </thead>
                      <tbody>
                        {r.pagar.calendario.map((x) => (
                          <tr key={x.numero}>
                            <td>{x.numero}</td>
                            <td>{dataBR(x.vencimento)}</td>
                            <td>{reaisCentavos(x.valor)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="ajuda">Informe o número de parcelas e o primeiro vencimento para ver as datas e os valores. As parcelas iguais são convenção da calculadora.</p>
                )}
              </details>
          }
    />
  );
}

/** Técnica no meio da frase: a inicial vai em minúscula, salvo sigla. */
const emMinuscula = (t: string): string => (/^\p{Lu}\p{Ll}/u.test(t) ? t.charAt(0).toLocaleLowerCase("pt-BR") + t.slice(1) : t);

/** "R$" e o número na mesma linha. */
const juntos = (t: string): string => t.replace(/R\$ /g, "R$\u00a0");
const reaisJuntos = (v: number): string => juntos(reais(v));

/** Total em dinheiro: "a apurar" quando só há parcela pendente, e a ressalva do clima quando ele falta. */
function textoTotal(n: { valor: number } | null, faltam: string[]): string {
  if (!n) return "não calculado";
  if (Math.abs(n.valor) < 0.005 && faltam.length) return "a apurar";
  return climaFaltaApurar(faltam) ? `${reaisJuntos(n.valor)}, sem o clima` : reaisJuntos(n.valor);
}

/** Vista da reunião, comum aos três módulos (versão 1.5.7). */
export function ParaReuniaoVista({ r, calendario, marcosAjuda, bloqueio, casoId, nomes }: { r: DadosReuniao; bloqueio?: BloqueioDasPecas | null; casoId?: string | undefined; nomes?: Record<string, string>; calendario?: ReactNode; marcosAjuda?: string }): ReactNode {
  const ref = r.dmc.origem === "referencia";
  const faltam = r.faltaApurar ?? [];
  const antes = r.pagar.antesDmc ?? null;
  if (bloqueio)
    return (
      <section className="reuniao" aria-labelledby="titulo-reuniao">
        <h2 id="titulo-reuniao">Para a reunião</h2>
        <PecaBloqueada bloqueio={bloqueio} casoId={casoId} nomes={nomes} />
      </section>
    );
  return (
    <section className="reuniao" aria-labelledby="titulo-reuniao">
      <h2 id="titulo-reuniao">Para a reunião</h2>
      <p className="ajuda">O resumo em PDF leva só o dano moral coletivo arbitrado.</p>

      <div className="reuniao-grade">
        <section className="reuniao-bloco" aria-labelledby="r-fazer" data-reuniao="fazer">
          <h3 id="r-fazer">O que fazer na área</h3>
          <dl>
            <div className="par">
              <dt>Recuperar a área atingida</dt>
              <dd>{r.fazer.recuperarHa === null ? "área não informada" : hectares(r.fazer.recuperarHa)}, {emMinuscula(r.fazer.tecnica)}</dd>
            </div>
            <div className="par">
              <dt>Restauração adicional</dt>
              <dd>{r.fazer.restauracaoHa === null ? "não calculada" : `${hectares(r.fazer.restauracaoHa)}${r.fazer.restauracaoEmDinheiro ? ", convertida em dinheiro" : ", em área equivalente"}`}</dd>
            </div>
          </dl>
          {textoCustoExecucao(r) ? (
            <p className="ajuda" data-campo="custo-execucao">
              {juntos(textoCustoExecucao(r) ?? "")}
            </p>
          ) : null}
          <h4>Marcos</h4>
          {r.fazer.marcos.length ? (
            <ul>
              {r.fazer.marcos.map((m) => (
                <li key={`${m.rotulo}-${m.data}`}>
                  {m.rotulo}: {m.data}
                </li>
              ))}
            </ul>
          ) : (
            <p className="ajuda">{marcosAjuda ?? "A fixar no termo, com indicador, limiar, método e responsável técnico."}</p>
          )}
        </section>

        <section className="reuniao-bloco destaque" aria-labelledby="r-pagar" data-reuniao="pagar">
          <h3 id="r-pagar">Quanto pagar e quando</h3>
          {r.pagar.itens.length ? (
            <table className="numeros-tabela compacta">
              <caption>Parcelas pagas em dinheiro</caption>
              <tbody>
                {r.pagar.itens.map((x) => (
                  <tr key={x.nome}>
                    <th scope="row">{x.nome}</th>
                    <td>{reaisJuntos(x.valor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
          {/* 1.5.16: o número em destaque é o dos documentos. A referência a arbitrar vem depois, em linha própria. */}
          <p className="reuniao-total" data-campo={antes ? "desembolso-destaque" : "desembolso-com"}>
            <span>Desembolso em dinheiro, {antes ? "antes do dano moral coletivo, que falta arbitrar" : r.pagar.com}</span>
            <strong>{textoTotal(antes ?? r.pagar.total, faltam)}</strong>
          </p>
          {antes ? (
            <p className="reuniao-total menor" data-campo="desembolso-com">
              <span>Com a referência a arbitrar do dano moral coletivo</span>
              <strong>{textoTotal(r.pagar.total, faltam)}</strong>
            </p>
          ) : null}
          {r.pagar.emDinheiro !== null ? (
            <p className="ajuda" data-campo="em-dinheiro">
              Se o responsável preferir pagar em dinheiro, em vez de executar, as parcelas que admitem espécie{antes ? ", com a mesma referência" : ""}: <strong>{reaisJuntos(r.pagar.emDinheiro)}</strong>.
            </p>
          ) : null}
          {r.alternativas && r.alternativas.length > 1 ? (
            <table className="numeros-tabela compacta empilha" data-tabela="alternativas">
              <caption>Formas de cumprir lado a lado, {r.pagar.com}</caption>
              <thead>
                <tr>
                  <th scope="col">Forma</th>
                  <th scope="col">Pecúnia</th>
                  <th scope="col">Custo estimado de campo</th>
                  <th scope="col">{rotuloDaSoma(faltam)}</th>
                </tr>
              </thead>
              <tbody>
                {r.alternativas.map((x) => (
                  <tr key={x.titulo}>
                    <th scope="row">{x.titulo}</th>
                    <td data-rotulo="Pecúnia">{Math.abs(x.pecunia) < 0.005 && faltam.length ? "a apurar" : x.semClima && climaFaltaApurar(faltam) ? `${reaisJuntos(x.pecunia)}, sem o clima` : reaisJuntos(x.pecunia)}</td>
                    <td data-rotulo="Custo estimado de campo">{textoCampo(r, x.campo)}</td>
                    <td data-rotulo={rotuloDaSoma(faltam)}>{reaisJuntos(x.esforco)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
          {r.abatido ? (
            <p className="ajuda" data-campo="ja-pago">
              {juntos(r.abatido)}
            </p>
          ) : null}
          {faltam.length ? (
            <p className="ajuda" data-campo="falta-apurar">
              {r.alternativas && r.alternativas.length > 1 ? "" : "Os valores são a soma das parcelas já apuradas. "}
              {textoFaltaApurar(faltam)}
            </p>
          ) : null}
          {ref ? (
            <p className="nota-lateral" data-aviso="arbitrar" role="note">
              Falta: {PENDENCIA_ARBITRAR} Os demais totais usam a referência a arbitrar, só para simulação.
            </p>
          ) : r.pagar.pendenteDmc ? (
            <p className="nota-lateral" data-aviso="arbitrar" role="note">
              Dano moral coletivo: a arbitrar, com motivação. O valor arbitrado soma-se a este desembolso.
            </p>
          ) : null}
          {calendario ?? <p className="ajuda">Calendário: a combinar, com o número de parcelas, o primeiro vencimento e a periodicidade.</p>}
        </section>

        <section className="reuniao-bloco" aria-labelledby="r-garantido" data-reuniao="garantido">
          <h3 id="r-garantido">O que fica garantido e o que pode ficar devido</h3>
          <ul>
            {r.garantido.saldoHa !== null ? (
              <li>
                Saldo garantido: <strong>{hectares(r.garantido.saldoHa)}</strong>
                {r.garantido.saldoReais !== null ? `, ou ${reaisJuntos(r.garantido.saldoReais)}` : ""}. {juntos(r.garantido.leitura ?? "")}
              </li>
            ) : null}
            {r.garantido.climaAApurar ? <li data-campo="clima-a-apurar">{juntos(textoClimaAApurar(r.garantido.climaAApurar))}</li> : null}
            {r.garantido.climaPendente !== null ? (
              <li data-campo="clima-pendente">
                Saldo climático pendente: <strong>{reaisJuntos(r.garantido.climaPendente)}</strong>, exigível em dinheiro se o marco falhar.
              </li>
            ) : null}
            {r.garantido.provisorios.map((x) => (
              <li key={x.rotulo}>
                {x.rotulo}: {reaisJuntos(x.diferenca)}.
              </li>
            ))}
            {(r.pendencias ?? []).map((x) => (
              <li key={x} data-campo="pendencia">
                {x}
              </li>
            ))}
            {r.garantido.saldoHa === null && r.garantido.climaPendente === null && !r.garantido.climaAApurar && r.garantido.provisorios.length === 0 && !(r.pendencias ?? []).length ? <li>Nada fica pendente além das obrigações acima.</li> : null}
          </ul>
        </section>

        <section className="reuniao-bloco" aria-labelledby="r-sem" data-reuniao="sem-acordo">
          <h3 id="r-sem">Se não houver acordo</h3>
          {r.semAcordo ? (
            <>
              <p data-campo="dmc-acao">
                {r.semAcordo.acao.rotulo}: <strong>{reaisJuntos(r.semAcordo.acao.valor)}</strong>. No compromisso: {reaisJuntos(r.semAcordo.valor.valor)}, corrigido desde o arbitramento. Diferença: {reaisJuntos(r.semAcordo.diferenca.valor)}.
              </p>
              <details>
                <summary>Ver a conta</summary>
                <ol className="passos-conta">
                  {r.semAcordo.passos.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ol>
              </details>
            </>
          ) : (
            <p className="ajuda">Na ação civil pública, o dano moral coletivo recebe também juros de mora desde o evento. A linha aparece quando houver o valor do dano moral coletivo e a data do evento.</p>
          )}
        </section>
      </div>
    </section>
  );
}
