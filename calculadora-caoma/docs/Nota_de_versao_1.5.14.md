# Nota de versão 1.5.14 (22/12/2026)

Calculadora CAOMA de Dano Ambiental. Protótipo funcional verificado por testes automáticos. Nada foi conferido pelo CAOMA. Origem: pedido do usuário de 22/12/2026, com as NT 026, 027 e 028/2026 da mesma data e a bateria de 71 casos simulados rodada na 1.5.13.

## O que mudou

1. **Régua única.** O motor de perda e compensação do desmatamento vale nos três módulos. Padrão: projeto com proteção permanente, perda ponderada a 3% ao ano e 24,59 hectares-ano por hectare de projeto. Sem proteção permanente, declarada pelo técnico, volta a conta simples de 20,25, com aviso de que o dano residual não fica satisfeito. A memória abre pela conta em uma frase, e o quadro ano a ano vem depois.
2. **Compensação em dinheiro.** A ponderação da perda passada sai e entram os juros de cada ano. Se os juros somarem menos, a ponderação fica.
3. **Clima nas faixas 2 e 3 do desmatamento.** Sem parecer sobre a fixação, a parcela aparece "a apurar" na tela, na proposta, no resumo, na memória e na ficha, com o valor da emissão integral ao lado. O total passa a soma parcial.
4. **Quadro A5.** 1 ano e 10 anos: 0,34. As interpolações que usam a célula foram refeitas.
5. **Dano moral coletivo.** Afastamento recusado na faixa 3 nos três módulos, inclusive na faixa provisória.
6. **Orçamento por fonte** no incêndio e na mineração (NT 027 e NT 028, seção 3.2). O valor em dinheiro não fica abaixo do custo de quem executa.
7. **Fonte das regras.** Cada regra cita a seção da nota do próprio módulo.
8. **Valor já pago.** Data do pagamento opcional. Com ela, os juros correm sobre o total até essa data e, depois, só sobre o saldo. Sem ela, a linha fica "a apurar".
9. **Unidade de conservação de proteção integral** entre as circunstâncias da faixa 3 do desmatamento (NT 026, seção 5.1). Caso antigo recebe "não apurado", com aviso.
10. **Pendências menores.** Preço do carbono abaixo de US$ 5 bloqueia as peças. Avisos para queima só em pastagem, vereda com outra fitofisionomia e classes do dano moral que não fecham com a área. Data das notas na página Sobre. Espera chamada D nos três módulos.
11. **Caso de versão anterior** é recalculado ao abrir e mostra uma vez o valor antigo, o novo e o motivo.

Esquemas: desmatamento 15, incêndio 12, mineração 13. Nenhum campo obrigatório novo.

## Achado durante a conferência

A NT 026 nova mudou uma linha do Quadro A13, transcrito na ficha interna ("Atualização e juros"). A transcrição foi atualizada.

## Impacto nos números

Comparação do núcleo com o da 1.5.13 nos 71 casos. Nenhum valor do desmatamento mudou. No incêndio e na mineração mudaram 30 casos.

