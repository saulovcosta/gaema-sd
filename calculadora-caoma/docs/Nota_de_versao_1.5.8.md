# Nota de versão 1.5.8 (18/12/2026)

Calculadora CAOMA de Dano Ambiental. Protótipo funcional verificado por testes automáticos. Nada foi conferido pelo CAOMA. Conferência feita com as NT 026, 027 e 028/2026 de 18/12/2026, fim da tarde.

## O que mudou

### A. Parcelas sem indício e dano moral coletivo
1. Incêndio, etapa "Dados do caso": "Houve gasto de combate comprovado?", "O fogo trouxe vantagem econômica com indício nos autos?" e "Há mortandade expressiva de fauna constatada?". Mineração: "A lavra trouxe vantagem econômica com indício nos autos?"; com "sim", a tela pede volume vendido, preço e custo.
2. "Não" com fonte: estado "sem indício: fora da conta, sem quitação", fora da memória parcial. "Não apurado": pendente de prova, com a diligência. "Sim": pede os valores.
3. Dano moral coletivo nos três módulos: "a arbitrar pelo órgão de execução" (fora da memória parcial e das pendências de prova), "arbitrado" e "afastado por decisão motivada". Na proposta: "Dano moral coletivo: a arbitrar, com motivação".
4. Rótulos dos estados: quantificada, não se aplica, sem indício, pendente de prova, exige perícia, a arbitrar. O menu diz "nenhum campo obrigatório em aberto", e não mais "sem pendências".

### B. Primeira tela mais leve (três módulos)
1. Caso em branco: "Enquadramento pendente: faixa 3 ainda não descartada", sem a lista das perguntas. Depois da primeira resposta, a faixa e o motivo, como antes.
2. Uma só lista por tela, recolhida com a contagem ("Diligências para itens não apurados (N)"), no lugar de "Dados pendentes e diligências" e "Pendências e avisos deste passo".
3. "Fonte comum desta etapa" (ficha remota do Radar Ambiental, CAR, auto de infração, vistoria, declaração sujeita a conferência, laudo, outra), que vale para cada resposta; "+ fonte própria deste item" recolhido em cada pergunta; "não apurado" dispensa fonte.
4. "Responder pelo padrão da faixa 1" usa a fonte comum, lista as respostas alteradas e tem "Desfazer". A ajuda diz que a fonte comum não confirma o que ela não mostra.
5. Links de pendência com os nomes das três etapas ("Ir a Dados do caso"); pendência da mesma tela sem link.
6. Saíram da tela "só registra", "condiciona: ..." e "entra na conta". A classificação continua em `docs/CAMPOS.md`.
7. Incêndio: "A vegetação nativa queimada, somadas as áreas contíguas e da mesma propriedade, chega a 2.000 ha?" (sim, não, não apurado), com a área somada opcional; a soma dos estratos confere a resposta e avisa o conflito. A formação savânica respondida em "Enquadrar" preenche a do estrato, editável.

### C. Textos de regra e motor
1. Termos iniciais por parcela (NT 026/2026, seções 3.5 e 5.5), com o texto pedido, marcado como leitura do CAOMA. Data em que o proveito se realizou (padrão: a data do evento) nos três módulos; juros do proveito desde ela. Coluna "Juros desde" no quadro de correção e juros da memória e da ficha.
2. Regra simples: a perda interina com 20,25 hectares-ano por hectare de projeto em 30 anos; o dano residual exige projeto com proteção permanente, na razão de 1 ÷ 0,9. Na proposta dos módulos, os hectares do dano residual saem com "proteção permanente, averbada".
3. Recuperação: texto novo da regra e da mensagem; no desmatamento, em "Ver o cálculo e ajustar", a circunstância "Recuperação no local inviável, demonstrada em laudo" tira o caso da faixa 1 e registra a hipótese, sem valor substitutivo.
4. Afastamento do dano moral coletivo: a trava da faixa 3 vale só no desmatamento; o motor já era assim, e o texto passou a dizê-lo.
5. Atribuição: "A faixa define o rito. A atribuição se apura por critérios próprios, e um resultado não determina o outro."
6. Autonomia das notas: nenhum documento do incêndio ou da mineração cita a NT 026/2026 (preço do carbono pela seção do módulo; juntada da ficha "como no módulo de desmatamento desta calculadora").
7. Trajetória antes do acordo: "trajetória observada; sem medição, a premissa do Quadro A5, conferida no marco de cobertura". O déficit medido no acordo, informado em "início antecipado", já prevalecia.
8. Parcela climática em quatro linhas na memória e na ficha dos três módulos: emissão, remoção prevista, remoção verificada (zero na data do acordo) e saldo garantido.
9. Fatores de emissão: "NT 027/2026, seção 3.5". Campos além da seção 1 com "Usado na conta" e a seção. Mercúrio e reconformação conforme as decisões abaixo.

