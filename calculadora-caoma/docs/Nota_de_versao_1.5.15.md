# Calculadora CAOMA de Dano Ambiental: nota de versão 1.5.15

22/12/2026. Só correções. Esquemas e tabelas iguais aos da 1.5.14.

## O que mudou

| Defeito | Antes | Agora |
|---|---|---|
| Motivo da forma de cumprir repetida | A proposta dizia sempre "sem parecer de ganho adicional", inclusive na queima só em pastagem (I15) e em 15 casos de mineração | O motivo vem do caso: queima só em pastagem, falta de conta de carbono (NT 028, seção 3.6), clima pendente ou já cumprido em outra esfera |
| Componente da mineração com área zero | Aparecia o erro, e a memória trazia recuperação e clima de R$ 0 | As parcelas ficam pendentes. Um componente com zero retém a soma de todos |
| Componente da mineração iniciado antes da lavra | Parte da perda ficava sem juros. No M03, com início um ano antes, os pesos dos anos somavam 0,716 em vez de 1 | Erro de entrada, com as duas datas e o pedido de correção. Corrigida a data, os pesos somam 1 |

Caso salvo com componente anterior ao início da lavra passa a reter a proposta até a correção da data.

## Efeito nos 71 casos
Nenhum valor mudou. Os testes da bateria mantêm os mesmos esperados. Nos 35 casos de incêndio e de mineração, a comparação da memória, da proposta, do resumo e da ficha com a 1.5.14 só achou diferença nas frases de motivo.

## Verificações
- UNITÁRIO: 901 testes aprovados (núcleo 770, tabelas 52, documentos 47, variáveis 32), 30 deles novos, e `npm run typecheck` sem erros.
- NAVEGADOR AUTOMATIZADO (Chromium): `e2e` 123 de 123; `e2e:cliques` 40 de 40; `e2e:pecas` 93 de 93; `e2e:artefato` aprovado; `e2e:varredura` 2.420 de 2.420 nos quatro casos de incêndio e de mineração. A varredura do desmatamento, cujo código não mudou, vale da 1.5.14.
- NÃO EXECUTADOS: Firefox, Safari, celular real, leitor de tela, uso dentro do Claude, pessoas usuárias, conferência pelo CAOMA.

## Publicação
Publicada em 22/12/2026, com autorização do usuário, na versão `1797940196-8259` do artefato. Os 14 arquivos no ar têm o mesmo hash dos arquivos da compilação testada.
