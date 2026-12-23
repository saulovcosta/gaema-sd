# Matriz de conferência de citações: Calculadora CAOMA de Dano Ambiental (base da versão 1.0.0, atualizada nas versões 1.5.0 e 1.5.1)

Documento de apoio interno. Não integra o aplicativo nem acompanha peça alguma. Data da conferência: 11/12/2026. Substitui a matriz da versão 0.3.0 (a 1.0.0 troca os custos de 2018 pela Portaria Ibama nº 118/2022 e trata três conflitos).

Objeto: todo texto que o aplicativo apresenta como literal das NT 026/2026 (desmatamento ilegal), NT 027/2026 (incêndio florestal) e NT 028/2026 (mineração ilegal), o precedente, os dispositivos, os atos normativos e os parâmetros citados em tela, em documento gerado ou em tabela.

Método: comparação por programa (`comparar3.py`, fora do repositório) contra o texto extraído dos arquivos .docx das três notas entregues pelo usuário (a NT 026/2026 na revisão com tE, tA e dA), depois de normalizar espaços, aspas e hífens. As notas não foram copiadas para o repositório. Categorias: idêntico; adaptação declarada; divergente; não localizado. Normas e precedente abertos no portal indicado em cada linha.

Limite: conferência feita por agente de IA. Não equivale a revisão humana nem a conferência do CAOMA.

## 1. Quadro-resumo

| Grupo | Itens | Divergentes ou não localizados | Observação |
|---|---|---|---|
| Vocabulário (Anexo V) | 8 | 0 | 8 idêntico |
| Vocabulário (seção 3.3) | 4 | 0 | 4 idêntico |
| Convenção de compensação (seção 3.3) | 2 | 0 | 2 idêntico |
| Quesitos (Anexo I) | 21 | 0 | 21 idêntico |
| Cláusulas (Anexo IV): título | 8 | 0 | 8 idêntico |
| Cláusulas (Anexo IV): texto | 14 | 0 | 13 idêntico; 1 idêntico na parte da nota |
| Perguntas dos passos (roteiro em linguagem simples) | 27 | 0 | 16 idêntico; 11 adaptação declarada |
| Precedente | 1 | 0 | REsp 2.200.069/MT, inteiro teor no portal do STJ |
| Dispositivos e atos normativos | 12 | 0 | 9 lidos em portal oficial; 3 com texto não aberto (pendências 1 a 3) |
| Parâmetros numéricos | 12 | 0 | Protocolo do CNJ (PDF do Anexo II) e Portaria Ibama nº 118/2022 (cópia da página do DOU) |
| Total | 109 | 0 | |

## 2. Textos apresentados como literais das notas

