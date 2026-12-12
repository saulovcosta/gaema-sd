# Calculadora CAOMA de Dano Ambiental, versão 1.4.0

Nota de versão de 12/12/2026. Fonte de verdade: NT 026/2026, NT 027/2026 e NT 028/2026, na versão em Word de 12/12/2026. A calculadora é versão de teste, sem conferência do CAOMA, e não tem caráter normativo.

## 1. O que mudou

### Parte A (pendências da 1.3.1, já aplicadas)
- Deduções de outra esfera por tipo, com a base de cada um. Bloqueados, com mensagem: multa administrativa, multa convertida em serviços (Decreto nº 6.514/2008, arts. 141 e 143), multa penal e prestação de serviços à comunidade. Permitidos: Lei nº 9.605/1998, arts. 12, 27, 28, I, e 20, e reparação executada em projeto aprovado pelo órgão ambiental. O A.18 traz a frase fixa sobre a independência das instâncias.
- Restauração ativa com campos obrigatórios: sem eles, "pendente de prova"; com eles, "quitado em espécie".
- Fecho da memória: A.19 nunca vazio; item final "Encerramento" em prosa; documento nunca termina em quadro nem em título. Rodapé só com o endereço e a página; o aviso vai ao "Em resumo" e ao Encerramento. Hífen comum no Word e no PDF.
- Memória vazia: "nenhuma ainda: faltam as entradas do item 3"; diligência da Promotoria local.
- Mineração: aviso da esfera federal (NT 028/2026, seção 2.3) e linha "Gaema, frente de solos degradados" (Portaria GAEMA nº 001/2026, art. 17, IV). Esforço total por hectare no incêndio e na mineração.

### Parte B (menos entradas, mais cliques)
- Respostas conhecidas viram clique: uso atual, município (lista da Receita Federal), aptidão do Valor da Terra Nua, recuperação pactuada (10, 15 ou 25 anos), resultado do marco de cobertura, técnicas, integridade do imóvel (Fi), componentes de conduta (r) e medidas de recuperação do incêndio.
- O valor padrão aparece marcado, com a fonte em letra pequena ("Padrão das notas: ..."). Trocar o valor abre o campo de fonte; quem não troca não informa fonte.
- Botão "Usar padrões das notas" no topo de cada aba. O modo inicial é o simples; o completo continua com todos os campos editáveis.

### Parte C (desmatamento)
- C1. A faixa é o passo 1, com áreas por regime, uso atual, circunstâncias por clique e a faixa e o motivo no topo da tela, atualizados a cada clique. Lavoura leva à faixa 2.
- C2. Pacote da faixa 1: Quadro A5 (linha do tempo até o isolamento, coluna da recuperação pactuada), custo e estoque do Quadro A7, câmbio de referência, Valor da Terra Nua do município (tabela de 2026 da Receita Federal; fora dela, a média da NT 026, seção 7.2, com aviso), condução da regeneração salvo lavoura, clima em espécie pela conta de carbono, proveito "não apurado", garantia por servidão averbada e vencimento antecipado, monitoramento remoto com vistoria amostral.
- C3. Técnicas combinadas nas três abas, por caixas de seleção com o percentual da área; a soma precisa dar 100%.
- C4. Sem pergunta sobre a convenção temporal: projeto permanente (padrão) usa desconto de 3%; "sem proteção permanente" usa a regra simples. A memória declara a convenção em uma frase.
- C5. Dano moral coletivo: componentes de r por caixas de seleção, teto de 0,25, trava de 35% com Fi; provisórios marcados como "exigível no marco se não confirmado", com a diferença em reais. Faixa 3 sem Fi nem r.
- C6. R1 com o dano moral coletivo; excedente convertido primeiro na parcela do dano moral coletivo e depois nas demais, em hectares.
- C7. Compensação mínima (coluna de 10 anos), saldo garantido, efeito do marco de cobertura e Quadro A12 do caso.
- C8. Dois desembolsos lado a lado, ambos com o dano moral coletivo.
- C9. Acordo e ação civil pública em horizonte comum, em hectares-ano e em reais.
- C10. Quadro de leitura ao lado dos valores dos Quadros A8 e A9, com "base e composição diferentes"; nada se soma.
- C11. Memória em Word e PDF com faixa e motivo, técnicas e percentuais, convenção temporal, componentes de r e situação, R1 com o dano moral coletivo, excedente convertido, compensação mínima e saldo garantido, Quadro A12 e os dois desembolsos.
- Texto em linguagem simples, no "Em resumo" das três memórias, com os números do caso, pelas perguntas do roteiro do Anexo V da NT 026/2026.

