# Regras de aplicação da Calculadora CAOMA de Dano Ambiental

Como a calculadora aplica as NT 026, 027 e 028/2026 onde o texto pede uma escolha de leitura. Cada regra diz o que se aplica e a fonte na nota. Arquivo gerado a partir de `packages/core/src/conflitos.ts` pelo teste `regras-aplicacao.test.ts`; não editar à mão.

## Estados das parcelas

Módulos: desmatamento (NT 026/2026); incêndio (NT 027/2026); mineração (NT 028/2026).

Cada parcela fica em um de cinco estados: quantificada, não aplicável, zero comprovado, pendente de prova ou exige perícia. Parcela sem prova não vale R$ 0: fica com o estado dela.

Fonte: NT 027/2026 e NT 028/2026, Anexo III, item d.

## Custos de referência

Módulos: desmatamento (NT 026/2026); incêndio (NT 027/2026); mineração (NT 028/2026).

Portaria Ibama nº 118/2022 (Tabela 3, Cerrado), corrigida pelo IPCA de outubro de 2022, mês da publicação, a setembro de 2026: fator 1,20098 (7.695,82 ÷ 6.407,93; IBGE, SIDRA, tabela 1737). Para outra data-base, informa-se o número-índice do IPCA do mês. O orçamento do caso prevalece.

Fonte: NT 026/2026, Quadro A7; NT 027/2026 e NT 028/2026, seção 3.2.

## Faixa 1 do incêndio

Módulos: incêndio (NT 027/2026).

A faixa 1 exige, além dos demais critérios, rebrota indicada no diagnóstico; sem ela, o caso vai à faixa 2.

Fonte: NT 027/2026, seção 5, a.

## Faixa 3 do incêndio

Módulos: incêndio (NT 027/2026).

Unidade de conservação de proteção integral, área de preservação permanente de curso d'água principal da bacia, vereda, mata de galeria ou vegetação nativa a partir de 2.000 ha levam à faixa 3. A faixa não muda, por si, a atribuição.

Fonte: NT 027/2026, seção 5, c.

## Rebrota no incêndio

Módulos: incêndio (NT 027/2026).

A rebrota espontânea não gera crédito. Só o ganho de carbono adicional, produzido por medida do próprio termo e demonstrado em parecer, cumpre parte da parcela climática, e só no CO₂.

Fonte: NT 027/2026, seção 3.5.

## Referência de arbitramento do dano moral coletivo

Módulos: desmatamento (NT 026/2026).

A referência derivada do valor da terra, com os fatores de alteração, fitofisionomia, vulnerabilidade, integridade e conduta, existe só no bloco do dano moral coletivo, como referência de arbitramento, não tarifa. Nenhuma parcela material recebe fator ou desconto.

Fonte: NT 026/2026, seção 5.9 e Anexo V, j.

## Comparação com o Valor da Terra Nua

Módulos: desmatamento (NT 026/2026).

A comparação usa o desembolso (R1) e serve de controle das premissas, sem limite de valor.

Fonte: NT 026/2026, seção 7.2.

## Pisos de 20 e 100 ha no desmatamento

Módulos: desmatamento (NT 026/2026).

Para os pisos de 20 e 100 ha conta-se toda a supressão irregular do evento (área de preservação permanente, reserva legal e fora delas), cada hectare uma vez; o limite próprio da área de preservação permanente (5 ha na Regional, 20 ha no Gaema) é hipótese adicional. Na Regional, conta a área da supressão; no Gaema, a soma das supressões irregulares do mesmo imóvel.

Fonte: NT 026/2026, seção 8.7; Resolução CPJ nº 003/2026, art. 3º, I, "b"; Portaria GAEMA nº 001/2026, art. 4º, caput.

## Datas dos exemplos

Módulos: incêndio (NT 027/2026); mineração (NT 028/2026).

As notas dão os intervalos dos exemplos, não as datas de calendário. As datas dos exemplos da calculadora são hipotéticas e não mudam nenhum valor.

Fonte: NT 027/2026 e NT 028/2026, seção 6.

## Déficit de 100% fora da cava

Módulos: mineração (NT 028/2026).

O valor de d pode ser 1 na cava; fora dela, d = 1 gera aviso para justificar no parecer, sem bloquear o cálculo.

Fonte: NT 028/2026, seção 3.3.

## Atributos com prazos diferentes no mesmo componente

Módulos: mineração (NT 028/2026).

Na falta de regra própria no parecer, entra em cada componente a linha do atributo de maior perda. A agregação, quando justificada, usa pesos declarados que somam 1; o cálculo para se os pesos não somarem 1 ou se faltar justificativa.

