# Nota de versão 1.5.1 (13/12/2026)

Calculadora CAOMA de Dano Ambiental, versão 1.5.1, conforme as NT 026, 027 e 028/2026 nas revisões entregues pelo usuário em 12/12/2026, às 19h30. As notas prevalecem sobre o pedido; as divergências estão no fim. O número da versão não indica conferência do CAOMA.

## O que muda

- **Correção e juros só sobre o que é pago em dinheiro** (NT 026/2026, seção 3.5 e Quadro A13; NT 027/2026, seção 3.5; NT 028/2026, seção 3.6). Cada forma de cumprir traz a "pecúnia atualizada até [mês/ano]", fora dos totais, que seguem sem atualização. A parcela climática cumprida em espécie, a recuperação, a compensação e as obrigações de fazer não recebem correção nem juros.
- **Câmbio hipotético de R$ 5,50 nos seis exemplos**, tomado na data-base do exemplo, sem correção nem juros. Nos casos reais continua a PTAX da data do evento.
- **Corte entre regimes em 30/08/2024** (complemento): ver a seção própria abaixo.
- **Projeto de recuperação aprovado** (NT 026/2026, seção 2; NT 027/2026, seção 3.2): pergunta "Já há projeto de recuperação aprovado pelo órgão ambiental?"; havendo, processo, órgão, orçamento total e prazo. O orçamento substitui o custo de referência da recuperação; as cláusulas trazem "Cumprimento do projeto de recuperação aprovado" e os dados do projeto; a memória mostra a linha do orçamento com a fonte. As demais parcelas não mudam (teste J4).
- **Defeitos corrigidos**: texto "a definir no termo" substituído pela regra de correção e juros; ponto duplo; legenda única do Quadro 13 da ficha ("Margens de negociação e seus limites (NT 026/2026, Quadro A13)"); linha nova "Atualização e juros" no Quadro A13 (36 células conferidas por programa com a nota, todas idênticas); data-base só em valores em reais; texto do dano moral coletivo em "Em poucas palavras"; campo "Órgão de execução e endereço" em "Meus casos", que vai ao cabeçalho e ao rodapé (sem ele, o rodapé leva só o nome e a versão da calculadora).
- **Celular**: no Resultado, "Avançar" virou "Baixar documentos"; fora da tela larga, os passos viram "Passo X de N", barra de progresso e menu "Ver todos os passos"; "Palavras usadas" e "Sobre" foram para o menu "Mais" do topo. Os menus fecham ao tocar fora ou com Esc.
- **Campos**: `docs/CAMPOS.md` (campo, passo, módulo, efeito e decisão) e selo discreto ao lado de cada campo ("entra na conta", "condiciona: [o quê]" ou "só registra"), gerados pelo mesmo teste do inventário. O selo fica fora do nome lido do campo.
- **Ficha remota**: importação de JSON ou CSV no formato da calculadora (`docs/FICHA_REMOTA.md`) com os seis dados da faixa 1 (NT 026/2026, seção 5.1); a tela lista o que veio da ficha, com o valor anterior, e tudo continua editável. Quadro A7 segue como padrão do estoque; a ajuda indica a calculadora do IPAM aplicada ao polígono.
- **Documentos**: a linha "Fonte: Calculadora CAOMA de Dano Ambiental, com os dados do caso." saiu de cada quadro e foi uma vez ao Encerramento ("Salvo indicação própria, os quadros foram elaborados pela calculadora com os dados do caso."). Páginas do PDF: 9.1 e 9.2 com 12; NT 027 com 8; NT 028 com 9.
- **Ajuda para substituir valores automáticos**: linha "Valores automáticos" com as datas das séries; caminhos para PTAX, fator do IPCA (inclusive pela divisão de dois números-índice) e juros (soma das taxas coladas); aviso quando a data-base passa do fim das séries; a fonte do valor informado à mão registra a consulta e o caminho.
- **Módulo de incêndio** renomeado na tela para "Incêndio florestal e queimada ilegal", como o título da NT 027/2026 (pedido do usuário de 13/12/2026).

## Testes (parte J)

