# Nota de versão 1.5.11 (21/12/2026)

Calculadora CAOMA de Dano Ambiental. Protótipo funcional verificado por testes automáticos. Nada foi conferido pelo CAOMA. Conferência feita com as NT 026, 027 e 028/2026 anexadas ao pedido de 21/12/2026.

## O que mudou

### A e E. Peças com entrada ausente ou incoerente
1. Uma única função (`bloqueioDasPecas`, em `packages/core/src/pecas.ts`) diz se há erro de entrada, nos três módulos (NT 026, seção 8.1; NT 027 e NT 028, Anexo III).
2. Com erro, o Resumo e a Proposta (no desmatamento, o Resumo e as Cláusulas) ficam desabilitados em PDF e Word, com "Disponível depois de corrigir: [pendência]" e o link para o passo. "Para a reunião" mostra a mesma mensagem no lugar dos valores e do quadro. O próprio documento, se gerado, sai só com a pendência, sem cifra.
3. A Ficha interna segue disponível, com "Cálculo incompleto" e a lista das pendências no alto. A Memória, os Quesitos e a Comunicação à ANM e ao MPF seguem disponíveis.
4. São erros de entrada: evento, fogo ou início da lavra em data futura; horizonte de recuperação de zero ano com d maior que r. Volume vendido maior que o extraído gera aviso, sem bloquear.
5. Na mineração, acordo anterior à lavra gera uma pendência só, na etapa em que a data se corrige. Antes, repetia-se em cada linha de perda.

### B. Total e soma parcial
Com parcela pendente de prova ou de perícia, sem valor, "esforço total" dá lugar a "soma das parcelas já apuradas", com "Falta apurar: [parcelas]", no Resumo, na Proposta, na Ficha, na tela e na página de rosto e na síntese da Memória. A recuperação sem orçamento sai "a apurar", no lugar de "R$ 0".

### C. Conta da taxa ponderada
Quadro "Juros por parcela anual da perda passada: conta da taxa ponderada", com ano, meio do ano, hectares-ano, peso e juros até a data-base, e a linha da conta.

### D. Fonte dos números
Resultado calculado traz "resultado desta memória, com a conta no quadro 'Fórmula e conta de cada número'". Soma de áreas remete ao quadro dos estratos ou dos componentes. Na mineração, d, T e r sem fonte própria herdam a fonte do bloco. "Fonte não informada" fica só para entrada digitada sem fonte.

### F. Larguras
O quadro das formas de cumprir vira blocos empilhados quando o cartão é estreito. Sem rolagem lateral e sem quadro fora do cartão a 360, 390, 768, 1.024, 1.300 e 1.440 px.

### G. Endereços no PDF e no Word
O documento mostra o nome da consulta, com link para o endereço completo.

### H. Juros no lugar da ponderação (NT 026, seção 5.5)
Na compensação do desmatamento paga em dinheiro com a contabilidade ponderada, os juros por parcela anual substituem a ponderação de 3% ao ano da perda passada. A ponderação retirada aparece em linha própria. Se os juros somarem menos que ela, a ponderação se conserva, e o valor nunca fica abaixo do custo do projeto em espécie. O quadro "Não duplicidade" dos três módulos ganhou a linha dos juros.

### Defeitos achados na bateria de testes e corrigidos
1. **Juros da perda passada que sumiam.** Na lavra e no incêndio com compensação em dinheiro, quando o último ano da perda era parcial e o seu meio caía depois do mês da data-base, a linha dos juros não aparecia. O defeito vinha da 1.5.9 e está na 1.5.10 publicada. Na conferência, atingiu 25 de 200 lavras sorteadas, com até R$ 8.203,34 a menos. Agora esse ano entra com juros zero e os demais seguem. O quadro da conta escreve "meio do ano depois da data-base".
2. **Citação da nota errada.** Com dedução de outra esfera ou restauração ativa, a memória do incêndio e da mineração citava a NT 026. Agora cada módulo cita a própria nota.
3. **Prazo digitado com zeros a mais.** Prazo acima de 1.000 anos interrompia o cálculo do desmatamento. Agora vira erro de digitação, com a mensagem no campo.

