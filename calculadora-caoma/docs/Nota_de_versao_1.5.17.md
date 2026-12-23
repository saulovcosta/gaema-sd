# Calculadora CAOMA de Dano Ambiental: nota de versão 1.5.17

22/12/2026. Só correções. Fórmulas, esquemas e tabelas iguais aos da 1.5.16.

## O que mudou

| Ponto | Antes | Agora |
|---|---|---|
| Resumo para a reunião no incêndio sem nexo causal fundamentado | Saía com obrigação, valor e pedido na ação civil pública, com o nexo em uma linha do item 3 | Bloqueado pela mesma condição e com a mesma mensagem da proposta, com link para "Enquadrar" (Lei nº 14.944/2024, art. 45, § 2º; NT 027/2026, seção 2.2) |
| Proposta de compromisso sem nexo | Os botões PDF e Word baixavam um documento só com o aviso | Botões desativados, com o motivo ao lado |
| Exemplos da NT 027 | Abriam com a proposta bloqueada | Abrem com a proposta liberada. O nexo é dado hipotético, identificado como tal no campo |
| Tela da proposta com redução ou afastamento do dano moral coletivo recusado (D21 e D23) | A memória na tela mostrava valores calculados | "A apurar", como nas peças, com a lista do que falta no alto |

Sem nexo, a memória, a ficha e os quesitos continuam disponíveis, porque estimam a extensão do dano sem imputá-lo.

## Causa do problema em D21 e D23
A tela consultava só os erros do cálculo. As peças consultavam também os erros do pacote, onde fica a recusa da redução ou do afastamento. Uma função única (`bloqueioDoDesmatamento`) passou a decidir para a tela e para as peças. No incêndio, `bloqueioParaResponsavel` decide para a proposta e para o resumo.

## Efeito nos 71 casos
Nenhum valor mudou. Na comparação por programa de todas as peças com as da 1.5.16, só quatro mudaram: o resumo de I01, I02, I07 e I17, os casos sem nexo fundamentado. Nos exemplos da NT 027, os valores continuam 0,388 ha, R$ 736, R$ 6.865 e R$ 7.601.

## Verificações
- UNITÁRIO: 1.005 testes aprovados (núcleo 874, tabelas 52, documentos 47, variáveis 32), 14 deles novos, e `npm run typecheck` sem erros. Na raiz, o `pytest` passou sem falha.
- NAVEGADOR AUTOMATIZADO (Chromium): `e2e:arquivo` 196 de 196. Entram os 14 casos incompletos, com todos os blocos e todas as abas abertos e nenhum número do motor na tela, os quatro casos sem nexo, os seis exemplos liberados, sete larguras de 360 a 1.700 px e axe-core sem violação em 390 e 1.300 px. `e2e` 124 de 124; `e2e:cliques` 40 de 40; `e2e:pecas` 93 de 93; `e2e:artefato` aprovado; `e2e:varredura` 4.515 de 4.515 nos sete casos.
- Contraprova: com a condição antiga da tela, o teste de vazamento falha em D21 e D23 e acusa R$ 17.180, R$ 38.786 e R$ 31.409.
- NÃO EXECUTADOS: Firefox e Safari (este ambiente só tem o Chromium), celular real, leitor de tela, uso dentro do Claude, pessoas usuárias, roteiros R1 a R10, conferência pelo CAOMA.

## Limites conhecidos
- O teste de vazamento desconsidera as constantes da nota citadas na ajuda (24,59 e 20,25), os números informados no caso e os inteiros abaixo de 100, que se confundem com seção, ano e prazo.
- Sem nexo, a página de rosto da memória preliminar mantém a linha "O que o responsável faz" e os valores. A memória fica fora da regra, que alcança as folhas destinadas ao responsável.
- Cópia do exemplo guardada no aparelho antes desta versão continua sem o nexo.

## Publicação
Publicada em 22/12/2026, com autorização do usuário, na versão `1797986293-fc5a` do artefato. Os 14 arquivos no ar têm o mesmo hash dos arquivos da compilação testada.
