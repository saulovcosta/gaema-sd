# Nota de versão 1.5.7 (18/12/2026)

Calculadora CAOMA de Dano Ambiental. Protótipo funcional verificado por testes automáticos. Nada foi conferido pelo CAOMA.

## O que mudou
1. Os três módulos mostram as mesmas três etapas no menu, em todas as faixas: "Enquadrar", "Dados do caso" e "Proposta". O cálculo detalhado fica em "Ver o cálculo e ajustar", com os indicadores de pendência de cada passo.
2. Incêndio, etapa "Enquadrar": circunstâncias da faixa com respostas em bloco e evidência única ("Responder pelo padrão da faixa 1"), área cumulativa queimada e origem do fogo com a fundamentação técnica do nexo.
3. Incêndio, etapa "Dados do caso" na faixa 1: as seis entradas da NT 027/2026, seção 1 (data do fogo, data do acordo, que começa em hoje, área queimada de cada estrato, fração dos serviços perdida, tempo de regeneração e massa de material combustível), mais o município. Cada campo leva a ajuda "Vem do parecer, que na faixa 1 pode basear-se em imagens (NT 027/2026, seção 5)." Custos de combate, proveito, técnica de recuperação e dano moral coletivo ficam no ajuste.
4. Mineração, etapa "Enquadrar": circunstâncias da faixa e as perguntas da água (carreamento ou alteração do leito, mercúrio ou outro tóxico, rejeitos, contaminação) com respostas em bloco. Etapa "Dados do caso" na faixa 1: área de cada componente, vegetação que havia, volume extraído, datas do início da lavra e do acordo, anos até a reconformação, tempo de recuperação depois dela e município, com a ajuda "Vem do parecer, que na faixa 1 pode basear-se em imagens e em vistoria simples (NT 028/2026, seção 5)." Proveito, pagamentos à União e dano hídrico ficam no ajuste, com as pendências visíveis na proposta.
5. Nas faixas 2 e 3, "Dados do caso" reúne os passos do cálculo em blocos, sem mudar o que é exigido. Vale também no desmatamento.
6. Incêndio e mineração, etapa "Proposta": "Para a reunião" (o que fazer, quanto pagar, custo estimado de executar, o que fica pendente e a linha da ação civil pública), memória de cálculo na tela recolhida, ficha interna separada com o campo "Alternativa escolhida e motivação", e botões do resumo para a reunião e da ficha interna em PDF. Sem o dano moral coletivo arbitrado, a proposta diz que ele ainda falta arbitrar.
7. Incêndio sem nexo fundamentado: a proposta mostra "Proposta bloqueada: falta o nexo causal", a pendência e a diligência, e mantém a conta visível.
8. Memória do incêndio e da mineração com página de rosto (município, faixa, o que o responsável faz, desembolso, esforço total, pendências e diligências, decisões do órgão de execução).
9. Ficha interna dos módulos: formas de cumprir lado a lado, linha da ação civil pública, calendário, alternativa escolhida ("A preencher antes da juntada" quando vazia) e a frase: margens fora dos autos até a celebração (NT 027/2026, seção 2.3, ou NT 028/2026, seção 2.4) e juntada da ficha com a motivação, no controle do Conselho Superior, como prevê a NT 026/2026, seção 8.1.
10. Esquemas do incêndio e da mineração 10 (campos `municipio` e `alternativaEscolhida`). Arquivo antigo abre com o município em branco e a alternativa vazia.

## Números que não mudaram
- NT 027: R$ 7.708; com perda final de 20%, 12 ha-ano, 2,81 ha de compensação e R$ 12.208.
- NT 028: R$ 72.152; com proveito provado, R$ 192.152.
- Exemplo 9.1 e caso de 6 ha da 1.5.6: sem mudança.