| Nº | Trecho no aplicativo | Onde aparece | Nota e linha | Resultado |
|---|---|---|---|---|
| 1 | Hectare-ano é um hectare sem os serviços da vegetação durante um ano; mede perda e não é hectare de terra a entregar. | simples.ts, Hectare-ano | NT 026/2026, l. 1257 | idêntico |
| 2 | Déficit é a fração dos serviços que falta, de 0% a 100%. | simples.ts, Déficit | NT 026/2026, l. 1257 | idêntico |
| 3 | Dano interino é a perda durante o tempo em que a área fica degradada. | simples.ts, Dano interino | NT 026/2026, l. 1257 | idêntico |
| 4 | Dano residual é o que não volta mesmo depois da recuperação. | simples.ts, Dano residual | NT 026/2026, l. 1257 | idêntico |
| 5 | Compensação ecológica é a restauração adicional que paga o tempo de perda e o déficit que não volta; soma-se à recomposi [...] | simples.ts, Compensação ecológica | NT 026/2026, l. 1257 | idêntico |
| 6 | Fator de compensação é a quantidade de hectares de projeto necessária para cada hectare degradado. | simples.ts, Fator de compensação | NT 026/2026, l. 1257 | idêntico |
| 7 | Os marcos tE, tA e tR são as datas do evento, do acordo ou do ajuizamento e do fim da recuperação. | simples.ts, Marcos tE, tA e tR | NT 026/2026, l. 1257 | idêntico |
| 8 | Dez anos não são regra: o prazo vem do diagnóstico. | simples.ts, Prazo de recuperação | NT 026/2026, l. 1257 | idêntico |
| 9 | O hectare-ano corresponde à perda integral da função de referência em um hectare durante um ano, ou à combinação equival [...] | simples.ts, Hectare-ano | NT 027/2026, l. 81 | idêntico |
| 10 | O hectare-ano corresponde à perda integral da função de referência em um hectare durante um ano, ou à combinação equival [...] | simples.ts, Hectare-ano | NT 028/2026, l. 81 | idêntico |
| 11 | A convenção dimensiona a compensação da perda interina e não prova, por si, a reposição de perda permanente. | simples.ts, Compensação da perda interina | NT 027/2026, l. 89 | idêntico |
| 12 | A convenção dimensiona a compensação da perda interina e não prova, por si, a reposição de perda permanente. | simples.ts, Compensação da perda interina | NT 028/2026, l. 87 | idêntico |
| 13 | Por convenção do CAOMA, um hectare de projeto, num horizonte total de 30 anos, dos quais 15 de ganho gradual até 90% da [...] | comum.ts, TEXTO_CONVENCAO | NT 027/2026, l. 89 | idêntico |
| 14 | Por convenção do CAOMA, um hectare de projeto, num horizonte total de 30 anos, dos quais 15 de ganho gradual até 90% da [...] | comum.ts, TEXTO_CONVENCAO | NT 028/2026, l. 87 | idêntico |
| 15 | a) Qual a área queimada, por fitofisionomia e por severidade, e em que data provável ocorreu o fogo? Quais imagens foram [...] | quesitos.ts, QUESITOS_INCENDIO | NT 027/2026, l. 317 | idêntico |
| 16 | b) O fogo atingiu área de preservação permanente, reserva legal, vereda, mata de galeria ou unidade de conservação? Em q [...] | quesitos.ts, QUESITOS_INCENDIO | NT 027/2026, l. 319 | idêntico |
| 17 | c) A área queimou nos três anos anteriores? A cicatriz está sobreposta ou é contígua a desmatamento recente? | quesitos.ts, QUESITOS_INCENDIO | NT 027/2026, l. 321 | idêntico |
| 18 | d) Onde está o ponto provável de ignição, e quais elementos o indicam? Houve falha de contenção ou ausência de medida de [...] | quesitos.ts, QUESITOS_INCENDIO | NT 027/2026, l. 323 | idêntico |
| 19 | e) Qual a perda inicial dos serviços da vegetação em cada estrato e em quanto tempo se espera a regeneração? Qual atribu [...] | quesitos.ts, QUESITOS_INCENDIO | NT 027/2026, l. 325 | idêntico |
| 20 | f) Há indício de dano que não voltará, como invasão por gramíneas exóticas ou morte de árvores que não rebrotam? | quesitos.ts, QUESITOS_INCENDIO | NT 027/2026, l. 327 | idêntico |
| 21 | g) Qual técnica de recuperação é adequada a cada estrato, com que custo e com que indicadores de acompanhamento? | quesitos.ts, QUESITOS_INCENDIO | NT 027/2026, l. 329 | idêntico |
| 22 | h) Qual a massa de material combustível por hectare, de onde vem esse valor e como foram compatibilizadas as unidades da [...] | quesitos.ts, QUESITOS_INCENDIO | NT 027/2026, l. 331 | idêntico |
| 23 | i) Quais custos de combate foram suportados, por quem e com que comprovação? | quesitos.ts, QUESITOS_INCENDIO | NT 027/2026, l. 333 | idêntico |
| 24 | j) Há prova de vantagem econômica obtida com o fogo e de alternativa lícita comparável? | quesitos.ts, QUESITOS_INCENDIO | NT 027/2026, l. 335 | idêntico |
| 25 | k) Houve mortandade expressiva de fauna silvestre, ou a queima ficou restrita a pastagem plantada ou palhada? | quesitos.ts, QUESITOS_INCENDIO | NT 027/2026, l. 337 | idêntico |
| 26 | a) Qual a área da cava, das pilhas, dos acessos e dos pátios, em que datas foi aberta e que vegetação havia em cada part [...] | quesitos.ts, QUESITOS_MINERACAO | NT 028/2026, l. 323 | idêntico |
| 27 | b) A lavra atingiu área de preservação permanente, reserva legal, leito ou unidade de conservação? Em que extensão? | quesitos.ts, QUESITOS_MINERACAO | NT 028/2026, l. 325 | idêntico |
| 28 | c) Havia licença ambiental e título minerário? Em que a atividade se afastou deles? | quesitos.ts, QUESITOS_MINERACAO | NT 028/2026, l. 327 | idêntico |
| 29 | d) Qual o volume extraído, por que método foi estimado e com que incerteza? | quesitos.ts, QUESITOS_MINERACAO | NT 028/2026, l. 329 | idêntico |
| 30 | e) Houve uso de explosivo, de mercúrio, de cianeto ou de outro produto químico? Há barramento ou bacia de rejeito? | quesitos.ts, QUESITOS_MINERACAO | NT 028/2026, l. 331 | idêntico |
| 31 | f) Há erosão, instabilidade de taludes ou carreamento de sedimentos para cursos d'água? Em que trecho? | quesitos.ts, QUESITOS_MINERACAO | NT 028/2026, l. 333 | idêntico |
| 32 | g) Quais medidas de urgência são necessárias e qual plano de recuperação é adequado, com uso final, cronograma, indicado [...] | quesitos.ts, QUESITOS_MINERACAO | NT 028/2026, l. 335 | idêntico |
| 33 | h) Em quanto tempo se espera a recuperação depois da reconformação e que fração dos serviços não voltará? | quesitos.ts, QUESITOS_MINERACAO | NT 028/2026, l. 337 | idêntico |
| 34 | i) Qual a área de vegetação efetivamente suprimida, qual o estoque de carbono dela e qual a emissão estimada, segundo o [...] | quesitos.ts, QUESITOS_MINERACAO | NT 028/2026, l. 339 | idêntico |
| 35 | j) Qual o volume vendido, o preço e os custos, com que prova? O que já foi pago à União pela mesma extração, a que títul [...] | quesitos.ts, QUESITOS_MINERACAO | NT 028/2026, l. 341 | idêntico |
| 36 | Cumprimento do projeto de recuperação aprovado | documentos.ts | NT 026/2026, l. 1207 | idêntico |
| 37 | O compromissário obriga-se a executar integralmente o projeto de recuperação aprovado pelo órgão ambiental no processo i [...] | documentos.ts, Cumprimento do projeto de recuperação aprovado | NT 026/2026, l. 1207 | idêntico |
| 38 | Revisão do saldo | documentos.ts | NT 026/2026, l. 1209 | idêntico |
| 39 | O compromissário obriga-se a compensar a perda interina futura estimada na memória de cálculo anexa. Nos marcos de traje [...] | documentos.ts, Revisão do saldo | NT 026/2026, l. 1209 | idêntico |
| 40 | Dano residual | documentos.ts | NT 026/2026, l. 168 | idêntico |
| 41 | O dano residual estimado na memória de cálculo será confirmado no marco de resultado, conforme a medição prevista no pla [...] | documentos.ts, Dano residual | NT 026/2026, l. 1211 | idêntico |
| 42 | Conta de carbono | documentos.ts | NT 026/2026, l. 1181 | idêntico |
| 43 | A parcela climática corresponde à emissão de | documentos.ts, Conta de carbono, trecho 1 | NT 026/2026, l. 311 | idêntico |
| 44 | tCO₂ e será cumprida em dinheiro, em espécie ou de forma mista, conforme a memória de cálculo anexa. Serão creditadas as [...] | documentos.ts, Conta de carbono, trecho 2 | NT 026/2026, l. 1213 | idêntico |
| 45 | conforme medição nos marcos de verificação, pelo método do plano e com parecer técnico; remoções projetadas não equivale [...] | documentos.ts, Conta de carbono, trecho 3 | NT 026/2026, l. 1213 | idêntico |
| 46 | tCO₂, será pago em [•] parcelas. O saldo não fixado até o marco de resultado, em [data], será pago em dinheiro, ao preço [...] | documentos.ts, Conta de carbono, trecho 4 | NT 026/2026, l. 1213 | idêntico |
| 47 | por tonelada, atualizados pelo [índice], o que for maior. A diferença apurada em marco intermediário, em caso de atraso [...] | documentos.ts, Conta de carbono, trecho 5 | NT 026/2026, l. 1213 | idêntico |
| 48 | A parcela climática corresponde à emissão de [•] tCO₂ e será cumprida em dinheiro, em espécie ou de forma mista, conform [...] | documentos.ts, Conta de carbono | NT 026/2026, Anexo IV. A primeira frase é a da nota; o parêntese final é aviso da calculadora quando a cláusula não pode ser preenchida. | idêntico na parte da nota |
| 49 | Conversão do excedente | documentos.ts | NT 026/2026, l. 1215 | idêntico |
| 50 | O desembolso em dinheiro que exceder R$ [•], limite de viabilidade fixado na ficha de negociação, converte-se em obrigaç [...] | documentos.ts, Conversão do excedente | NT 026/2026, l. 1215 | idêntico |
| 51 | Garantia | documentos.ts | NT 026/2026, l. 603 | idêntico |
| 52 | A garantia cobre, em parcelas distintas, o custo da execução substitutiva da recuperação, a compensação vencida e não sa [...] | documentos.ts, Garantia | NT 026/2026, l. 1217 | idêntico |
| 53 | Inadimplemento | documentos.ts | NT 026/2026, l. 1219 | idêntico |
| 54 | Verificado o descumprimento, o Ministério Público notificará o compromissário para manifestação ou saneamento no prazo f [...] | documentos.ts, Inadimplemento | NT 026/2026, l. 1219 | idêntico |
| 55 | Quitação | documentos.ts | NT 026/2026, l. 609 | idêntico |
| 56 | A quitação será dada por obrigação, atributo, polígono e período efetivamente satisfeitos, com ressalva expressa do que [...] | documentos.ts, Quitação | NT 026/2026, l. 1221 | idêntico |
| 57 | Em todos os casos, a memória de cálculo integra o termo como anexo, e as cláusulas remetem a ela para quantidades, prazo [...] | documentos.ts, Quitação | NT 026/2026, l. 1223 | idêntico |
| 58 | Onde e quanto? | passos.tsx | NT 026/2026, l. 1229 | idêntico |
| 59 | Desde quando? | passos.tsx | NT 026/2026, l. 1231 | idêntico |
| 60 | Quanto se perdeu? | passos.tsx | NT 026/2026, l. 1233 | idêntico |
| 61 | Como recuperar? | passos.tsx | NT 026/2026. Redação da calculadora ou junção de letras do roteiro em linguagem simples; não é apresentada como citação. | adaptação declarada |
| 62 | Como compensar esse tempo de perda? | passos.tsx | NT 026/2026, l. 1239 | idêntico |
| 63 | E o clima? | passos.tsx | NT 026/2026, l. 1243 | idêntico |
| 64 | O responsável lucrou? Há dano moral coletivo? | passos.tsx | NT 026/2026. Redação da calculadora ou junção de letras do roteiro em linguagem simples; não é apresentada como citação. | adaptação declarada |
| 65 | Qual o rito e quem atua? | passos.tsx | NT 026/2026. Redação da calculadora ou junção de letras do roteiro em linguagem simples; não é apresentada como citação. | adaptação declarada |
| 66 | Algo foi contado duas vezes? O resultado é plausível? | passos.tsx | NT 026/2026. Redação da calculadora ou junção de letras do roteiro em linguagem simples; não é apresentada como citação. | adaptação declarada |
| 67 | Como acompanhar? | passos.tsx | NT 026/2026, l. 1253 | idêntico |
| 68 | Onde e quanto queimou? | incendio-ui.tsx | NT 027/2026, l. 345 | idêntico |
| 69 | Quem deu causa? | incendio-ui.tsx | NT 027/2026, l. 349 | idêntico |
| 70 | Quanto se perdeu e por quanto tempo? | incendio-ui.tsx | NT 027/2026, l. 351 | idêntico |
| 71 | Como recuperar e compensar esse tempo? | incendio-ui.tsx | NT 027/2026. Redação da calculadora ou junção de letras do roteiro em linguagem simples; não é apresentada como citação. | adaptação declarada |
| 72 | E o clima? | incendio-ui.tsx | NT 027/2026, l. 355 | idêntico |
| 73 | Quem pagou o combate? Houve lucro com o fogo? | incendio-ui.tsx | NT 027/2026. Redação da calculadora ou junção de letras do roteiro em linguagem simples; não é apresentada como citação. | adaptação declarada |
| 74 | Há dano moral coletivo? | incendio-ui.tsx | NT 027/2026, l. 361 | idêntico |
| 75 | Qual o rito e quem atua? | incendio-ui.tsx | NT 027/2026. Redação da calculadora ou junção de letras do roteiro em linguagem simples; não é apresentada como citação. | adaptação declarada |
| 76 | Onde e quanto? | mineracao-ui.tsx | NT 028/2026, l. 349 | idêntico |
| 77 | Quanto foi extraído? | mineracao-ui.tsx | NT 028/2026. Redação da calculadora ou junção de letras do roteiro em linguagem simples; não é apresentada como citação. | adaptação declarada |
| 78 | Quanto se perdeu até o acordo e quanto se perderá até a recuperação? | mineracao-ui.tsx | NT 028/2026. Redação da calculadora ou junção de letras do roteiro em linguagem simples; não é apresentada como citação. | adaptação declarada |
| 79 | Como recuperar? Como compensar? | mineracao-ui.tsx | NT 028/2026. Redação da calculadora ou junção de letras do roteiro em linguagem simples; não é apresentada como citação. | adaptação declarada |
| 80 | A lavra atingiu rio ou área de preservação permanente? Há indício de produto tóxico ou estrutura de rejeitos? | mineracao-ui.tsx | NT 028/2026, l. 351 | idêntico |
| 81 | E o clima? | mineracao-ui.tsx | NT 028/2026, l. 361 | idêntico |
| 82 | O responsável lucrou? | mineracao-ui.tsx | NT 028/2026, l. 363 | idêntico |
| 83 | Há dano moral coletivo? | mineracao-ui.tsx | NT 028/2026, l. 365 | idêntico |
| 84 | Qual o rito e quem atua? | mineracao-ui.tsx | NT 028/2026. Redação da calculadora ou junção de letras do roteiro em linguagem simples; não é apresentada como citação. | adaptação declarada |

