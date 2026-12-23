/**
 * Rito expresso da faixa 1 (versão 1.5.4, item C): "Enquadrar", "Conferir os seis dados" e "Proposta". Os passos do
 * cálculo continuam acessíveis em "Ver o cálculo e ajustar". Na faixa 1, o custo por hectare e o fator de
 * compensação vêm dos Quadros A5 e A7, sem exigir fonte do usuário (NT 026/2026, seção 5.1).
 */
import { AJUDA_DESMATAMENTO } from "./ajudas";
import { aplicarRespostasEmBloco, carbonoPrevisto, casasDoFator, dataBR, num, numCurto, problemasDoPasso, reais, type Caso, type Parametro } from "@caoma/core";
import { useState, type ReactNode } from "react";
import { CampoParametro, Escolha, Grupo } from "./campos";
import { ListaAvisos } from "./comum-ui";
import { ListaProblemas } from "./numeros";
import { irPara, NO_ARTEFATO } from "./rota";

/** Endereço público do artefato (item D.4). */
const ENDERECO_ARTEFATO = "https://claude.ai/artifact/3an5xFW9wFuDzgJ5EU12hT";
import { GrupoAreas, GrupoCircunstancias, GrupoDatas, GrupoFitofisionomia, GrupoUsoLugar, ImportarFichaRemota, PASSOS, type PropsPasso } from "./passos";
import { BlocosDosPassos } from "./etapas-modulos";
import { EtapaContexto, FaixaTopo, FonteComum, ListaPendenciasEtapa, respostasAlteradas } from "./fonte-comum";

export function Enquadrar({ caso, extras, mudar, casoId }: PropsPasso): ReactNode {
  const rt = extras.rito;
  return (
    <EtapaContexto.Provider value="enquadrar">
      <FaixaTopo rito={rt} respostas={caso.rito} texto={{ 1: ": rito simplificado, pacote fechado pelos Quadros A5 e A7.", 2: ": rito tabelado com diagnóstico.", 3: ": protocolo completo." }} />
      <ImportarFichaRemota caso={caso} mudar={mudar} aoImportar={() => (casoId ? setTimeout(() => irPara(casoId, "seis"), 0) : undefined)} />
      <GrupoAreas caso={caso} mudar={mudar} />
      <FonteComum
        casoId={casoId ?? "caso"}
        etapa="enquadrar"
        inicial={{ tipo: caso.rito.emBloco?.fonte ?? "", texto: caso.rito.emBloco?.evidencia ?? "" }}
        bloco={{
          descricao: "O botão marca a resposta do padrão da faixa 1 nas circunstâncias, sem tocar nas áreas.",
          aplicar: (fonte, evidencia) => mudar((c) => void Object.assign(c, aplicarRespostasEmBloco(c, fonte, evidencia))),
          instantaneo: () => JSON.parse(JSON.stringify(caso)) as Caso,
          restaurar: (antes) => mudar((c) => void Object.assign(c, antes as Caso)),
          mudancas: (antes) => respostasAlteradas((antes as Caso).rito, caso.rito, ROTULOS_RITO_DESMATAMENTO),
        }}
      >
        <GrupoCircunstancias
          caso={caso}
          mudar={mudar}
          semBloco
          aposPrimeira={
            NO_ARTEFATO ? (
              <p className="ajuda aviso-aba" data-aviso="outra-aba">
                Se a escolha não ficar marcada, abra a calculadora em outra aba do navegador:{" "}
                <a href={ENDERECO_ARTEFATO} target="_blank" rel="noopener noreferrer">
                  {ENDERECO_ARTEFATO}
                </a>
                .
              </p>
            ) : null
          }
        />
      </FonteComum>
      <ListaPendenciasEtapa rito={rt} avisos={extras.problemas.filter((x) => x.passo === "rito")} modulo="desmatamento" etapa="enquadrar" casoId={casoId} />
    </EtapaContexto.Provider>
  );
}

const ROTULOS_RITO_DESMATAMENTO: Record<string, string> = {
  appEmNascente: "Nascente ou seu entorno",
  veredaAreaUmida: "Vereda ou área úmida",
  ucProtecaoIntegral: "Unidade de conservação de proteção integral",
  ucUsoSustentavel: "Unidade de conservação de uso sustentável",
  reincidencia: "Reincidência",
  fraudeDocumental: "Fraude documental",
  quebraEmbargo: "Quebra de embargo ou de compromisso",
  potencialRegeneracao: "Potencial de regeneração",
  lavouraSemRegenerantes: "Lavoura ou sem regenerantes",
  imovelAcima1000ha: "Imóvel acima de 1.000 ha",
  maisDeUmaComarca: "Mais de uma comarca",
  fogoAssociado: "Fogo associado",
};

