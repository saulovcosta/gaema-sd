# Nota de versão 1.5.1 (13/12/2026)

Calculadora CAOMA de Dano Ambiental, versão 1.5.1, conforme as NT 026, 027 e 028/2026 nas revisões entregues pelo usuário em 12/12/2026, às 19h30. As notas prevalecem sobre o pedido; as divergências estão no fim. O número da versão não indica conferência do CAOMA.

## O que muda

- **Correção e juros só sobre o que é pago em dinheiro** (NT 026/2026, seção 3.5 e Quadro A13; NT 027/2026, seção 3.5; NT 028/2026, seção 3.6). Cada forma de cumprir traz a "pecúnia atualizada até [mês/ano]", fora dos totais, que seguem sem atualização. A parcela climática cumprida em espécie, a recuperação, a compensação e as obrigações de fazer não recebem correção nem juros.
- **Câmbio hipotético de R$ 5,50 nos seis exemplos**, tomado na data-base do exemplo, sem correção nem juros. Nos casos reais continua a PTAX da data do evento.
- **Meses antes de ago/2024**: rótulo "convenção do CAOMA (NT 026/2026, seção 3.5)".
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

Totais: `npm test`, 391 testes aprovados; `npm run e2e`, 116 de 116 conferências; `npm run e2e:artefato`, todas aprovadas; Python, 593 aprovados e 1 pulado. Os seis resultados foram abertos no visualizador de artefatos do Claude em emulação, sem erro no console.

## Divergências entre o pedido e as notas ou os dados

1. Juros antes da taxa legal: o pedido fala em meses anteriores a setembro de 2024; a série oficial da taxa legal (SGS 29543) começa em agosto de 2024. A calculadora usa a convenção do CAOMA só nos meses anteriores a agosto de 2024.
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