Textos do pedido do usuário, que não são citação de nota: o rótulo "Restauração adicional (compensação do tempo de perda)" e a explicação "Soma-se à recomposição no local; não é compensação de reserva legal do art. 66 da Lei 12.651/2012, que não alcança supressão posterior a 22/7/2008." O conteúdo da explicação corresponde à NT 026/2026, seção 3.6, e ao art. 66 da Lei nº 12.651/2012 (item 4.6 abaixo).

## 3. Precedente

| Como citado | Dados na fonte | Fonte | Resultado |
|---|---|---|---|
| Critérios do voto no REsp 2.200.069/MT (contribuição causal, situação socioeconômica, extensão e perenidade do dano, gravidade da culpa e proveito obtido), nos três módulos | REsp nº 2200069 - MT (2024/0266181-2), Rel. Min. Regina Helena Costa, Primeira Turma, julgado em 13/5/2025, DJEN de 21/5/2025; trecho do voto: "a contribuição causal do infrator e sua respectiva situação socioeconômica; a extensão e a perenidade do dano; a gravidade da culpa e o proveito obtido com o ilícito" | https://processo.stj.jus.br/SCON/GetInteiroTeorDoAcordao?num_registro=202402661812&dt_publicacao=21%2F05%2F2025 (aberto nesta sessão, na rodada anterior) | confere |

## 4. Dispositivos e atos normativos

| Nº | Como citado | O que foi lido | Fonte | Resultado |
|---|---|---|---|---|
| 4.1 | Constituição, art. 7º, IV (salário mínimo não serve de unidade) | "vedada sua vinculação para qualquer fim" | Portal da Câmara, publicação original da Constituição | confere |
| 4.2 | Constituição, art. 225, § 3º (multa não abate a reparação) | "independentemente da obrigação de reparar os danos causados" | Idem | confere |
| 4.3 | Constituição, art. 20, III e XI (bens da União diversos do minério, na mineração) | III: rios "que banhem mais de um Estado"; IX: recursos minerais; XI: "as terras tradicionalmente ocupadas pelos índios" | Idem | confere na publicação original |
| 4.4 | Lei nº 14.944/2024, art. 45, § 2º (nexo tecnicamente estabelecido, no incêndio) | "desde que a responsabilidade seja tecnicamente estabelecida por meio de comprovação de nexo causal" | https://www2.camara.leg.br/legin/fed/lei/2024/lei-14944-31-julho-2024-796016-publicacaooriginal-172511-pl.html | confere na publicação original (ver pendência 4) |
| 4.5 | Lei nº 12.651/2012, arts. 7º e 17 (dever de conservação da APP e da reserva legal, no incêndio) | Art. 7º: vegetação de APP "deverá ser mantida pelo proprietário da área, possuidor ou ocupante a qualquer título"; art. 17: reserva legal "deve ser conservada com cobertura de vegetação nativa" | https://www2.camara.leg.br/legin/fed/lei/2012/lei-12651-25-maio-2012-613076-publicacaooriginal-136199-pl.html | confere na publicação original |
| 4.6 | Lei nº 12.651/2012, art. 66 (compensação de reserva legal não alcança supressão posterior a 22/7/2008) | "que detinha, em 22 de julho de 2008, área de Reserva Legal em extensão inferior" | Idem | confere na publicação original |
| 4.7 | Recomendação CNJ nº 145/2023 e nº 156/2024 (Protocolo, Anexo II) | Recomendação nº 145, de 27/9/2023; nº 156, de 3/10/2024, que incluiu o Segundo Escopo como Anexo II | https://atos.cnj.jus.br/atos/detalhar/5278 e /5776 | confere |
| 4.8 | Resolução CPJ nº 003/2026 (atribuição das Promotorias Regionais Ambientais), artigos citados nas notas | Não aberto: ato interno do MPTO. Os artigos e critérios que a calculadora usa foram conferidos só contra os Quadros de atribuição das notas | NT 026/2026, Quadro 4; NT 027/2026, Quadro 2; NT 028/2026, Quadro 2 | pendência 1 |
| 4.9 | Portaria GAEMA nº 001/2026 (frentes de desmatamentos e de solos degradados), artigos citados nas notas | Não aberto: ato interno do MPTO. Conferido só contra as notas | Idem | pendência 1 |
| 4.10 | Portaria Ibama nº 118/2022 (custos mínimos por bioma) | Existência e objeto confirmados em rodada anterior; texto e anexo não abertos | https://www.ibama.gov.br/component/legislacao/?view=legislacao&legislacao=139171 | pendência 2 |
| 4.11 | Decreto nº 97.632/1989 e Lei nº 8.176/1991 (citados nas notas, não na tela) | A calculadora não os cita em tela; só aparecem pela nota | não aplicável | não citado |
| 4.12 | Resolução CNMP nº 179/2017 e Resolução Conjunta CNJ/CNMP nº 10/2024 | A calculadora não os cita em tela | não aplicável | não citado |

## 5. Parâmetros numéricos