| Pedido | Teste | Resultado |
|---|---|---|
| J1: 9.1, juros só sobre o proveito de R$ 9.000 na conta de carbono; R$ 49.370 no clima em dinheiro | `packages/params/test/atualizacao.test.ts` | UNITÁRIO, aprovado |
| J2: incêndio, clima de R$ 6.865 sem correção; total de cerca de R$ 7.708 (R$ 771/ha) | `atualizacao.test.ts` e `packages/core/test/v131.test.ts` | UNITÁRIO, aprovado |
| J3: mineração, clima de R$ 8.074 sem correção | `atualizacao.test.ts` | UNITÁRIO, aprovado |
| J4: projeto aprovado | `packages/core/test/projeto-aprovado.test.ts` | UNITÁRIO, aprovado |
| J5: varredura da memória (inclui "a definir no termo") | `apps/web/src/exportar/varredura151.test.ts` | UNITÁRIO, aprovado |
| J6: Quadro A13 por programa | roteiro fora do repositório (36 de 36 células idênticas) e `packages/core/test/literais-151.test.ts` | UNITÁRIO, aprovado |
| J7: páginas (9.1 até 12; NT 028 até 9) | `apps/web/src/exportar/v150.test.ts` | UNITÁRIO, aprovado |
| J8: ajuda e links; fator do IPCA set/2022 a nov/2026 = 1,210594 | `atualizacao.test.ts` e `apps/web/src/links-ajuda.test.ts` | UNITÁRIO, aprovado; links abertos em 13/12/2026 |
| J9: download dentro do Claude | canal do Claude simulado em `npm run e2e:artefato` | NAVEGADOR AUTOMATIZADO, aprovado; no Claude real: NÃO EXECUTADO |
| J9: celular real | roteiro em `docs/TESTE_CELULAR.md` | NÃO EXECUTADO (a cargo do usuário) |

Totais: `npm test`, 394 testes aprovados; `npm run e2e`, 116 de 116 conferências; `npm run e2e:artefato`, todas aprovadas; Python, 593 aprovados e 1 pulado. Os seis resultados foram abertos no visualizador de artefatos do Claude em emulação, sem erro no console.

## Divergências entre o pedido e as notas ou os dados

1. Corte entre regimes: resolvido pelo complemento. A taxa legal vale desde 30/08/2024 (a de agosto só nos dias 30 e 31); até 29/08/2024, a Selic.
2. Custos de combate do incêndio: o pedido lista como base da atualização só o proveito e o clima pago em dinheiro; os custos de combate, também pagos em dinheiro, ficaram fora da base. Pende decisão do CAOMA.
3. Ficha remota: a NT 026 não descreve o formato de exportação do Radar Ambiental, e nenhum arquivo do Radar foi visto. O formato é próprio da calculadora; a leitura de arquivo real do Radar está NÃO EXECUTADA.

## Correção de erro da versão 1.5.0

Na 1.5.0, a frase da convenção de compensação das NT 027 e 028 (seção 3.3), apresentada na tela como texto das notas, foi alterada no fim ("sem desconto." virou "sem ponderação temporal.") para passar na varredura de margens da memória, e a matriz de citações a registrou como idêntica. A 1.5.1 volta o texto literal, trava a frase por teste e registra o erro na matriz (seção 8).

## Pendências

- Link do Sistema Gerenciador de Séries Temporais (SGS) do Banco Central: respondeu 403 na conferência e saiu da tela; fica só o caminho escrito.
- Selos: 3 campos da medição de marco e os campos sem efeito nos exemplos não têm selo.
- Tabela de Valores de Terra Nua embutida: 74 municípios do Tocantins; município fora dela, na ficha remota, é recusado com mensagem.
- Com órgão de execução de cinco linhas, o rodapé do PDF cresce e a memória do 9.1 passa a 13 páginas; a meta de 12 vale sem o órgão.
- Barra lateral colorida nos blocos de parâmetro (achado de estilo anterior a esta versão), mantida.
- Conferência pelo CAOMA: não feita. Revisão por agente de IA não equivale a revisão humana.

## Complemento: botões oficiais e conformidade com a lei e a jurisprudência

**Corte entre regimes: 30/08/2024.** A Lei nº 14.905/2024 (DOU de 1º/7/2024) produz efeitos, quanto ao art. 406, "60 (sessenta) dias após a data de sua publicação" (art. 5º, II). Contado o prazo com a data da publicação (Lei Complementar nº 95/1998, art. 8º, § 1º), o dia 60 é 29/08/2024, e os efeitos começam em 30/08/2024. A taxa legal de agosto de 2024 vale nos dias 30 e 31 (Resolução CMN nº 5.171/2024, art. 8º, parágrafo único). A calculadora aplicava a taxa legal ao mês de agosto inteiro; agora o corte é por dia. Textos lidos no Planalto e no Banco Central em 13/12/2026.

**Período anterior (item B.2).** Por R$ 1,00 em moeda da data do evento, atualizado até nov/2026:

| Evento | (i) IPCA + (Selic − IPCA, piso zero) | (ii) Selic sozinha até 29/08/2024, depois IPCA + taxa legal | Diferença |
|---|---|---|---|
| 10/12/2023 (datas do 9.1) | 1,41496 | 1,41915 | +0,30% |
| 01/09/2022 (datas do incêndio) | 1,61819 | 1,62923 | +0,68% |
| 15/03/2020 (teste C.2) | 2,01735 | 1,81077 | −10,24% |

