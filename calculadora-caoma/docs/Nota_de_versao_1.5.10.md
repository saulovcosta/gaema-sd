# Nota de versão 1.5.10 (19/12/2026)

Calculadora CAOMA de Dano Ambiental. Protótipo funcional verificado por testes automáticos. Nada foi conferido pelo CAOMA. Conferência feita com as NT 027 e 028/2026 anexadas ao pedido de 19/12/2026 e com a NT 026/2026 da versão 14.

## O que mudou

### A. Cada módulo cita a própria nota para os juros da perda passada
1. As NT 027 (seção 3.5) e 028 (seção 3.6) passaram a trazer a regra: "Quando a compensação é paga em dinheiro, a fração do valor que corresponde à perda passada recebe juros por parcela anual: a perda reparte-se pelos hectares-ano de cada ano, e os juros de cada parcela contam do meio do ano a que ela se refere, o que, em juros simples, aproxima a contagem dia a dia." A frase foi comparada por programa com as duas notas: idêntica. Fora ela, as notas novas não mudam em conteúdo em relação às do fim da tarde de 18/12/2026.
2. Nota do quadro "Correção e juros por parcela paga em dinheiro": incêndio, "Súmula 54 do STJ; NT 027/2026, seção 3.5"; mineração, "Súmula 54 do STJ; NT 028/2026, seção 3.6"; desmatamento, "Súmula 54 do STJ; NT 026/2026, seção 5.5", como antes.
3. As fontes da linha "Compensação paga em dinheiro: parte da perda anterior ao acordo" não citam seção, e ficaram como estavam.
4. Regra "Termos iniciais" na página Sobre: fonte "NT 026/2026, seções 3.5 e 5.5; NT 027/2026, seção 3.5; NT 028/2026, seção 3.6; na leitura que o CAOMA propõe para as Súmulas 43 e 54 do STJ".
5. Memória do incêndio, sobreposição a desmatamento: "A área desmatada segue a conta da supressão, e a área queimada fora dela segue este roteiro (NT 027/2026, Quadro 2)", como na nota. Saiu a menção ao "módulo de desmatamento desta calculadora".

### B. Itens pendentes da 1.5.9
1. Quadro "Rito técnico (faixa)": ", sujeita a revisão: há dado não apurado que pode mudá-la", no lugar de " provisória: [...]".
2. Proposta do incêndio: com a resposta "não" sobre mortandade de fauna, a lista "O que fica fora da conta" traz "Mortandade de fauna silvestre: sem indício, fora da conta e sem quitação.", como o combate e o proveito. A fauna continua sem parcela no cálculo, e nenhum total muda.

### C. Juntada da ficha depois do acordo, pela nota de cada módulo
Por decisão do usuário, as NT 027 (seção 2.3) e 028 (seção 2.4), anexadas em 19/12/2026, trazem nos "Limites da negociação", logo depois da frase sobre as margens na ficha até a celebração (Lei nº 12.527/2011, art. 7º, § 3º), a frase da NT 026: "Celebrado o compromisso, a ficha da versão do cálculo usada na decisão, com a motivação da alternativa escolhida, junta-se ao procedimento e acompanha os autos no controle do Conselho Superior do Ministério Público." A frase e a numeração foram conferidas por programa nas duas notas. Na ficha interna do incêndio e da mineração, "como no módulo de desmatamento desta calculadora" deu lugar a "(NT 027/2026, seção 2.3)" e "(NT 028/2026, seção 2.4)". Comparadas frase a frase com as notas da véspera, as duas notas novas mudam só nessa frase.

## Impacto nos números
Nenhum. Exemplos das NTs sem mudança (incêndio R$ 7.708 e R$ 12.208; mineração R$ 72.152 e R$ 192.152; 9.1 com R$ 37.500, R$ 59.720 e R$ 77.870); incêndio de 40 ha com R$ 2.247,28 a 5,1404%; mineração com lavra desde 01/03/2024 com R$ 395,66 a 12,1929%. Esquemas sem mudança.

## Verificações
- UNITÁRIO: `npx vitest run` → 700 aprovados (inclui `packages/core/test/v1510.test.ts`, que confere as citações, os números, a regra do Sobre, a fauna na proposta e a ausência de "NT 026/2026" e de "módulo de desmatamento" nos documentos do incêndio e da mineração, sem exceção, nos exemplos das notas e em seis casos de faixa 1); pytest da raiz → 593 aprovados, 1 pulado.
- NAVEGADOR AUTOMATIZADO: `npm run e2e` → 123 de 123; `npm run e2e:cliques` → 40 de 40; `npm run e2e:artefato` aprovado.
- NAVEGADOR AUTOMATIZADO, comparação com a 1.5.9 no ar (1797640401-3ddf, recompilada do commit bdb832f, com os 17 arquivos iguais por hash aos do servidor): cinco casos abertos nas duas versões, com os mesmos números (incêndio de 40 ha, R$ 2.247,28 a 5,1404%; incêndio com intervalos, R$ 4.629,51 a 10,3355%; mineração com lavra desde 01/03/2024, R$ 395,66 a 12,1929%; mineração com lavra desde 10/05/2023, R$ 509,87 a 14,5862%; 9.1 com compensação em dinheiro, R$ 2.111,11 a 13,2882%). As memórias diferem só nas citações trocadas e no número da versão.
- Caso de mineração dos testes: cava de 1,5 ha, toda com vegetação suprimida; início da lavra em 01/03/2024; acordo em 18/12/2026; d = 100%, T = 10 anos, r = 10%; reconformação em 1 ano; sem proveito; estoque de carbono de 30 tC/ha; compensação em espécie (a linha aparece na forma "Compensação e clima em dinheiro").
- NÃO EXECUTADOS: Firefox, WebKit, uso dentro do Claude, celular real, leitor de tela.

## Publicação
Publicada em 19/12/2026, com autorização do usuário: artefato público na versão 1797722659-8505, 14 arquivos conferidos por hash. A 1.5.9 (1797640401-3ddf) fica no histórico.