| Parâmetro | Valor | Texto da fonte | Fonte | Resultado |
|---|---|---|---|---|
| Preço mínimo de referência | US$ 5,00/tCO₂e | "valor de referência US$ 5,00/tCO2" (Fundo Amazônia) | PDF do Anexo II do Protocolo do CNJ | confere |
| Fator carbono para CO₂ | 3,67 | "fator de conversão, igual a 3,67" | Idem | confere; o Quadro A7 da NT 026/2026 agora também usa 3,67 (146,5 tCO₂/ha) |
| FC savanas e campos / florestas | 0,73 / 0,32 | "de 0.73" / "é de 0.32" | Idem; NT 027/2026, seção 3.5 | confere |
| FE savanas e campos / florestas | 1.613 / 1.580 g/kg | "1613 para formações de savanas e campos" / "1580 para formações florestais" | Idem | confere |
| Acréscimo dos demais gases | 6% | "sugere-se um acréscimo de 6%" | Idem | confere |
| Condução da regeneração natural, savânica / florestal | R$ 1.580,50/ha / R$ 2.905,00/ha | "Condução da regeneração natural (formações savânicas) R$1.580,50/ha." / "(formações florestais) R$2.905,00/ha." | Portaria Ibama nº 118/2022, Tabela 3 (Bioma Cerrado); DOU, seção 1, ed. 193, p. 71, 10/10/2022 (cabeçalho "Publicado em: 10/10/2022, Edição: 193, Seção: 1, Página: 71"), lida em cópia impressa da página do DOU hospedada em car.agricultura.sp.gov.br; a página in.gov.br não exibiu o texto | confere |
| Plantio total de mudas, savânica / florestal | R$ 16.132,50/ha / R$ 15.106,00/ha | "Plantio total de mudas (formações savânicas) R$16.132,50/ha." / "(formações florestais) R$15.106,00/ha." | Idem | confere |
| Semeadura direta, savânica / florestal | R$ 15.561,00/ha / R$ 17.948,50/ha | "Semeadura direta (formações savânicas) R$15.561,00/ha." / "(formações florestais) R$17.948,50/ha." | Idem | confere |
| Período dos dados da Portaria | 2016 a 2019, sem atualização | "dados e informações coletados referentes ao período de 2016 a 2019" | Idem; o texto não traz índice nem fórmula de atualização monetária | confere |
| IPCA, número-índice (base dez. 1993 = 100) | out/2022: 6.407,93; set/2026: 7.695,82; fator 1,2009837810 | valores da série | IBGE, SIDRA, tabela 1737, variável 2266 | confere (versão 1.3.0) |
| Custos da Portaria corrigidos (tabela `custos-portaria-118-ipca`) | Portaria × 1,20098, com centavos (condução savânica R$ 1.898,15) | "Corrigidos pelo IPCA de outubro de 2022, mês da publicação, a setembro de 2026 (fator 1,201), os valores passam a R$ 1.898 e R$ 3.489 para a condução e a R$ 19.375 e R$ 18.142 para o plantio total" | NT 027/2026 e NT 028/2026, seção 3.2 (texto da versão enviada em 11/12/2026); NT 026/2026, Quadro A7 | confere por conta; as notas arredondam ao real, a calculadora mantém os centavos |
| Exemplos refeitos (1.3.0) | incêndio R$ 844; mineração R$ 4.078 e R$ 41.620 | 0,4444 × 1.898,15 = 843,6; 2,1481 × 1.898,15 = 4.077,5; 2,1481 × 19.374,87 = 41.620,4 | Tabela corrigida pelo IPCA | confere; testes `nt027-incendio.test.ts` e `nt028-mineracao.test.ts` |
| Convenção de compensação | 20,25 ha-ano por ha | 15 anos de subida até 90% e 15 no patamar: 6,75 + 13,5 | NT 027/2026 e NT 028/2026, seção 3.3 (texto idêntico nas duas) | confere; teste reproduz 20,25 |
| Limites de faixa e de atribuição | 2.000 ha (incêndio); 2 ha (mineração); 5, 20 e 100 ha (desmatamento) | Seções 5 e quadros de atribuição | As três notas | confere com as notas; atos normativos não abertos (pendência 1) |

Versão 1.3.0, textos próprios da calculadora que remetem às notas (paráfrase, sem aspas): aviso de piso da mineração ("o roteiro simplificado não estima a contaminação, que fica pendente de perícia, e não como zero"; Calculadora de Impactos do Garimpo do MPF como "referência de estrutura", com parâmetros da Amazônia que "não se transpõem ao Cerrado tocantinense") conferido contra a NT 028/2026, seção 3.5, que diz "não estima essa parcela, que fica registrada como pendente de perícia, e não como zero" e "A ferramenta é referência de estrutura, e seus parâmetros, construídos para a Amazônia, não se transpõem ao Cerrado tocantinense": paráfrase fiel; "piso" é palavra da calculadora. Restauração ativa conferida contra a NT 026/2026, seção 5.4, e as NT 027/2026 e NT 028/2026, seção 3.2: paráfrase fiel; "dano moral coletivo" no rol do que a restauração não alcança é regra da calculadora, sem atribuição à nota. Lei nº 9.985/2000, art. 36 (aviso do SNUC): conferido no Planalto em 11/12/2026; o caput limita a obrigação ao "licenciamento ambiental de empreendimentos de significativo impacto ambiental, assim considerado pelo órgão ambiental competente, com fundamento em estudo de impacto ambiental e respectivo relatório - EIA/RIMA": o aviso confere. Os §§ 1º (ADI 3.378) e 3º (redação da Lei nº 15.190/2025) não foram examinados.

Versão 1.3.1, conferidos no Planalto em 11/12/2026: Lei nº 9.605/1998, art. 12 ("O valor pago será deduzido do montante de eventual reparação civil a que for condenado o infrator"), art. 20 (valor mínimo para reparação na sentença penal condenatória), art. 27 ("prévia composição do dano ambiental", salvo comprovada impossibilidade) e art. 28, I (extinção da punibilidade depende de "laudo de constatação de reparação do dano ambiental", ressalvada a impossibilidade); Decreto nº 6.514/2008, art. 141 ("Não caberá conversão de multa para reparação de danos decorrentes das próprias infrações", redação do Decreto nº 9.179/2017) e art. 143, § 1º ("Independentemente do valor da multa aplicada, o autuado fica obrigado a reparar integralmente o dano que tenha causado"). Os textos da calculadora sobre esses dispositivos são paráfrases fiéis. Resultados finais dos exemplos conferidos com as notas enviadas em 11/12/2026: NT 027, Quadro 3 (R$ 7.708; R$ 771/ha) e NT 028, Quadro 3 (R$ 72.152 a R$ 109.694; R$ 36.076 a R$ 54.847/ha).

Versão 1.4.0: Valores de Terra Nua 2026 conferidos no PDF da Receita Federal (tabela-vtn-2026-para-publicacao-6.pdf, publicado em 25/09/2026; 74 municípios do Tocantins; amostra conferida linha a linha contra o texto extraído: Abreulândia, Aliança do Tocantins, Araguaína, Gurupi, Palmas e Tupiratins). Câmbio de referência: PTAX de venda de 30/11/2026, R$ 5,5501, consultada na API do Banco Central (Olinda). Quadro A5 e Quadro A12 da NT 026/2026 de 12/12/2026 conferidos por teste (24 fatores e 12 valores em reais). Exemplo 9.1, pacote da faixa 1: R$ 17.756, R$ 46.256, R1 de 0,30; adesão rápida: R$ 14.691, R$ 40.341, R1 de 0,25; dois desembolsos: R$ 67.626 e R$ 17.756 (NT 026/2026, seções 8.1 e 9.1).

## 6. Pendências e limites

1. Resolução CPJ nº 003/2026 e Portaria GAEMA nº 001/2026: o usuário informa ter relido os dois atos (art. 3º, I, "b", e XIV, da Resolução; art. 4º, caput e I a IV, da Portaria). A calculadora não os abriu: os dispositivos citados na atribuição vêm das notas revisadas e da informação do usuário. [AÇÃO HUMANA: conferir no texto publicado]
2. Portaria Ibama nº 118/2022: conferida na cópia da página do DOU (ver seção 5); a página oficial in.gov.br não exibiu o texto nesta sessão.
3. Leis e Constituição foram lidas na publicação original do portal da Câmara (o portal do Planalto não respondeu). Conferir a redação vigente no Planalto antes de citar em peça. [AÇÃO HUMANA]
4. A Medida Provisória nº 1.276/2024 alterou a Lei nº 14.944/2024; não foi conferido se alterou o art. 45 nem se a medida foi convertida em lei. [VERIFICAR]
5. A NT 026/2026 cita o REsp 2.215.534/MT e outros julgados que a calculadora não usa em tela; não foram conferidos.
6. Os conflitos entre as notas e a especificação estão registrados no próprio aplicativo (lista "Conflitos registrados") e em `packages/core/src/conflitos.ts`. Na versão 1.0.0 nenhum depende de decisão: a soma da supressão irregular (NT 026/2026, seção 8.7), a agregação por pesos (NT 028/2026, seção 3.3) e a faixa 3 do incêndio foram tratadas conforme as notas revisadas.
7. Floresta de transição Cerrado-Amazônia: opção nova na lista de vegetação, sem estoque de carbono nem formação sugerida, porque as notas não trazem esses valores; o estoque vem do parecer.

## 7. Versão 1.5.0 (conferência de 12/12/2026)

Notas usadas: NT 026, 027 e 028/2026 nas revisões de 12/12/2026 entregues pelo usuário (texto extraído fora do repositório). Comparação por programa, depois de normalizar espaços, aspas e apóstrofos.

| Grupo | Itens | Divergentes ou não localizados | Observação |
|---|---|---|---|
| Trechos da seção 2 desta matriz, reconferidos nas notas novas | 84 | 0 | 73 idênticos; 11 adaptações declaradas (títulos de passo); o nº 31 difere só no apóstrofo tipográfico da nota (’), igual no código |
| Quadro A13 da NT 026/2026 (Anexo IV), transcrito na ficha | 32 células | 0 | 32 idênticas |
| Cláusulas do Anexo IV da NT 026/2026 | 9 | 0 | 8 idênticas; a de conta de carbono é idêntica nos trechos fixos, com os números do caso nos campos [•] |

