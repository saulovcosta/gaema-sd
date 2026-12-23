# Calculadora CAOMA de Dano Ambiental: nota de versão 1.5.18

22/12/2026. A calculadora acompanha as NT 026, 027 e 028/2026 revistas nesta data. Esquemas do arquivo: desmatamento 16, incêndio 13, mineração 14. Tabelas iguais às da 1.5.17.

## O que mudou

| Ponto | Antes | Agora | Fonte |
|---|---|---|---|
| Proveito da mineração | Volume vendido × (preço − custo operacional) | Volume vendido × preço, sem desconto dos custos da lavra ilegal. O campo de custo saiu, e a medida passou a se chamar "Receita da venda do minério" | NT 028/2026, seção 3.7; REsp 1.923.855/SC |
| Fi na faixa 3 do desmatamento | Fi sempre igual a 1 | Vale o maior entre 1 e o Fi informado. Os descontos de conduta e a redução motivada continuam fora. Com Fi abaixo de 1, a memória e a ficha dizem que a conta usou 1 e por quê | NT 026/2026, seção 5.9 |
| Isolamento comprovado antes do acordo | Fator do Quadro A5 na linha do tempo até o isolamento, sem mais | O mesmo fator, multiplicado por 1,03 para cada ano entre o isolamento e o acordo, na compensação e no saldo garantido. A memória traz a linha "O projeto começa no acordo, n anos depois do isolamento; a perda foi levada até essa data." | NT 026/2026, seção 4, e nota do Quadro A5 |
| Conta de conferência do fator | Data-base no isolamento | Data-base no acordo, com a perda passada, a futura e o resíduo levados a essa data. A queda do déficit entre o isolamento e o acordo vai ano a ano | NT 026/2026, seções 4 e 5.5 |
| Unidade de conservação | Só a de proteção integral era perguntada | Uma pergunta, três respostas: não, sim de uso sustentável (faixa 2), sim de proteção integral (faixa 3). Vale no desmatamento e no incêndio | NT 026/2026, seção 5.1; NT 027/2026, seção 5 |
| Memória do incêndio sem nexo | Linha "O que o responsável faz" | Linha "Medidas estimadas para a área", sem atribuir a medida a ninguém | NT 027/2026, seção 2.2 |
| Quadro A13, cláusulas do Anexo IV e quesito "j" da NT 028 | Texto das notas anteriores | Texto das notas revistas, comparado por programa | NT 026/2026, Anexo IV; NT 028/2026, Anexo I |

Thur (2007), Molowny-Horas et al. (2018) e o estudo dos 24 métodos não eram citados em nenhum texto da calculadora. Nada havia a retirar.

## Quem abre caso salvo antes

| Situação | O que aparece no alto do caso |
|---|---|
| Mineração com custo operacional preenchido | "Este caso descontava custos. A NT 028 não admite mais o desconto; o proveito foi recalculado." O custo sai do arquivo |
| Desmatamento com isolamento comprovado antes do acordo | Compensação de antes, de agora e o motivo, com a conta do fator |
| Desmatamento na faixa 3 com Fi acima de 1 | Referência do dano moral coletivo de antes, de agora e o motivo |
| Desmatamento ou incêndio com "não" para a proteção integral | Pedido para confirmar em "Enquadrar" se a área está em unidade de conservação de uso sustentável. A faixa e os valores ficam como estavam até a resposta |

## Efeito nos 71 casos

Comparação por programa de todas as peças com as da 1.5.17.

| Casos | O que mudou | Regra |
|---|---|---|
| D03 | Compensação de 2,52 ha para 2,68 ha, de R$ 4.807 para R$ 5.103. Custo de executar de R$ 16.253 para R$ 16.549. Mudam com ela a compensação mínima, o saldo garantido e o carbono previsto do projeto | Isolamento em 10/12/2024 e acordo em 18/12/2026: 0,42 × 1,03^2,02 = 0,446 |
| M03 a M11 e M13 a M15 | Proveito de R$ 72.000 para R$ 180.000. Dinheiro e soma sobem R$ 108.000 | 6.000 m³ × R$ 30,00, sem os R$ 18,00 de custo por metro cúbico |
| M12 | Proveito exigível de R$ 52.000 para R$ 160.000 | A mesma regra, com os R$ 20.000 já restituídos à União |
| M16 | Cálculo incompleto, como antes. Sai da memória a linha do custo | A mesma regra |
| M02 | Mesmo valor, R$ 120.000. Muda o texto da conta e sai a linha do custo zero | A mesma regra |
| D01 a D36 e I01 a I18, menos D03 | Só texto: entra a pergunta do uso sustentável, pendente de confirmação. No incêndio, a faixa 1 definitiva passa a provisória até a resposta. No desmatamento, a ficha e as cláusulas trazem o texto novo do Quadro A13 e do Anexo IV | Pergunta única da unidade de conservação e textos das notas revistas |
| M01 e M17 | Só o texto do quesito "j" | Quesitos da NT 028 revista |