### D. Recuperação da área queimada na faixa 1
Com "Proteção contra novo fogo e condução da regeneração natural", o custo de referência é a área queimada × o custo de condução da Portaria Ibama nº 118/2022 corrigida, da formação atingida, com a fonte; o orçamento do caso prevalece. Outra técnica pede orçamento.

### E. Documentos e proposta
1. Etapa "Proposta" dos módulos: memória (PDF e Word), quesitos, proposta de compromisso, resumo e ficha visíveis, fora do bloco recolhido; a mineração ganhou proposta de compromisso.
2. Proposta: cada obrigação de fazer com hectares, técnica e custo estimado entre parênteses; parcelas em dinheiro; o que fica fora da conta; quadro compacto das formas de cumprir por último, para a última página não ficar só com o encerramento.
3. "Para a reunião" e resumo: as formas de cumprir lado a lado, com a pecúnia, o custo estimado de campo e o esforço total. No resumo, as parcelas em dinheiro vão numa frase, para caber em uma página.

## Decisões aplicadas
1. Mercúrio: na extração de agregados em terra firme sem garimpo, "não apurado" vale "não se aplica (extração de agregados, sem garimpo)" e não segura a faixa 1; no garimpo, "não apurado" fica pendente de perícia e impede a faixa 1.
2. Campos além da seção 1: mantidos, com "Usado na conta" e a seção (NT 027: seções 3.3 e 3.4 para tₑ e r; NT 028: 3.3 e 3.4 para d e r, 3.6 para o carbono, 3.2 para o orçamento). tₑ = 0 e r = 0 só quando o diagnóstico indicar.
3. Reconformação: data prevista de conclusão; D calculado do acordo até ela, com a ajuda "Se a reconformação ocorre logo após o acordo, use a data do acordo". Arquivos antigos e o exemplo da NT 028 seguem com D em anos.

## Impacto nos números
- Exemplos das NTs sem mudança: incêndio R$ 7.708 e R$ 12.208; mineração R$ 72.152 e R$ 192.152; 9.1 com R$ 37.500, R$ 59.720 e R$ 77.870; caso de 6 ha com 2,52 ha ("sim") e 3,01 ha ("não" e "não apurado").
- Caso novo de incêndio de faixa 1 com a técnica "condução": a recuperação deixa de ser pendente e entra pelo custo de referência. Nos 40 ha savânicos, R$ 76.306, e o esforço passa de R$ 14.200 (recuperação pendente) para R$ 90.506. O exemplo da NT 027 não muda, porque descreve "proteção contra novo fogo e monitoramento" sem custo.
- Juros do proveito: sem a data de realização, iguais aos de antes.

## Ponto que depende do usuário (C.1)
O motor não usava o evento como data única para a perda passada convertida em dinheiro: ele não lhe aplicava juros nenhum, porque trata a compensação em dinheiro como custo do projeto na data-base. A contagem de juros por parcela anual, que a NT 026, seção 5.5, apresenta como leitura do CAOMA, ainda não está no motor, e a regra escrita diz isso. Fazê-la pede escolhas que a nota não fixa (data de cada parcela anual dentro do ano, rateio do custo entre os anos). Não criei essa conta sem decisão.

## Verificações
UNITÁRIO, NAVEGADOR AUTOMATIZADO e simulações descritos no relatório da rodada e em `docs/ESTADO.md`. NÃO EXECUTADOS: Firefox, WebKit, uso dentro do Claude, celular real, leitor de tela.

## Publicação
Publicada em 18/12/2026, com autorização do usuário: artefato público na versão 1797626033-9ffe, 14 arquivos conferidos por hash. A 1.5.7 (1797621048-b0fc) fica no histórico.
