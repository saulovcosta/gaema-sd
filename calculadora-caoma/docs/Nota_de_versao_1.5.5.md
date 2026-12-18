# Nota de versão 1.5.5 (18/12/2026)

Calculadora CAOMA de Dano Ambiental. Protótipo funcional verificado por testes automáticos. Nada foi conferido pelo CAOMA.

## Problema corrigido
Na 1.5.4, um caso novo de faixa 1 com isolamento comprovado antes do acordo saía com duas contas. A tela "Para a reunião" e o Quadro 5 usavam o pacote do Quadro A5 pela linha do isolamento, e o anexo da memória ignorava o isolamento. No caso de 6 ha (evento em 10/12/2023, isolamento em 10/12/2024, acordo em 18/12/2026), a memória mostrava 2,52 ha e R$ 4.807 num quadro e 3,02 ha e R$ 5.769 em outro. O carbono previsto ficava em zero, e um quadro cobrava R$ 21.606 do clima que outro dava como cumprido em espécie.

## O que mudou
1. Isolamento comprovado na memória inteira (NT 026/2026, seção 5.3): perda passada até o isolamento com déficit integral e, daí em diante, pela trajetória pactuada; perda futura pelo restante da trajetória; marco "tI, isolamento comprovado" e "tR, anos depois de tI"; conferência do fator com data-base no isolamento; "Em linguagem simples" explica o isolamento.
2. Na faixa 1 (e na faixa 2 pré-precificada), o pacote do Quadro A5 é a conta que vale para a área e o custo da compensação. O anexo mostra a contabilidade detalhada como conferência, com a frase pedida e a diferença como arredondamento do quadro (no caso de 6 ha, fator da conta 0,417 contra 0,42 do quadro).
3. Carbono previsto na faixa 1 pelas tabelas da nota: estoque × 3,67 × 90% por hectare de projeto (131,9 tCO₂/ha no cerrado denso, típico e ralo) e 90% do estoque recomposto na área recuperada, com a fonte e "alterar" na tela dos seis dados. Na faixa 1, a proteção permanente e a declaração de não comercialização entram na previsão como obrigações do termo (NT 026/2026, seção 5.1). Nas faixas 2 e 3, campo vazio vira pendência ("Informar a fixação prevista pelo projeto, com parecer.") e o cenário da conta de carbono fica "pendente".
4. Página de rosto: sem a conta repetida e com a linha "Dois desembolsos (seção 8.1)".
5. Resumo para a reunião: uma página no exemplo 9.1, linha do pagamento em dinheiro das parcelas que admitem espécie, item 4 num só parágrafo, encerramento curto.
6. Incêndio e mineração sem arbitramento: "R$ X, mais o dano moral coletivo, que falta arbitrar".
7. Municípios com o nome oficial do IBGE (tabela nova `municipios-ibge-to.json`, 139 municípios, API de localidades consultada em 18/12/2026). A busca do VTN segue pela chave da Receita; a Receita traz "FORTALEZA DO TABOCAO", que o IBGE registra como Tabocão.
8. Fonte do custo sem pontuação dupla. Data do acordo começa com a data de hoje, com a ajuda "Data provável do acordo. Ajuste se for outra." Aviso de outra aba abaixo da primeira pergunta, em texto menor.
9. Frase da ação civil pública com o AgInt no REsp 1.990.643/PR, como nas NTs desta tarde.

## Exemplo 9.1
R$ 67.626 e R$ 17.756; desembolso mínimo de R$ 13.465; saldo climático de R$ 40.370; juros da ação de R$ 2.033,44: sem mudança. Uma mudança visível: a área exigida da compensação passa de 5,03 ha (conta detalhada) para 5,00 ha (Quadro A5), como na NT 026, seção 9.1. O custo não muda, porque o exemplo informa o projeto de 5,0 ha.

## Testes novos
- `packages/core/test/v155.test.ts`: caso de 6 ha, 12 células do Quadro A12, carbono, página de rosto, resumo, incêndio e mineração, municípios e o teste de coerência sobre os exemplos e 20 casos aleatórios de faixa 1 (semente fixa).
- `apps/web/src/exportar/v155.test.ts`: resumo do 9.1 em uma página.

## Não executado
- Firefox e WebKit (não instalados), uso dentro do Claude, celular real, leitor de tela.

## Publicação
Publicada em 18/12/2026, com autorização do usuário: artefato público na versão 1797610182-38d2, 14 arquivos conferidos por hash. A 1.5.4 (1797601071-adf9) fica no histórico.