Nenhum caso mudou de situação de bloqueio. Nenhum caso da bateria está na faixa 3 com Fi acima de 1.

## Exemplos das notas

- NT 026, seção 9.1: 5,0 ha, R$ 9.500 por condução e R$ 95.000 por plantio.
- NT 027, seção 6: 0,388 ha, R$ 736, R$ 6.865 e R$ 7.601.
- NT 028, seção 6: 1,465 ha, R$ 2.780, R$ 28.376, R$ 8.074 e R$ 70.854. Com o proveito provado, R$ 120.000, com o preço hipotético de R$ 4,00 por metro cúbico.
- Fator com isolamento no primeiro ano e recuperação em 15 anos: 0,417 na conta. Com o acordo dois anos depois, 0,442. Quatro anos depois, 0,469.
- Referência do dano moral coletivo de R$ 8.756 com Fi 1. Na faixa 3, R$ 10.944 com Fi 1,25 e R$ 8.756 com Fi 0,85. A nota arredonda o primeiro para R$ 10.945.

## Verificações

- UNITÁRIO: 1.049 testes aprovados (núcleo 918, tabelas 52, documentos 47, variáveis 32), 42 deles no arquivo novo `v1518.test.ts`, e `npm run typecheck` sem erros. Na raiz, o `pytest` passou sem falha.
- NAVEGADOR AUTOMATIZADO (Chromium): `e2e:arquivo` 239 de 239, com a pergunta da unidade de conservação nos dois módulos, o caso antigo pendente de confirmação, a mineração com custo antigo, o D03 e o I01, além das conferências da 1.5.17. `e2e` 124 de 124; `e2e:cliques` 40 de 40; `e2e:pecas` 93 de 93; `e2e:artefato` aprovado; `e2e:varredura` 4.517 de 4.517 nos sete casos.
- Frases literais: 149 frases do código constam das notas revistas. Oito tinham mudado nas notas e foram atualizadas. Quadro A13 e quesitos das NT 027 e 028 conferidos linha a linha.
- Precedente: REsp 1.923.855/SC conferido pela ementa em base de terceiros, com o endereço do inteiro teor no portal do STJ. Registro na matriz de conferência de citações.
- NÃO EXECUTADOS: Firefox e Safari (este ambiente só tem o Chromium), celular real, leitor de tela, uso dentro do Claude, pessoas usuárias, roteiros R1 a R10, conferência pelo CAOMA. O inteiro teor do REsp 1.923.855/SC não foi aberto.

## Pontos para decisão do CAOMA

1. Fator do pacote com isolamento antes do acordo. O pacote multiplica o fator publicado no Quadro A5, de duas casas: 0,42 × 1,0609 = 0,446. A conta de conferência, sem o arredondamento do quadro, dá 0,442, e a NT 026, seção 4, escreve "de 0,42 para 0,44". A diferença é o arredondamento do quadro, que a memória declara.
2. Conta simples. A multiplicação por 1,03 foi aplicada só ao fator com ponderação temporal, de projeto permanente. Na conta simples o tempo fica sem ponderação, e o fator segue o do quadro. A nota não distingue os dois números. A regra está na página "Sobre" como leitura do CAOMA.
3. Cenário de adesão e recuperação rápidas da NT 026, seção 9.1 e Anexo V. Os 3,4 ha fecham com a regra nova quando o acordo é do mesmo ano do isolamento. Com o acordo três anos depois do evento, a regra da seção 4 leva a 3,61 ha.
4. Critério do REsp 1.923.855/SC. O julgado fixa a indenização devida à União pelo minério. A nota propõe o mesmo critério para o proveito na reparação ambiental, e a memória cita os dois juntos.

## Limites conhecidos

- O documento de cláusulas traz sete das dez cláusulas do Anexo IV da NT 026, como nas versões anteriores.
- O Quadro A12 do caso mostra o fator do quadro com o acordo na data do isolamento. A célula do caso traz ao lado a compensação levada ao acordo.
- Caso salvo antes fica com a faixa provisória até a confirmação da unidade de conservação.

## Publicação

Publicada em 23/12/2026, com autorização do usuário, na versão `1798041858-c323` do artefato. Os 14 arquivos no ar têm o mesmo hash dos arquivos da compilação testada.