/** Valor que a tabela da nota preenche: pronto, com a fonte, e "alterar" abre a edição (item C.4). */
function ValorPronto(p: { rotulo: string; parametro: Parametro; unidade: string; texto: string; caso: Caso; onChange: (n: Parametro) => void; campo: string; percentual?: boolean }): ReactNode {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="valor-pronto" data-pronto={p.campo}>
      <div className="valor-pronto-linha">
        <span className="valor-pronto-rotulo">{p.rotulo}</span>
        <strong className="valor-pronto-valor">{p.parametro.valor === null ? "falta" : p.texto}</strong>
        <button type="button" className="ligacao-botao" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
          {aberto ? "fechar" : "alterar"}
        </button>
      </div>
      <p className="valor-pronto-fonte">
        {p.parametro.fonte || "sem fonte"}
        {p.parametro.dataBase ? `; data-base ${dataBR(p.parametro.dataBase)}` : ""}
      </p>
      {aberto ? <CampoParametro campo={p.campo} rotulo={p.rotulo} unidade={p.unidade} comDataBase modo="completo" percentual={p.percentual} parametro={p.parametro} onChange={p.onChange} /> : null}
    </div>
  );
}

/** Passos cujas pendências a etapa herda no menu (mesma lista do App). */
const PASSOS_DA_ETAPA = ["onde", "quando", "perda", "recuperar", "compensacao", "clima", "proveito", "conferencia"] as const;

