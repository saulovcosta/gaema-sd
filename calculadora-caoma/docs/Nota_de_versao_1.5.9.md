# Nota de versão 1.5.9 (18/12/2026)

Calculadora CAOMA de Dano Ambiental. Protótipo funcional verificado por testes automáticos. Nada foi conferido pelo CAOMA. Conferência feita com a NT 026/2026 anexada ao pedido desta noite (arquivo da versão 14) e com as NT 027 e 028/2026 do fim da tarde.

## Origem

A versão 1.5.9 foi publicada pelo Cowork no artefato público (versão 1797629574-8903) com a edição direta do pacote compilado. Esta rodada leva as mesmas mudanças ao código-fonte. Antes de mexer no código, os arquivos publicados foram baixados e comparados com a compilação da 1.5.8: mudaram três arquivos (o pacote principal e os pacotes do incêndio e da mineração, estes dois só no número da versão).

## O que mudou

### A. Fonte comum vale para respostas já dadas
Quando a fonte comum da etapa muda, cada resposta "sim" ou "não" sem fonte, ou ainda com a fonte comum anterior, passa a trazer a nova. A fonte própria digitada não é apagada. "Não apurado" continua sem fonte.

### B. Juros da parte da compensação paga em dinheiro que corresponde à perda passada
1. Regra da NT 026/2026, seção 5.5, frase nova: "Para a conta, a perda passada reparte-se pelos hectares-ano de cada ano, e os juros de cada parcela anual contam do meio do ano a que ela se refere, o que, em juros simples, aproxima a contagem dia a dia; na compensação paga em dinheiro, a regra alcança a fração do valor que corresponde à perda passada."
2. Fração da compensação em dinheiro: P ÷ (PI + 22,5 × R), com P a perda passada, PI a perda interina e R os hectares do dano residual, convertidos pela razão 20,25 ÷ 0,9.
3. Anos: do evento até o acordo (na mineração, do início da lavra). O meio de cada ano conta do evento. Os juros de cada ano são os da mesma função usada para o dano moral coletivo na ação. A média é ponderada pela perda acumulada em cada ano, pela trajetória de cada módulo (intervalos, autorização posterior, linhas da mineração com início próprio).
4. Quadro de correção e juros da memória e da ficha: linha "Compensação paga em dinheiro: parte da perda anterior ao acordo", com "meio de cada ano da perda" na coluna "Juros desde" e sem correção à parte, porque o custo já está em moeda da data-base. Na pecúnia atualizada, o valor dessa linha sai da parte paga em dinheiro que segue sem atualização, para não contar duas vezes.
5. Regra "Termos iniciais" na página Sobre com o texto publicado.

## Diferenças deliberadas em relação ao pacote publicado
1. Nota do quadro de correção e juros: no desmatamento, "Súmula 54 do STJ; NT 026/2026, seção 5.5", como no publicado; no incêndio e na mineração, "Súmula 54 do STJ; regra do módulo de desmatamento desta calculadora", porque nenhum documento desses módulos cita a NT 026 (regra da 1.5.8).
2. Regra "Termos iniciais": o publicado termina com "...razão 20,25 ÷ 0,9; o restante segue sem juros até o vencimento". Aqui, ponto final antes de "O restante", pela regra de redação sem ponto e vírgula em texto próprio. O teste de tamanho dessa regra passou de 110 para 150 palavras.
3. Dados de cada módulo para a conta (P, PI, R, ta e a perda acumulada) passam por um tipo próprio (`BasePerdaPassada`), e não por variável global, como no publicado (`globalThis.__jp`).
4. Campos derivados do arquivo do caso (`atualizacao.jurosAno`, `limites`, `jurosDesde`, `jurosDmcAcao`) são aceitos na importação sem o aviso "Campo desconhecido". A calculadora os recalcula a cada abertura.

## Impacto nos números
- Exemplos das NTs sem mudança: incêndio R$ 7.708 e R$ 12.208; mineração R$ 72.152 e R$ 192.152; 9.1 com R$ 37.500, R$ 59.720 e R$ 77.870. A linha nova só aparece quando a compensação é paga em dinheiro.
- Incêndio de 40 ha (fogo em 15/09/2025, acordo em 18/12/2026), forma "Compensação e clima em dinheiro": linha de R$ 2.247,28 (23,86 ÷ 36,00 hectares-ano), juros de 5,9868% no primeiro ano (meio em 16/03/2026) e de 0,7496% no segundo (meio em 01/11/2026), média de 5,1404%.
- Desmatamento 9.1 com compensação em dinheiro: três anos com 10 hectares-ano cada; R$ 2.111,11 a 13,2882%.
- Mineração: os 12,2401% sobre R$ 352,09 do relato do Cowork vêm de um caso cujas entradas não acompanharam o pedido. Com os mesmos arquivos de caso abertos no pacote publicado e nesta compilação, os números saem iguais (lavra desde 01/03/2024: R$ 395,66 a 12,1929%; lavra desde 10/05/2023 com compensação em dinheiro: R$ 509,87 a 14,5862%).

## Verificações
- Comparação no navegador (NAVEGADOR AUTOMATIZADO): os mesmos cinco casos (incêndio de 40 ha, incêndio com intervalos, duas minerações e o 9.1 com compensação em dinheiro) abertos no pacote publicado e nesta compilação. Memórias em PDF iguais, salvo a citação por módulo da nota do quadro e duas quebras de linha que ela desloca.
- UNITÁRIO: `packages/core/test/v159.test.ts` (8 testes), com os números acima, os pesos de cada ano e a importação sem aviso.
- NAVEGADOR AUTOMATIZADO: `npm run e2e:cliques` confere, nos dois tamanhos de tela e dentro do iframe, que respostas dadas antes da fonte comum a recebem, que a troca da fonte acompanha e que a fonte própria fica.
- NÃO EXECUTADOS: Firefox, WebKit, uso dentro do Claude, celular real, leitor de tela.

## Para a próxima rodada (não feito agora)
1. Quadro "Rito técnico (faixa)": rever o texto " provisória: há dado não apurado que pode mudá-la".
2. Proposta do incêndio: fauna em "O que fica fora da conta" quando a resposta for "não".

## Publicação
Publicada a partir deste código em 19/12/2026, com autorização do usuário: artefato público na versão 1797640401-3ddf, 14 arquivos conferidos por hash. A 1.5.9 do Cowork (1797629574-8903) fica no histórico.