| Ato | O que foi lido | Fonte aberta | Uso no aplicativo |
|---|---|---|---|
| Lei nº 12.527/2011, art. 7º, § 3º | O acesso aos documentos que fundamentam a decisão é assegurado com a edição do ato decisório | planalto.gov.br (página da lei) | Aviso do topo da ficha, em redação do usuário, sem aspas |
| Resolução CMN nº 5.171/2024, arts. 2º, 6º e 7º | Fórmula da taxa legal (Selic sobre IPCA-15 do mês anterior, piso zero), regime de juros simples e incidência sobre o valor atualizado | bcb.gov.br (PDF da resolução) | Regra de correção e juros; fonte das linhas de juros |
| Código Civil, art. 406, § 3º (Lei nº 14.905/2024) | Taxa negativa igual a zero | citado pela NT 026/2026, seção 3.5, e pela resolução | Meses anteriores a ago/2024 |

| Série | Fonte | Conferência |
|---|---|---|
| PTAX de venda diária | Banco Central, SGS série 1 | 4.759 cotações de 02/01/2008 a 11/12/2026, iguais às de um segundo download independente |
| IPCA, número-índice | IBGE, SIDRA, tabela 1737, variável 2266 | nov/2026 = 7.734,33 |
| IPCA, variação mensal | IBGE, via Banco Central (SGS série 433) | até nov/2026 |
| Taxa legal mensal | Banco Central, SGS série 29543 | 29 meses (ago/2024 a dez/2026) conferidos com a fórmula do art. 2º da resolução a partir das séries 29541 e 29542: 0 divergências. O nome das três séries no portal do Banco Central não pôde ser aberto (página carregada por script); a identificação vem da conferência da fórmula |
| Selic acumulada no mês | Banco Central, SGS série 4390 | mês em curso (dez/2026) excluído |

Limite: conferência feita por agente de IA. Não equivale a revisão humana nem a conferência do CAOMA.

## 8. Versão 1.5.1 (conferência de 12/12/2026)

Notas usadas: NT 026, 027 e 028/2026 nas revisões entregues pelo usuário em 12/12/2026, às 19h30 (texto extraído fora do repositório). Comparação por programa (`reconf151.py` e roteiros do Quadro A13 e das cláusulas, fora do repositório), depois de normalizar espaços, aspas e apóstrofos. Quando o trecho do código tem partes variáveis, cada parte fixa com mais de 15 caracteres é procurada na nota.

| Grupo | Itens | Divergentes ou não localizados | Observação |
|---|---|---|---|
| Trechos da seção 2 desta matriz, reconferidos nas notas de 19h30 | 84 | 0 | 72 idênticos; 11 adaptações declaradas (títulos de passo); o nº 48 é idêntico na parte da nota, seguido de nota da calculadora entre parênteses |
| Quadro A13 da NT 026/2026, transcrito na ficha | 36 células (9 linhas) | 0 | 36 idênticas; a linha nova "Atualização e juros" está na quarta posição, como na nota |
| Cláusulas do Anexo IV da NT 026/2026 (inclui "Cumprimento do projeto de recuperação aprovado", nova) | 11 parágrafos | 0 | 9 idênticos; 2 são texto da calculadora (introdução e nota entre parênteses na conta de carbono) |

Correção de erro da versão 1.5.0. Os itens 13 e 14 (convenção de compensação das NT 027 e 028, seção 3.3) foram alterados no código na versão 1.5.0: o final "sem desconto." virou "sem ponderação temporal.", para passar na varredura de margens da memória. A seção 7 registrou esses itens como idênticos sem que fossem. A versão 1.5.1 volta o texto literal da nota ("sem desconto."), trava a frase por teste (`packages/core/test/literais-151.test.ts`) e deixa a varredura da memória aceitar essa frase exata, porque nela "desconto" é o desconto temporal da convenção, e não margem de negociação. A calculadora segue usando "ponderação temporal" só nas explicações próprias, que não são apresentadas como texto da nota.

Limite: conferência feita por agente de IA. Não equivale a revisão humana nem a conferência do CAOMA.


## 9. Complemento da versão 1.5.1: correção, juros e precedente (conferência de 13/12/2026)

| Item | O que foi lido | Fonte aberta | Uso na calculadora |
|---|---|---|---|
| Lei nº 14.905/2024, art. 5º | "Esta Lei entra em vigor na data de sua publicação e produzirá efeitos: I - na data de sua publicação, quanto à parte do art. 2º que inclui o § 2º no art. 406 [...]; e II - 60 (sessenta) dias após a data de sua publicação, quanto aos demais dispositivos." Publicação: DOU de 1º/7/2024. | planalto.gov.br, l14905.htm (navegador automatizado) | Corte entre regimes |
| Lei Complementar nº 95/1998, art. 8º, § 1º | Contagem do prazo de vigência com a inclusão da data da publicação e do último dia do prazo, entrando em vigor no dia subsequente à sua consumação integral | planalto.gov.br, lcp95.htm | Dia 60 = 29/08/2024; efeitos em 30/08/2024 |
| Resolução CMN nº 5.171/2024, arts. 2º, 6º, 7º e 8º | Fórmula da taxa legal; juros simples e pro rata; incidência sobre o valor atualizado; "A taxa legal aplicável nos dias 30 e 31 de agosto de 2024 será aquela divulgada pelo Banco Central do Brasil para o mês de agosto de 2024" (art. 8º, parágrafo único). Publicada no DOU de 30/8/2024. | bcb.gov.br, exibenormativo (Resolução CMN 5171) | Taxa de agosto de 2024 só nos dias 30 e 31 |
| REsp 1.795.982/SP | Recurso Especial 2019/0032658-0; Corte Especial; relator Min. Luis Felipe Salomão; relator para o acórdão Min. Raul Araújo; julgado em 21/08/2024; DJe 23/10/2024. Ementa: a Selic é a taxa de juros de mora do art. 406 do Código Civil (redação anterior à Lei nº 14.905/2024), incidente "na correção monetária e na mora, conjuntamente". | scon.stj.jus.br (pesquisa de jurisprudência, número do processo) | Selic até 29/08/2024, sem cumulação com o IPCA |
| Tema Repetitivo 1.368 do STJ | Corte Especial; paradigma REsp 2.199.164/PR, relator Min. Ricardo Villas Bôas Cueva; julgado em 15/10/2025; acórdão publicado em 20/10/2025; trânsito em julgado em 12/11/2025. Tese: "O art. 406 Código Civil de 2002, antes da entrada em vigor da Lei n° 14.905/2024, deve ser interpretado no sentido de que é a SELIC a taxa de juros de mora aplicável às dívidas de natureza civil, por ser esta a taxa em vigor para a atualização monetária e a mora no pagamento de impostos devidos à Fazenda Nacional." Ementa, item 7: a SELIC, "por englobar juros de mora e correção monetária, evita a cumulação de índices distintos". | processo.stj.jus.br, página de temas repetitivos (tese, órgão, relator e datas); inteiro teor pelo Jusratio, com o endereço oficial do STJ | Fundamento principal da Selic até 29/08/2024 |
| AgInt no AREsp 2.059.743 | Quarta Turma; relator Min. Antonio Carlos Ferreira; julgado em 11/02/2025; DJEN 20/02/2025; número de registro 202200205552. Tese de julgamento, no trecho que a calculadora usa: "Quando não houver cumulação de encargos, deve ser aplicada a Taxa Selic no período de incidência dos juros de mora, deduzido o o [sic] índice do Índice Nacional de Preços ao Consumidor Amplo (IPCA), ainda que as obrigações tenham sido constituídas antes da alteração legislativa". O acórdão transcreve o art. 406, § 3º, do Código Civil: "Caso a taxa legal apresente resultado negativo, este será considerado igual a 0 (zero) para efeito de cálculo dos juros no período de referência." | Conferido no inteiro teor oficial, em 13/12/2026, pelo coordenador do CAOMA, que informou unanimidade, UF de origem (RJ) e a tese completa: no período em que correm só juros de mora, Selic deduzido o IPCA, inclusive para obrigações anteriores à Lei nº 14.905/2024; havendo cumulação, só a Selic; resultado negativo igual a zero pelo art. 406, § 3º, do Código Civil. A sessão do Claude leu o texto no Jusratio (consulta de 13/12/2026) e não conseguiu abrir o SCON ("Request Rejected"): a conferência no inteiro teor oficial é do coordenador, não repetida pela sessão. Endereço oficial: https://processo.stj.jus.br/SCON/GetInteiroTeorDoAcordao?num_registro=202200205552&dt_publicacao=20/02/2025 | Regra da calculadora (leitura do CAOMA): Selic menos o IPCA do mês, negativo igual a zero, no intervalo só de juros. O "negativo igual a zero" vem do art. 406, § 3º, aplicado por analogia. A calculadora cita "/RJ" e "unânime" por informação do coordenador, que conferiu o inteiro teor oficial |
| Súmula 43 do STJ | "Incide correção monetária sobre dívida por ato ilícito a partir da data do efetivo prejuízo." Corte Especial, julgado em 14/05/1992, DJ 20/05/1992. | scon.stj.jus.br (súmulas) | Termo inicial da correção |
| Súmula 54 do STJ | "Os juros moratórios fluem a partir do evento danoso, em caso de responsabilidade extracontratual." Corte Especial, julgado em 24/09/1992, DJ 01/10/1992. | scon.stj.jus.br (súmulas) | Termo inicial dos juros |