Fonte: NT 028/2026, seção 3.3.

## Restauração ativa

Módulos: desmatamento (NT 026/2026); incêndio (NT 027/2026); mineração (NT 028/2026).

O investimento em plantio, semeadura ou enriquecimento não muda nenhuma parcela. Cumpre em espécie, nesta ordem, a recuperação da área atingida, a compensação feita em área receptora adicional e o clima por medição nos marcos (no incêndio, só o ganho de CO₂ adicional à rebrota). Com parecer que demonstre ganho maior, a área de projeto exigida é dividida pelo ganho relativo (1,25 = 25% maior); sem parecer, o ganho é desconsiderado. Não alcança a perda passada, as sanções nem o dano moral coletivo.

Fonte: NT 026/2026, seção 5.4; NT 027/2026, seções 3.2 e 3.5; NT 028/2026, seção 3.2.

## Pacote da faixa 1

Módulos: desmatamento (NT 026/2026).

Na faixa 1 (e na faixa 2 quando o termo pré-precificar a trajetória), o fator de compensação é o do Quadro A5, na linha do tempo até o isolamento comprovado e na coluna da recuperação pactuada (padrão: 15 anos). Tempo entre duas linhas usa a linha seguinte, nunca a anterior; acima de 10 anos, o fator sai da memória do cálculo. A compensação mínima é a da coluna de 10 anos, e a diferença até a coluna pactuada é saldo garantido, extinto se o marco de cobertura for atingido.

Fonte: NT 026/2026, seções 5.1 e 8.2; Anexo III, Quadros A5 e A12.

## Convenção temporal

Módulos: desmatamento (NT 026/2026).

Com proteção permanente da área compensatória (padrão, por servidão ambiental), contabilidade com ponderação temporal de 3% ao ano e projeto permanente; sem proteção permanente, regra simples (20,25 hectares-ano por hectare de projeto; resíduo ÷ 0,9).

Fonte: NT 026/2026, seção 5.5 e Quadro A5.

## Dano moral coletivo no desembolso

Módulos: desmatamento (NT 026/2026).

O desembolso em dinheiro e o R1 incluem o dano moral coletivo arbitrado ou, sem arbitramento, a referência da seção 5.9. O excedente ao limite de viabilidade converte-se primeiro na parcela do dano moral coletivo e depois nas demais, em hectares de restauração pelo custo unitário da memória. As três formas de cumprir a parcela do clima continuam sem o dano moral coletivo.

Fonte: NT 026/2026, seções 7.2 e 8.1.

## Componentes de conduta e integridade

Módulos: desmatamento (NT 026/2026).

r é a soma dos componentes marcados (adesão voluntária, 0,10; isolamento em 60 dias, 0,05; CAR retificado, 0,05, provisório; compensação no primeiro ano com M1, 0,05, provisório), até 0,25, com a trava de 35% junto com Fi. O componente provisório mostra a diferença em reais exigível no marco se não confirmado. Fi: 0,85 (imóvel íntegro) a 1,25 (alto risco); 1,0 é o fator neutro do exemplo. Faixa 3: sem Fi nem r.

Fonte: NT 026/2026, seção 5.9.

## Valor da Terra Nua

Módulos: desmatamento (NT 026/2026).

Valor da Terra Nua pelo município, na tabela de 2026 da Receita Federal (aptidão pastagem plantada como padrão); fora da tabela, a média estadual citada na NT 026/2026, seção 7.2.

Fonte: NT 026/2026, seções 5.1 e 7.2.

## Câmbio da parcela climática

Módulos: desmatamento (NT 026/2026); incêndio (NT 027/2026); mineração (NT 028/2026).

PTAX de venda do Banco Central na data do evento (no incêndio, a data do fogo; na mineração, o início da lavra); sem cotação no dia, a do último dia útil anterior. As NT 027 e 028/2026 falam em câmbio "da data-base que a memória declarar": a calculadora declara como essa data a do evento, solução que a NT 026/2026 sugere. No modo completo, o câmbio pode ser substituído, com fonte e data.

Fonte: NT 026/2026, seções 3.5 e 5.1; NT 027/2026, seção 3.5; NT 028/2026, seção 3.6.

## Correção monetária e juros

Módulos: desmatamento (NT 026/2026); incêndio (NT 027/2026); mineração (NT 028/2026).