## Casos novos de faixa 1 (navegador automatizado, 1280 px e 390 px)
- Incêndio de 50 ha, fogo em 10/09/2025, acordo em 18/12/2026: 9 cliques do início à proposta. Compensação de 3,70 ha; custo estimado de executar R$ 7.065; parcela climática em dinheiro R$ 13.511. A recuperação da própria área fica pendente de orçamento, como no exemplo da NT 027.
- Mineração de 1,5 ha, lavra desde 10/06/2024: 7 cliques. Custo estimado de executar R$ 61.593 (plano R$ 60.000 e compensação R$ 1.593); parcela climática em dinheiro R$ 4.431; proveito pendente de prova, com diligência.
- No "Enquadrar" da mineração a faixa aparece provisória até a área ser informada em "Dados do caso"; a faixa do topo diz isso. Na proposta, o caso fica na faixa 1.

## Divergências e escolhas, para decisão do usuário
1. Mercúrio "não apurado": o pedido diz "pendente de perícia". A NT 028/2026, seção 3.5, manda à perícia o indício de tóxico. A calculadora mantém: com "sim", a contaminação exige perícia e a faixa é 3; com "não apurado", a parcela fica pendente de prova, com a diligência de triagem do método de beneficiamento, e a faixa fica provisória. Nos dois casos a parcela nunca vale R$ 0.
2. Incêndio: a NT 027, seção 1, lista seis entradas. A tela de dados pede também a fração que não voltará (r) e a formação de cada estrato, porque a conta da perda e os fatores de combustão dependem delas.
3. Faixa 1 dos dois módulos: a tela de dados pede ainda a técnica e a formação da compensação (custo pela Portaria Ibama nº 118/2022, corrigida pelo IPCA) e, na mineração, o orçamento do plano por hectare e o estoque de carbono. Sem eles, a proposta fica com parcelas pendentes.
4. Mineração: a reconformação entra como anos do acordo à conclusão (D), como no modelo atual, e não como data.
5. A juntada da ficha com a motivação e o controle do Conselho Superior vêm da NT 026/2026, seção 8.1. As NT 027 e 028 dizem só que as margens ficam na ficha até a celebração; a frase dos módulos cita as duas fontes.

## Correções encontradas na rodada
- Arquivo de travas: a dependência `regexp.prototype.flags` estava registrada como 1.5.6, por troca automática de versão em rodada anterior, embora o pacote baixado seja o 1.5.4. Corrigido para 1.5.4.
- Seção de documentos repetida na proposta dos módulos (mesmo nome e mesmos identificadores): a segunda passou a "Resumo para a reunião e ficha interna", com identificadores próprios.
- O município dos módulos era coletado e não saía em documento algum: passou à página de rosto.
- Resumo do incêndio em duas páginas: o resumo dos módulos passou a listar as parcelas pendentes pelo nome, agrupadas por estado ("Pendentes de prova, com a diligência na memória de cálculo: ..."), com a pendência do nexo por inteiro; a tela mostra a diligência de cada uma. Em todos os módulos, com uma parcela só paga em dinheiro, o quadro de uma linha deu lugar à frase "Parcela paga em dinheiro: ..."; e o custo de executar com uma parte só deixou de repetir o valor entre parênteses. Os resumos dos exemplos das NT 027 e 028 e dos casos novos saem em uma página (teste `apps/web/src/exportar/v157.test.ts`).
- Frase do incêndio na etapa "Dados do caso": o resumo "Elas não dispensam o diagnóstico" deu lugar ao texto da NT 027, seção 1: "As entradas não dispensam o diagnóstico, a prova e a conferência do enquadramento".

## Item F (desempenho)
Não feito. Pacote principal: 1.037.598 bytes (306,4 KB comprimido no artefato), 16 KB a mais que a 1.5.6.

## Não executado
Firefox e WebKit, uso dentro do Claude, celular real, leitor de tela. A NT 028 das 13h30 não veio anexa: a conferência usou a da tarde.

## Publicação
Publicada em 18/12/2026, com autorização do usuário: artefato público na versão 1797621048-b0fc, 14 arquivos conferidos por hash. A 1.5.6 (1797615432-196b) fica no histórico.