Endereços dos botões (abertos em 13/12/2026 por navegador automatizado): cotações e boletins do Banco Central (título "Cotações e boletins"); Calculadora do Cidadão, aba Índices de preços (`aba=1`) e aba Taxa Legal (`aba=6`, com o aviso "Para a correção pela Taxa Legal informe períodos a partir de 30/08/2024"); SIDRA, tabela 1737 (título conferido; os dados da página não carregaram no navegador automatizado porque o site recusou uma chamada interna, 403); Portal de Dados Abertos do Banco Central, série 4390 (título "Taxa de juros - Selic acumulada no mês"). O Sistema Gerenciador de Séries Temporais (SGS) respondeu 403 e ficou só como caminho escrito. Não foi encontrada página do Banco Central só de divulgação mensal da taxa legal.

Fator do IPCA conferido na Calculadora do Cidadão: set/2024 a nov/2026, 1,11022020 (calculadora: 1,110217); set/2022 a nov/2026, 1,21059620 (1,210594); mar/2020 a nov/2026, 1,44708670 (1,447089). Diferença só de arredondamento.

Limite: conferência feita por agente de IA. Não equivale a revisão humana nem a conferência do CAOMA.

Pesquisa no Jusratio (13/12/2026): 1 pesquisa Pro, autorizada pelo usuário, para conferir o REsp 1.795.982/SP e procurar precedente posterior ou contrário. Trouxe o Tema Repetitivo 1.368, que reafirma a tese em precedente obrigatório, e o AgInt no AREsp 2.995.256/BA, que a calculadora deixou de citar na 1.5.2 por não ter sido aberto no site do STJ. Não trouxe precedente em sentido contrário no STJ. Observação: a ementa do Tema 1.368 diz que o REsp 1.795.982/SP foi publicado "no DJe de 22/10/2024"; o SCON do STJ registra DJe de 23/10/2024, data usada na calculadora.


## 10. Versão 1.5.2 (13/12/2026)

Conferência feita por programa contra as três notas técnicas na versão de 13/12/2026, extraídas em texto na sessão (as notas não ficam no repositório).

| Grupo | Itens | Resultado |
|---|---|---|
| Frases apresentadas como literais das notas (`simples.ts`, `pacote.ts`) | 10 | 10 idênticas após normalizar espaços e caracteres tipográficos; nenhuma frase foi alterada para passar em varredura |
| Quadro A13 da ficha, 10 linhas | 40 células | 40 idênticas; limite: o itálico de "propter rem" não é reproduzido (o gerador não suporta itálico em célula) |
| AgInt no AREsp 2.995.256/BA | 1 | retirado da calculadora na 1.5.2: não foi aberto no site do STJ (decisão do CAOMA de 13/12/2026) |
| AgInt no AREsp 2.059.743 | 1 | citado como fonte da regra "Selic menos o IPCA do mês" (leitura do CAOMA). Conferido no inteiro teor oficial pelo coordenador do CAOMA (13/12/2026), com UF (RJ), unanimidade e tese; a sessão leu o Jusratio (1 crédito Pro) e não abriu o SCON (acesso recusado) |
| Fonte do preço do carbono (Quadro A7) | 1 | "convertido pelo câmbio PTAX da data do evento", conforme o pedido e a nota; valores de nov/2026 gerados por `scripts/atualizar-custos.mjs` |

Limites: nenhuma citação jurisprudencial nova entrou na 1.5.2 além do AgInt já registrado; a Súmula 362 do STJ aparece na frase do dano moral coletivo apenas como a nota a traz, sem conferência nova no portal do STJ. Conferência feita por agente de IA, que não equivale a revisão humana nem à conferência do CAOMA.


## 11. Versão 1.5.4 (18/12/2026)

Conferência feita por programa contra as três notas técnicas na versão de 18/12/2026, extraídas na sessão (as notas não ficam no repositório).

| Grupo | Itens | Resultado |
|---|---|---|
| Quadro A13 da ficha, lido da tabela do arquivo Word da NT 026 | 40 células | 39 idênticas; 1 divergente ("Atualização e juros", coluna "Limite"), atualizada para o texto de 18/12/2026 |
| Vocabulário das notas (NT 026, 027 e 028) | 10 | 10 idênticas |
| Convenção de compensação | 1 | idêntica |
| Cláusulas do Anexo IV preenchidas com o exemplo 9.1 | 9 | 8 idênticas; a da conta de carbono difere só nos campos preenchidos com os números do caso |
| REsp 1.114.398/PR e Tema Repetitivo 440 | 2 | conferidos no IAJUS e no Jusratio (18/12/2026, 2 pesquisas Pro autorizadas pelo usuário): REsp 1.114.398, Segunda Seção, rel. Min. Sidnei Beneti, julgado em 08/02/2012, DJe 16/02/2012. Tema 440, com origem nesse recurso e trânsito em julgado; questão: "termo inicial da incidência dos juros moratórios para a reparação a título de danos morais e materias decorrentes de acidente ambiental"; tese: "Os juros moratórios incidem a partir da data do fato, no tocante aos valores devidos a título de dano material e moral." O caso tratou de dano moral individual de pescadores |
| AgInt no REsp 1.990.643/PR | 1 | lido no inteiro teor pelo Jusratio: Primeira Turma, rel. Min. Sérgio Kukina, julgado em 22/11/2022 (sessão virtual de 16 a 22/11/2022), DJe 25/11/2022, unânime. Ação civil pública ambiental do MPPR e do MPF; danos morais coletivos de R$ 500.000,00; juros desde o evento danoso pela Súmula 54, recusado o pedido de contá-los do arbitramento. Acrescentado como fonte da regra "dano-moral-juros" |
| Distinção registrada | 1 | Tema Repetitivo 1.221 (REsp 2.090.538, Primeira Seção, julgado em 27/11/2024): juros desde a citação quando a responsabilidade é contratual (serviço público de esgoto). Não alcança o dano ambiental extracontratual |

Observação sobre a NT: as NT 027 e 028, seção 2, trazem "Ele e pode deixar de ser exigido", com um "e" sobrando. Limites: conferência feita por agente de IA, que não equivale a revisão humana nem à conferência do CAOMA.


## 12. Versão 1.5.5 (18/12/2026)

Conferência feita por programa contra as três notas técnicas na versão de 18/12/2026, tarde, extraídas na sessão (as notas não ficam no repositório).

| Grupo | Itens | Resultado |
|---|---|---|
| Diferenças entre as NTs da manhã e da tarde | 3 notas | só o AgInt no REsp 1.990.643/PR (texto, ementa e referências) e a correção de "Ele e pode" nas NT 027 e 028 |
| Vocabulário das notas e convenção | 11 | 11 idênticas |
| Cláusulas do Anexo IV preenchidas com o exemplo 9.1 | 9 | sem mudança frente à 1.5.4 (8 idênticas; a da conta de carbono difere só nos campos preenchidos) |
| Frase da ação civil pública ("Súmula 54 do STJ; Tema Repetitivo 440; AgInt no REsp 1.990.643/PR") | 1 | redação do pedido, igual à citação das NTs desta tarde. Dados do julgado conferidos pelo usuário no SCON: Primeira Turma, rel. Min. Sérgio Kukina, julgado em 22/11/2022, DJe 25/11/2022, ementa "AÇÃO CIVIL PÚBLICA AMBIENTAL. DANOS MORAIS COLETIVOS" |
| Quadro A12 da NT 026 | 12 células | 12 reproduzidas pela calculadora (10 ha, custo de condução corrigido pelo IPCA até setembro de 2026, R$ 1.898,15/ha) |
| Nomes de municípios | 139 | API de localidades do IBGE, consultada em 18/12/2026; 73 dos 74 municípios da tabela da Receita casam pelo nome sem acento; FORTALEZA DO TABOCAO casa com Tabocão (código 1708254) |