Correção e juros só sobre o que for pago em dinheiro, em cada forma de cumprir: o saldo climático pago em dinheiro e o proveito. A parcela cumprida em espécie, medida em hectares e toneladas, e as obrigações de fazer (recuperação e compensação, orçadas na data-base) não os recebem. Corte entre regimes em 30/08/2024: a Lei nº 14.905/2024, publicada em 1º/7/2024, produz efeitos 60 dias depois quanto ao art. 406 (art. 5º, II), contados com a data da publicação (Lei Complementar nº 95/1998, art. 8º, § 1º); a taxa legal de agosto de 2024 vale nos dias 30 e 31 (Resolução CMN nº 5.171/2024, art. 8º, parágrafo único). Até 29/08/2024, a Selic acumulada no mês, em soma simples, que já abrange correção e juros, sem cumulação com o IPCA (STJ, Tema Repetitivo 1.368, REsp 2.199.164/PR, Corte Especial, julgado em 15/10/2025; antes, REsp 1.795.982/SP, julgado em 21/08/2024). Desde 30/08/2024, correção pelo IPCA (Código Civil, art. 389, parágrafo único) e juros pela taxa legal (art. 406), simples, sobre o valor corrigido (Resolução CMN nº 5.171/2024, arts. 6º e 7º). Termos iniciais: correção desde o efetivo prejuízo (Súmula 43 do STJ) e juros desde o evento (Súmula 54 do STJ); valor em moeda de data posterior ao evento (câmbio ou proveito provado depois) não se corrige desde o evento, mas os juros correm do evento, e o intervalo anterior ao corte recebe só juros pela convenção do CAOMA (Selic menos IPCA do mês, negativo igual a zero; NT 026/2026, seção 3.5), como decidiu o STJ para os juros que correm antes da correção (AgInt no AREsp 2.995.256/BA, Quarta Turma, julgado em 01/06/2026). Nos seis exemplos, o câmbio hipotético de R$ 5,50 está na data-base do exemplo, sem correção. A pecúnia atualizada fica fora dos totais.

Fonte: NT 026/2026, seções 3.5 e 9.1 e Quadro A13; NT 027/2026, seção 3.5 e Quadro 3; NT 028/2026, seção 3.6 e Quadro 3; Código Civil, arts. 389, parágrafo único, e 406; Lei nº 14.905/2024, art. 5º; Lei Complementar nº 95/1998, art. 8º, § 1º; Resolução CMN nº 5.171/2024, arts. 2º, 6º, 7º e 8º; STJ, Tema Repetitivo 1.368 (REsp 2.199.164/PR), REsp 1.795.982/SP e AgInt no AREsp 2.995.256/BA; Súmulas 43 e 54 do STJ.

## Incêndio comparado à supressão da mesma vegetação

Módulos: incêndio (NT 027/2026).

A calculadora calcula, em segundo plano, a supressão da mesma área e formação pelo roteiro da NT 026/2026, com os padrões das tabelas, e compara o esforço total por hectare (recuperação e compensação em espécie, clima em dinheiro, sem o dano moral coletivo). Se o incêndio passar a supressão, a memória do incêndio traz o alerta para rever severidade, perda que não volta e estoque. A área já medida como supressão não entra no incêndio.

Fonte: NT 027/2026, seção 1.

## Proveito e efeito dissuasório

Módulos: desmatamento (NT 026/2026).

O proveito demonstrado é exigido por inteiro; sem prova, a parcela fica pendente e sem valor. A estimativa pelo arrendamento regional (R$ por hectare por ano × anos × área) fica só na ficha, ao lado do esforço total do acordo: não é parcela, não se soma nem se abate.

Fonte: NT 026/2026, seção 5.8.

## Memória e ficha

Módulos: desmatamento (NT 026/2026).

A memória traz entradas, fontes, fórmulas, o valor integral de cada parcela, as formas de cumprir, os hectares, o cronograma, os marcos, a garantia e a conciliação, com os totais sem o dano moral coletivo e o valor arbitrado, se houver. A ficha, documento de trabalho do órgão de execução, traz as margens do Quadro A13: referência de arbitramento do dano moral coletivo com os fatores, limite de viabilidade, R1 e R2, outras referências e a estimativa pelo arrendamento.

Fonte: NT 026/2026, Anexo IV e Quadro A13; Lei nº 12.527/2011, art. 7º, § 3º.

## Técnicas combinadas

Módulos: desmatamento (NT 026/2026); incêndio (NT 027/2026); mineração (NT 028/2026).

Cada técnica marcada recebe o percentual da área; o custo é a soma de área × percentual × custo unitário de cada técnica, e a soma dos percentuais precisa dar 100%.

Fonte: NT 026/2026, seção 5.4; NT 027/2026 e NT 028/2026, seção 3.2.