Decisão: opção (ii) para o período anterior ao corte, porque a diferença passa de 1% no teste C.2 e a convenção (i) soma o IPCA inteiro nos meses em que ele supera a Selic, o que é a cumulação vedada. A memória registra "Selic, que já abrange correção e juros, sem cumulação com o IPCA". Nos seis exemplos, o câmbio hipotético está na data-base, e a regra não muda os totais (que seguem sem atualização).

**Precedente.** O REsp 1.795.982/SP foi aberto no site do STJ (pesquisa de jurisprudência): Recurso Especial 2019/0032658-0, Corte Especial, relator Min. Luis Felipe Salomão, relator para o acórdão Min. Raul Araújo, julgado em 21/08/2024, DJe 23/10/2024. A ementa afirma a Selic como taxa do art. 406 do Código Civil, incidente "na correção monetária e na mora, conjuntamente". Súmulas 43 e 54 do STJ conferidas no mesmo site. Pesquisa no Jusratio (1 pesquisa Pro, autorizada): a tese foi reafirmada pela Corte Especial no Tema Repetitivo 1.368 (REsp 2.199.164/PR, julgado em 15/10/2025, trânsito em julgado em 12/11/2025, conferido na página de repetitivos do STJ), que passa a ser o fundamento principal; e a Quarta Turma decidiu que, quando os juros correm antes da correção, aplica-se a Selic deduzida do IPCA e, com os dois encargos, só a Selic (AgInt no AREsp 2.995.256/BA, julgado em 01/06/2026), como a calculadora já faz para valor em moeda posterior ao evento. Não apareceu precedente contrário do STJ.

**Termos iniciais.** Correção desde o efetivo prejuízo (Súmula 43) e juros desde o evento (Súmula 54). Valor em moeda posterior ao evento (câmbio ou proveito provado depois) não se corrige desde o evento; os juros correm do evento, e o intervalo anterior ao corte recebe só juros pela convenção do CAOMA (NT 026/2026, seção 3.5).

**Memória.** Quadro "Correção e juros por parcela paga em dinheiro (fora dos totais)": forma de cumprir, parcela, valor sem atualização, Selic até 29/08/2024, fator do IPCA desde set/2024, juros e total; fontes no quadro de entradas e endereços oficiais no texto. Esquemas: desmatamento 10, incêndio 8, mineração 7.

**Botões** (abertos em 13/12/2026 por navegador automatizado; a lista também está na matriz de citações, seção 9):

| Botão | Endereço final | Situação |
|---|---|---|
| Cotação do dólar (PTAX) no Banco Central | https://www.bcb.gov.br/estabilidadefinanceira/historicocotacoes | abre "Cotações e boletins" |
| Calculadora do Cidadão (Banco Central) | https://www3.bcb.gov.br/CALCIDADAO/publico/exibirFormCorrecaoValores.do?method=exibirFormCorrecaoValores&aba=1 | abre a correção por índices de preços (IPCA) |
| IPCA no IBGE (SIDRA, tabela 1737) | https://sidra.ibge.gov.br/tabela/1737 | título conferido; os dados não carregaram no navegador automatizado (o site recusou uma chamada interna, 403) |
| Taxa legal no Banco Central (Calculadora do Cidadão) | https://www3.bcb.gov.br/CALCIDADAO/publico/exibirFormCorrecaoValores.do?method=exibirFormCorrecaoValores&aba=6 | abre a aba Taxa Legal ("informe períodos a partir de 30/08/2024"); não foi encontrada página só de divulgação mensal |
| Selic mensal no Banco Central (SGS, série 4390) | https://dadosabertos.bcb.gov.br/dataset/4390-taxa-de-juros---selic-acumulada-no-mes | abre o conjunto de dados "Selic acumulada no mês" |

O SGS do Banco Central respondeu 403 e ficou só como caminho escrito.

**Testes do complemento** (UNITÁRIO, aprovados): C.2 (`atualizacao.test.ts`: corte, as duas contas e a diferença de −10,24%); C.3 (fator do IPCA igual ao da Calculadora do Cidadão: 1,110217 × 1,11022020; 1,210594 × 1,21059620; 1,447089 × 1,44708670, diferença só de arredondamento); C.4 (nenhuma linha sobre parcela em espécie); corte em agosto de 2024 por dia; endereços dos botões (`links-ajuda.test.ts`). C.1: conferência dos endereços feita por navegador automatizado, não por teste da suíte.

**Páginas:** 9.1 com 12; 9.2 com 13 (o quadro por parcela acrescentou uma; a meta de 12 do pedido é só para o 9.1); NT 027 até 9; NT 028 com 9.

