# Nota de versão 1.5.12 (22/12/2026)

Calculadora CAOMA de Dano Ambiental. Protótipo funcional verificado por testes automáticos. Nada foi conferido pelo CAOMA. Origem: itens C-01 a C-04 do guia de edições de 22/12/2026, autorizados pelo usuário.

## O que mudou

1. **Já pago ou executado em outra esfera (C-01).** O valor aceito no quadro de deduções sai das formas de cumprir, do desembolso, do esforço total, do Resumo, da Proposta, das Cláusulas e da Ficha, nos três módulos. O valor do dano fica inteiro na memória, com linha própria para o já pago. Pagamento do clima abate primeiro o saldo em dinheiro, e o que sobrar abate o saldo pendente até a medição. Antes, o abatimento aparecia só no quadro de deduções, e a proposta cobrava o valor cheio. Multa segue recusada.
2. **Compensação em dinheiro na faixa 1 do desmatamento (C-02).** A forma registrada no caso vale em toda a proposta: o custo do projeto entra no desembolso, sai das obrigações de fazer, e o projeto pago em dinheiro não gera crédito de carbono. O saldo climático previsto entra no desembolso. Antes, a página de rosto e a reunião tratavam a compensação como executada.
3. **Forma de cumprir no incêndio e na mineração (C-03).** A proposta, o resumo, a ficha e a página de rosto abrem pela forma registrada no caso. Antes, abriam sempre pela primeira da lista.
4. **Deduções na mineração (C-04).** Quadro igual ao dos outros módulos, só com tipos reparatórios (NT 028/2026, seção 3.9). Esquema da mineração 12, e arquivo antigo abre com o quadro vazio.

## Regra registrada
Correção e juros incidem só sobre o saldo que falta pagar em dinheiro. A calculadora não pede a data do pagamento em outra esfera. Os juros do valor já pago, do evento até essa data, ficam fora da conta. É convenção da calculadora, escrita na página Sobre, sujeita à decisão do CAOMA.

## Impacto nos números
Comparação do núcleo com o da 1.5.11 nos 71 casos simulados do guia: mudam valores só em sete, os que têm dedução aceita ou compensação em dinheiro (D18, D24, D26, D36, I04, I18 e M04). Os exemplos das notas não mudam.

| Caso | Antes, em dinheiro | Agora, em dinheiro |
|---|---|---|
| D18, compensação em dinheiro | R$ 17.756 | R$ 31.293 (a conta dá R$ 31.292,50) |
| D24, R$ 5.000 pagos pelo clima, com o clima em dinheiro | R$ 67.626 | R$ 62.626 |
| I04, compensação em dinheiro | R$ 10.808 | R$ 14.200 |
| I18, R$ 5.000 pagos pelo clima | R$ 10.808 | R$ 5.808 |
| M04, compensação em dinheiro | R$ 76.431 | R$ 78.024 |

D18 e D24 com a referência do dano moral coletivo a arbitrar, de R$ 8.756. I04, I18 e M04 sem dano moral coletivo.

## Verificações
- UNITÁRIO: 764 testes aprovados (núcleo 660, tabelas 57, documentos 47), entre eles os 23 de `v1512.test.ts`; `npm run typecheck` sem erros; pytest da raiz, 593 aprovados e 1 pulado.
- UNITÁRIO, comparação com a 1.5.11: 71 casos simulados, com diferença de valor só nos sete acima.
- NAVEGADOR AUTOMATIZADO (Chromium): `npm run e2e` → 123 de 123; `e2e:cliques` → 40 de 40; `e2e:pecas` → 88 de 88; `e2e:artefato` aprovado; `e2e:varredura`, rodada caso a caso → 4.475 de 4.475; os 71 casos abertos na tela, sem erro.
- Numa primeira rodada, com outros testes ao mesmo tempo, a varredura acusou "tela com conteúdo" na abertura e recusa de conexão. Repetida caso a caso, passou inteira.
- NÃO EXECUTADOS: Firefox, WebKit, uso dentro do Claude, celular real, leitor de tela, conferência pelo CAOMA.

## Publicação
Publicada em 22/12/2026, com autorização do usuário: artefato público na versão 1797901962-b2c6, 14 arquivos conferidos por hash. A 1.5.11 (1797898112-a795) fica no histórico.