## 2. Números dos testes (UNITÁRIO, executados em 12/12/2026)

| Teste | Esperado (prompt e notas) | Obtido |
|---|---|---|
| D1 (a) compensação | 5,0 ha (R$ 9.500) | 5,0 ha (R$ 9.500) |
| D1 (a) clima | 1.468 tCO₂ (R$ 40.370) | 1.468 tCO₂ (R$ 40.370) |
| D1 (a) dano moral coletivo | R$ 8.756 | R$ 8.756 |
| D1 (a) desembolso / esforço / R1 | R$ 58.126 / R$ 86.626 / 1,00 | R$ 58.126 / R$ 86.626 / 1,00 |
| D1 (b) compensação e clima | 5,0 ha; 1.981 contra 1.468 tCO₂ | 5,0 ha; 1.981 contra 1.468 tCO₂ |
| D1 (b) desembolso / esforço / R1 | R$ 17.756 / R$ 46.256 / 0,30 | R$ 17.756 / R$ 46.256 / 0,30 |
| D1 (b) saldo garantido | 0,7 ha (5,0 − 4,3) | 0,7 ha (5,0 − 4,3) |
| D1 (c) compensação | 3,5 ha (R$ 6.650) | 3,5 ha (R$ 6.650) |
| D1 (c) dano moral coletivo (trava) | R$ 5.691 | R$ 5.691 |
| D1 (c) desembolso / esforço / R1 | R$ 14.691 / R$ 40.341 / 0,25 | R$ 14.691 / R$ 40.341 / 0,25 |
| D1 (c) toneladas creditáveis | 1.783 tCO₂ | 1.783 tCO₂ |
| D1 (d) dois desembolsos | R$ 67.626 contra R$ 17.756 | R$ 67.626 contra R$ 17.756 |
| D1 (e) Quadro A12, 1 ano | R$ 6.644 / R$ 7.972 / R$ 10.250 | iguais |
| D1 (e) Quadro A12, 3 anos | R$ 8.162 / R$ 9.491 / R$ 11.958 | iguais |
| D1 (e) Quadro A12, 5 anos | R$ 9.870 / R$ 11.199 / R$ 13.667 | iguais |
| D1 (e) Quadro A12, 10 anos | R$ 14.806 / R$ 16.134 / R$ 18.412 | iguais |
| D2 incêndio | R$ 844; cerca de R$ 7.708 | R$ 844; R$ 7.708 (R$ 771/ha) |
| D2 mineração | R$ 4.078; R$ 41.620; R$ 72.152; R$ 109.694 | iguais (R$ 36.076/ha e R$ 54.847/ha) |
| D2 desmatamento, configuração anterior | R$ 37.500; R$ 59.720; R$ 77.870 | iguais |
| D3 área zero | não derruba o cálculo | sem compensação, sem R1 |
| D3 faixa 3 | sem r nem Fi | referência de R$ 8.756 com Fi 0,85 e quatro componentes marcados |
| D3 dano moral coletivo acima do limite | conversão em hectares | limite R$ 5.000; excedente R$ 15.000; 7,89 ha pela parcela do dano moral coletivo |
| D3 marco de cobertura não atingido | implantar a diferença | 0,7 ha; trajetória lenta, 2,0 ha; atingido, 0 |
| D3 técnicas somando 90% | bloqueia | erro nas três abas |
| D3 50% condução e 50% plantio em 10 ha | 5 × 1.898 + 5 × 19.375 | 5 × 1.898,15 + 5 × 19.374,87 = R$ 106.365 |
| D3 deduções da Parte A | bloqueadas e permitidas | quatro bloqueadas com mensagem; cinco abatidas com a base legal |
| D4 varredura | nenhuma parcela material com percentual de redução | só as multiplicações permitidas: Fi × (1 − r) do dano moral coletivo, desconto do fator de compensação, quadro de sensibilidade e margem do gráfico |
| D5 páginas | nenhuma termina com título; última com o Encerramento; PDF e Word iguais | conferido por extração de texto nas três memórias |