## Impacto nos números
- Muda a correção e os juros da compensação do desmatamento paga em dinheiro com ponderação. Na lavra e no incêndio, muda só no caso do item 1 dos defeitos acima. No 9.1 pago em dinheiro: parte da perda passada sem ponderação de R$ 2.303,64, ponderação retirada de R$ 105,14, juros de 13,2882% (R$ 306,11) e compensação atualizada de R$ 9.700,97.
- Comparação do núcleo com o da 1.5.10 em 198 casos sintéticos dos três módulos (exemplos das notas e casos sorteados, em espécie e em dinheiro): 165 iguais em todos os números; os 33 com diferença são todos de desmatamento com compensação em dinheiro, e só nos campos de correção e juros.
- Sem mudança: R$ 2.247,28 a 5,1404%; R$ 4.629,51 a 10,3355%; R$ 395,66 a 12,1929%; R$ 509,87 a 14,5862%.
- Nenhum campo novo na tela e nenhum esquema novo. A data do cálculo passou a acompanhar os limites das séries, como dado derivado.

## Decisões de execução
1. Com o isolamento comprovado antes do acordo, a ponderação retirada conta-se até a data do acordo, como na seção 5.5.
2. O erro do prazo de zero ano vale no módulo de desmatamento só para a supressão. O exemplo de incêndio da antiga seção 9.3 da NT 026, que passou para a NT 027 e hoje só serve aos testes, usa prazo zero depois do acordo, porque a área já se recuperou, e segue válido.
3. A NT 028, seção 3.6, toma como data do câmbio o início da supressão da vegetação ou, sem prova de outra data, o início da lavra. A calculadora tem só a data do início da lavra. Como o pedido veda campo novo, a prova de supressão anterior entra pelo câmbio informado à mão, com a fonte. A página Sobre explica.
4. O dano moral coletivo a arbitrar segue com linha própria e não entra em "Falta apurar".

## Verificações
- UNITÁRIO, contas refeitas em outro programa: 600 casos sorteados (200 por módulo), com a perda, a área, o custo, o clima, a fração, os juros mês a mês e o piso escritos à parte pelas fórmulas das notas e pelas séries do Banco Central e do IBGE. Sem divergência depois da correção do item 1. Parte ficou como teste permanente (`casos-sorteados.test.ts`, com 60 casos de conta e 400 de entradas estranhas).
- UNITÁRIO, entradas estranhas: 10.000 casos sorteados com valores negativos, enormes, vazios e datas inválidas (7.307 calculados e 2.693 com erro de entrada), com todos os documentos gerados. Sem falha, sem texto técnico, sem valor do caso em peça bloqueada e com o arquivo salvo reabrindo igual.
- NAVEGADOR AUTOMATIZADO, varredura da tela (`npm run e2e:varredura`, novo): sete casos dos três módulos, com todos os passos abertos, cada campo, opção, lista e botão acionado e todos os documentos baixados → 4.463 de 4.463.
- UNITÁRIO: `npx vitest run`, em partes → 739 aprovados; pytest da raiz → 593 aprovados, 1 pulado.
- NAVEGADOR AUTOMATIZADO (Chromium): `npm run e2e` → 123 de 123; `npm run e2e:cliques` → 40 de 40; `npm run e2e:artefato` aprovado; `npm run e2e:pecas` (novo) → 88 de 88, com as seis larguras nos exemplos das notas e as entradas incoerentes nos três módulos, inclusive a volta das peças depois da correção, sem recarregar.
- NÃO EXECUTADOS: Firefox, WebKit, uso dentro do Claude, celular real, leitor de tela, abertura dos links do PDF em leitor de PDF.

## Publicação
Publicada em 22/12/2026, com autorização do usuário: artefato público na versão 1797898112-a795, 14 arquivos conferidos por hash. A 1.5.10 (1797722659-8505) fica no histórico.
