# Calculadora CAOMA de Dano Ambiental: nota de versão 1.5.16

22/12/2026. Só correções. Motor de cálculo, esquemas e tabelas iguais aos da 1.5.15.

## O que mudou

| Ponto | Antes | Agora |
|---|---|---|
| Abertura do arquivo | Com aviso, a tela dizia "Arquivo aberto" e continuava na página inicial | O caso abre no primeiro passo. O aviso fica no topo do caso até a pessoa fechar. Arquivo inválido continua na página inicial, com o motivo |
| Peças com cálculo incompleto | Ficha, memória e comunicação à ANM e ao MPF mostravam valores calculados (no D34, R$ 8.756) | Os valores calculados saem como "a apurar". Identificação, datas, áreas, percentuais, custos e fontes informados ficam, assim como rito e atribuição |
| Tela da proposta com cálculo incompleto | A memória e a ficha na tela mostravam parcelas e totais, e o incêndio mostrava a comparação com a supressão | A mesma regra das peças |
| Ajuda dos campos do parecer | Parte sem ajuda, parte com texto diferente da nota | Uma frase por campo, com o sentido da NT 027 e da NT 028 (seção 6.3, Quadro 5) e da NT 026 (seção 6) |
| Quadro em branco da ficha na tela | A linha vazia do calendário era lida como cabeçalho sem nome | Célula comum |

Resumo, proposta e cláusulas continuam bloqueados com cálculo incompleto, como antes.

## Efeito nos 71 casos
Nenhum valor mudou. Nos 57 casos com cálculo completo, as 273 peças saíram idênticas às da 1.5.15, por comparação de programa. Nos 14 casos com pendência, mudaram a memória, a ficha e a comunicação.

As passagens da NT 026, da NT 027 e da NT 028 usadas como literais (147 frases) continuam nas notas anexadas em 22/12/2026, por comparação de programa.

## Verificações
- UNITÁRIO: 990 testes aprovados (núcleo 859, tabelas 52, documentos 47, variáveis 32), 89 deles novos, e `npm run typecheck` sem erros. Entram a bateria de 71 casos e os 57 casos completos com a data do acordo posta antes do evento, para forçar o cálculo incompleto. Na raiz, 593 aprovados e 1 pulado.
- NAVEGADOR AUTOMATIZADO (Chromium): `e2e:arquivo` (novo) 56 de 56, com arquivo sem aviso, com aviso, de versão antiga e corrompido, casos D34, I11 e M16 incompletos, sete larguras de 360 a 1.700 px e axe-core sem violação em 390 e 1.300 px; `e2e` 124 de 124; `e2e:cliques` 40 de 40; `e2e:pecas` 93 de 93; `e2e:artefato` aprovado; `e2e:varredura` 4.515 de 4.515 nos sete casos.
- NÃO EXECUTADOS: Firefox e Safari (este ambiente só tem o Chromium), celular real, leitor de tela, uso dentro do Claude, pessoas usuárias, roteiros R1 a R10, conferência pelo CAOMA.

## Limites conhecidos
- Durante o preenchimento, os passos continuam a mostrar a conta parcial ao lado dos campos. A retenção vale para as peças e para a tela da proposta.
- Com cálculo incompleto, algumas frases que só existiam para apresentar um valor saem do texto em vez de virar "a apurar".

## Publicação
Aguarda autorização do usuário.