Totais executados: UNITÁRIO, 342 testes aprovados. NAVEGADOR AUTOMATIZADO, 115 de 115 conferências (com axe-core) e página de artefato aberta fora do Claude com todas as conferências aprovadas, inclusive o download. Testes do projeto em Python: 593 aprovados, 1 pulado. NÃO EXECUTADO: download dentro do Claude (só simulado pelo canal do artefato).

## 3. Divergências entre o pedido e as notas (valem as notas)
1. Valor da Terra Nua médio: a NT 026, seção 7.2, cita cerca de R$ 5.840/ha (pastagem plantada), R$ 3.980/ha (preservação) e R$ 7.970/ha (lavoura boa), e o exemplo usa R$ 5.837/ha. A tabela de 2026 publicada pela Receita Federal em 25/09/2026 (74 municípios do Tocantins) dá médias simples de R$ 5.893,06, R$ 3.952,04 e R$ 8.082,83. A calculadora usa o valor do município pela tabela da Receita e, fora dela, a média citada pela nota.
2. Câmbio de referência: a NT 026 manda usar "o de referência divulgado com a calculadora", sem dar o número. Adotou-se a PTAX de venda do Banco Central de 30/11/2026 (R$ 5,5501). Os exemplos das notas usam R$ 5,50.
3. Faixa 1: além dos critérios do pedido, a NT 026, seção 5.1, exige potencial de regeneração indicado no diagnóstico mínimo. O critério foi mantido.
4. Fi: a nota fixa só os extremos (0,85 e 1,25). A tela oferece também 1,0, fator neutro do exemplo, e "outro valor".
5. Quadro A5: a nota traz as linhas de 1, 3, 5 e 10 anos. Para tempo entre linhas, usa-se a linha seguinte (regra da calculadora, registrada nas regras de aplicação).
6. Créditos de carbono do pacote: 132 tCO₂/ha no projeto e 90% do estoque na área recuperada são hipóteses do exemplo (Quadro A11), não padrões; não são preenchidos pelo botão de padrões.
7. Dano moral coletivo: no desmatamento entra no desembolso e no R1 (NT 026, seções 7.2 e 8.1); no incêndio e na mineração continua fora da soma, porque as NT 027 e 028 não trazem referência de arbitramento.
8. A NT 027 escreve "× 10⁻³" na equação do clima; a calculadora mantém "÷ 1.000", como pedido na 1.3.0.
9. Páginas: com o conteúdo novo exigido (pacote, componentes de conduta, saldo garantido, Quadro A12, dois desembolsos, outras referências e linguagem simples), a memória do exemplo 9.1 tem 18 páginas. A meta de cerca de 13 não foi alcançada sem cortar conteúdo.

## 4. Pendências de decisão (não implementadas por conta própria)
1. Pesos de r (0,10, 0,05, 0,05 e 0,05) e o tratamento dos componentes provisórios.
2. Indicador e ano do marco de cobertura por fitofisionomia.
3. Capacidade do Radar Ambiental para o monitoramento da faixa 1.
4. Formato de garantia que o CSMP aceite.
5. Fonte e periodicidade do câmbio de referência (adotada, por ora, a PTAX de venda do último dia útil do mês anterior à versão).
6. Fixação de carbono por hectare de projeto e fração do estoque recomposta para o pacote (hoje só por informação do caso).
7. Valores intermediários de Fi e as classes de Fv, que a nota não define.