Limites: conferência feita por agente de IA, que não equivale a revisão humana nem à conferência do CAOMA.


## 13. Versão 1.5.6 (18/12/2026)

Conferência feita por programa contra a NT 026 e a NT 027 das 13h30 (a NT 028 das 13h30 não veio; usada a da tarde).

| Grupo | Itens | Resultado |
|---|---|---|
| Diferenças entre as NTs da tarde e as das 13h30 | 2 notas | NT 026: frase nova na seção 8.2, cabeçalho e fonte do Quadro A5, alínea "e" das recomendações; NT 027: um ponto |
| Frase da seção 8.2 citada na memória | 1 | idêntica |
| Nota do Quadro A5 sobre a interpolação (NT 026 das 14h20), citada na memória | 1 | idêntica |
| Cabeçalho do Quadro A5 ("Tempo entre o evento e o início da recuperação") | 1 | idêntico |
| Vocabulário das notas e convenção | 11 | 11 idênticas |
| Cláusulas do Anexo IV | 9 | sem mudança frente à 1.5.5 |

Limites: conferência feita por agente de IA, que não equivale a revisão humana nem à conferência do CAOMA.

## 14. Versão 1.5.7 (18/12/2026)

Conferência feita por programa contra as NT 026 (14h20), 027 e 028/2026 da tarde de 18/12/2026, depois de normalizar espaços.

| Grupo | Itens | Resultado |
|---|---|---|
| Entradas da seção 1 (NT 027: "Seis entradas iniciam a estimativa nos casos simples: ..."; NT 028: "As entradas iniciais são ...; elas não dispensam o diagnóstico.") | 2 | idênticas |
| NT 027, seção 1: "As entradas não dispensam o diagnóstico, a prova e a conferência do enquadramento" | 1 | idêntica (substituiu o resumo "Elas não dispensam o diagnóstico") |
| Ajuda dos dados: "o parecer pode basear-se em imagens" (NT 027, seção 5, alínea "a") e "o parecer pode basear-se em imagens e em vistoria simples" (NT 028, seção 5, alínea "a") | 2 | trechos idênticos; a ajuda é paráfrase com a fonte |
| Margens na ficha até a celebração (NT 027, seção 2.3; NT 028, seção 2.4) | 2 | paráfrase fiel; o trecho "as margens de negociação ficam na ficha de trabalho do órgão de execução, preparatória da decisão, até a celebração do compromisso" está nas duas notas |
| Juntada da ficha e controle do Conselho Superior (NT 026, seção 8.1) | 1 | paráfrase fiel; ajustada para "a ficha da versão do cálculo usada na decisão", como na nota |
| Contaminação pendente de perícia, e não zero (NT 028, seção 3.5) | 1 | confere; a perícia é acionada pelo indício de tóxico |
| Seções citadas na página de rosto (NT 027, seções 3.2 e 3.7; NT 028, seções 3.2 e 3.8) | 4 | títulos conferidos: Regeneração e recuperação, Dano moral coletivo, Recuperação pelo plano, Dano moral coletivo |

Limites: conferência feita por agente de IA, que não equivale a revisão humana nem à conferência do CAOMA.

## 15. Versão 1.5.8 (18/12/2026, fim da tarde)

Conferência feita por programa contra as NT 026, 027 e 028/2026 desta data, depois de normalizar espaços. Diferenças em relação às da tarde: NT 026, frase nova na seção 4 e signatários; NT 027, frase nova na seção 1; NT 028, frase nova na seção 1 e signatários.

| Grupo | Itens | Resultado |
|---|---|---|
| Frases da seção 1 já usadas (`ENTRADAS_NT027`, `ENTRADAS_NT028` e "As entradas não dispensam o diagnóstico...") | 3 | idênticas |
| Seções citadas em "Usado na conta" (NT 027: 3.3 e 3.4 para D e r; NT 028: 3.3 e 3.4, 3.6 e 3.2) | 2 | conferem com as frases novas da seção 1 de cada nota |
| "substituição pecuniária excepcional, reservada à inviabilidade demonstrada da recuperação" (NT 026, seção 5.4), na fonte da regra da recuperação | 1 | idêntica |
| Trajetória antes do acordo (NT 026, seção 4, frase nova) | 1 | paráfrase fiel |
| Termos iniciais por parcela (NT 026, seção 5.5) | 1 | paráfrase fiel; a nota apresenta os juros por parcela anual como leitura do CAOMA, e a regra leva essa marca |
| Regra simples e dano residual com projeto permanente (NT 026, seção 5.5 e exemplo 9.1, "1,11 ha de projeto permanente") | 1 | paráfrase fiel |
| Fatores de emissão na NT 027, seção 3.5 | 1 | confere |
| Mortandade de fauna constatada em campo (NT 027, seção 1) e rebrota espontânea sem crédito (NT 027, seção 3.5) | 2 | paráfrases fiéis |
| Condução da regeneração natural pela Portaria Ibama nº 118/2022 como custo de referência da recuperação (NT 027, seção 3.2) | 1 | confere; o orçamento do caso prevalece |
| Afastamento do dano moral coletivo sem trava de faixa 3 nas NT 027 (seção 2.3) e 028 (seção 2.4) | 2 | conferem; a trava está só na NT 026, seção 5.9 |
| Contaminação pelo indício de tóxico (NT 028, seção 3.5) | 1 | confere com a decisão do usuário sobre o mercúrio |

Limites: conferência feita por agente de IA, que não equivale a revisão humana nem à conferência do CAOMA.


## 16. Versão 1.5.9 (18/12/2026, noite)

Conferência feita por programa contra a NT 026/2026 anexada ao pedido desta noite (arquivo da versão 14), depois de normalizar espaços. Diferenças em relação à NT 026 do fim da tarde, frase a frase: na seção 5.5, "O segundo diz respeito aos juros" passou a "O segundo cuidado diz respeito aos juros", e entrou a frase "Para a conta, a perda passada reparte-se pelos hectares-ano de cada ano [...]". As demais diferenças da extração são de formato (títulos em caixa alta e quadros). A calculadora não cita o trecho alterado.

| Grupo | Itens | Resultado |
|---|---|---|
| Frase nova da NT 026, seção 5.5 ("Para a conta, a perda passada reparte-se pelos hectares-ano de cada ano, e os juros de cada parcela anual contam do meio do ano a que ela se refere, o que, em juros simples, aproxima a contagem dia a dia; na compensação paga em dinheiro, a regra alcança a fração do valor que corresponde à perda passada."), reproduzida na nota de versão 1.5.9 | 1 | idêntica |
| Regra "Termos iniciais" na página Sobre ("Na calculadora, a perda passada reparte-se pelos hectares-ano de cada ano [...]") | 1 | paráfrase fiel da frase nova, marcada como leitura do CAOMA; acrescenta a razão 20,25 ÷ 0,9 do dano residual, que vem da regra simples da mesma seção |
| Citação "NT 026/2026, seção 5.5" na nota do quadro de correção e juros do desmatamento | 1 | confere; nos documentos do incêndio e da mineração, a citação é "regra do módulo de desmatamento desta calculadora" |

Limites: conferência feita por agente de IA, que não equivale a revisão humana nem à conferência do CAOMA.

## 17. Versão 1.5.10 (19/12/2026)

Conferência feita por programa contra as NT 027 e 028/2026 anexadas ao pedido de 19/12/2026, depois de normalizar espaços. Diferença de conteúdo em relação às do fim da tarde de 18/12/2026, frase a frase: só a frase nova sobre os juros da perda passada; as demais diferenças da extração são de formato.