| Caso | Compensação, antes | Compensação, agora | Total, antes | Total, agora |
|---|---|---|---|---|
| I01 | 0,44 ha, R$ 844 | 0,39 ha, R$ 736 | R$ 7.708 | R$ 7.601 |
| I02 | 2,81 ha, R$ 5.343 | 3,26 ha, R$ 6.196 | R$ 12.208 | R$ 13.061 |
| I03 | 1,78 ha, R$ 3.391 | 1,47 ha, R$ 2.812 | R$ 90.506 | R$ 89.926 |
| I04 | 1,78 ha, R$ 3.391 | 1,47 ha, R$ 2.812 | R$ 90.506 | R$ 89.926 |
| I05 | 88,84 ha, R$ 169.484 | 73,66 ha, R$ 140.510 | R$ 4.523.031 | R$ 4.494.056 |
| I06 | 88,89 ha, R$ 169.569 | 73,69 ha, R$ 140.580 | R$ 4.525.293 | R$ 4.496.304 |
| I07 | 1,78 ha, R$ 3.391 | 1,47 ha, R$ 2.812 | R$ 90.506 | R$ 89.926 |
| I08 | 1,78 ha, R$ 3.391 | 1,47 ha, R$ 2.812 | R$ 105.506 | R$ 104.926 |
| I09 | 1,78 ha, R$ 3.391 | 1,47 ha, R$ 2.812 | R$ 90.506 | R$ 89.926 |
| I10 | 1,78 ha, R$ 3.391 | 1,47 ha, R$ 2.812 | R$ 90.506 | R$ 89.926 |
| I11 | 1,78 ha, R$ 3.391 | 1,47 ha, R$ 2.812 | R$ 90.506 | R$ 89.926 |
| I12 | 1,78 ha, R$ 3.391 | 1,47 ha, R$ 2.812 | R$ 90.506 | R$ 89.926 |
| I14 | 1,78 ha, R$ 3.391 | 1,47 ha, R$ 2.812 | R$ 110.506 | R$ 109.926 |
| I16 | 1,78 ha, R$ 6.233 | 1,47 ha, R$ 5.168 | R$ 151.127 | R$ 150.062 |
| I18 | 1,78 ha, R$ 3.391 | 1,47 ha, R$ 2.812 | R$ 85.506 | R$ 84.926 |
| M01 | 2,15 ha, R$ 4.078 | 1,46 ha, R$ 2.780 | R$ 72.152 | R$ 70.854 |
| M02 | 2,15 ha, R$ 4.078 | 1,46 ha, R$ 2.780 | R$ 192.152 | R$ 190.854 |
| M03 | 0,84 ha, R$ 1.593 | 0,66 ha, R$ 1.263 | R$ 138.024 | R$ 137.694 |
| M04 | 0,84 ha, R$ 1.593 | 0,66 ha, R$ 1.263 | R$ 138.024 | R$ 137.694 |
| M05 | 1,11 ha, R$ 2.124 | 0,88 ha, R$ 1.684 | R$ 158.555 | R$ 158.116 |
| M06 | 1,12 ha, R$ 2.135 | 0,89 ha, R$ 1.692 | R$ 158.966 | R$ 158.524 |
| M07 | 0,84 ha, R$ 1.593 | 0,66 ha, R$ 1.263 | R$ 138.024 | R$ 137.694 |
| M08 | 0,84 ha, R$ 1.593 | 0,66 ha, R$ 1.263 | R$ 138.024 | R$ 137.694 |
| M09 | 0,91 ha, R$ 1.729 | 0,72 ha, R$ 1.373 | R$ 155.342 | R$ 154.986 |
| M10 | 1,01 ha, R$ 1.935 | 0,75 ha, R$ 1.422 | R$ 138.366 | R$ 137.854 |
| M11 | 1,28 ha, R$ 2.447 | 0,87 ha, R$ 1.661 | R$ 138.879 | R$ 138.093 |
| M12 | 0,84 ha, R$ 1.593 | 0,66 ha, R$ 1.263 | R$ 118.024 | R$ 117.694 |
| M13 | 0,84 ha, R$ 1.593 | 0,66 ha, R$ 1.263 | R$ 138.024 | R$ 137.694 |
| M14 | 0,84 ha, R$ 1.593 | 0,66 ha, R$ 1.263 | R$ 138.024 | R$ 137.694 |
| M15 | 0,84 ha, R$ 1.593 | 0,66 ha, R$ 1.263 | R$ 138.024 | R$ 137.694 |

I10, I11 e I12 têm os valores de I03. I11 agora recusa o afastamento do dano moral coletivo na faixa 3, e as peças ficam fechadas até a correção. D32 (preço do carbono abaixo de US$ 5) passou a bloquear as peças. D07, D09, D10 e D12 a D17 deixaram de mostrar R$ 0 para o clima.
Sem diferença: I13, I15, I17, M16 e M17.

No exemplo da NT 027, a data do fogo passou a 01/09/2023, três anos antes do acordo, como na nota.

## Verificações
- UNITÁRIO: 871 testes aprovados (núcleo 740, tabelas 52, documentos 47, variáveis 32) e `npm run typecheck` sem erros. Pytest da raiz: 593 aprovados e 1 pulado.
- UNITÁRIO, bateria: 71 casos permanentes. Os esperados do incêndio e da mineração são contados por programa à parte (`packages/core/test/bateria/esperados.py`). Tela, proposta, resumo, memória e ficha comparados em cada caso.
- UNITÁRIO, casos sorteados: 150 por módulo. Compensação em dinheiro nunca abaixo da execução em espécie.
- UNITÁRIO, "sem proteção permanente": a compensação volta aos valores da 1.5.13.
- NAVEGADOR AUTOMATIZADO (Chromium): `e2e` 123 de 123, com axe-core, PDF, Word e arquivo do caso; `e2e:cliques` 40 de 40; `e2e:pecas` 93 de 93, de 360 a 1.700 px; `e2e:artefato` aprovado; `e2e:varredura` 4.515 de 4.515.
- Leitura visual por agente de IA: memória do M03 em PDF e Proposta de D07 e M03 em 1.440 e 390 px.
- NÃO EXECUTADOS: Firefox, Safari, celular real, leitor de tela, uso dentro do Claude, pessoas usuárias, conferência pelo CAOMA.

A varredura achou um travamento criado nesta versão: prazo de recuperação ou de espera com um número absurdo esgotava a memória do navegador na mineração. Incêndio e mineração agora recusam prazo acima de 1.000 anos, como o desmatamento já fazia.

## Observações
- M01 com plantio: R$ 96.449 na calculadora e R$ 96.450 na nota, que soma parcelas já arredondadas.
- I15 (queima só em pastagem): a proposta explica a forma repetida com "sem parecer de ganho adicional", motivo que não corresponde ao caso. Não corrigido.
- Área igual a zero digitada na mineração dá parcelas de R$ 0 na memória. Não corrigido.
- Linha da mineração com início anterior ao início da lavra: os pesos anuais dos juros podem não somar 1. Suspeita pela leitura do código, sem caso que a confirme.
- Memórias com mais páginas por causa do quadro ano a ano: 14 no exemplo 9.1 e até 12 no incêndio e na mineração.

## Publicação
Publicada em 22/12/2026, com autorização do usuário, na versão `1797933448-7926` do artefato. Os 14 arquivos no ar têm o mesmo hash dos arquivos da compilação testada.