export function SeisDados(props: PropsPasso): ReactNode {
  const { caso, calculo, extras, mudar } = props;
  const pk = extras.pacote;
  const t = (v: number | null, f: (x: number) => string): string => (v === null ? "falta" : f(v));
  const cp = carbonoPrevisto(caso);
  // 1.5.7: nas faixas 2 e 3, a etapa reúne os passos do cálculo em blocos, sem mudar o que é exigido.
  if (extras.rito.faixaMinima !== 1) {
    const falta = (id: string) => problemasDoPasso(calculo, id as Parameters<typeof problemasDoPasso>[1]).some((x) => x.nivel === "erro");
    return (
      <BlocosDosPassos
        itens={PASSOS.filter((x) => x.id !== "rito").map((x) => ({ id: x.id, titulo: x.curto, falta: falta(x.id), conteudo: <x.Tela {...props} /> }))}
      />
    );
  }
  return (
    <>
      <p className="ajuda">Confira cada dado. Os valores das tabelas da nota já estão preenchidos, com a fonte. Use “alterar” só se houver prova diferente.</p>
      <GrupoDatas caso={caso} mudar={mudar} />
      <Grupo titulo="Vegetação, uso atual e município">
        <GrupoFitofisionomia caso={caso} mudar={mudar} />
        <GrupoUsoLugar caso={caso} mudar={mudar} />
      </Grupo>
      <Grupo titulo="Valores das tabelas da nota" ajuda="Na faixa 1, o custo por hectare e o fator de compensação vêm dos Quadros A5 e A7, e o valor da terra, da tabela da Receita Federal (NT 026/2026, seções 5.1 e 7.2).">
        <div className="valor-pronto" data-pronto="pacote.fator">
          <div className="valor-pronto-linha">
            <span className="valor-pronto-rotulo">Fator de compensação do Quadro A5</span>
            <strong className="valor-pronto-valor">{pk.fator ? num(pk.fator.valor, casasDoFator(pk)) : "falta"}</strong>
          </div>
          <p className="valor-pronto-fonte">
            {pk.fator ? `${pk.fatorA5 ? pk.fatorA5.descricao.charAt(0).toUpperCase() + pk.fatorA5.descricao.slice(1) : `Linha de ${pk.linha} anos`} até o início da recuperação, coluna de ${pk.coluna} anos de recuperação. ${pk.levado ? `${pk.levado.frase} Conta: ${pk.levado.conta}. ` : ""}${pk.compensacaoHa ? `Compensação: ${num(pk.compensacaoHa.valor, 2)} ha.` : ""} ${caso.pacote.quadroA5?.fonte ?? ""}` : "Aparece com a data do evento e a do isolamento."}
          </p>
          <Escolha
            campo="pacote.recuperacaoPactuada"
            ajuda={AJUDA_DESMATAMENTO.pactuada}
            rotulo="Recuperação pactuada (coluna do Quadro A5)"
            valor={String(caso.pacote.recuperacaoPactuada) as "10" | "15" | "25"}
            onChange={(v) =>
              mudar((c) => {
                const novo = Number(v) as 10 | 15 | 25;
                if (c.perda.prazoRecuperacaoAnos === c.pacote.recuperacaoPactuada) c.perda.prazoRecuperacaoAnos = novo;
                c.pacote.recuperacaoPactuada = novo;
              })
            }
            opcoes={[
              { valor: "10", rotulo: "10 anos" },
              { valor: "15", rotulo: "15 anos", detalhe: "Padrão (Quadro A5)." },
              { valor: "25", rotulo: "25 anos" },
            ]}
          />
        </div>
        <ValorPronto caso={caso} campo="conferencia.valorTerra" rotulo="Valor da Terra Nua por hectare" unidade="R$/ha" parametro={caso.conferencia.valorTerra} texto={t(caso.conferencia.valorTerra.valor, (v) => `${reais(v)}/ha`)} onChange={(n) => mudar((c) => void (c.conferencia.valorTerra = n))} />
        <ValorPronto caso={caso} campo="recuperacao.custoPorHa" rotulo="Custo da recuperação por hectare" unidade="R$/ha" parametro={caso.recuperacao.custoPorHa} texto={t(caso.recuperacao.custoPorHa.valor, (v) => `${reais(v)}/ha`)} onChange={(n) => mudar((c) => void (c.recuperacao.custoPorHa = n))} />
        <ValorPronto caso={caso} campo="compensacao.custoPorHa" rotulo="Custo da compensação por hectare" unidade="R$/ha" parametro={caso.compensacao.custoPorHa} texto={t(caso.compensacao.custoPorHa.valor, (v) => `${reais(v)}/ha`)} onChange={(n) => mudar((c) => void (c.compensacao.custoPorHa = n))} />
        <ValorPronto caso={caso} campo="clima.supressao.estoqueCarbono" rotulo="Estoque de carbono" unidade="tC/ha" parametro={caso.clima.supressao.estoqueCarbono} texto={t(caso.clima.supressao.estoqueCarbono.valor, (v) => `${numCurto(v, 2)} tC/ha`)} onChange={(n) => mudar((c) => void (c.clima.supressao.estoqueCarbono = n))} />
        <ValorPronto caso={caso} campo="contaCarbono.projeto.fixacaoPrevistaTCO2PorHa" rotulo="Carbono fixado por hectare de projeto (previsto)" unidade="tCO₂/ha" parametro={cp.fixacao} texto={t(cp.fixacao.valor, (v) => `${numCurto(v, 1)} tCO₂/ha`)} onChange={(n) => mudar((c) => void (c.contaCarbono.projeto.fixacaoPrevistaTCO2PorHa = n))} />
        <ValorPronto caso={caso} campo="contaCarbono.areaRecuperada.fracaoEstoqueRecomposta" rotulo="Estoque recomposto na área recuperada (previsto)" unidade="%" percentual parametro={cp.fracao} texto={t(cp.fracao.valor, (v) => `${numCurto(v * 100, 1)}%`)} onChange={(n) => mudar((c) => void (c.contaCarbono.areaRecuperada.fracaoEstoqueRecomposta = n))} />
        <ValorPronto caso={caso} campo="clima.preco" rotulo="Preço do carbono" unidade="US$/t" parametro={caso.clima.preco} texto={t(caso.clima.preco.valor, (v) => `US$ ${num(v, 2)}/tCO₂`)} onChange={(n) => mudar((c) => void (c.clima.preco = n))} />
        <ValorPronto caso={caso} campo="clima.cambio" rotulo="Câmbio PTAX na data do evento" unidade="R$/US$" parametro={caso.clima.cambio} texto={t(caso.clima.cambio.valor, (v) => `R$ ${num(v, 4)}`)} onChange={(n) => mudar((c) => void (c.clima.cambio = n))} />
      </Grupo>
      <ListaPendenciasEtapa avisos={PASSOS_DA_ETAPA.flatMap((id) => problemasDoPasso(calculo, id)).filter((x) => x.nivel === "erro")} modulo="desmatamento" etapa="seis" casoId={props.casoId} aberta />
    </>
  );
}