| Grupo | Itens | Resultado |
|---|---|---|
| Frase nova ("Quando a compensação é paga em dinheiro, a fração do valor que corresponde à perda passada recebe juros por parcela anual: [...] aproxima a contagem dia a dia."), na NT 027, seção 3.5, e na NT 028, seção 3.6 | 2 | idênticas; seções conferidas pelo título anterior à frase ("3.5. Dano climático" e "3.6. Dano climático") |
| Citação da nota do quadro de correção e juros: "NT 027/2026, seção 3.5" no incêndio e "NT 028/2026, seção 3.6" na mineração | 2 | conferem |
| Sobreposição a desmatamento na memória do incêndio ("A área desmatada segue a conta da supressão, e a área queimada fora dela segue este roteiro") | 1 | paráfrase fiel da NT 027, quadro de atribuição ("a área desmatada segue a conta da supressão, e a área queimada fora dela, este roteiro") |
| Juntada da ficha depois do acordo e controle do Conselho Superior, na ficha do incêndio e da mineração ("Celebrado o compromisso, a ficha da versão do cálculo usada na decisão [...] do Ministério Público.") | 2 | idêntica nas NT 027, seção 2.3, e NT 028, seção 2.4, anexadas na segunda remessa de 19/12/2026, logo depois da frase da Lei nº 12.527/2011; seções conferidas pelo título "Limites da negociação" |

Limites: conferência feita por agente de IA, que não equivale a revisão humana nem à conferência do CAOMA.

## 18. Versão 1.5.11 (21/12/2026)

Conferência feita por programa contra as NT 026, 027 e 028/2026 anexadas ao pedido de 21/12/2026, depois de normalizar espaços.

| Grupo | Itens | Resultado |
|---|---|---|
| Regra das peças ("Proposta, resumo de reunião e termo só levam valores de memória sem entrada ausente ou incoerente [...]") na NT 026, seção 8.1, e no Anexo III das NT 027 e 028 | 3 | presentes nas seções citadas; na calculadora, paráfrase fiel na página Sobre |
| Juros no lugar da ponderação e piso no custo em espécie (NT 026, seção 5.5: "O valor em dinheiro nunca fica abaixo do custo do projeto em espécie [...]") | 1 | presente; na calculadora, paráfrase fiel |
| Data do evento climático na lavra (NT 028, seção 3.6) | 1 | presente; na calculadora, paráfrase fiel, com o limite de não haver campo próprio para a data da supressão |
| Frases literais já usadas: seção 1 das NT 027 e 028; juros por parcela anual nas NT 027 e 028; juntada da ficha nas três notas | 7 | idênticas |
| Cláusulas do Anexo IV da NT 026 reproduzidas por inteiro no documento de cláusulas | 8 | idênticas |

Limites: conferência feita por agente de IA, que não equivale a revisão humana nem à conferência do CAOMA.

## 19. Versão 1.5.12 (22/12/2026)

Nenhuma frase nova apresentada como literal. A versão usa seções já citadas pela calculadora: NT 026, seções 7.1 e 8.1; NT 027, seção 2.2; NT 028, seção 3.9. A regra dos juros sobre o saldo é convenção da calculadora e está rotulada assim na página Sobre.

## 20. Versão 1.5.14 (22/12/2026)

Conferência feita por programa contra as NT 026, 027 e 028/2026 de 22/12/2026, anexadas pelo usuário, depois de normalizar espaços, aspas e hífens. Cada frase de 45 caracteres ou mais escrita no código foi procurada nas notas anteriores e nas novas.

| Grupo | Itens | Resultado |
|---|---|---|
| Frases do aplicativo que constam das notas de 22/12/2026 | 144 | idênticas |
| Frases literais que deixaram de constar das notas | 1 | Quadro A13 (NT 026), linha "Atualização e juros": a nota nova separa o saldo e o proveito, que conta da data em que a vantagem foi obtida. Transcrição atualizada na ficha e no teste `literais-151.test.ts` |
| Quadro A13 inteiro, linha a linha | 10 | idênticas depois da atualização |
| Quadro A5, 1 ano e 10 anos | 1 | 0,34 (0,3449), valor da nota nova. Tabela `quadro-a5` com versão nova |
| Convenção de compensação (NT 027 e NT 028, seção 3.3) | 2 | idênticas à redação nova |

Os itens 13 e 14 da seção 2 e as linhas de exemplos das seções anteriores retratam as notas de cada data e ficam como histórico.

Limite: conferência feita por agente de IA. Não equivale a revisão humana nem a conferência do CAOMA.

## 21. Versão 1.5.18 (22/12/2026)

Conferência feita por programa contra as NT 026, 027 e 028/2026 revistas em 22/12/2026 (arquivos de número 17, 15 e 12, anexados pelo usuário), depois de normalizar espaços, aspas e hífens. Cada frase de 45 caracteres ou mais escrita no código foi procurada nas notas da conferência anterior e nas novas.

| Grupo | Itens | Resultado |
|---|---|---|
| Frases do aplicativo que constam das notas revistas | 149 | idênticas |
| Frases literais que deixaram de constar das notas | 8 | atualizadas pelo texto novo, como segue |
| Quadro A13 (NT 026, Anexo IV), linha "Forma de cumprir", colunas "O que admite" e "Limite" | 2 | transcrição atualizada |
| Quadro A13, linha "Dano moral coletivo", coluna "Limite" (entra o piso de um salário mínimo, convertido em valor fixo na data do termo) | 1 | transcrição atualizada |
| Quadro A13 inteiro, linha a linha | 10 | idênticas depois da atualização |
| Cláusula do projeto aprovado: "multa deste termo" | 1 | atualizada |
| Cláusula da conta de carbono: "o que for maior, com o câmbio e os juros indicados na memória de cálculo" | 1 | atualizada |
| Cláusula da conversão do excedente: entra a frase "A conversão não alcança o proveito econômico provado", que faltava no documento, e muda o fecho ("com a atualização e os juros que incidiriam sobre a parcela convertida, conforme a memória de cálculo") | 2 | atualizada |
| Frase final das cláusulas: "A memória de cálculo integra o termo como anexo e dá às cláusulas quantidades, prazos e fontes." | 1 | atualizada |
| Quesito "j" da NT 028, Anexo I ("Qual o volume vendido e o preço, com que prova?") | 1 | atualizado |
| Quesitos do Anexo I da NT 027 (11) e da NT 028 (10), lista inteira | 21 | idênticos |
| Frase da simulação do balanço de carbono (NT 026, Anexo III) | 1 | paráfrase ajustada à redação nova ("somado o saldo líquido de cada ano") |

### Precedente novo na memória da mineração

| Como citado | O que foi lido | Fonte | Resultado |
|---|---|---|---|
| REsp 1.923.855/SC, ao lado da NT 028/2026, seção 3.7, na fonte do proveito pela receita da venda | Ementa: ação civil pública da União por extração ilegal de areia e argila. O tribunal de origem fixara a indenização em 50% do faturamento, por considerar as despesas da atividade. O STJ deu provimento ao recurso "para estabelecer a indenização devida à União como sendo 100% (cem por cento) do faturamento da empresa proveniente da respectiva extração irregular dos minérios ou do valor de mercado, aplicando-se o maior". Segunda Turma, Rel. Min. Francisco Falcão, julgado em 26/4/2022, publicado em 28/4/2022 | Base JuriBase, consultada em 22/12/2026, com o endereço do inteiro teor no portal do STJ: https://scon.stj.jus.br/SCON/GetInteiroTeorDoAcordao?num_registro=202100493905 | número, classe, órgão julgador, relator, datas e conteúdo da ementa conferem com a citação da NT 028 |

### Pendências e limites

- O inteiro teor do REsp 1.923.855/SC não foi aberto nesta conferência. Conferiu-se a ementa em base de terceiros, com o endereço oficial do acórdão.
- O julgado trata da indenização devida à União pelo minério extraído. A NT 028, seção 3.7, propõe o mesmo critério para o proveito na reparação ambiental. A calculadora cita a nota e o julgado juntos, e a extensão do critério é proposta do CAOMA.
- O documento de cláusulas traz sete das dez cláusulas do Anexo IV da NT 026. Ficam fora dele, como nas versões anteriores, "Garantia na faixa 1", "Saldo garantido da trajetória" e "Componentes provisórios de conduta".
- A NT 026 mantém, na seção 9.1 e no Anexo V, o cenário de adesão e recuperação rápidas com 3,4 ha. O número fecha com a regra nova da seção 4 quando o acordo é do mesmo ano do isolamento. Com o acordo três anos depois do evento, a regra da seção 4 leva a 3,61 ha.
- Thur (2007), Molowny-Horas et al. (2018) e o estudo dos 24 métodos não aparecem em nenhum texto da calculadora.

Limite: conferência feita por agente de IA. Não equivale a revisão humana nem a conferência do CAOMA.
